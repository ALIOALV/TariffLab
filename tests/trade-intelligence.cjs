const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 try{
  for(const width of [1280,390]){
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
   const base=process.env.TARIFFLAB_URL||'http://127.0.0.1:8191/';
   await page.goto(base);
   // Open from homepage, then switch to another workspace tab and back.
   await page.getByRole('button',{name:'Latest tariff updates'}).click();
   await page.locator('#ti-official .ti-card').first().waitFor();
   assert.match(await page.locator('#ti-official').innerText(),/2027 HTS changes scheduled for January 1/);
   assert.match(await page.locator('#ti-official').innerText(),/2026 HTS Revision 24/);
   assert.equal(await page.locator('#research').isVisible(),false);
   assert.equal(await page.locator('#simulator').isVisible(),false);
   assert.ok(await page.locator('#ti-official-heading').evaluate(e=>e.getBoundingClientRect().top)<await page.locator('#ti-watch-heading').evaluate(e=>e.getBoundingClientRect().top));
   await page.locator('#ti-query').fill('batteries');
   assert.match(await page.locator('#ti-watch').innerText(),/Section 232 national security investigation of imports of batteries/i);
   assert.doesNotMatch(await page.locator('#ti-official').innerText(),/Section 232 national security investigation of imports of batteries/i);
   await page.locator('#ti-reset').click();
   await page.locator('#ti-program').selectOption('Trade agreement');
   assert.match(await page.locator('#ti-watch').innerText(),/Colombia/);
   assert.match(await page.locator('#ti-watch').innerText(),/Reuters reporting/);
   assert.equal(await page.locator('#ti-watch a[href*="reuters.com"]').count(),1);
   await page.locator('#ti-reset').click();
   assert.equal(await page.locator('#ti-official .ti-card').count(),6);
   await page.locator('#ti-official-more').click();
   assert.ok(await page.locator('#ti-official .ti-card').count()>6);
   await page.locator('#ti-reset').click();
   assert.equal(await page.locator('#ti-official .ti-card').count(),6);
   assert.ok(await page.locator('#intelligence').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   if(process.env.TARIFFLAB_SCREENSHOTS){
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:process.env.TARIFFLAB_SCREENSHOTS+'/trade-intelligence-'+width+'.png',fullPage:true});
   }
   await page.locator('button[data-tab="research"]').click();
   assert.equal(await page.locator('#intelligence').isVisible(),false);
   assert.equal(await page.locator('#research').isVisible(),true);
   await page.locator('button[data-tab="intelligence"]').click();
   assert.equal(await page.locator('#intelligence').isVisible(),true);
   // Reject malformed or malicious feed, never turn untrusted HTML into a link.
   await page.route('**/data/trade-intelligence/feed.json',route=>route.fulfill({status:503,body:'unavailable'}));
   await page.locator('#ti-refresh').click();
   await page.waitForFunction(()=>document.getElementById('ti-freshness').textContent.includes('live refresh unavailable'));
   assert.ok(await page.locator('#ti-official .ti-card').count()>0,'retain checked copy');
   await page.goto(base);
   await page.getByRole('button',{name:'Latest tariff updates'}).click();
   await page.waitForFunction(()=>document.getElementById('ti-freshness').textContent.includes('unavailable'));
   assert.equal(await page.locator('#ti-official .ti-card').count(),0);
   await page.unroute('**/data/trade-intelligence/feed.json');
   const invalid=require('../data/trade-intelligence/feed.json');
   invalid.items[0].url='javascript:alert(1)';
   await page.route('**/data/trade-intelligence/feed.json',route=>route.fulfill({json:invalid}));
   await page.goto(base);
   await page.getByRole('button',{name:'Latest tariff updates'}).click();
   await page.waitForFunction(()=>document.getElementById('ti-freshness').textContent.includes('unavailable'));
   assert.equal(await page.locator('#ti-official .ti-card').count(),0);
   await page.close();
   console.log('PASS trade intelligence',width);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
