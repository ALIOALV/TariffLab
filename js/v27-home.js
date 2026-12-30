(()=>{'use strict';
const root=document.createElement('div');root.id='tl27-home';root.setAttribute('aria-label','TariffLab homepage');
root.innerHTML=`<canvas class="tl27-canvas" aria-hidden="true"></canvas><div class="tl27-glow"></div><div class="tl27-grid"></div>
<header class="tl27-top"><div class="tl27-brand">Tariff<span>Lab</span></div><nav class="tl27-toplinks" aria-label="Homepage"><button data-go="research">HTS research</button><button data-go="simulator">Duty simulator</button><button data-go="intelligence">Trade Intelligence</button><button data-go="sources">Sources</button><button class="tl27-outline" data-go="simulator">Open workspace ↗</button></nav></header>
<section class="tl27-hero" aria-labelledby="tl27-heading"><div class="tl27-orbit" aria-hidden="true"><svg viewBox="0 0 500 500"><defs><radialGradient id="tl27-core"><stop stop-color="#75f3e6" stop-opacity=".28"/><stop offset="1" stop-color="#75f3e6" stop-opacity="0"/></radialGradient></defs><circle cx="250" cy="250" r="180" fill="url(#tl27-core)"/><ellipse cx="250" cy="250" rx="195" ry="62" transform="rotate(-65 250 250)"/><ellipse cx="250" cy="250" rx="185" ry="77" transform="rotate(52 250 250)"/><ellipse cx="250" cy="250" rx="170" ry="95" transform="rotate(8 250 250)"/><circle cx="250" cy="250" r="5" fill="#b9fff6"/></svg></div><p class="tl27-kicker">Independent U.S. trade research platform</p><h1 id="tl27-heading" class="tl27-title"><span class="tl27-line"><span>Decode the duty.</span></span><span class="tl27-line"><span>See the evidence.</span></span></h1><p class="tl27-description">Explore tariff classifications, investigate additional duties, and trace the rules behind every research candidate. A clearer way to navigate complex trade data.</p><div class="tl27-actions"><button class="tl27-primary" data-go="simulator">Launch duty simulator ↗</button></div><button class="tl27-scroll-guide" type="button" id="tl27-explore" aria-controls="tl27-discover"><span class="tl27-scroll-label">Scroll to quick duty search</span><span class="tl27-scroll-arrows" aria-hidden="true"><svg viewBox="0 0 24 28" width="24" height="28" fill="none"><path d="M5 4l7 7 7-7"/><path d="M5 14l7 7 7-7"/></svg></span></button></section>
<main class="tl27-content" id="tl27-discover"><div class="tl27-eyebrow">Quick duty simulator</div><h2 class="tl27-sectiontitle" id="tl27-search-heading" tabindex="-1">From classification to clarity.</h2><p class="tl27-sectiondesc">Search an HTS code and see a source-backed research preview here. Open the full workspace only when you need more detail.</p>
<form class="tl27-search" id="tl27-search"><label class="tl27-field">HTS code<input id="tl27-hts" inputmode="numeric" pattern="[0-9. ]{8,15}" maxlength="15" value="8507600090" aria-label="HTS code" required></label><label class="tl27-field">Country of origin<select id="tl27-coo"><option value="CN">China</option><option value="MX">Mexico</option><option value="CA">Canada</option><option value="VN">Vietnam</option><option value="DE">Germany</option><option value="JP">Japan</option></select></label><label class="tl27-field">Entry date<input id="quick-date" type="date" required></label><label class="tl27-field">Customs value (USD)<input id="quick-value" type="number" step=".01" min="0" placeholder="Optional"></label><label class="tl27-field">Freight mode<select id="quick-mode"><option value="">Unspecified</option><option value="OCEAN">Ocean</option><option value="AIR">Air</option><option value="TRUCK">Truck / rail</option><option value="OTHER">Other</option></select></label><button class="tl27-primary" type="submit">Show quick results ↓</button></form><section class="tl272-results" id="tl272-results" aria-live="polite" hidden></section>
<div class="tl27-feed-status"><span id="tl27-feed-status" role="status">Loading base HTS update status…</span> <a href="https://hts.usitc.gov/" target="_blank" rel="noopener noreferrer">Official USITC schedule ↗</a> <button type="button" class="tl27-news-link" data-go="intelligence">Latest tariff updates →</button></div>
<div class="tl27-eyebrow">Explore TariffLab</div><h2 class="tl27-sectiontitle">One connected workspace.</h2><div class="tl27-cards"><article class="tl27-card"><div class="tl27-cardicon">⌕</div><h3>HTS search</h3><p>Find classifications and explore the published tariff schedule.</p><button data-go="research">Open HTS research ↗</button></article><article class="tl27-card"><div class="tl27-cardicon">◎</div><h3>Duty simulation</h3><p>Screen source-backed candidates, COO and dates; review unresolved stacking conditions.</p><button data-go="simulator">Open simulator ↗</button></article><article class="tl27-card"><div class="tl27-cardicon">◇</div><h3>Research library</h3><p>Explore Chapter 99 references, government sources and legal limitations.</p><button data-go="sources">Explore sources ↗</button></article></div><footer class="tl27-bottom"><span>TariffLab v2.7 · Independent research prototype</span><span>Not an official CBP ruling or payable-duty determination</span></footer></main>`;
document.body.insertBefore(root,document.body.firstChild);
const $=id=>document.getElementById(id);let raf=0,active=false,points=[];const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize(){const d=Math.min(devicePixelRatio||1,1.5),w=Math.max(320,innerWidth),h=Math.min(1100,Math.max(650,innerHeight));canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);canvas.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0);points=Array.from({length:Math.min(125,Math.max(45,Math.round(w/13)))},(_,i)=>({x:(i*127.7%w),y:(i*79.3%Math.min(h,1000)),r:.5+(i%4)*.3,p:i*.4}));}
function draw(t){if(!active)return;const w=innerWidth,h=canvas.height/(Math.min(devicePixelRatio||1,1.5));ctx.clearRect(0,0,w,h);const cx=w*.5,cy=Math.min(450,innerHeight*.45);for(let i=0;i<points.length;i++){const p=points[i],x=p.x+Math.sin(t*.00015+p.p)*12,y=p.y+Math.cos(t*.00012+p.p)*10;ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fillStyle='rgba(132,235,235,.34)';ctx.fill()}for(let k=0;k<17;k++){ctx.beginPath();const phase=k*.18+t*.00009;for(let j=0;j<=90;j++){const a=j/90*Math.PI*2,x=cx+Math.cos(a+phase)*(140+k*9),y=cy+Math.sin(a+phase)*((40+k*3)*Math.cos(phase*.4));if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.strokeStyle=`rgba(93,196,212,${.025+k*.003})`;ctx.lineWidth=.7;ctx.stroke()}raf=requestAnimationFrame(draw)}
function motion(on){active=on&&!reduced;cancelAnimationFrame(raf);if(active)raf=requestAnimationFrame(draw)}
const originNames=new Intl.DisplayNames(['en'],{type:'region'});
const origins=$('tl27-coo');
for(const iso of [...forcedLaborCountryCodes(),'LI']){
 for(const field of [origins,$('v09Country'),$('researchCountry'),$('tl26-coo')]){
  if(field&&!Array.from(field.options).some(option=>option.value===iso))field.add(new Option(originNames.of(iso),iso));
 }
}
const localDay=new Date();
$('quick-date').value=new Date(localDay-localDay.getTimezoneOffset()*60000).toISOString().slice(0,10);
function go(tab,hts,coo,shipment){document.body.classList.remove('tl27-on');root.hidden=true;motion(false);history.replaceState(null,'','#workspace');const nav=document.querySelector('.shell nav button[data-tab="'+tab+'"]');if(nav)nav.click();if(shipment){
  for(const id of ['researchDate','v09Date','tl26-date'])if($(id))$(id).value=shipment.date;
  for(const id of ['v09Value','tl26-value'])if($(id))$(id).value=shipment.value;
  if(shipment.mode&&$('v09Mode'))$('v09Mode').value=shipment.mode;
 }if(hts){const vals=['researchHts','v09Hts','tl26-hts'];vals.forEach(id=>{if($(id))$(id).value=hts});if($('researchCountry'))$('researchCountry').value=coo;if($('v09Country'))$('v09Country').value=coo;if($('tl26-coo'))$('tl26-coo').value=coo;}if(tab==='simulator'&&hts){$('v09Hts')?.dispatchEvent(new Event('input',{bubbles:true}));if(shipment?.value)$('v09Run')?.click();}window.scrollTo({top:0,behavior:'instant'});window.tl281AnimateIn?.(document.querySelector('.shell'),'right');}
root.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(['sources','research','intelligence'].includes(b.dataset.go)?b.dataset.go:'simulator')));
(async()=>{
 const target=$('tl27-feed-status');
 try{
  const {latest,attempt,success,offline}=await window.TariffLabHTS.checkStatus();
  const date=new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'});
  const when=t=>date.format(new Date(t));
  const parts=['Base HTS: '+latest.label+' (published '+when(latest.published)+').'];
  parts.push(success?'Last successful check: '+when(success.at)+' UTC.':'Last successful check: unavailable.');
  if(offline)parts.push('Using the bundled copy; live feed unavailable.');
  if(attempt?.outcome==='failure')parts.push('Latest automated check failed ('+when(attempt.at)+' UTC); last validated data retained.');
  else if(!attempt||!success||success.revision!==latest.id||Date.now()-Date.parse(success.at)>48*60*60*1000)
   parts.push('Currentness not recently verified.');
  parts.push('Base HTS only; Chapter 99 rules are reviewed separately.');
  target.textContent=parts.join(' ');
 }catch{target.textContent='Base HTS update status unavailable. Check the official schedule.'}
})();
$('tl27-search').addEventListener('submit',async e=>{e.preventDefault();const h=$('tl27-hts').value.replace(/\D/g,'');if(![8,10].includes(h.length)){$('tl27-hts').setCustomValidity('Enter an 8- or 10-digit HTS code');$('tl27-hts').reportValidity();return}$('tl27-hts').setCustomValidity('');await quickSearch(h,$('tl27-coo').value)});
let quickPack=null;
let latestSearch=0;
// Agreement symbols in the HTS Column 1 Special subcolumn.
const agreementSPIs={
 AU:['AU','Australia FTA'],BH:['BH','Bahrain FTA'],CL:['CL','Chile FTA'],
 CO:['CO','Colombia TPA'],IL:['IL','Israel FTA'],JO:['JO','Jordan FTA'],
 JP:['JP','U.S.–Japan Trade Agreement'],KR:['KR','KORUS FTA'],MA:['MA','Morocco FTA'],
 OM:['OM','Oman FTA'],PA:['PA','Panama TPA'],PE:['PE','Peru TPA'],SG:['SG','Singapore FTA']
};
const dutyPercent=text=>/^free$/i.test(text)?0:/^\d+(?:\.\d+)?%$/.test(text)?parseFloat(text):null;
function agreementRates(special,origin){
 const country=agreementSPIs[origin];
 const codes=['CA','MX'].includes(origin)?['S','S+']:['CR','DO','SV','GT','HN','NI'].includes(origin)?['P','P+']:country?[country[0]]:[];
 const name=country?.[1]|| (codes[0]==='S'?'USMCA':'CAFTA-DR');
 const groups=[...String(special||'').matchAll(/([^()]+)\(([A-Z+*,\s]+)\)/g)];
 return codes.flatMap(spi=>{
  const rates=groups.filter(group=>group[2].split(',').some(code=>code.trim()===spi)).map(group=>group[1].trim());
  return rates.length===1?[{spi,name,text:rates[0],rate:dutyPercent(rates[0])}]:[];
 });
}
async function cataloguePreview(hts,classification,date){
 const chapter=hts.slice(0,2);
 if(!/^0[1-9]$|^[1-9][0-9]$/.test(chapter)||['77','99'].includes(chapter))return '<p>No bundled classification chapter for this code.</p>';
 try{
  const snap=await TariffLabHTS.lookup(hts,date);
  classification.release=snap.release;
  classification.offline=snap.offline;
  const rows=snap.rows.filter(row=>row.hts.startsWith(hts));
  if(!rows.length)return '<p>No classification found in the bundled schedule.</p>';
  if(rows.length===1){
   classification.general=rows[0].general||'See schedule';
   classification.rate=dutyPercent(classification.general);
   classification.special=rows[0].special;
  }
  if(rows.length>1){
   classification.otherMatches=`<details class="catalogue-lines" open><summary>Matching classifications (${rows.length})</summary><ul>${rows.map(row=>`<li><strong>${safe(row.hts)}</strong> · ${safe(row.description)} · General rate ${safe(row.general||'See schedule')}</li>`).join('')}</ul></details>`;
   return '<p class="tl272-notice">More than one classification matches. Use a full 10-digit code for the exact published rate.</p>';
  }
  const [first,...others]=rows;
  classification.found=true;
  const items=others.map(row=>`<li><strong>${safe(row.hts)}</strong> · ${safe(row.description)} · General rate ${safe(row.general||'See schedule')}</li>`).join('');
  classification.otherMatches=items?`<details class="catalogue-lines"><summary>Other matching classifications (${others.length})</summary><ul>${items}</ul></details>`:'';
  return `<div class="tl272-classification">
   <div class="tl272-classification-main"><p class="tl272-coo">HTS ${safe(first.hts)} · ${safe(first.description)}</p><div class="tl272-selected-rates" aria-live="polite"></div></div>
   <div class="tl272-base-rate" aria-live="polite"><span>General duty rate</span><strong>${safe(first.general||'See schedule')}</strong></div>
  </div>`;
 }catch(error){return '<p>'+safe(error.message)+'. No base rate was applied.</p>';}
}
const money=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
function safe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function quickSearch(hts,coo){
 const searchId=++latestSearch;
 const panel=$('tl272-results');panel.hidden=false;panel.innerHTML='<p class="tl272-loading">Checking the bundled Section 301 research index…</p>';
 const shipment={date:$('quick-date').value,value:$('quick-value').value,mode:$('quick-mode').value};
 const {date,value}=shipment;
 try{
  const classification={rate:null,otherMatches:'',found:false};
  const catalogue=await cataloguePreview(hts,classification,date);
  if(searchId!==latestSearch)return;
  if(!quickPack){const response=await fetch('data/indexes/section301_exact_2024.json',{cache:'no-cache'});if(!response.ok)throw Error('Source index could not be loaded ('+response.status+')');quickPack=await response.json();}
  if(!window.TariffLabV25)throw Error('Research engine is unavailable');
  const result=window.TariffLabV25.evaluate({hts,coo,date,value},quickPack);
  if(searchId!==latestSearch)return;
  const matches=result.candidates||[];
  panel.innerHTML=`<div class="tl272-head"><div><h3>Quick search results</h3><p class="tl272-coo">${safe(coo)} · Entry date ${safe(date)} · ${classification.release?`<a href="${safe(classification.release.source)}" target="_blank" rel="noopener">HTS ${safe(classification.release.label)}</a> (published ${safe(classification.release.published)})`:'Base HTS snapshot unavailable'}</p></div><button type="button" class="tl272-close" aria-label="Close quick results">✕</button></div>
  ${classification.offline?'<p class="tl272-notice">Live sync feed unavailable; showing the bundled snapshot.</p>':''}
  <p class="tl272-coo">Snapshot selected by publication date. Verify legal effective dates and additional duties separately.</p>
  <div class="tl272-primary-result">
   ${catalogue}
   ${classification.found?'':'<div class="tl272-selected-rates" aria-live="polite"></div>'}
   <div id="quick-spi"></div>
   <section id="quick-sectors"></section>
   <form class="tl272-ch99-lookup" action="https://hts.usitc.gov/search" method="get" target="_blank" rel="noopener noreferrer">
    <label>Look up any Chapter 99 heading in the official HTS
     <input name="query" inputmode="decimal" pattern="99(?:[0-9]{6}|[0-9]{2}[.][0-9]{2}[.][0-9]{2})" maxlength="10" placeholder="9903.91.06" required>
    </label>
    <button class="tl27-secondary" type="submit">Open USITC lookup ↗</button>
    <small>Opens the current official schedule. Verify the heading for your entry date.</small>
   </form>
  </div>
  ${classification.otherMatches}
  <details class="tl272-evidence"><summary>Section 301 evidence</summary>
  <p class="tl272-notice">The additional-duty screen checks only ${quickPack.records.length} imported records from a 2024 USTR modification notice. It does not check the complete HTS schedule, all Section 301 lists, current exclusions or legal stacking. A missing match does not mean no tariff.</p>
  ${matches.length?matches.map(m=>`<article class="tl272-match"><div><span class="tl272-tag">Source candidate · not confirmed payable</span><h4>Chapter 99: ${safe(m.chapter99)}</h4><p>Published notice rate: <strong>${safe(Number(m.rate).toFixed(2))}%</strong> · ${safe(m.precision)}-digit match</p><p>Effective from ${safe(m.effectiveFrom)}${m.effectiveThrough?' through '+safe(m.effectiveThrough):''}</p>
  ${value!==''?`<p>Illustrative layer amount: <output data-amount="${safe(m.illustrativeAmount)}">${money(m.illustrativeAmount)}</output></p>`:''}<p class="tl272-note">Current applicability, exclusions, and stacking require review.</p></div>${m.sourceUrl?`<a href="${safe(m.sourceUrl)}" target="_blank" rel="noopener noreferrer">Official source ↗</a>`:''}</article>`).join(''):'<div class="tl272-empty"><strong>No match in the 2024 Section 301 index.</strong><p>This is not an exemption or a zero-duty determination. Additional tariff research is required.</p></div>'}
  </details><details id="quick-measures"><summary>Other additional-duty measures to research</summary><div></div></details><p class="tl272-notice">The full simulator does not carry over Quick Search’s Chapter 99 selections. Review the additional tariffs here before switching views.</p><div class="tl272-actions"><button class="tl27-primary" type="button" id="tl272-full">Open full duty simulator ↗</button><button class="tl27-secondary" type="button" id="tl272-research">HTS research workspace ↗</button></div>`;
  const measures=panel.querySelector('#quick-measures');
  measures.addEventListener('toggle',async()=>{
   if(!measures.open||measures.dataset.loaded)return;
   const list=measures.querySelector('div');
   try{
    const response=await fetch('data/official_measure_register_2026.json');
    if(!response.ok)throw Error();
    const register=await response.json();
    const relevant = register.measures.filter(item => !item.origins || item.origins.includes(coo));
    list.innerHTML = '<p>Source register through '+safe(register.snapshotDate)+'. These entries require separate applicability review.</p>'+
     relevant.map(item => `<article><p><strong>${safe(item.statusLabel)}</strong> ·
      <a href="${safe(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">${safe(item.title)} ↗</a></p>
      <p>${safe(item.description)}</p></article>`).join('');
    measures.dataset.loaded='true';
   }catch{list.textContent='Source register unavailable. Reopen to retry.';}
  });
  const sectorPanel=panel.querySelector('#quick-sectors');
  const rateCards=panel.querySelector('.tl272-selected-rates');
  const renderTreatments=preference=>{
   sectorPanel.replaceChildren();
   rateCards.replaceChildren();
   window.renderQuickSectors(sectorPanel,{hts,coo,date,value},matches,classification.rate,rateCards,preference);
  };
  const preferences=agreementRates(classification.special,coo);
  if(preferences.length){
   const selector=panel.querySelector('#quick-spi');
   selector.innerHTML=`<label for="quick-spi-selection">Trade agreement (SPI)</label>
    <select id="quick-spi-selection"><option value="">General duty · ${safe(classification.general)}</option>
    ${preferences.map(p=>`<option value="${safe(p.spi)}">${safe(p.name)} (${safe(p.spi)}) · ${safe(p.text)}</option>`).join('')}</select>
    <p>Select a preference only if the shipment meets the agreement’s eligibility and claim requirements. Changing the SPI refreshes the tariff treatment selections.</p>`;
   const field=selector.querySelector('select');
   const rate=panel.querySelector('.tl272-base-rate');
   field.addEventListener('change',()=>{
    const preference=preferences.find(p=>p.spi===field.value);
    rate.querySelector('span').textContent=preference?`${preference.name} (${preference.spi}) duty rate`:'General duty rate';
    rate.querySelector('strong').textContent=preference?.text||classification.general;
    renderTreatments(preference);
   });
  }
  renderTreatments();
  panel.querySelector('.tl272-close').addEventListener('click',()=>{panel.hidden=true});
  panel.querySelector('#tl272-full').addEventListener('click',()=>go('simulator',hts,coo,shipment));
  panel.querySelector('#tl272-research').addEventListener('click',()=>go('research',hts,coo,shipment));
 }catch(err){if(searchId!==latestSearch)return;panel.innerHTML='<p class="tl272-error">Quick research is unavailable: '+safe(err.message)+'. You can still use the full workspace.</p><button class="tl27-secondary" type="button" id="tl272-fallback">Open simulator ↗</button>';panel.querySelector('#tl272-fallback').addEventListener('click',()=>go('simulator',hts,coo,shipment));}
 panel.scrollIntoView({behavior:reduced?'instant':'smooth',block:'nearest'});
}
$('tl27-hts').addEventListener('input',()=> $('tl27-hts').setCustomValidity(''));
$('tl27-explore').addEventListener('click',()=>{
 $('tl27-search-heading').focus({preventScroll:true});
 $('tl27-discover').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
});
const homeBtn=document.createElement('button');homeBtn.type='button';homeBtn.textContent='⌂ Home';homeBtn.id='tl27-back';homeBtn.setAttribute('aria-label','Return to TariffLab homepage');homeBtn.style.cssText='position:fixed;bottom:18px;right:18px;z-index:2147483640;border:1px solid #61c9c0;border-radius:999px;padding:12px 17px;background:#0e2938;color:#d7fff7;box-shadow:0 8px 25px #0008;cursor:pointer';document.body.appendChild(homeBtn);
function showHome(){document.body.classList.add('tl27-on');root.hidden=false;document.querySelector('#tl26-launch')?.remove();history.replaceState(null,'','#home');resize();motion(true);window.tl281AnimateIn?.(root,'left');window.scrollTo({top:0,behavior:'instant'})}
homeBtn.addEventListener('click',showHome);const legacyLogo=document.querySelector('.shell .logo');if(legacyLogo){legacyLogo.style.cursor='pointer';legacyLogo.setAttribute('title','Return to TariffLab homepage');legacyLogo.setAttribute('role','button');legacyLogo.setAttribute('tabindex','0');legacyLogo.addEventListener('click',showHome);legacyLogo.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showHome()}})}const style=document.createElement('style');style.textContent='body.tl27-on #tl27-back{display:none}';document.head.appendChild(style);
addEventListener('resize',()=>{if(document.body.classList.contains('tl27-on'))resize()},{passive:true});
if(location.hash==='#workspace'||location.hash==='#simulator'){root.hidden=true;document.body.classList.remove('tl27-on')}else showHome();
})();