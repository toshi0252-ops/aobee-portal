// Needs Playwright and a local server serving the repository or the branch preview.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.PORTAL_URL || 'http://127.0.0.1:8772';
const gamePath = '/games/temple-remaster/';
const stockKey = 'aobee_star_temple_remaster_ch1_v029';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function readMain(page) {
  return (await page.locator('#preview').elementHandle()).contentFrame();
}
async function dismiss(frame) {
  for (let i = 0; i < 18 && await frame.locator('#dialog').isVisible(); i++)
    await frame.locator('#dialogNext').tap();
  assert.equal(await frame.locator('#dialog').isVisible(), false);
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--no-sandbox']});
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    const page = await context.newPage();
    page.on('pageerror', e => console.error('page error:',e.stack));
    await page.goto(base + gamePath + 'preview-portrait.html');
    await page.locator('#preview').waitFor({state:'visible'});
    await page.evaluate(k=>localStorage.setItem(k,'untouched-production-save'),stockKey);
    let frame = await readMain(page);
    assert.equal(await frame.locator('#rotateNote').isVisible(),false);
    await frame.locator('#begin').tap();
    await dismiss(frame);
    assert.equal(await frame.locator('#floatZone').isVisible(),true);
    await frame.locator('#combatAttack').waitFor({timeout:5000});
    const before = await frame.evaluate(()=>({x:player.x,y:player.y}));
    const client = await context.newCDPSession(page);
    const touch = (type, x, y) => client.send('Input.dispatchTouchEvent',{type,touchPoints:x == null ? [] : [{x,y}]});
    await touch('touchStart',55,755);
    await touch('touchMove',55,700);
    await wait(380);
    assert.equal(await frame.evaluate(()=>Boolean(hold)),true);
    assert.notDeepEqual(await frame.evaluate(()=>({x:player.x,y:player.y})),before);
    await page.setViewportSize({width:844,height:390});
    await frame.waitForFunction(()=>hold===null && stickPointer===null);
    await touch('touchEnd');
    assert.equal(await frame.locator('#rotateNote').isVisible(),false);
    await frame.waitForFunction(()=>document.querySelector('#game').style.transform==='');
    await page.setViewportSize({width:390,height:844});
    await frame.waitForFunction(()=>document.querySelector('#game').style.transform.includes('translate3d'));
    // Use a normal village NPC and the real interaction action.
    await frame.evaluate(()=>{player.x=10;player.y=7;player.dir='up';TempleFreeMove.clearKeys();});
    await frame.locator('#act').tap();
    await frame.locator('#dialog').waitFor();
    assert.match(await frame.locator('#speaker').textContent(), /長老/);
    await dismiss(frame);
    await frame.locator('#playMenu').tap();
    await frame.locator('#save').tap();
    const slots = frame.locator('#recoverySlots article');
    await slots.nth(1).getByRole('button', {name:'ここに保存',exact:true}).tap();
    assert.match(await frame.locator('#recoveryStatus').textContent(), /スロット2に保存しました/);
    await frame.locator('#recoveryClose').tap();
    await page.reload();
    await page.locator('#preview').waitFor({state:'visible'});
    frame = await readMain(page);
    await frame.locator('#continue').tap();
    await frame.locator('#recoverySlots article').nth(1).getByRole('button',{name:'このセーブで再開'}).tap();
    await frame.locator('#recoveryPanel').waitFor({state:'hidden'});
    assert.equal(await frame.evaluate(()=>area),'village');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),stockKey),'untouched-production-save');
    // Use the real forest and combat button with a deterministic enemy position.
    await frame.evaluate(()=>change('forest'));
    await dismiss(frame);
    await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await frame.evaluate(()=>{
      enemy = [{x:12,y:12,hp:2,kind:'rush'}];
      player.x=12;player.y=13;player.dir='up';
      templeWeapon='sword';
      TempleFreeMove.clearKeys();
    });
    await dismiss(frame);
    const enemyHP = await frame.evaluate(()=>enemy.reduce((sum,e)=>sum+e.hp,0));
    await frame.locator('#combatAttack').tap({timeout:5000});
    try {
      await frame.waitForFunction(hp => enemy.reduce((sum,e)=>sum+e.hp,0) < hp,enemyHP,{timeout:3500});
    } catch (error) {
      console.error(await frame.evaluate(()=>({templeAttack,hero:TempleFreeMove.position(),facing:TempleFreeMove.facing(),combat:TempleCombat.getState(),wall:wall(12,12)})));
      throw error;
    }
    if (process.env.PREVIEW_SCREENSHOT) await page.screenshot({path:process.env.PREVIEW_SCREENSHOT});
    await page.setViewportSize({width:320,height:568});
    const wrap = await frame.locator('#wrap').boundingBox();
    const move = await frame.locator('#floatZone').boundingBox();
    const attack = await frame.locator('#combatAttack').boundingBox();
    assert.ok(wrap.y + wrap.height <= move.y + 2 && attack.y >= wrap.y+wrap.height);
    assert.ok(attack.x >= move.x + move.width && attack.x+attack.width<=320);
    const stock = await context.newPage();
    await stock.goto(base + gamePath + 'remaster.html?v=43.1');
    assert.equal(await stock.locator('#rotateNote').isVisible(),true);
    console.log('Portrait start, touch move, orientation cancel, elder, save/resume, forest combat, 320px and stock isolation passed');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
