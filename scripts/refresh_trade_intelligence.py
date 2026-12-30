#!/usr/bin/env python3
"""Independent, link-verified trade notice index. Never writes tariff rules."""
import concurrent.futures as cf
import datetime as dt
import html
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data/trade-intelligence"
OUTPUT = DIR / "feed.json"
CURATED = DIR / "curated.json"
API = "https://www.federalregister.gov/api/v1/documents.json"
ITC = "https://www.usitc.gov/harmonized_tariff_information"
HOSTS = {"www.federalregister.gov", "www.govinfo.gov", "www.usitc.gov",
         "hts.usitc.gov", "ustr.gov", "www.ustr.gov", "content.govdelivery.com"}
TERMS = ('"Harmonized Tariff Schedule"', '"Section 301"', '"Section 232"',
         '"tariff-rate quota"', '"antidumping duty order"', '"countervailing duty order"')
AGENCIES = {"trade-representative-office-of-united-states", "international-trade-commission",
            "international-trade-administration", "industry-and-security-bureau",
            "customs-and-border-protection-bureau", "executive-office-of-the-president",
            "presidential-documents", "office-of-the-united-states-trade-representative",
            "commerce-department"}
PROGRAMS = (("Section 301", r"section\s+301"), ("Section 232", r"section\s+232|proclamation 11052|proclamation 11055|tariff adjustments"),
            ("AD/CVD", r"antidumping|countervailing|less.than.fair.value"),
            ("Quota / safeguard", r"tariff.rate quota|safeguard"), ("HTS revision", r"harmonized tariff schedule|\bHTS\b"))
TODAY = dt.datetime.now(dt.timezone.utc).date()
NOW = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def safe_url(url, hosts=HOSTS):
    p = urllib.parse.urlsplit(url)
    return p.scheme == "https" and p.hostname in hosts and p.netloc == p.hostname and not p.fragment

class RestrictedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not safe_url(newurl):
            raise ValueError("Unexpected redirect destination")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

OPENER = urllib.request.build_opener(RestrictedRedirect())

def request(url, *, limit=2_000_000, partial=False):
    if not safe_url(url):
        raise ValueError("Unexpected URL")
    headers = {"User-Agent": "TariffLab trade intelligence public-source index/1.0",
               "Accept": "application/json, text/html, application/pdf"}
    if partial:
        headers["Range"] = "bytes=0-4095"
    with OPENER.open(urllib.request.Request(url, headers=headers), timeout=12) as res:
        if not safe_url(res.url) or res.status not in (200, 206):
            raise ValueError("Invalid response")
        data = res.read(limit + 1)
        if len(data) > limit:
            raise ValueError("Oversize response")
        return data, res.headers.get_content_type()

def check_link(url, *, pdf=False):
    # Read a bounded prefix, even if a server ignores Range. No page HTML is published.
    if not safe_url(url):
        raise ValueError("Unexpected URL")
    req = urllib.request.Request(url, headers={"User-Agent": "TariffLab trade intelligence public-source index/1.0", "Range": "bytes=0-4095"})
    with OPENER.open(req, timeout=12) as res:
        prefix = res.read(4096)
        kind = res.headers.get_content_type()
        if res.status not in (200,206) or not safe_url(res.url):
            raise ValueError("Invalid link response")
        if pdf and (kind != "application/pdf" or not prefix.startswith(b"%PDF-")):
            raise ValueError("Not an official PDF")
        if not pdf and (kind != "text/html" or re.search(rb"access denied|just a moment|captcha|request blocked", prefix, re.I)):
            raise ValueError("Not a readable source page")
    return True

def program(title):
    return next((name for name, pattern in PROGRAMS if re.search(pattern, title, re.I)), None)

def date_ok(value):
    try:
        return str(dt.date.fromisoformat(value)) == value
    except (TypeError, ValueError):
        return False

