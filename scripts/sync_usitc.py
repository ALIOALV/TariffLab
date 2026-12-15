"""Build versioned base-HTS deltas from USITC archival JSON. Never updates Chapter 99."""
import argparse
import hashlib
import html
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = 'https://www.usitc.gov/harmonized_tariff_information/hts/archive/list'
HTS_API = 'https://hts.usitc.gov/reststop/'
BASE = '2026-r21'
COLUMNS = ('general', 'special', 'other')

def download(url, limit):
    with urlopen(Request(url, headers={'User-Agent':'TariffLab USITC revision sync'}), timeout=40) as response:
        if not response.geturl().startswith(('https://www.usitc.gov/', 'https://usitc.gov/', HTS_API)):
            raise ValueError('Unexpected download host')
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError('Unexpectedly large USITC response')
        return data

def discover(page):
    heading = r'(20\d\d) HTS (Revision (\d+)|Basic Edition) \(([A-Za-z]+ \d{1,2}, 20\d\d)\)'
    pattern = heading + r'</span>.*?href="(/sites/default/files/tata/hts/hts_\d{4}_(?:revision_\d+|basic_edition)_json\.json)"'
    out = {}
    for line in page.splitlines():
        m = re.search(pattern, line)
        if not m:
            continue
        year, _, rev, date, path = m.groups()
        suffix=f'revision_{rev}' if rev else 'basic_edition'
        if path.rsplit('/',1)[-1] != f'hts_{year}_{suffix}_json.json':
            continue
        pub = datetime.strptime(date, '%B %d, %Y').date().isoformat()
        key = f'{year}-r{int(rev or 0)}'
        out[key] = dict(id=key,label=f'{year} Revision {int(rev)}' if rev else f'{year} Basic Edition',published=pub,source='https://www.usitc.gov'+html.unescape(path))
    if not out:
        raise ValueError('No linked revision JSON found in the USITC archive')
    all_numbered = {f'{y}-r{int(n or 0)}' for y,_,n,_ in re.findall(heading,page)}
    ordered = sorted(out.values(), key=lambda r:(r['published'], int(r['id'].split('-r')[1])))
    newest = max(all_numbered, key=lambda item: tuple(map(int,item.split('-r'))))
    if newest not in out:
        raise ValueError('The newest advertised revision has no matching JSON')
    return ordered

def release_name(release):
    year, rev = release['id'].split('-r')
    return f'{year}HTSRev{rev}' if rev != '0' else f'{year}HTSBasic'

def current_name():
    return json.loads(download(HTS_API+'currentRelease', 50_000))['name']

def discover_api(raw):
    records=json.loads(raw)
    if not isinstance(records,list):
        raise ValueError('Expected a USITC release list')
    out={}
    for row in records:
        m=re.fullmatch(r'(20\d\d)HTS(Rev([1-9]\d*)|Basic)',row['name'])
        if not m:
            continue
        year, _, rev=m.groups()
        published=datetime.strptime(row['target'],'%m/%d/%Y').date().isoformat()
        key=f'{year}-r{int(rev or 0)}'
        suffix=f'revision_{rev}' if rev else 'basic_edition'
        out[key]=dict(id=key,label=f'{year} Revision {int(rev)}' if rev else f'{year} Basic Edition',
                      published=published,source=f'https://www.usitc.gov/sites/default/files/tata/hts/hts_{year}_{suffix}_json.json')
    if BASE not in out:
        raise ValueError('USITC release list lacks the baseline revision')
    return sorted(out.values(),key=lambda r:(r['published'],r['id'][:4],int(r['id'].split('-r')[1])))

def download_current(release):
    expected=release_name(release)
    if current_name()!=expected:
        raise ValueError('Current USITC export cannot be assigned to a different revision')
    raw=download(HTS_API+'exportList?from=0101&to=9999&format=JSON&styles=false',30_000_000)
    if current_name()!=expected:
        raise ValueError('USITC changed revisions during export; retry on the next run')
    return raw

def download_release(release):
    try:
        return download(release['source'],30_000_000)
    except (URLError,TimeoutError):
        return download_current(release)

