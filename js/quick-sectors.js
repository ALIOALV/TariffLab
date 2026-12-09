/* Selected source mappings. Each selection models one treatment for the shipment. */
(()=>{
 const autoSource='https://www.govinfo.gov/content/pkg/FR-2025-06-30/pdf/2025-12060.pdf';
 const metalSource='https://www.whitehouse.gov/wp-content/uploads/2026/04/ANNEXES-I-A-I-B-II-III-IV.pdf';
 const aircraftSource='https://www.whitehouse.gov/wp-content/uploads/2026/08/Annex-IV.pdf';
 const auto={name:'Auto parts',codes:['85076000'],from:'2025-05-03',source:autoSource,
  conditions:'Check passenger vehicle or light truck use. Confirm the origin and applicable U.S. note 33 provision.',
  choices:[['9903.94.05 · Covered vehicle part',25],['9903.94.06 · Item is not a passenger vehicle or light truck part',0]]};
 const metal=(name,codes)=>({name,codes,from:'2026-04-06',source:metalSource,
  conditions:'Selected Annex I-A articles. Verify metal origin, special treatments and amendments for the entry date before using the general full-value scenario.',
  choices:[['None · Model without the Section 232 metal duty',0],['9903.82.02 · General full-value treatment',50]]});
 const aircraft={name:'Unmanned aircraft',codes:['88062100','88062200','88062300','88069100','88069200','88069300'],from:'2026-09-03',source:aircraftSource,
  conditions:'Verify thermal imaging, origin and any approved onshoring treatment under U.S. note 43.',
  choices:[['9903.08.21 · With thermal imaging, general treatment',100],['9903.08.22 · Without thermal imaging, general treatment',25]]};
 const docking={...aircraft,name:'Unmanned aircraft · docking equipment',codes:['8537109170','8504409580'],
  conditions:'Confirm whether the article is for use in or with a covered unmanned aircraft or docking station under note 43(c)(1).',
  choices:[['9903.08.20 · Outside the specified UAS use',0],['9903.08.21 · Covered docking equipment, general treatment',100]]};
 const sectors=[auto,aircraft,docking,metal('Steel',['72165000']),metal('Aluminum',['7601','7604','7605','7606','7607','7608','7609'])];
 function treatments(rule,coo,date,base){
  const choices=rule.choices.slice();
  if(rule===auto){
   if(coo==='CN')return choices;
   if(date<'2026-10-09')return [];
   const pair=euMembers.includes(coo)?[52,53]:({JP:[42,43],KR:[62,63],TW:[66,67]})[coo];
   if(pair){
    const options=[choices[1]];
    if(base!==null)options.unshift(['9903.94.'+pair[base<15?1:0]+' · Covered part, selected column 1 rate',Math.max(0,15-base)]);
    return options;
   }
   if(coo==='GB'){
    const options=[...choices];
    if(base!==null&&base<=10)options.push(['9903.94.32 · UK part meeting note 33(j), 10% combined',10-base]);
    return options;
   }
   if(['CA','MX'].includes(coo))choices.push(['9903.94.06 · Qualifying USMCA part under note 33(h), excluding kits and parts compilations',0]);
  }
  if(rule===aircraft||rule===docking){
   if(coo==='GB')choices.push(['9903.08.23 · UK product meeting note 43(d) critical-component and technology origin requirements',10]);
   if(base!==null&&(euMembers.includes(coo)||['JP','KR','CH','LI','TW'].includes(coo)))
    choices.push(['9903.08.24 · Qualifying critical components and technology under note 43(d)',Math.max(0,15-base)]);
   choices.push(['9903.08.25 · Import for a company with a qualifying DHS or War Department approved plan',0],
    ['9903.08.26 · Import subject to a qualifying Commerce-approved plan',0]);
  }
  if(coo==='GB'&&(rule.name==='Steel'||rule.name==='Aluminum')){
   const condition=rule.name==='Steel'?'At least 95% of steel melted and poured in the UK':'At least 95% of aluminum smelted or most recently cast in the UK';
   choices.push(['9903.82.04 · UK treatment · '+condition,25]);
  }
  return choices;
 }
 window.renderQuickSectors=function(container,{hts,coo,date,value},candidates,generalRate,selectedRates,preference){
  const baseRate=preference?preference.rate:generalRate;
  const matches=sectors.filter(rule=>date>=rule.from&&rule.codes.some(code=>hts.startsWith(code)));
  const koreanControl=hts==='8537109170'&&coo==='KR'&&date>='2026-10-09';
  if(koreanControl)matches.unshift(auto);
  const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const amount=rate=>value===''?'': ' · '+currency.format(Number(value)*rate/100);
  const line=(parent,tag,text)=>{
   const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  };
  const forced=forcedLaborRule(coo,date,generalRate);
  if(forced)matches.push(forced);
  line(container,'h4','Chapter 99 · Additional tariff treatments');
  line(container,'p','Partial coverage. Check official notes for other duties, exclusions and stacking before filing.');
  for(const candidate of [...candidates].reverse()){
   const code=candidate.chapter99;
   const note31g=code==='9903.91.06';
   matches.unshift({name:code+' · Section 301',from:candidate.effectiveFrom,note31g,
    conditions:note31g?
     'U.S. note 31(g) covers listed HTS subheadings of China origin from January 1, 2026. If the HTS, origin or date is different, correct the search. Do not omit the heading from a filing unless an authoritative rule changes the reporting treatment for this product and date.':
     (candidate.sourceSection||'USTR modification')+'. Check current amendments and exclusions. A matching HTS and origin do not confirm payable duty.',
    source:'https://hts.usitc.gov/search?query='+encodeURIComponent(code),isCandidate:true,
    choices:[[code+' · Model the referenced charge',candidate.rate],[note31g?'Compare without charge · what-if only':'Leave out of this estimate · verified separately',0]]});
  }
  if(!matches.length){line(container,'p','No match in the loaded mappings. This is not a zero-duty determination.');return;}
  const selected=[];
  const showCharges=[];
  let note31gField;
  let unresolvedRule=false;
  let sectorField,forcedField;
  const summary=document.createElement('p');
  summary.className='tl272-subtotal';
  summary.setAttribute('aria-live','polite');
  function update(){
   showCharges.forEach(render=>render());
   if(koreanControl&&selected.some(field=>field.value==='')){
    summary.textContent='Select auto-parts and UAS treatments after checking the product use.';return;
   }
   if(koreanControl&&selected.slice(0,2).every(field=>Number(field.value)>0)){
    summary.textContent='Both Section 232 uses were selected. Review their interaction before calculating a subtotal.';return;
   }
   if(unresolvedRule||selected.some(field=>field.value==='')){
    summary.textContent='Resolve all listed treatments before showing a modeled subtotal.';return;
   }
   if(forcedField&&sectorField&&Number(sectorField.value)>0){
    summary.textContent='Review Section 232 and Note 52 stacking before calculating a subtotal.';return;
   }
   if(preference&&['JP','KR'].includes(coo)&&forcedField?.selectedIndex===1&&forced.regular!==null&&baseRate!==generalRate){
    summary.textContent='Review the Section 301 duty basis for this preference before calculating a combined rate.';return;
   }
   const rates=[baseRate,...selected.map(field=>Number(field.value))];
   if(preference&&baseRate===null){summary.textContent='This special rate requires a separate calculation using the HTS rate terms.';return;}
   if(coo==='RU'||baseRate==null||candidates.length>1){summary.textContent='Combined rate requires further review.';return;}
   const total=rates.reduce((sum,rate)=>sum+rate,0);
   const whatIf=note31gField?.value==='0';
   summary.textContent=(whatIf?'What-if subtotal':'Modeled subtotal')+' · '+Number(total.toFixed(3))+'%'+amount(total)+' · includes the displayed base duty and selected layers. Fees and unmodeled duties excluded. Not a filing total.'+
    (whatIf?' This estimate excludes 9903.91.06; no exemption or alternative filing heading is verified.':'');
  }
  for(const rule of matches){
   const card=line(container,'article','');card.className='tl272-treatment';
   const choices=treatments(rule,coo,date,baseRate);
   if(!choices.length){
    unresolvedRule=true;
    line(card,'h5',rule.name);
    line(card,'p','Historical country treatment requires review.');
   }
   if(choices.length){
    line(card,'label',rule.name).append(document.createElement('select'));
    const options=line(card,'small','');
    options.className='tl272-option-codes';
    options.textContent=rule.isCandidate?'Source match · '+choices[0][1]+'% reference rate':
     (rule===auto?'Options include 9903.94.06 (reporting only, no added duty).':
      rule===forced&&choices[0]?.[1]>0?'Regular treatment: '+choices[0][0].split(' · ')[0]+' · '+choices[0][1]+'% modeled.':'');
   }
   const details=line(card,'details','');
   line(details,'summary','Coverage and conditions');
   line(details,'p','Effective from '+rule.from+' · '+rule.conditions);
   const source=line(details,'a','Official coverage ↗');source.href=rule.source;source.target='_blank';source.rel='noopener';
   if(koreanControl&&rule===auto)line(details,'p','Potential auto-parts treatment. Confirm this classification and use under note 33(g) and (t). The modeled rate uses the selected column 1 duty rate.');
   if(!choices.length)continue;
   if(rule===auto&&coo!=='CN'){
    const ref=line(details,'a','Country provisions · HTS Revision 21 ↗');
    ref.href='https://www.usitc.gov/2026_hts_revision_21';ref.target='_blank';ref.rel='noopener';
   }
   const field=card.querySelector('select');
   field.add(new Option(rule.note31g?'Not sure yet · check Note 31(g)':'Select shipment facts',''));
   if(rule.note31g){
    note31gField=field;
    const guidance=line(card,'p','The what-if option changes the estimate only. It does not confirm that this heading may be omitted from an entry.');
    guidance.id='quick-note31g-guidance';
    field.setAttribute('aria-describedby',guidance.id);
   }
   for(const [title,rate] of choices)field.add(new Option(title+(rule.isCandidate&&rate===0?'':' · '+rate+'%'+amount(rate)),String(rate)));
   const charge=line(selectedRates,'div','');
   charge.className='tl272-selected-rate';
   line(charge,'span',rule.name);
   const rateLabel=line(charge,'strong','');
   const treatmentLabel=line(charge,'span','');
   treatmentLabel.className='tl272-selected-treatment';
   showCharges.push(()=>{
    const choice=choices[field.selectedIndex-1];
    rateLabel.textContent=!choice?'Choose a treatment':rule.isCandidate&&!choice[1]?(rule.note31g?'What-if only':'Not modeled'):
     choice[0].startsWith('9903.94.06')?'Reporting only':choice[1]+'%';
    treatmentLabel.textContent=choice?choice[0]+amount(choice[1]):'';
   });
   selected.push(field);
   if(rule===forced){
    forcedField=field;
    if(rule.regular!==null)field.selectedIndex=1;
    if(preference?.rate===0&&['S','S+'].includes(preference.spi)){
     const provision=coo==='MX'?'9903.05.94':'9903.05.93';
     const exemption=choices.findIndex(([title])=>title.startsWith(provision));
     if(exemption>=0)field.selectedIndex=exemption+1;
    }
   }else if(rule===auto||rule.name==='Steel'||rule.name==='Aluminum')sectorField=field;
   field.addEventListener('change',update);
  }
  container.append(summary);
  update();
 };
})();
