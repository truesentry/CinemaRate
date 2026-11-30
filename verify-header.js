const { spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright', { paths: [process.env.PLAYWRIGHT_MODULES || '.'] }));
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cinemarate-header-'));
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '3191', DATA_DIR: directory } });
const origin = 'http://localhost:3191'; let browser;
(async () => {
  await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('exit', () => reject(new Error('Server failed'))); });
  browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await context.request.post(origin + '/api/auth/register', { data: { name: 'Данило', email: 'header@example.test', password: 'CinemaTest123' } });
  const page = await context.newPage(); const errors = []; page.on('pageerror', error => errors.push(error.message));
  for (const width of [1440, 1000, 760, 390, 320]) {
    await page.setViewportSize({ width, height: 950 }); let expected;
    for (const route of ['/', '/profile.html', '/title.html?item=death-note', '/review.html?item=death-note']) {
      await page.goto(origin + route);
      if (route === '/') await page.locator('.user-menu').waitFor({ state: 'visible' });
      if (route === '/profile.html') await page.locator('#profile-tabs').waitFor({ state: 'visible' });
      const box = await page.locator('#header-search').boundingBox();
      assert.equal(await page.locator('#search-type').count(), 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (!expected) expected = box;
      else { assert.ok(Math.abs(box.x - expected.x) < 1); assert.ok(Math.abs(box.width - expected.width) < 1); assert.ok(Math.abs(box.y - expected.y) < 1); }
      const label = page.locator(route === '/' ? '.menu-toggle b' : '.header-catalog span');
      if (await label.isVisible()) {
        const text = await label.boundingBox(); const icon = await page.locator(route === '/' ? '.menu-toggle svg' : '.header-catalog svg').boundingBox();
        assert.ok(Math.abs(text.y + text.height / 2 - icon.y - icon.height / 2) < 1);
      }
      if (width === 1440 && ['/', '/profile.html'].includes(route)) await page.screenshot({ path: '/private/tmp/cinemarate-aligned-' + (route === '/' ? 'home' : 'profile') + '.png' });
    }
  }
  await page.fill('#site-search', 'death'); assert.match(await page.textContent('#header-suggestions'), /Зошит смерті/);
  assert.deepEqual(errors, []);
  console.log('PASS: identical header search position/width on home/profile/title/review at 1440/1000/760/390/320, centered catalog labels, no select, autocomplete, no overflow.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close(); server.kill(); server.once('exit', () => fs.rmSync(directory, { recursive: true, force: true }));
});
