// Run against a checkout served over HTTP; use Playwright with Chromium.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    const portal = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const context = portal.context(), errors = [];
    context.on("page", p => p.on("pageerror", e => errors.push(String(e))));
    const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:8969";
    const game = "/games/grand/index.html?v=boss-forecast1";
    await portal.goto(origin, { waitUntil: "domcontentloaded" });
    await portal.locator("#search").fill("失われた歯車");
    const [p] = await Promise.all([
      context.waitForEvent("page"),
      portal.locator('.lib-card[href="games/grand/index.html?v=boss-forecast1"]').tap()
    ]);
    await p.waitForURL("**" + game);
    await p.clock.install();
    const forecast = p.locator(".boss-phase-forecast");
    const label = p.locator(".ename");
    const cmds = p.locator("#battle-cmds");
    const start = async (key, overrides = {}, firstStrike) => {
      await p.reload({ waitUntil: "domcontentloaded" });
      await p.waitForFunction(() => typeof Battle !== "undefined" && typeof Data !== "undefined");
      await p.evaluate(({key, overrides, firstStrike}) => {
        // Open the real battle UI with the shipped enemy data, without replaying 14 chapters.
        document.getElementById("title-screen").classList.add("hidden");
        window.fixture = { hp: 700, maxHp: 700, guts: 0, herbs: 20, level: 1, flags: {}, stats: {} };
        if (!Data.enemies[key]) throw new Error("Missing enemy: " + key);
        void Battle.start({ state: window.fixture, enemies: [{ ...Data.enemies[key], ...overrides }], firstStrike });
      }, { key, overrides, firstStrike });
      await p.clock.runFor(3400);
      assert(await cmds.isVisible(), "commands ready");
    };
    const turn = async cmd => {
      await p.locator('button[data-cmd="' + cmd + '"]').tap();
      assert(!(await forecast.isVisible()), "do not show an out-of-date forecast during an action");
      await p.clock.runFor(4300);
      await cmds.waitFor();
    };
    const shows = async (left, target) => {
      assert(await forecast.isVisible());
      const content = await forecast.textContent();
      assert.equal(content, "あと" + left + "手で切替 → " + target);
      assert.equal(await forecast.evaluate(e => e.classList.contains("urgent")), left === 1);
      const [f, c] = await Promise.all([forecast.boundingBox(), cmds.boundingBox()]);
      assert(f && c && f.x >= 0 && f.x + f.width <= p.viewportSize().width && f.y + f.height < c.y, "forecast fits without obscuring commands: " + JSON.stringify({f,c}));
    };

    await start("karakuri", { weakMode: "normal" }, "enemy");
    await shows(3, "歯車アタック");
    await turn("attack");
    await shows(2, "歯車アタック");
    await turn("herb");
    await shows(1, "歯車アタック");
    await turn("charge");
    assert((await label.textContent()).includes("歯車アタック"));
    await shows(3, "通常こうげき");
    await turn("attack");
    await shows(2, "通常こうげき");

    for (const key of ["machine", "machine2", "puppet2"]) {
      await start(key, {weakMode: "gear"});
      await shows(2, "通常こうげき");
      await turn("herb");
      await shows(1, "通常こうげき");
      await turn("charge");
      assert((await label.textContent()).includes("通常こうげき"));
      await shows(2, "歯車アタック");
    }
    await start("hoshigami", {phase:"light",weakMode:"gear"});
    await shows(2, "暗：通常こうげき");
    await turn("herb");
    await shows(1, "暗：通常こうげき");
    await turn("charge");
    assert((await label.textContent()).includes("暗"));
    await shows(2, "明：歯車アタック");

    await start("tako", {phase:"ink",weakMode:"ink",finGears:1});
    await shows(2, "背びれが開く");
    await turn("herb");
    await shows(1, "背びれが開く");
    await turn("charge");
    await shows(2, "墨で背びれが隠れる");
    await turn("attack");
    assert((await label.textContent()).includes("本体むき出し"));
    assert(!(await forecast.isVisible()), "no more phase switches once exposed");

    for (const key of ["cog", "moguru", "warubee"]) {
      await start(key);
      assert(!(await forecast.isVisible()), key + " has no periodic phase changes");
    }
    await p.setViewportSize({ width: 320, height: 640 });
    await start("machine", {weakMode:"gear"});
    await shows(2, "通常こうげき");
    await p.setViewportSize({ width: 667, height: 320 });
    await start("hoshigami", {phase:"light",weakMode:"gear"});
    await shows(2, "暗：通常こうげき");
    assert.deepEqual(errors, []);
    console.log("390px touch; 320px and landscape layout: portal route, 3-turn and 2-turn bosses, charge boundary, phase direction, no false countdown when exposed or fixed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
