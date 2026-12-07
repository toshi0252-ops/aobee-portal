/* Run against the real canonical REMASTER page with an HTTP server. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {checkpoints} = JSON.parse(fs.readFileSync('games/temple-remaster/assets/temple-checkpoints.json','utf8'));
const point = id => structuredClone(checkpoints.find(p => p.id === id).data);
const url = process.env.TEMPLE_URL || 'http://127.0.0.1:8819/games/temple-remaster/remaster.html?v=43.2-dual1';
const autoKey = 'aobee_star_temple_remaster_ch1_v029';
const manualKey = 'aobee_temple_remaster_manual_slots_v1';
const portrait = {width:390,height:844}, landscape = {width:844,height:390};
const tick = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const tap = (page, id) => page.locator(id).tap({timeout:8000});
async function dismiss(page) {
  for (let i=0;i<40 && await page.locator('#dialog').isVisible();i++) {
    await tap(page,'#dialogNext');
  }
  assert.equal(await page.locator('#dialog').isVisible(),false,'finished dialogue');
}
async function tile(page, direction) {
  const before = await page.evaluate(() => [player.x,player.y]);
  await page.keyboard.press(direction);
  await page.waitForFunction(p => player.x !== p[0] || player.y !== p[1],before,{timeout:2500});
}
async function verifyBossLayout(page) {
  const wrap = await page.locator('#wrap').boundingBox(), boss = await page.locator('#combatBoss').boundingBox();
  const attack = await page.locator('#combatAttack').boundingBox();
  assert.ok(wrap && boss && attack,'boss screen elements visible');
  assert.ok(boss.y + boss.height <= wrap.y && wrap.y + wrap.height <= attack.y,'boss HUD, arena and controls have separate space');
}
(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.CHROME_BIN || undefined, args:['--no-sandbox']
  });
  try {
    const page = await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(new URL('/', url).href);
    await page.locator('#search').fill('星の神殿');
    const entry = page.locator('#grid a[href*="temple-remaster/remaster.html"]').first();
    await entry.waitFor();
    assert.equal(await entry.evaluate(a => a.href),url,'portal opens the canonical dual-orientation entry');
    await page.goto(await entry.evaluate(a=>a.href));
    await tap(page,'#begin');
    await dismiss(page);
    assert.equal(await page.locator('#rotateNote').count(),0);
    await page.waitForFunction(() => $('game').style.transform.includes('translate3d'));
    assert.equal(await page.locator('#combatAttack').isVisible(),true);
    const cdp = await page.context().newCDPSession(page);
    const sendTouch = (type,x,y) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x == null ? [] : [{x,y}]});
    const stick = await page.locator('#floatZone').boundingBox();
    const x = Math.round(stick.x + stick.width / 2), y = Math.round(stick.y + stick.height * .68);
    const before = await page.evaluate(() => [player.x,player.y]);
    await sendTouch('touchStart',x,y);
    await sendTouch('touchMove',x,y-50);
    await page.waitForFunction(p => Boolean(hold) && (player.x!==p[0] || player.y!==p[1]),before);
    await page.setViewportSize(landscape); // rotate while dragging
    await page.waitForFunction(() => hold===null && stickPointer===null && $('game').style.transform==='');
    await sendTouch('touchEnd');
    assert.equal(await page.evaluate(() => document.body.classList.contains('touchBalanced')),true);
    const actor = await page.evaluate(() => [player.x,player.y]);
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => $('game').style.transform.includes('translate3d'));
    assert.deepEqual(await page.evaluate(() => [player.x,player.y]),actor,'rotation retains position and clears held input');
    await page.evaluate(() => {player.x=10;player.y=7;player.dir='up';TempleFreeMove.clearKeys()});
    await tap(page,'#act');
    assert.match(await page.locator('#speaker').textContent(),/長老/);
    await dismiss(page);

    // Resume the unchanged original keys through the actual three-slot UI.
    const legacy = point('ch2-boss');
    const manual = {version:1,slots:[null,{savedAt:'2026-10-01T00:00:00.000Z',data:point('ch5-court')},null]};
    await page.addInitScript(({autoKey,manualKey,legacy,manual})=>{
      if (sessionStorage.getItem('templeTestLegacySeeded')) return;
      sessionStorage.setItem('templeTestLegacySeeded', '1');
      localStorage.setItem(autoKey,JSON.stringify(legacy));
      localStorage.setItem(manualKey,JSON.stringify(manual));
    },{autoKey,manualKey,legacy,manual});
    await page.reload();
    await tap(page,'#continue');
    await page.getByRole('button',{name:/^自動セーブから再開/}).tap();
    assert.equal(await page.evaluate(() => area),'ch2_tower4');
    await tick(page);
    assert.equal(await page.evaluate(() => validSave(readSave())),true);
    await verifyBossLayout(page);
    await tile(page,'w');
    await page.setViewportSize({width:320,height:568});
    await tick(page);
    assert.equal(await page.evaluate(() => document.documentElement.clientWidth),320);
    await verifyBossLayout(page);
    if(process.env.TEMPLE_SCREENSHOTS) await page.screenshot({path:process.env.TEMPLE_SCREENSHOTS+'/boss-320.png'});
    await tap(page,'#playMenu');
    await tap(page,'#save');
    await page.locator('#recoverySlots article').nth(1).getByRole('button',{name:'このセーブで再開'}).tap();
    assert.equal(await page.evaluate(() => area),'ch5_court');
    assert.deepEqual(await page.evaluate(k => JSON.parse(localStorage.getItem(k)),manualKey),manual,'manual slots untouched on resume/rotate');
    await page.setViewportSize(portrait);

    for (const id of ['ch3-port','ch4-landing','ch5-court']) {
      const save = point(id);
      await page.evaluate(s => restoreGame(s),save);
      await dismiss(page);
      assert.equal(await page.evaluate(() => area),save.area);
      await tile(page,'w');
      assert.equal(await page.evaluate(() => validSave(snapshot())),true);
      assert.equal(await page.locator('#combatAttack').isVisible(),true,id);
    }
    await page.evaluate(save => restoreGame(save),point('ch1-forest'));
    await dismiss(page);
    await tick(page);
    await page.evaluate(() => {enemy = [{x:12,y:12,hp:2,kind:'rush'}]; player.x=12;player.y=13;player.dir='up';templeWeapon='sword'});
    await tap(page,'#combatAttack');
    await page.waitForFunction(() => enemy.reduce((sum,e) => sum+e.hp,0) < 2);
    await page.setViewportSize(landscape);
    await page.waitForFunction(() => $('game').style.transform==='' && !hold);
    await tile(page,'s');
    assert.deepEqual(errors,[],'no uncaught browser errors');
    console.log('PASS portrait start, touch/rotation/landscape, dialogue, legacy/manual saves, chapter 2–5 movement, boss layout at 320px, forest combat');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1});