def doc_card(row):
    title = " ".join(str(row.get("title", "")).split())
    doc = row.get("document_number", "")
    published = row.get("publication_date")
    if not re.fullmatch(r"20\d{2}-\d{5}", doc) or not date_ok(published) or not 1 <= len(title) <= 350:
        return None
    if not (TODAY - dt.timedelta(days=75) <= dt.date.fromisoformat(published) <= TODAY):
        return None
    agencies = row.get("agencies") or []
    if not any(x.get("slug") in AGENCIES for x in agencies):
        return None
    # Explicit title-based scope, not general search matches or political news.
    if re.search(r"foreign.trade zone|op.ed|speech|remarks|special 301 review", title, re.I):
        return None
    p = program(title)
    if not p:
        return None
    potential = bool(re.search(r"proposed|request for (?:public )?comments|initiation|preliminary|investigation|scheduling|sunset review", title, re.I))
    # Final actions in Section 301 investigations may be real duty changes, unlike determinations alone.
    if re.search(r"notice of (?:final action|modification of .+ action)|technical corrections|notice of clarifications|implementing certain tariff|notice of amended order", title, re.I) and not re.search(r"propos|request for", title, re.I):
        potential = False
    if not potential and not re.search(r"order|modification|adjustment|correction|clarification|implement|safeguard|quota|final|action|duty|tariff",title,re.I):
        return None
    pdf = row.get("pdf_url") or ""
    expected = f"https://www.govinfo.gov/content/pkg/FR-{published}/pdf/{doc}.pdf"
    if pdf != expected:
        return None
    label = "Proposal / investigation" if potential else "Published official document"
    effective = row.get("effective_on")
    # API date describes the notice, not necessarily shipment-level applicability.
    effective = effective if date_ok(effective) and not potential else None
    source = next((x.get("name") for x in reversed(agencies) if x.get("slug") in AGENCIES), "Federal Register")
    return {"id":"fr-"+doc,"group":"watch" if potential else "official","source":source,
            "title":title,"program":p,"status":label,"published":published,"effective":effective,
            "summary":("Potential impact only; no new duty inferred." if potential else
                       "Review the official document for scope, conditions, rates and entry dates."),
            "url":pdf,"reference":doc,"verification":"automated","verifiedAt":NOW,
            "feed":"federal-register"}

def federal_register():
    rows = {}
    # Search results are deduplicated by FR document number.
    def query(term):
        params = [("conditions[term]",term),("conditions[publication_date][gte]",str(TODAY-dt.timedelta(days=45))),
                  ("conditions[publication_date][lte]",str(TODAY)),("per_page","100"),("order","newest")]
        for field in ("title","type","document_number","publication_date","effective_on","pdf_url","agencies"):
            params.append(("fields[]",field))
        data, kind = request(API+"?"+urllib.parse.urlencode(params))
        if kind != "application/json":
            raise ValueError("Unexpected API response")
        obj = json.loads(data)
        if not isinstance(obj.get("count"),int) or (obj["count"] and not isinstance(obj.get("results"),list)):
            raise ValueError("Malformed Federal Register API response")
        return obj.get("results",[])
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(query,TERMS):
            for row in result:
                card = doc_card(row)
                if card:
                    rows[card["id"]] = card
    candidates = []
    for group in ("official","watch"):
        candidates += sorted((x for x in rows.values() if x["group"] == group), key=lambda x:(x["program"]!="AD/CVD",x["published"],x["id"]),reverse=True)[:30]
    def verify(card):
        try:
            check_link(card["url"],pdf=True)
            return card
        except Exception as e:
            print(f"Withheld {card['id']}: {e}")
            return None
    with cf.ThreadPoolExecutor(max_workers=6) as pool:
        checked = list(pool.map(verify,candidates))
    return [x for x in checked if x], len(checked)-sum(x is not None for x in checked)

