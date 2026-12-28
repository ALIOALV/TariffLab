const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] });
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce', isMobile: width === 390, hasTouch: width === 390 });
      page.setDefaultTimeout(9500);
      await page.goto(process.env.TARIFFLAB_URL || 'http://127.0.0.1:8190/');
      const cta = page.getByRole('button', {name:'Research this HTS ↗', exact:true});
      const lab = page.locator('.entry-lab');
      const run = async (hts) => {
        await page.locator('#tl27-hts').fill(hts);
        await page.locator('#tl27-coo').selectOption('VN');
        await page.locator('#quick-date').fill('2026-12-15');
        await page.locator('#tl27-search button').click();
        await cta.waitFor();
        await cta.click();
      };
      assert.equal(await cta.isVisible(), false);
      assert.equal(await lab.isVisible(), false);
      await run('8537109170');
      assert.equal(await lab.isVisible(), true);
      assert.equal(await page.locator('#researchHts').inputValue(), '8537109170');
      assert.equal(await page.locator('#researchCountry').inputValue(), 'VN');
      assert.equal(await page.locator('#researchDate').inputValue(), '2026-12-15');
      await page.locator('#researchResult').getByText('8537109170', {exact:true}).waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
      assert.equal(await lab.locator('details').evaluate(el => el.open), false);
      await lab.locator('summary').click();
      const submit = lab.getByRole('button', {name:'Check my review'});
      const feedback = page.locator('#entry-lab-feedback');
      await submit.click();
      assert.equal(await feedback.isVisible(), false);
      await lab.getByRole('radio', {name:'Rely on the HTS match alone.'}).check();
      await lab.getByRole('radio', {name:'Omit it because the module isn’t a vehicle part.'}).check();
      await lab.getByRole('radio', {name:'The shipment has no duties at all.'}).check();
      await submit.click();
      assert.match(await feedback.innerText(), /0 of 3 review checks correct/);
      await lab.getByRole('radio', {name:'Check the product documentation against the covered vehicle uses.'}).check();
      assert.equal(await feedback.isVisible(), false);
      await lab.getByRole('radio', {name:'Report 9903.94.06 at 0% additional duty.'}).check();
      await lab.getByRole('radio', {name:'This line adds no duty. Check base duty and other measures separately.'}).check();
      await submit.click();
      assert.match(await feedback.innerText(), /All 3 review checks correct/);
      assert.equal(await feedback.evaluate(el => document.activeElement === el), true);
      assert.equal(await page.locator('#researchHts').inputValue(), '8537109170');
      assert.equal(await lab.evaluate(el => el.scrollWidth <= el.clientWidth), true);
      if (process.env.PREVIEW_DIR) await page.screenshot({path:process.env.PREVIEW_DIR+'/entry-lab-'+width+'.png'});
      await lab.getByRole('button', {name:'Start over'}).click();
      assert.equal(await lab.locator('input:checked').count(), 0);
      assert.equal(await feedback.isVisible(), false);
      await page.locator('#tl28-home').click();
      await page.locator('#tl272-results').getByRole('button', {name:'Close quick results'}).click();
      await run('85364100');
      assert.equal(await page.locator('#researchHts').inputValue(), '85364100');
      assert.match(await page.locator('#researchResult').innerText(), /Add the final two digits/);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log('PASS Entry Review Lab: 390/1280px, result visibility, handoff, lookup, scoring, reset, focus, and eight-digit prompt');
})().catch(error => { console.error(error); process.exitCode = 1; });
