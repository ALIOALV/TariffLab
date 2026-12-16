// Use synthetic inputs only. These assert screening behavior, not filing treatment.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 try {
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
   page.setDefaultTimeout(6500);
   const results=page.locator('#tl272-results'), section=results.locator('#quick-sectors');
   const auto=section.getByLabel('Auto parts');
   const subtotal=section.locator('.tl272-subtotal');
   const quick=async(code,coo='VN',date='2026-12-15')=>{
    if(await results.isVisible())await results.getByRole('button',{name:'Close quick results'}).click();
    await page.locator('#tl27-hts').fill(code);
    await page.locator('#tl27-coo').selectOption(coo);
    await page.locator('#quick-date').fill(date);
    await page.locator('#quick-value').fill('100');
    await page.locator('#tl27-search button').click();
    await results.getByRole('heading',{name:'Quick search results'}).waitFor();
   };
   await page.goto(process.env.TARIFFLAB_URL||'http://127.0.0.1:8190/');
   await quick('8537109170');
   assert.match(await section.innerText(),/9903\.08\.20/);
   assert.match(await section.innerText(),/9903\.05\.84/);
   assert.match(await auto.innerText(),/9903\.94\.05/);
   assert.match(await auto.innerText(),/9903\.94\.06/);
   assert.equal(await auto.inputValue(),'');
   await section.locator('select').filter({has:page.locator('option',{hasText:'9903.08.20'})}).selectOption('0');
   await auto.selectOption('0');
   assert.match(await results.innerText(),/Auto parts · 9903\.94\.xx[\s\n]+Reporting only[\s\n]+9903\.94\.06/);
   await auto.selectOption('review');
   assert.match(await subtotal.innerText(),/must be verified/);
   await auto.selectOption('');
   assert.match(await subtotal.innerText(),/Resolve all listed/);
   for(const code of ['8537109160','8471300100','8536410005']) {
    await quick(code);
    assert.match(await auto.innerText(),/9903\.94\.06/);
   }
   await quick('8536410020');
   assert.equal(await auto.count(),0);
   await quick('85364100');
   assert.equal(await auto.count(),0);
   assert.match(await section.innerText(),/Enter the full ten-digit code/);
   await quick('8537109170','KR');
   assert.equal(await auto.count(),1);
   await quick('8537109170','VN','2025-05-02');
   assert.equal(await auto.count(),0);
   await quick('8537109170','VN','2025-05-03');
   assert.match(await auto.innerText(),/9903\.94\.06/);
   await page.close();
  }
 }finally{await browser.close()}
 console.log('PASS Note 33: VN example, existing checks, review/zero/unanswered, 4/6/8/10-digit scope, narrow-scope negatives, date boundary, KR no duplicate');
})().catch(e=>{console.error(e);process.exitCode=1});