def usitc():
    data, kind = request(ITC)
    if kind != "text/html":
        raise ValueError("Unexpected USITC source")
    text = html.unescape(re.sub(r"<[^>]+>"," ",data.decode("utf-8","replace")))
    m = re.search(r"(20\d{2})\s+HTS\s+(Revision\s+(\d+)|Basic(?:\s+Edition)?)\s+was published on\s+([A-Z][a-z]+\s+\d{1,2},\s+20\d{2})",text,re.I)
    if not m:
        raise ValueError("Current release announcement not identifiable")
    year, edition, rev, date = m.groups()
    publication = dt.datetime.strptime(date,"%B %d, %Y").date()
    if publication > TODAY:
        raise ValueError("Future publication date")
    # The site announcement itself is authoritative; do not guess a release URL.
    check_link(ITC)
    detail_url = ITC
    if rev:
        candidate = f"https://www.usitc.gov/{year}_hts_revision_{rev}"
        try:
            body, content_type = request(candidate)
            if content_type == "text/html" and re.search(rf"{year} HTS Revision {rev}\b", body.decode("utf-8","replace"), re.I):
                check_link(candidate)
                detail_url = candidate
        except Exception:
            pass  # Verified announcement still links the official release.
    return [{"id":f"itc-{year}-r{rev or '0'}","group":"official","source":"USITC",
             "title":f"{year} HTS {edition} published","program":"HTS revision","status":"Schedule published",
             "published":str(publication),"effective":None,"summary":"Latest published schedule announcement. Open USITC for the release and modification sources.",
             "url":detail_url,"reference":"HTS release","verification":"automated","verifiedAt":NOW,"feed":"usitc"}],0

def ustr_policy():
    cards={}
    for year in sorted({TODAY.year,(TODAY-dt.timedelta(days=45)).year}):
        archive=f"https://ustr.gov/about/policy-offices/press-office/press-releases/{year}"
        raw, kind=request(archive)
        if kind!="text/html":
            raise ValueError("Unexpected USTR press archive")
        content=raw.decode("utf-8","replace")
        matches=re.findall(r'<li[^>]*>\s*(20\d{2}-\d{2}-\d{2})\s*<br\s*/?>\s*<a\s+href="([^"]+)"[^>]*>(.*?)</a>',content,re.I|re.S)
        if not matches:
            raise ValueError("USTR press archive format changed")
        for published,path,raw_title in matches:
            if not date_ok(published) or not TODAY-dt.timedelta(days=45)<=dt.date.fromisoformat(published)<=TODAY:
                continue
            if not re.fullmatch(r"/about/policy-offices/press-office/press-releases/20\d{2}/[a-z]+/[a-z0-9-]+",path):
                continue
            title=" ".join(html.unescape(re.sub(r"<[^>]+>","",raw_title)).split())
            if not 1<=len(title)<=350 or re.search(r"\b(?:praise|applaud|wins|op.ed|speech|remarks|interview|tour|blog|trip|celebrate)\b",title,re.I):
                continue
            # Only trade-program decisions, proposals, framework or agreement notices.
            if not re.search(r"section 301|section 232|tariff|trade agreement|agreement on reciprocal trade|tariff.rate quota|trade framework",title,re.I):
                continue
            if not re.search(r"announc|issue.*statement|determin|propos|notice|seek.*comment|extend|conclud|sign|agreement|action",title,re.I):
                continue
            # Avoid redundant cards for the two current stories with curated source pairs.
            if path.endswith("ambassador-greer-issues-statement-framework-agreement-reciprocal-trade-colombia") or "ustr-makes-determinations-section-301-investigation-mexico" in path:
                continue
            url="https://ustr.gov"+path
            slug=path.rsplit("/",1)[-1]
            import hashlib
            card_id="ustr-"+hashlib.sha256(url.encode()).hexdigest()[:20]
            cards[card_id]={"id":card_id,"group":"watch","source":"USTR","title":title,
                            "program":program(title) or "Trade agreement","status":"Official policy announcement","published":published,
                            "effective":None,"summary":"Government announcement for policy research. Verify implementation in the tariff schedule and official legal documents.",
                            "url":url,"reference":"USTR press office","verification":"automated","verifiedAt":NOW,"feed":"ustr"}
    candidates=sorted(cards.values(),key=lambda x:x["published"],reverse=True)[:12]
    accepted=[]
    failures=0
    for card in candidates:
        try:
            check_link(card["url"])
            accepted.append(card)
        except Exception as e:
            print(f"Withheld USTR {card['id']}: {e}")
            failures+=1
    return accepted, failures

