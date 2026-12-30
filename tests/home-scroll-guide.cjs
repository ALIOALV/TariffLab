const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 try {
  for(const [width,height,reducedMotion] of [[1280,800,'no-preference'],[390,844,'no-preference'],[375,667,'reduce'],[844,390,'reduce']]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion});
   page.setDefaultTimeout(8000);
   await page.goto(process.env.TARIFFLAB_URL||'http://127.0.0.1:8190/');
   const guide=page.getByRole('button',{name:'Scroll to quick duty search'});
   const launch=page.getByRole('button',{name:'Launch duty simulator'});
   await guide.waitFor();
   const g=await guide.boundingBox(), l=await launch.boundingBox();
   assert.ok(g&&l,'both controls present');
   assert.ok(g.y>=l.y+l.height,'guide does not overlap primary CTA');
   assert.ok(g.x>=0&&g.x+g.width<=width,'guide remains within width');
   if(height>=667)assert.ok(g.y+g.height<=height+8,'guide visible within initial viewport');
   const motion=await guide.locator('path').first().evaluate(e=>({name:getComputedStyle(e).animationName,count:getComputedStyle(e).animationIterationCount}));
   assert.equal(motion.name,reducedMotion==='reduce'?'none':'tl27-scroll-flow');
   if(reducedMotion==='no-preference')assert.equal(motion.count,'2');
   if(process.env.TARIFFLAB_SCREENSHOTS){
    await page.waitForTimeout(1400);
    await page.screenshot({path:process.env.TARIFFLAB_SCREENSHOTS+'/hero-'+width+'.png'});
   }
   // A native button works with keyboard as well as pointer.
   await guide.focus();
   await page.keyboard.press('Enter');
   const heading=page.locator('#tl27-search-heading');
   await page.waitForFunction(()=>document.activeElement?.id==='tl27-search-heading');
   await page.waitForFunction(()=>{
     const heading=document.getElementById('tl27-search-heading').getBoundingClientRect();
     const input=document.getElementById('tl27-hts').getBoundingClientRect();
     return heading.top>=0&&heading.bottom<innerHeight&&input.top>=0&&input.bottom<innerHeight;
   });
   assert.ok(await heading.isVisible());
   assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('tl27-on')),true);
   // No navigation or loss of the existing Quick Search form.
   await page.locator('#tl27-hts').fill('8537109170');
   await page.locator('#tl27-coo').selectOption('VN');
   await page.locator('#quick-date').fill('2026-12-15');
   await page.locator('#quick-value').fill('100');
   await page.locator('#tl27-search button').click();
   await page.getByRole('heading',{name:'Quick search results'}).waitFor();
   assert.match(await page.locator('#quick-sectors').innerText(),/9903\.94\.06/);
   await page.getByRole('button',{name:'Open full duty simulator'}).click();
   await page.waitForFunction(()=>!document.body.classList.contains('tl27-on'));
   await page.locator('.shell .logo').click();
   await guide.waitFor();
   await launch.click();
   await page.waitForFunction(()=>!document.body.classList.contains('tl27-on'));
   await page.close();
   console.log('PASS',width,height,reducedMotion);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
