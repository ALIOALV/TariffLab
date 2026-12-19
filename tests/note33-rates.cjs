// Verify the reference list does not select a treatment or change the duty model.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
  await p.goto(process.env.TARIFFLAB_URL||'http://127.0.0.1:8192/');
  await p.locator('#tl27-hts').fill('8537109170');
  await p.locator('#tl27-coo').selectOption('VN');
  await p.locator('#quick-date').fill('2026-12-15');
  await p.locator('#tl27-search button').click();
  const section=p.locator('#quick-sectors');
  const treatment=section.getByLabel('Auto parts · 9903.94.xx');
  await treatment.waitFor();
  assert.match(await treatment.innerText(),/9903\.94\.05.*\+25% reference/);
  await section.getByText('All 9903.94 headings and rates · Reference only',{exact:true}).click();
  const ref=section.getByLabel('9903.94 reference rates');
  assert.equal(await ref.locator('optgroup > option').count(),32);
  assert.equal(await ref.locator('optgroup[label="Complete vehicles only"] > option').count(),11);
  const subtotal=section.locator('.tl272-subtotal');
  const before=await subtotal.innerText();
  for(const [value,rate] of [['03','+25% on non-U.S. content only'],['05','+25% additional'],['06','0% added'],['32','10% combined'],['43','15% combined']]){
   await ref.selectOption(value);
   assert.ok((await section.locator('p[aria-live=polite]').allTextContents()).some(s=>s.includes('9903.94.'+value)&&s.includes(rate)));
   assert.equal(await treatment.inputValue(),'');
   assert.equal(await subtotal.innerText(),before);
  }
  await treatment.selectOption('0');
  const after=await subtotal.innerText();
  await ref.selectOption('01');
  assert.equal(await treatment.inputValue(),'0');
  assert.equal(await subtotal.innerText(),after);
  assert.ok(await ref.evaluate(e=>e.getBoundingClientRect().right<=innerWidth+1));
  await p.close();
 }
 }finally{await browser.close()}
 console.log('PASS all 32 official references, rate bases, mobile/desktop and isolation from shipment selections');
})().catch(e=>{console.error(e);process.exitCode=1});
