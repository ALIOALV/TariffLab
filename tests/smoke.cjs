// Start a static server from the repo root, then run: node tests/smoke.cjs
// Requires Playwright and Chromium (or set CHROMIUM_EXECUTABLE). No external services required.
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.TARIFFLAB_URL || 'http://127.0.0.1:8174/';
const executablePath = process.env.CHROMIUM_EXECUTABLE;
async function text(locator, pattern) {
  await locator.waitFor({state:'visible'});
  assert.match(await locator.innerText(), pattern);
}
async function layout(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),'page overflows viewport');
}
(async()=>{
 const browser = await chromium.launch({executablePath,args:['--no-sandbox']});
 try {
  for (const [name,options] of [['desktop',{viewport:{width:1440,height:900}}],['iPhone viewport',{...devices['iPhone 13']}],['narrow phone',{viewport:{width:320,height:680},isMobile:true,hasTouch:true}]]) {
   const page=await browser.newPage({...options,reducedMotion:'reduce',acceptDownloads:true});
   page.setDefaultTimeout(6500);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await layout(page);
   if(process.env.TARIFFLAB_SCREENSHOTS) await page.screenshot({path:'/tmp/tarifflab-'+name.split(' ')[0]+'-home.png'});
   await page.locator('#tl27-explore').click();
   await page.locator('#quick-date').fill('2026-10-14');
   await page.locator('#quick-value').fill('10000');
   await page.locator('#tl27-search button').click();
   await text(page.locator('.tl272-base-rate strong'),/3\.4%/);
   await text(page.locator('.tl272-subtotal'),/Select each treatment/);
   await page.locator('#quick-sectors select').first().selectOption({index:1});
   await text(page.locator('.tl272-selected-rates'),/25%/);
   await layout(page);
   await page.locator('#tl272-full').click();
   await text(page.locator('.tl28-duty-result'),/\$340\.00/);
   assert.equal(await page.locator('#v09Mode').inputValue(),'');
   assert.equal(await page.locator('#v09Value').inputValue(),'10000');
   await layout(page);
   if(process.env.TARIFFLAB_SCREENSHOTS) {await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:'/tmp/tarifflab-'+name.split(' ')[0]+'-results.png'});}
   await page.getByText('Research and export tools',{exact:true}).click();
   const download=page.waitForEvent('download');
   await page.locator('#v09Export').click();
   assert.match((await download).suggestedFilename(),/\.json$/);
   await page.locator('#v09Value').fill('0');
   assert.equal(await page.locator('.tl28-duty-result').count(),0,'editing clears old result');
   await page.locator('#v09Run').click();
   await text(page.locator('.tl28-duty-result'),/\$0\.00/);
   await page.locator('.shell > nav [data-tab=research]').click();
   await page.locator('#researchLookup').click();
   await text(page.locator('#research'),/3\.4%/);
   const more=page.locator('#tl28-advanced > summary');
   await more.click();
   assert(await page.locator('#tl28-advanced [data-tab=pgaMatrix]').isVisible(),'dropdown visible');
   await page.locator('#tl28-advanced [data-tab=pgaMatrix]').click();
   await page.locator('#v08Screen').click();
   await text(page.locator('#v08Results'),/screening|PGA|review/i);
   await layout(page);
   await page.locator('#tl28-home').click();
   assert(await page.locator('#tl272-results').isVisible(),'previous quick result survives workspace navigation');
   await page.locator('#tl27-hts').fill('85076000');
   await page.locator('#tl27-search button').click();
   await text(page.locator('.tl272-primary-result'),/More than one classification matches/);
   assert.equal(await page.locator('.tl272-base-rate').count(),0,'ambiguous lookup has no single rate');
   await page.locator('#tl27-hts').fill('8507600090');
   await page.locator('#tl27-coo').selectOption('MX');
   await page.locator('#quick-value').fill('0');
   await page.locator('#quick-mode').selectOption('AIR');
   await page.locator('#tl27-search button').click();
   await page.locator('#quick-spi-selection').selectOption('S');
   await text(page.locator('.tl272-base-rate strong'),/Free/i);
   await page.locator('#tl272-full').click();
   await text(page.locator('.tl28-duty-result'),/\$0\.00/);
   assert.equal(await page.locator('#v09Mode').inputValue(),'AIR');
   assert.equal(await page.locator('#v09Country').inputValue(),'MX');
   if(name==='desktop'){
    await page.locator('.shell > nav [data-tab=calc]').click();
    await page.locator('#calculate').click();
    await text(page.locator('#breakdown'),/\$340\.00/);
    await more.click();
    await page.locator('#tl28-advanced [data-tab=batch]').click();
    await page.locator('#batchFile').setInputFiles({
     name:'tarifflab-test.csv',mimeType:'text/csv',
     buffer:Buffer.from('hts,country,value,date,mode,entry,quantity\n8507600090,CN,10000,2026-10-14,OCEAN,formal,\n')
    });
    await text(page.locator('#batchRows'),/8507600090/);
    await page.locator('#runBatch').click();
    await text(page.locator('#batchRows'),/\$340\.00/);
    const batchDownload=page.waitForEvent('download');
    await page.locator('#exportBatch').click();
    assert.match((await batchDownload).suggestedFilename(),/\.csv$/);
    await page.locator('.shell > nav [data-tab=sources]').click();
    assert.match(await page.locator('#sources a').first().getAttribute('href'),/^https:\/\/www\.usitc\.gov/);
    await page.goto(base+'#simulator');
    await page.reload();
    await page.locator('#v09Run').click();
    await text(page.locator('.tl28-duty-result'),/\$340\.00/);
    assert.equal(await page.locator('#tl26-launch').count(),0,'deep link bypasses legacy intro');
    assert.match(await page.locator('#v23Status').textContent(),/[1-9]\d* textual leads/);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',name);
   await page.close();
  }
 } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
