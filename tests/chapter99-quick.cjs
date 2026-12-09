// Start a local HTTP server from repo root, then run node tests/chapter99-quick.cjs.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const result=page.locator('#tl272-results');
 const section=result.locator('#quick-sectors');
 const subtotal=section.locator('.tl272-subtotal');
 async function quick(code,origin,date){
  await result.getByRole('button',{name:'Close quick results'}).click().catch(()=>{});
  await page.locator('#tl27-hts').fill(code);
  await page.locator('#tl27-coo').selectOption(origin);
  await page.locator('#quick-date').fill(date);
  await page.locator('#quick-value').fill('100');
  await page.locator('#tl27-search button').click();
  await result.getByRole('heading',{name:'Quick search results'}).waitFor();
 }
 try{
  page.setDefaultTimeout(5000);
  await page.goto(process.env.TARIFFLAB_URL||'http://127.0.0.1:8192/');
  await quick('8507.60.0090','CN','2026-12-09');
  assert.match(await result.innerText(),/Revision 24/);
  const initial=await section.innerText();
  assert.match(initial,/9903\.91\.06.*Section 301/);
  assert.match(initial,/9903\.94\.06 \(reporting only, no added duty\)/);
  assert.match(initial,/9903\.05\.31/);
  const section301=section.getByLabel('9903.91.06 · Section 301');
  const auto=section.getByLabel('Auto parts');
  const forced=section.getByLabel('Section 301 · Forced labor action');
  assert.match(await subtotal.innerText(),/Resolve all listed/);
  await auto.selectOption('0');
  assert.match(await subtotal.innerText(),/Resolve all listed/);
  await section301.selectOption('25');
  assert.match(await subtotal.innerText(),/40\.9%.*\$40\.90/);
  assert.match(await result.locator('.tl272-selected-rates').innerText(),/Reporting only/);
  await forced.selectOption({label:'9903.05.86 · Product listed in note 52(b) · 0% · $0.00'});
  assert.match(await subtotal.innerText(),/28\.4%/);
  await forced.selectOption('12.5');
  assert.match(await section301.locator('option').first().innerText(),/Not sure yet/);
  await section301.selectOption({label:'Compare without charge · what-if only'});
  assert.match(await subtotal.innerText(),/What-if subtotal.*15\.9%.*no exemption or alternative filing heading is verified/);
  assert.match(await result.locator('.tl272-selected-rates').innerText(),/What-if only/);
  await section301.selectOption('25');
  await auto.selectOption('25');
  assert.match(await subtotal.innerText(),/Review Section 232/);
  assert.equal(await forced.isEnabled(),true);
  await auto.selectOption('');
  assert.match(await subtotal.innerText(),/Resolve all listed/);
  const lookup=result.locator('.tl272-ch99-lookup');
  assert.equal(await lookup.getAttribute('action'),'https://hts.usitc.gov/search');
  const input=lookup.locator('input');
  await input.fill('9903.91.06');assert.equal(await input.evaluate(el=>el.checkValidity()),true);
  await input.fill('1234.56.78');assert.equal(await input.evaluate(el=>el.checkValidity()),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await quick('8507600090','CN','2025-12-31');
  assert.doesNotMatch(await section.innerText(),/9903\.91\.06/);
  await quick('8507600090','CN','2026-01-01');
  assert.match(await section.innerText(),/9903\.91\.06/);
  assert.doesNotMatch(await subtotal.innerText(),/Modeled subtotal/); // No supported base snapshot.
  await quick('8507600090','VN','2026-12-09');
  assert.doesNotMatch(await section.innerText(),/9903\.91\.06/);
  assert.match(await result.innerText(),/does not carry over/);
  await result.locator('#tl272-full').click();
  await page.getByText('2026 Revision 24 · published 2026-12-07',{exact:true}).waitFor();
  assert.match(await page.locator('.tl28-duty-result').innerText(),/\$3\.40/);
  console.log('PASS mobile Chapter 99 visibility, selections, unresolved/zero/stacking, date/origin, official lookup and simulator handoff');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