def curated():
    obj = json.loads(CURATED.read_text())
    cards=[]
    failures=0
    for entry in obj:
        item = dict(entry,feed="curated")
        if not date_ok(item["published"]) or not date_ok(item["reviewUntil"]) or TODAY > dt.date.fromisoformat(item["reviewUntil"]) or dt.date.fromisoformat(item["published"]) > TODAY:
            continue
        try:
            check_link(item["url"],pdf=item["url"].startswith("https://www.govinfo.gov/content/pkg/FR-"))
        except Exception as e:
            print(f"Withheld curated {item['id']}: {e}")
            failures+=1
            continue
        item["verification"]="automated"
        item["verifiedAt"]=NOW
        # Independent article links are manually verified, not scraped; primary gov link is checked each refresh.
        media = item.get("media")
        if media and (not safe_url(media.get("url",""),{"www.reuters.com","www.apnews.com","apnews.com"}) or not date_ok(media.get("published")) or not date_ok(media.get("reviewed")) or (TODAY-dt.date.fromisoformat(media["reviewed"])).days not in range(0,15)):
            item.pop("media",None)
        cards.append(item)
    return cards,failures

def refresh(old=None):
    old = old or {}
    sources={}
    items=[]
    for key, fetch in (("usitc",usitc),("federal-register",federal_register),("ustr",ustr_policy),("curated",curated)):
        before=old.get("sources",{}).get(key,{})
        try:
            fresh, errors = fetch()
            sources[key]={"lastAttempt":NOW,"lastSuccess":NOW if not errors else before.get("lastSuccess"),
                          "state":"partial" if errors else "ok","withheld":errors}
            items.extend(fresh)
            # On incomplete source runs, retain previously checked official entries only, except
            # curated entries (their review window and individual check must pass).
            if errors and key!="curated":
                ids={x["id"] for x in fresh}
                items.extend(x for x in old.get("items",[]) if x.get("feed")==key and x["id"] not in ids and date_ok(x.get("published")) and dt.date.fromisoformat(x["published"])>=TODAY-dt.timedelta(days=75))
        except Exception as e:
            print(f"{key} failed: {e}")
            sources[key]={"lastAttempt":NOW,"lastSuccess":before.get("lastSuccess"),"state":"failed","withheld":0}
            if key!="curated":
                items.extend(x for x in old.get("items",[]) if x.get("feed")==key and date_ok(x.get("published")) and dt.date.fromisoformat(x["published"])>=TODAY-dt.timedelta(days=75))
    items=sorted({x["id"]:x for x in items}.values(),key=lambda x:(x["published"],x["id"]),reverse=True)
    items=[x for group in ("official","watch") for x in sorted((v for v in items if v["group"]==group),key=lambda v:(v["feed"]!="federal-register",v["program"]!="AD/CVD",v["published"]),reverse=True)[:45]]
    return {"schema":1,"generatedAt":NOW,"sources":sources,"items":items}

if __name__=="__main__":
    previous=json.loads(OUTPUT.read_text()) if OUTPUT.exists() else None
    result=refresh(previous)
    tmp=OUTPUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    tmp.replace(OUTPUT)
    print(json.dumps(result["sources"],indent=2))
    print(f"{len(result['items'])} records")
