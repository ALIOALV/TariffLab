const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 const address=process.env.TARIFFLAB_URL||'http://127.0.0.1:8190/';
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
   await page.goto(address);
   const note=page.locator('#tl27-feed-status');
   await note.getByText(/automated check failed/).waitFor();
   assert.match(await note.innerText(),/2027 Basic Edition.*Last successful check:.*Dec 13, 2026/);
   await page.locator('#quick-date').fill('2026-10-14');
   await page.locator('#tl27-search button').click();
   const results=page.locator('#tl272-results');
   await results.getByText(/HTS 2026 Revision 21/).waitFor();
   assert.match(await note.innerText(),/2027 Basic Edition/);
   assert.ok((await note.boundingBox()).y >= (await results.boundingBox()).y + (await results.boundingBox()).height);
   assert.ok(await page.locator('.tl27-feed-status').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   await page.close();
  }
  const page=await browser.newPage();
  const at=new Date().toISOString().replace(/\.\d{3}Z$/,'Z');
  await page.route('**/check-status.json',route=>route.fulfill({json:{schema:1,lastAttempt:{at,outcome:'success'},lastSuccess:{at,revision:'2027-r0'}}}));
  await page.goto(address);
  const note=page.locator('#tl27-feed-status');
  await note.getByText(/Last successful check:/).waitFor();
  assert.doesNotMatch(await note.innerText(),/unavailable|not recently verified|failed/);
  await page.unroute('**/check-status.json');
  await page.route('**/check-status.json',route=>route.fulfill({status:503}));
  await page.reload();
  await note.getByText(/Currentness not recently verified/).waitFor();
  assert.match(await note.innerText(),/2027 Basic Edition/);
 }finally{await browser.close()}
 console.log('Quick Search feed status passed: mobile/desktop, historical search, failure, success, unavailable metadata');
})().catch(error=>{console.error(error);process.exitCode=1});
