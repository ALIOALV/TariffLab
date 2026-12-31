// Start an HTTP server from repo root. Run with node tests/hts-revisions.cjs.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const address=process.env.TARIFFLAB_URL||'http://127.0.0.1:8190/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:840},reducedMotion:'reduce'});
 page.setDefaultTimeout(8000);
 async function quick(date,code='8507600090'){
  await page.locator('#tl27-hts').fill(code);
  await page.locator('#quick-date').fill(date);
  await page.locator('#quick-value').fill('10000');
  await page.locator('#tl27-search button').click();
  await page.getByRole('heading',{name:'Quick search results'}).waitFor();
  return page.locator('#tl272-results').innerText();
 }
 try {
  await page.goto(address);
  assert.match(await quick('2026-10-14'),/Revision 21/);
  assert.match(await quick('2026-11-05'),/Revision 22/);
  assert.match(await quick('2026-12-04'),/Revision 23/);
  assert.match(await quick('2026-12-04','85076000'),/More than one classification/);
  assert.equal(await page.locator('.tl272-base-rate').count(),0);
  assert.match(await quick('2026-10-08'),/No synced base schedule/);
  await quick('2026-12-04');
  await page.locator('#tl272-full').click();
  await page.getByText('2026 Revision 23 · published 2026-11-10',{exact:true}).waitFor();
  assert.match(await page.locator('.tl28-duty-result').innerText(),/\$340\.00/);
  await page.locator('.shell>nav [data-tab=research]').click();
  await page.locator('#researchLookup').click();
  await page.locator('#researchResult').getByText(/Revision 23/).waitFor();
  await page.locator('.shell>nav [data-tab=calc]').click();
  await page.locator('#date').fill('2026-12-04');
  await page.locator('#calculate').click();
  await page.locator('#match').getByText(/Revision 23/).waitFor();

  await page.goto(address);
  assert.match(await quick('2026-12-09'),/Revision 24/);
  // The new Basic Edition is effective Jan 1, never Dec 31.
  assert.match(await quick('2026-12-31'),/2026 Revision 24/);
  const year2027=await quick('2027-01-01');
  assert.match(year2027,/2027 Basic Edition/);
  assert.match(year2027,/3\.4%/);
  assert.match(year2027,/9903\.91\.06/);
  // Official statistical breakout: parsley old code is retired; new code starts Jan 1.
  assert.match(await quick('2026-12-31','0712906500'),/3\.8%/);
  assert.match(await quick('2027-01-01','0712906500'),/No classification found/);
  assert.match(await quick('2026-12-31','0712906520'),/No classification found/);
  assert.match(await quick('2027-01-01','0712906520'),/Certified organic/);
  await quick('2027-01-01');
  await page.locator('#tl272-full').click();
  await page.getByText('2027 Basic Edition · published 2027-01-01',{exact:true}).waitFor();
  await page.goto(address);

  const fake={id:'2026-r25',label:'2026 Revision 25',published:'2026-12-08',file:'2026-r25.json',records:19949,source:'https://www.usitc.gov/sites/default/files/tata/hts/hts_2026_revision_25_json.json'};
  const payload=JSON.stringify({schema:1,base:'2026-r21',revision:fake.id,removed:[],updates:{8507600090:{hts:'8507600090',general:'4.4%',special:'',other:'40%',description:'Test only',units:['No.']}}});
  fake.sha256=createHash('sha256').update(payload).digest('hex');
  await page.route('**/data/hts-revisions/manifest.json',async route=>{
   const response=await route.fetch();const json=await response.json();json.revisions.push(fake);await route.fulfill({json});
  });
  await page.route('**/data/hts-revisions/2026-r25.json',route=>route.fulfill({body:payload,contentType:'application/json'}));
  await page.goto(address);
  const text=await quick('2026-12-09');
  assert.match(text,/Revision 25/);
  assert.match(text,/4\.4%/);
  await page.unroute('**/data/hts-revisions/2026-r25.json');
  await page.route('**/data/hts-revisions/2026-r25.json',route=>route.fulfill({body:payload+' '}));
  await page.goto(address);
  assert.match(await quick('2026-12-09'),/integrity check failed/);
  assert.equal(await page.locator('.tl272-base-rate').count(),0);
  console.log('PASS 21→22→23→24, older-date and eight-digit safeguards, simulator and calculator handoff, automatic test Rev 25, corrupted snapshot rejection');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
