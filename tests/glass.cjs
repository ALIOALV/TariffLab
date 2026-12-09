const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/data/official_measure_register_2026.json',r=>r.fulfill({json:{snapshotDate:'2026-12-04',measures:[
    {title:'Nonofficial fixture',sourceUrl:'https://example.invalid/sample',description:'Test record',statusLabel:'Sample'},
    {title:'Official fixture',sourceUrl:'https://www.usitc.gov/',description:'Test record',statusLabel:'Sample'},
   ]}}));
   await page.goto('http://127.0.0.1:8190/');
   const box=page.locator('#tl27-search');
   await box.scrollIntoViewIfNeeded();
   const fx=await box.evaluate(e=>getComputedStyle(e).backdropFilter);
   assert.match(fx,/blur\(14px\)/);
   assert(await box.evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth}));
   const code=page.locator('#tl27-hts');
   const styles=()=>box.evaluate(e=>{
    const cs=getComputedStyle(e);
    return {position:cs.backgroundPosition, image:cs.backgroundImage, duration:cs.transitionDuration};
   });
   const rest=await styles();
   assert.match(rest.image,/114deg/);
   assert.match(rest.position,/^18% 50%/);
   await code.focus();
   assert.equal((await styles()).position,rest.position,'Reduced motion keeps the glint still');
   if(width===1280){
    await code.blur();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await code.focus();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#tl27-search')).backgroundPosition.startsWith('76% 50%'));
    assert.match((await styles()).duration,/0\.56s/);
    await code.blur();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#tl27-search')).backgroundPosition.startsWith('18% 50%'));
    await box.hover();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#tl27-search')).backgroundPosition.startsWith('76% 50%'));
    await page.mouse.move(0,0);
    await page.emulateMedia({reducedMotion:'reduce'});
    await code.focus();
   }
   assert.equal(await code.evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
   await code.fill('850760009');
   await box.locator('button').click();
   assert.equal(await code.evaluate(e=>e.validity.customError),true);
   await code.fill('8507600090');
   assert.equal(await code.evaluate(e=>e.validity.customError),false);
   await page.locator('#quick-date').fill('2026-12-04');
   await page.locator('#quick-value').fill('10000');
   await box.locator('button').click();
   await page.getByRole('heading',{name:'Quick search results'}).waitFor();
   await page.locator('#tl272-results').getByText(/Revision 23/).first().waitFor();
   assert.match(await page.locator('.tl272-base-rate').innerText(),/3\.4%/);
   await page.locator('#quick-measures summary').click();
   await page.getByText('Nonofficial fixture ↗').waitFor();
   assert.equal(await page.getByRole('link',{name:'Nonofficial fixture ↗'}).count(),0);
   assert.equal(await page.getByRole('link',{name:'Official fixture ↗'}).getAttribute('rel'),'noopener noreferrer');
   await page.locator('#quick-measures summary').click();
   if(process.env.GLASS_SCREENSHOT&&width===390){
    await box.scrollIntoViewIfNeeded();
    await box.screenshot({path:process.env.GLASS_SCREENSHOT});
   }
   await page.emulateMedia({contrast:'more'});
   assert.equal(await box.evaluate(e=>getComputedStyle(e).backdropFilter),'none');
   assert.equal((await styles()).image,'none','High contrast removes the specular layer');
   await page.locator('#tl272-full').click();
   await page.locator('.tl28-duty-result').getByText(/\$340\.00/).first().waitFor();
   await page.locator('#tl28-advanced summary').click();
   assert(await page.locator('#tl28-advanced .tl28-menu').isVisible());
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',width,'px: focus, correctable validation, Revision 23, source links, contrast, duty results and menu');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
