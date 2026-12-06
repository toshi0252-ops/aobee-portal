// Requires Playwright and Chromium. Run: node tests/rhythm-tour-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const game = fs.readFileSync(path.join(__dirname, '../games/aobee_rhythm_kobo.html'));
const server = http.createServer((req, res) => {
  if (req.url === '/games/aobee_rhythm_kobo.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(game);
  } else res.writeHead(404).end();
});
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const url = 'http://127.0.0.1:' + server.address().port + '/games/aobee_rhythm_kobo.html';
    const tap = id => page.locator('#' + id).tap();
    await page.addInitScript(() => {
      localStorage.setItem('aobeeHoshiCalibMs', '0');
      localStorage.setItem('aobeeTourBest', 'なかなか');
      localStorage.setItem('aobeeHoshiBest', 'スッキリ！');
    });
    await page.goto(url);
    await tap('btnStart');
    await tap('btnTour');
    await tap('btnTourNext');
    await tap('btnTourNext');
    await tap('btnStageStart');
    // Let the actual song and result path run; a missed note doesn't block tour progression.
    await page.locator('#tourHeading').filter({ hasText: '星キャッチ！ おわり！' }).waitFor({ state: 'visible', timeout: 68000 });
    const key = 'aobeeRhythmKoboTourProgressV1';
    const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    assert.equal(saved.version, 1);
    assert.equal(saved.results.length, 1);
    assert.equal(saved.results[0].key, 'hoshi');
    assert.equal(saved.results[0].tier, 'いまいち');
    // Not tapping still correctly avoids decoy stars, so the score need not be zero.
    assert.ok(Number.isFinite(saved.results[0].score) && saved.results[0].score >= 0 && saved.results[0].score < 0.45);
    await page.reload();
    await tap('btnStart');
    const button = page.locator('#btnTour');
    assert.match(await button.textContent(), /2\/6 はぐるま工房/);
    await tap('btnTour');
    assert.match(await page.locator('#tourHeading').textContent(), /STAGE 2/);
    await tap('btnTourQuit');
    await tap('btnStart');
    page.once('dialog', d => d.dismiss());
    await tap('btnTourRestart');
    assert.match(await button.textContent(), /2\/6 はぐるま工房/);
    page.once('dialog', d => d.accept());
    await tap('btnTourRestart');
    assert.match(await page.locator('#tourHeading').textContent(), /音楽祭の1日/);
    const values = await page.evaluate(k => [localStorage.getItem(k), localStorage.getItem('aobeeTourBest'), localStorage.getItem('aobeeHoshiBest')],key);
    assert.deepEqual(values, [null, 'なかなか', 'スッキリ！']);
    assert.deepEqual(errors, []);
    console.log('390px touch Chromium: real stage 1 finish, reload to stage 2, restart confirmation and preserved best records passed.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
