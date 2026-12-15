/* Official base HTS snapshots. This loader never modifies Chapter 99 rules. */
(()=>{
'use strict';
const base={id:'2026-r21',label:'2026 Revision 21',published:'2026-10-09',source:'https://www.usitc.gov/2026_hts_revision_21'};
const bundle='./data/hts-revisions/';
const remote='https://raw.githubusercontent.com/ALIOALV/TariffLab/main/data/hts-revisions/';
const live=location.hostname==='alioalv.github.io';
const cache=new Map();
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s));
const availableOn=v=>v.id.endsWith('-r0')&&v.id.slice(0,4)+'-01-01'>v.published?v.id.slice(0,4)+'-01-01':v.published;
const revisionId=s=>typeof s==='string'&&/^20\d{2}-r\d{1,3}$/.test(s);
async function read(url){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6500)});
 if(!r.ok)throw Error('HTS data unavailable ('+r.status+')');
 return r.text();
}
function memo(key,fn){
 if(!cache.has(key))cache.set(key,Promise.resolve().then(fn).catch(e=>{cache.delete(key);throw e}));
 return cache.get(key);
}
async function catalog(force=false){
 if(force)cache.delete('catalog');
 return memo('catalog',async()=>{
  for(const root of live?[remote,bundle]:[bundle]){
   try{
    const m=JSON.parse(await read(root+'manifest.json'));
    if(m.schema!==1||m.base!==base.id||!Array.isArray(m.revisions))throw Error('Unsupported HTS catalog');
    const seen=new Set();
    for(const v of m.revisions){
     if(!v||!revisionId(v.id)||seen.has(v.id)||v.file!==v.id+'.json'||!validDate(v.published)||v.published<=base.published||
        typeof v.source!=='string'||!v.source.startsWith('https://www.usitc.gov/sites/default/files/tata/hts/')||
        !/^[a-f0-9]{64}$/.test(v.sha256)||!Number.isSafeInteger(v.records)||v.records<17000||v.records>30000||
        typeof v.label!=='string'||v.label.length>40)throw Error('Invalid HTS release metadata');
     seen.add(v.id);
    }
    return {root,offline:live&&root===bundle,revisions:[base,...m.revisions].sort((a,b)=>a.published.localeCompare(b.published)||a.id.localeCompare(b.id,undefined,{numeric:true}))};
   }catch(error){if(root===bundle)throw error}
  }
 });
}
async function verify(text,hash){
 if(!globalThis.crypto?.subtle)throw Error('Open TariffLab over HTTPS to verify the dataset');
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 if(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('HTS release integrity check failed');
}
async function delta(root,v){
 return memo(root+v.id+v.sha256,async()=>{
  const raw=await read(root+v.file);
  await verify(raw,v.sha256);
  const data=JSON.parse(raw);
  if(data.schema!==1||data.base!==base.id||data.revision!==v.id||!data.updates||Array.isArray(data.updates)||!Array.isArray(data.removed))throw Error('Invalid HTS revision data');
  if(!data.removed.every(x=>/^\d{10}$/.test(x))||!Object.entries(data.updates).every(([h,r])=>r&&/^\d{10}$/.test(h)&&r.hts===h&&['description','general','special','other'].every(k=>typeof r[k]==='string')&&Array.isArray(r.units)))throw Error('Invalid HTS revision rows');
  return data;
 });
}
async function lookup(code,date,choice='auto'){
 const chapter=String(code).slice(0,2);
 if(!/^\d{2}$/.test(chapter)||['00','77','99'].includes(chapter))throw Error('No bundled base classification chapter for this code');
 if(!validDate(date))throw Error('Enter a valid shipment date');
 const {root,revisions,offline}=await catalog();
 const release=choice==='auto'?[...revisions].reverse().find(v=>availableOn(v)<=date):revisions.find(v=>v.id===choice&&availableOn(v)<=date);
 if(!release)throw Error('No synced base schedule published on or before this date');
 const source=await memo('chapter:'+chapter,async()=>{
  const rows=JSON.parse(await read('./data/hts/'+chapter+'.json'));
  if(!Array.isArray(rows)||!rows.length)throw Error('Invalid base HTS chapter');
  return rows;
 });
 const rows=new Map(source.map(r=>[r.hts,r]));
 if(release.id!==base.id){
  const patch=await delta(root,release);
  for(const h of patch.removed) if(h.startsWith(chapter))rows.delete(h);
  for(const [h,r] of Object.entries(patch.updates)) if(h.startsWith(chapter))rows.set(h,r);
 }
 return {release:{...release,availableOn:availableOn(release)},rows:[...rows.values()].sort((a,b)=>a.hts.localeCompare(b.hts)),offline};
}
const validStamp=s=>typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)&&
 Number.isFinite(Date.parse(s))&&new Date(s).toISOString().replace('.000Z','Z')===s;
async function checkStatus(){
 const {root,revisions,offline}=await catalog();
 const latest=revisions.at(-1);
 let attempt=null,success=null;
 try{
  const data=JSON.parse(await read(root+'check-status.json'));
  const a=data.lastAttempt,s=data.lastSuccess;
  if(data.schema!==1||!validStamp(a?.at)||!['success','failure'].includes(a.outcome)||
     (s!==null&&(!validStamp(s?.at)||s.at>a.at||!revisionId(s.revision)))||
     (a.outcome==='success'&&s?.at!==a.at)||
     Date.parse(a.at)>Date.now()+300000)throw Error('Invalid HTS check status');
  attempt=a;success=s;
 }catch{/* Base snapshots still work if status is unavailable. */}
 return {latest,attempt,success,offline};
}
window.TariffLabHTS={catalog,lookup,checkStatus};
})();
