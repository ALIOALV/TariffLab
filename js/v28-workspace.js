(()=>{'use strict';
const shell=document.querySelector('.shell'),nav=shell?.querySelector(':scope > nav');if(!nav)return;
const buttons=[...nav.querySelectorAll(':scope > button[data-tab]')];
const advanced=document.createElement('details');advanced.id='tl28-advanced';advanced.innerHTML='<summary>More tools ▾</summary><div class="tl28-menu"></div>';
const menu=advanced.querySelector('.tl28-menu');
document.addEventListener('pointerdown',event=>{
 if(!advanced.contains(event.target))advanced.open=false;
});
advanced.addEventListener('keydown',event=>{
 if(event.key==='Escape'){advanced.open=false;advanced.querySelector('summary').focus();}
});
const primary=['research','calc','sources'];
const names={simulator:'Duty stacking',research:'HTS research',calc:'Costs & fees',sources:'Sources',compliance:'Origin & PGA',pgaMatrix:'PGA matrix',batch:'Batch analysis',datasets:'HTS datasets'};
for(const b of buttons){const id=b.dataset.tab;b.textContent=names[id]||b.textContent;if(id==='simulator'){b.hidden=true;b.style.display='none';}else if(!primary.includes(id))menu.append(b)}
for(const id of primary){const b=buttons.find(b=>b.dataset.tab===id);if(b)nav.append(b)}
nav.append(advanced);
const home=document.createElement('button');home.id='tl28-home';home.type='button';home.innerHTML='<span aria-hidden="true"></span>';home.title='Quick Search';home.setAttribute('aria-label','Quick Search');nav.insertBefore(home,nav.firstChild);
home.addEventListener('click',()=>{
 document.querySelector('#tl27-back')?.click();
 const field=document.querySelector('#tl27-hts');
 field?.scrollIntoView({block:'center'});field?.focus({preventScroll:true});
});
const context=document.createElement('div');context.id='tl28-context';context.setAttribute('aria-live','polite');nav.after(context);
function update(id){
 const page=document.getElementById(id);
 context.replaceChildren();
 advanced.open=false;
 if(!page)return;
 if(id==='research'||id==='simulator'){
  const modes=document.createElement('nav');
  modes.setAttribute('aria-label','HTS research views');
  for(const [key,label] of [['research','Classification'],['simulator','Duty layers & evidence']]){
   const switcher=document.createElement('button');
   switcher.type='button';
   switcher.textContent=label;
   switcher.setAttribute('aria-pressed',String(key===id));
   switcher.onclick=()=>{
    const from=id==='research'?'research':'v09',to=key==='research'?'research':'v09';
    for(const suffix of ['Hts','Country','Date']){
     const source=document.getElementById(from+suffix),target=document.getElementById(to+suffix);
     if(source&&target)target.value=source.value;
    }
    buttons.find(b=>b.dataset.tab===key)?.click();
   };
   modes.append(switcher);
  }
  context.append(modes);
  buttons.find(b=>b.dataset.tab==='research')?.classList.add('active');
 }
 const headings=[...page.querySelectorAll('h2')].filter(h=>!h.closest('[hidden],.hidden'));
 if(headings.length<2)return;
 const jumps=document.createElement('nav');
 jumps.setAttribute('aria-label','Sections on this page');
 for(const heading of headings){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=heading.firstChild.textContent.trim().replace(/^\d+\s*\/\s*/, '');
  button.addEventListener('click',()=>{
   heading.tabIndex=-1;
   heading.focus({preventScroll:true});
   heading.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  jumps.append(button);
 }
 context.append(jumps);
}
buttons.forEach(b=>b.addEventListener('click',()=>{update(b.dataset.tab);if(b.parentElement===menu)advanced.open=false;window.scrollTo({top:0,behavior:'instant'});}));
update(document.querySelector('.shell nav button.active')?.dataset.tab||'research');
const canAnimate=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof Element.prototype.animate==='function';
window.tl281AnimateOut=(el,direction,done)=>{if(!el||!canAnimate()){done();return;}const x=direction==='left'?'-14vw':'14vw';const a=el.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX('+x+')'}],{duration:260,easing:'cubic-bezier(.4,0,1,1)'});a.onfinish=done;a.oncancel=done;};
window.tl281AnimateIn=(el,direction)=>{if(!el||!canAnimate())return;const x=direction==='left'?'-14vw':'14vw';el.animate([{opacity:0,transform:'translateX('+x+')'},{opacity:1,transform:'translateX(0)'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});};
})();