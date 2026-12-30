(()=>{'use strict';
const $=id=>document.getElementById(id);
const panel=$('intelligence');if(!panel)return;
const local='./data/trade-intelligence/feed.json';
const remote='https://raw.githubusercontent.com/ALIOALV/TariffLab/main/data/trade-intelligence/feed.json';
const isLive=location.hostname==='alioalv.github.io';
const officialHosts=new Set(['www.govinfo.gov','www.federalregister.gov','www.usitc.gov','hts.usitc.gov','ustr.gov','www.ustr.gov','content.govdelivery.com','www.whitehouse.gov']);
const mediaHosts=new Set(['www.reuters.com','apnews.com','www.apnews.com']);
let feed=null,offline=false,loading=false,fetchedAt=0;
let limits={official:6,watch:6};
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const stamp=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s)&&Number.isFinite(Date.parse(s));
const safeURL=(s,hosts)=>{try{const u=new URL(s);return u.protocol==='https:'&&hosts.has(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.hash?u.href:null}catch{return null}};
const short=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
const names={'usitc':'USITC','federal-register':'Federal Register','ustr':'USTR','curated':'Curated CBP / policy links'};
const dateLabel=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const timeLabel=s=>new Date(s).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:'UTC'});
function validate(d){
 if(d?.schema!==1||!stamp(d.generatedAt)||Date.parse(d.generatedAt)>Date.now()+300000||!d.sources||!Array.isArray(d.items)||d.items.length>120)throw Error('Invalid feed');
 for(const k of Object.keys(names)){const s=d.sources[k];if(!s||!['ok','partial','failed'].includes(s.state)||!stamp(s.lastAttempt)||!(s.lastSuccess===null||stamp(s.lastSuccess)))throw Error('Invalid source status')}
 const ids=new Set();
 for(const x of d.items){
  if(!x||!short(x.id,100)||ids.has(x.id)||!['official','watch'].includes(x.group)||!short(x.title,350)||!short(x.source,100)||!short(x.program,100)||!short(x.status,100)||!short(x.summary,650)||!short(x.reference,100)||!validDate(x.published)||!(x.effective===null||validDate(x.effective))||!stamp(x.verifiedAt)||!Object.hasOwn(names,x.feed)||!safeURL(x.url,officialHosts))throw Error('Invalid notice');
  ids.add(x.id);
  if(x.media&&(!short(x.media.source,30)||!safeURL(x.media.url,mediaHosts)||!validDate(x.media.reviewed)||!validDate(x.media.published)))throw Error('Invalid reviewed link');
 }
 return d;
}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function anchor(text,url,hosts){const href=safeURL(url,hosts);if(!href)return null;const a=el('a','',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function freshness(){
 const box=$('ti-freshness'),sources=$('ti-sources');sources.replaceChildren();
 if(!feed){box.textContent='Verified feed unavailable. Try Refresh feed or consult official sources.';return}
 const old=Date.now()-Date.parse(feed.generatedAt)>8*3600000;
 const degraded=Object.values(feed.sources).some(s=>s.state!=='ok');
 box.textContent=(offline?'Last checked copy · live refresh unavailable. ':old?'Refresh overdue. ':degraded?'Some source checks incomplete. ':'Verified source index · ')+ 'Last attempt '+timeLabel(feed.generatedAt)+'. Scheduled checks approximately every 4 hours.';
 for(const [k,label] of Object.entries(names)){
  const s=feed.sources[k];const chip=el('span','ti-source-chip',label+' · '+(s.state==='ok'?'checked':s.state==='partial'?'partial':'unavailable'));
  chip.dataset.state=s.state;chip.title=s.lastSuccess?'Last complete check '+timeLabel(s.lastSuccess):'No complete check recorded'; if(s.state!=='ok')chip.textContent+=' · '+(s.lastSuccess?'Last complete '+timeLabel(s.lastSuccess):'No complete check');sources.append(chip);
 }
}
function card(x){
 const a=el('article','ti-card'+(x.group==='official'&&['usitc','curated'].includes(x.feed)?' ti-priority':''));
 const meta=el('div','ti-meta');meta.append(el('span','ti-badge',x.status),el('span','',x.program),el('span','',x.source));
 a.append(meta,el('h3','',x.title),el('p','',x.summary));
 let date='Published '+dateLabel(x.published);
 if(x.effective)date+=' · '+(x.feed==='federal-register'?'Document effective date ':'Scheduled effective date ')+dateLabel(x.effective);
 date+=' · '+x.reference;
 a.append(el('div','ti-dates',date),el('div','ti-dates','Link checked '+timeLabel(x.verifiedAt)));
 const links=el('div','ti-links');
 links.append(anchor(x.url.endsWith('.pdf')?'Official PDF ↗':'Official source ↗',x.url,officialHosts));
 if(x.media&&Date.now()-Date.parse(x.media.reviewed+'T00:00:00Z')<15*86400000){
  links.append(anchor(x.media.source+' reporting · '+dateLabel(x.media.published)+' ↗',x.media.url,mediaHosts),el('span','ti-dates','Editorially link-reviewed '+dateLabel(x.media.reviewed)+'; publisher access may vary.'));
 }
 a.append(links);return a;
}
function render(){
 if(!feed)return;
 const q=$('ti-query').value.trim().toLowerCase(),p=$('ti-program').value;
 const terms=q.split(/\s+/).filter(Boolean);
 for(const group of ['official','watch']){
  const container=$('ti-'+group),more=$('ti-'+group+'-more');
  const rows=feed.items.filter(x=>x.group===group&&(!p||p===x.program)&&terms.every(t=>[x.title,x.source,x.program,x.reference,x.summary].join(' ').toLowerCase().includes(t)));
  // Pin latest schedule and filing bulletins before other official documents. Keep recency within groups.
  rows.sort((a,b)=>((group==='official'?Number(['usitc','curated'].includes(b.feed))-Number(['usitc','curated'].includes(a.feed)):0)||(group==='watch'?Number(b.feed==='curated')-Number(a.feed==='curated'):0)||Number(b.program!=='AD/CVD')-Number(a.program!=='AD/CVD')||b.published.localeCompare(a.published)||b.id.localeCompare(a.id)));
  $('ti-'+group+'-count').textContent=rows.length+' '+(rows.length===1?'item':'items');
  container.replaceChildren(...rows.slice(0,limits[group]).map(card));
  if(!rows.length) container.append(el('p','ti-empty',q||p?'No matching notices. Clear filters to see all indexed items.':'No verified items available from this section.'));
  more.hidden=rows.length<=limits[group];
 }
}
async function refresh(){
 if(loading)return;loading=true;$('ti-refresh').disabled=true;
 try{
  const paths=isLive?[remote,local]:[local];
  for(const path of paths){
   try{
    const res=await fetch(path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});
    if(!res.ok)throw Error('Unavailable');
    const text=await res.text();if(text.length>300000)throw Error('Oversize feed');
    const next=validate(JSON.parse(text));
    offline=isLive&&path===local;
    if(!feed||next.generatedAt>=feed.generatedAt)feed=next;
    fetchedAt=Date.now();
    const old=$('ti-program').value;
    $('ti-program').replaceChildren(new Option('All programs',''),...[...new Set(feed.items.map(x=>x.program))].sort().map(p=>new Option(p,p)));
    if([...$('ti-program').options].some(o=>o.value===old))$('ti-program').value=old;
    freshness();render();return;
   }catch(e){/* Try the verified bundled copy. */}
  }
  offline=true;freshness();
  if(!feed)for(const group of ['official','watch'])$('ti-'+group).replaceChildren(el('p','ti-empty','No currently available verified feed.'));
 }finally{loading=false;$('ti-refresh').disabled=false}
}
function resetLimits(){limits={official:6,watch:6};render()}
$('ti-query').addEventListener('input',resetLimits);$('ti-program').addEventListener('change',resetLimits);
$('ti-reset').addEventListener('click',()=>{$('ti-query').value='';$('ti-program').value='';resetLimits()});
for(const group of ['official','watch'])$('ti-'+group+'-more').addEventListener('click',()=>{limits[group]+=10;render()});
$('ti-refresh').addEventListener('click',refresh);
$('ti-jump-watch').addEventListener('click',()=>{const target=$('ti-watch-heading');target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
document.querySelector('[data-tab="intelligence"]').addEventListener('click',()=>{if(!feed||Date.now()-fetchedAt>4*3600000)refresh()});
})();
