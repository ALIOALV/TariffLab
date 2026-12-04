"""Build versioned base-HTS deltas from USITC archival JSON. Never updates Chapter 99."""
import argparse
import hashlib
import html
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = 'https://www.usitc.gov/harmonized_tariff_information/hts/archive/list'
BASE = '2026-r21'
COLUMNS = ('general', 'special', 'other')

def download(url, limit):
    with urlopen(Request(url, headers={'User-Agent':'TariffLab USITC revision sync'}), timeout=40) as response:
        if not response.geturl().startswith(('https://www.usitc.gov/', 'https://usitc.gov/')):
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

def run(archive=None, inputs=None):
    page=Path(archive).read_text() if archive else download(ARCHIVE,5_000_000).decode()
    detected=discover(page)
    baseline={}
    for file in (ROOT/'data/hts').glob('*.json'):
        for record in json.loads(file.read_text()):
            baseline[record['hts']]={**{k:record[k] for k in ('hts','description','units')}, **{k:record[k] or '' for k in COLUMNS}}
    feed=ROOT/'data/hts-revisions'
    feed.mkdir(exist_ok=True)
    manifest=feed/'manifest.json'
    existing=json.loads(manifest.read_text())['revisions'] if manifest.exists() else []
    catalog={x['id']:x for x in existing}
    for item in existing:
        current=(feed/item['file']).read_bytes()
        if hashlib.sha256(current).hexdigest()!=item['sha256']:
            raise ValueError('Existing feed snapshot failed its checksum')

    prepared={}
    for release in detected:
        if release['published'] <= '2026-10-09' or release['id'] in catalog:
            continue
        raw=Path(inputs[release['id']]).read_bytes() if inputs and release['id'] in inputs else download(release['source'],30_000_000)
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
    flags=p.parse_args()
    run(flags.archive,dict(x.split('=',1) for x in flags.input))
