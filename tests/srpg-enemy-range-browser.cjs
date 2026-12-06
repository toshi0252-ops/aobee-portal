const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args:["--no-sandbox"]});
  try {
    const portal = await b.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
    const context = portal.context();
    const errors = [];
    context.on("page", p => p.on("pageerror", e => errors.push(String(e))));
    await portal.goto((process.env.TEST_ORIGIN || "http://127.0.0.1:8964") + "/", {waitUntil:"domcontentloaded"});
    await portal.locator("#search").fill("あおびー大戦");
    const [page] = await Promise.all([
      context.waitForEvent("page"),
      portal.locator('.lib-card[href="games/srpg/index.html?v=enemy-range1"]').tap({timeout:5000})
    ]);
    await page.waitForURL("**/games/srpg/index.html?v=enemy-range1");
    await page.locator("#btn-new").tap();
    await page.locator("#grid .cell").first().waitFor();
    const dialog = page.getByText("タップで進む", {exact:false});
    for(let i=0;i<24;i++) {
      if (!(await dialog.first().isVisible())) {
        await page.waitForTimeout(75);
        if (!(await dialog.first().isVisible())) break;
      }
      await dialog.first().tap();
    }
    const enemy = page.locator("#grid .cell:has(.enemy)");
    const ally = page.locator("#grid .cell:has(.ally)").first();
    const board = () => page.evaluate(() => JSON.stringify(E.serializeState(st)));
    const before = await board();
    await enemy.first().tap();
    assert(await page.locator(".enemy-range-info").isVisible());
    assert.equal(await page.locator(".hl-enemy-source").count(), 1);
    assert(await page.locator(".hl-enemy-reach").count() > 0);
    assert.equal(await page.locator(".hl-enemy-reach").first().evaluate(el=>getComputedStyle(el,"::before").pointerEvents), "none");
    assert.equal(await board(), before);
    assert(await enemy.count() > 1);
    await enemy.nth(1).tap();
    assert.equal(await enemy.nth(1).evaluate(e=>e.classList.contains("hl-enemy-source")), true);
    await enemy.nth(1).tap();
    assert.equal(await page.locator(".hl-enemy-reach").count(), 0);
    await enemy.first().tap();
    await page.locator("#btn-hide-enemy-range").tap();
    assert.equal(await page.locator(".hl-enemy-source").count(), 0);
    await enemy.first().tap();
    await ally.tap();
    assert(await page.locator(".hl-move").count() > 0);
    assert.equal(await page.locator(".hl-enemy-reach").count(), 0);
    await enemy.first().tap();
    assert(await page.locator(".hl-enemy-reach").count() > 0);
    assert.equal(await board(), before);
    await ally.tap();
    await ally.tap();
    assert(await page.getByText("移動をキャンセル",{exact:true}).isVisible());
    assert.equal(await page.locator(".hl-enemy-reach").count(), 0);
    await page.getByText("移動をキャンセル",{exact:true}).tap();
    const route = await page.evaluate(() => E.computeMoveRange(st, sel.unit).find(t =>
      sel.unit.weapons.some(w => E.living(st,"enemy").some(e=>E.canUseWeapon(st,{...sel.unit,x:t.x,y:t.y},e,w,false)))));
    assert(route, "stage 1 should allow an attack on turn 1");
    const idx = await page.evaluate(t=>t.y*st.stage.terrain[0].length+t.x,route);
    await page.locator("#grid .cell").nth(idx).tap();
    await page.getByRole("button",{name:"攻撃",exact:true}).tap();
    await page.locator("#panel button:not([disabled])").filter({hasText:"威力"}).first().tap();
    await page.locator("#grid .hl-attack").first().tap();
    assert(await page.getByText("戦闘予測",{exact:true}).isVisible());
    assert.equal(await page.locator(".hl-enemy-reach").count(),0);
    assert.deepEqual(errors,[]);
    console.log("390px touch: portal launch, inspect/switch/close, normal movement and attack forecast");
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
