// Requires Playwright and a local server serving the repository root.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.PORTAL_URL || 'http://127.0.0.1:8766';

async function start(frame) {
  await frame.locator('#start').tap();
  for (let page = 0; page < 10 && !await frame.locator('#game.on').count(); page++)
    await frame.locator('#storyNext').tap();
  await frame.locator('#game.on').waitFor();
}
async function fixture(frame, kind) {
  await frame.evaluate(kind => {
    F = kind === 'boss' ? 5 : 3;
    HP = kind === 'safe' ? 12 : kind === 'boss' ? 2 : 1;
    hunger = kind === 'hunger' || kind === 'trap' ? 0 : 100;
    tick = 0;
    face = "down";
    dead = false;
    M = Array.from({length:H}, (_, y) => Array.from({length:W}, (_, x) =>
      x >= 8 && x <= 12 && y >= 8 && y <= 12 ? 1 : 0));
    seen = M.map(row => row.map(Boolean));
    rooms = [{x:8,y:8,w:5,h:5}];
    P = {x:10,y:10};
    stairs = {x:12,y:12};
    items = [];
    traps = kind === 'trap' ? [{x:11,y:10}] : [];
    E = ['hunger','enemy','trap'].includes(kind)
      ? [{name:'テスト敵',x:10,y:11,atk:2,hp:9}] : [];
    boss = ['boss','enemy'].includes(kind)
      ? {key:'b5',name:'テストボス',kind:'slime',x:9,y:9,atk:6,hp:30,maxHp:30,phase:'ready'} : null;
    weapon = shield = null;
    bag = [];
    coopMode = false;
    warubeeAlly = null;
    motionLockUntil = 0;
    arrowAim = false;
    draw();
    ui();
  }, kind);
  await frame.locator(kind === 'trap' ? 'button[data-d="1,0"]' : '#wait').tap();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined, args:['--no-sandbox']
  });
  const ctx = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    const page = await ctx.newPage();
    await page.goto(base + '/');
    const card = page.locator('a[href*="aobee_adventure_v641_portal.html?v=recap1"]').first();
    const [game] = await Promise.all([ctx.waitForEvent('page'),card.tap()]);
    await game.waitForLoadState('load');
    const frame = await (await game.locator('#gameFrame').elementHandle()).contentFrame();
    const dialog = frame.locator('#adventureRecap');
    await dialog.waitFor({state:'attached'});
    await start(frame);
    assert.equal(await dialog.isVisible(), false);

    const expected = {
      hunger:'空腹で力尽きた', enemy:'敵の攻撃で力尽きた',
      boss:'ボスの攻撃で力尽きた', trap:'トゲの罠で力尽きた'
    };
    await fixture(frame, 'safe');
    assert.equal(await dialog.isVisible(), false);
    for (const [kind, cause] of Object.entries(expected)) {
      await fixture(frame, kind);
      await dialog.waitFor({state:'visible'});
      assert.equal(await dialog.locator('strong').textContent(),kind === 'boss' ? '5F' : '3F');
      assert.equal(await dialog.locator('#adventureRecapCause').textContent(),cause);
      assert.ok(await dialog.locator('.recap-tip').textContent());
      const save = await frame.evaluate(() => localStorage.getItem('aobeeAutoSave'));
      assert.equal(JSON.parse(save).dead, true);
      if (kind === 'hunger') {
        for (const viewport of [{width:320,height:568},{width:667,height:320}]) {
          await game.setViewportSize(viewport);
          const box = await dialog.boundingBox();
          assert.ok(box.x >= 0 && box.x + box.width <= viewport.width);
          assert.ok(box.y >= 48 && box.y + box.height <= viewport.height);
          assert.ok(await dialog.locator('[data-retry]').isVisible());
        }
        await game.setViewportSize({width:390,height:844});
        await dialog.locator('[data-close]').tap();
        assert.equal(await frame.evaluate(() => localStorage.getItem('aobeeAutoSave')),save);
      } else if (kind === 'trap') {
        await dialog.locator('[data-retry]').tap();
        assert.deepEqual(await frame.evaluate(() => [F,HP,hunger,dead]),[1,20,100,false]);
      } else {
        if (kind === 'enemy') {
          // Boss and enemy both attack; the enemy first reduced HP to zero.
          assert.equal(JSON.parse(save).boss.turns,1);
        }
        await dialog.locator('[data-close]').tap();
      }
      assert.equal(await dialog.isVisible(),false);
    }
    const baseline = await ctx.newPage();
    await baseline.goto(base + '/games/aobee_adventure_v641_start_fix.html');
    await start(baseline.mainFrame());
    await fixture(baseline.mainFrame(), 'hunger');
    const readSave = f => f.evaluate(() => {
      const {savedAt,...data}=JSON.parse(localStorage.getItem('aobeeAutoSave'));
      return data;
    });
    const before = await readSave(baseline.mainFrame());
    await fixture(frame,'hunger');
    assert.deepEqual(await readSave(frame),before);
    console.log('Portal touch route, four causes, lethal order, layouts, restart and unchanged save passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