def normalized(raw):
    if not isinstance(raw,list):
        raise ValueError('Expected USITC row list')
    out={}
    parents={}
    for row in raw:
        if not isinstance(row,dict) or not {'htsno','description','general','special','other','units'} <= row.keys():
            raise ValueError('Unexpected USITC row structure')
        h = re.sub(r'\.', '', row['htsno'] or '')
        if not h or not h.isascii() or not h.isdigit():
            continue
        if len(h) in (4,6,8):
            parents[h]=row
        if len(h) != 10 or h[:2] in ('00','77','99'):
            continue
        if h in out:
            raise ValueError(f'Duplicate HTS {h}')
        record={'hts':h,'description':row['description'] or '', 'units':row['units'] or []}
        for column in COLUMNS:
            levels=[row]+[parents.get(h[:n],{}) for n in (8,6,4)]
            value=next((p[column] for p in levels if p.get(column)), '')
            if not isinstance(value,str):
                raise ValueError(f'Invalid {column} for {h}')
            record[column]=value
        if not isinstance(record['description'],str) or not isinstance(record['units'],list) or any(not isinstance(s,str) for s in record['units']):
            raise ValueError(f'Malformed classification {h}')
        out[h]=record
    expected={f'{n:02d}' for n in range(1,99)}-{'77'}
    if set(h[:2] for h in out)!=expected or not 17000<=len(out)<=30000 or sum(bool(r['general']) for r in out.values())<len(out)*.95:
        raise ValueError('USITC payload looks incomplete')
    return out

def dump(obj): return json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n'

def run(archive=None, inputs=None, verify_current=False):
    feed = ROOT / 'data/hts-revisions'
    manifest = feed / 'manifest.json'
    existing = json.loads(manifest.read_text())['revisions'] if manifest.exists() else []
    catalog = {x['id']: x for x in existing}
    for item in existing:
        current = (feed / item['file']).read_bytes()
        if hashlib.sha256(current).hexdigest() != item['sha256']:
            raise ValueError('Existing feed snapshot failed its checksum')

    if archive:
        detected=discover(Path(archive).read_text())
    else:
        try:
            detected=discover_api(download(HTS_API+'releaseList',5_000_000))
        except (URLError,TimeoutError,ValueError,KeyError,TypeError):
            try:
                detected=discover(download(ARCHIVE,5_000_000).decode())
            except (URLError,TimeoutError,ValueError,KeyError,TypeError):
                # A successful current-release check can confirm the existing
                # feed, but cannot replace discovery for an unknown revision.
                name = current_name()
                if not verify_current and existing and name == release_name(existing[-1]):
                    print(f'Official current release matches {existing[-1]["label"]}; no new publishable revision')
                    return
                raise ValueError('Release list and archive unavailable; cannot safely import or verify the feed')
    if not archive:
        name = current_name()
        if not detected or release_name(detected[-1]) != name:
            raise ValueError('Official current release differs from the newest discovered release; previous feed retained')
    if verify_current:
        name=current_name()
        current=next((r for r in reversed(detected) if release_name(r)==name),None)
        if not current:
            raise ValueError('Current release missing from the USITC catalog')
        print(f'Official current export verified: {current["label"]}, {len(normalized(json.loads(download_current(current))))} base classifications')
    baseline={}
    for file in (ROOT/'data/hts').glob('*.json'):
        for record in json.loads(file.read_text()):
            baseline[record['hts']]={**{k:record[k] for k in ('hts','description','units')}, **{k:record[k] or '' for k in COLUMNS}}
    feed.mkdir(exist_ok=True)
    prepared={}
    for release in detected:
        if release['published'] <= '2026-10-09' or release['id'] in catalog:
            continue
        raw=Path(inputs[release['id']]).read_bytes() if inputs and release['id'] in inputs else download_release(release)
        official=normalized(json.loads(raw))
        updates={k:v for k,v in official.items() if baseline.get(k)!=v}
        removed=sorted(baseline.keys()-official.keys())
        if len(updates)+len(removed)>len(baseline)*.30:
            raise ValueError('Large change requires review; previous feed retained')
        name=release['id']+'.json'
        content=dump({'schema':1,'revision':release['id'],'base':BASE,'updates':updates,'removed':removed})
        digest=hashlib.sha256(content.encode()).hexdigest()
        prepared[name]=content
        catalog[release['id']]={**release,'sha256':digest,'records':len(official),'file':name}
    revisions=sorted(catalog.values(),key=lambda r:(r['published'],int(r['id'].split('-r')[1])))
    # Publish the manifest last; update job commits the complete directory atomically.
    for name,content in prepared.items():
        (feed/name).write_text(content)
    manifest.write_text(dump({'schema':1,'base':BASE,'revisions':revisions}))
    print(f'{len(revisions)} revisions; {len(prepared)} added; latest {revisions[-1]["label"] if revisions else BASE}')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archive')
    p.add_argument('--input',action='append',default=[],metavar='ID=PATH')
    p.add_argument('--verify-current',action='store_true')
    flags=p.parse_args()
    run(flags.archive,dict(x.split('=',1) for x in flags.input),flags.verify_current)
