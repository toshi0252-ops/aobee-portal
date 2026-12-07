const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.PORTAL_URL||'http://127.0.0.1:8781';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true});
    const page=await ctx.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/games/water-mirror/');
    const step=(dir,n=1)=>many(n,async()=>{await page.locator('[data-dir="'+dir+'"]').tap();await wait(110);});
    async function many(n,fn){for(let i=0;i<n;i++) await fn();}
    const status=()=>page.locator('#status').textContent();
    const inspect=()=>page.locator('#inspect').tap();
    const wind=async()=>{await page.locator('#throw').tap();await wait(1200);};
    await page.screenshot({path:'/tmp/water-mirror-test.png'});
    assert.match(await page.locator('#room').textContent(),/入口/);
    await step('up',8);assert.match(await status(),/鍵穴/);
    await step('down',4);await step('left',5);
    assert.match(await page.locator('#room').textContent(),/水路/);
    await step('left',5);assert.match(await status(),/水が深く/);
    await step('up',2);await step('left');
    await wind();assert.match(await status(),/橋がせり上がる/);
    await step('down',2);await step('left',4);await step('up',2);
    await inspect();assert.match(await page.locator('#items').textContent(),/青銅の鍵/);
    await step('down',3);await inspect();assert.match(await status(),/かんぬき/);
    await step('right');await step('down');await step('right');await wind();
    assert.match(await page.locator('#items').textContent(),/水のかけら/);
    await step('down',2);assert.match(await page.locator('#room').textContent(),/入口/);
    await step('right',4);await step('up',8);
    assert.match(await page.locator('#room').textContent(),/ふたつ/);
    await step('up',4);assert.match(await status(),/まだ暗い/);
    await step('left',3);await step('up');await wind();assert.match(await status(),/灯りがともった/);
    await step('right',6);await step('up');await wind();assert.match(await status(),/奥の扉が開いた/);
    await step('left',3);await step('up',2);await inspect();
    assert.equal(await page.locator('#result').isVisible(),true);assert.match(await page.locator('#resultNote').textContent(),/かけらも/);
    await page.locator('#again').tap();assert.match(await page.locator('#room').textContent(),/入口/);
    assert.doesNotMatch(await page.locator('#items').textContent(),/鍵/);
    for(const v of [{width:320,height:568},{width:740,height:360}]){
      await page.setViewportSize(v);
      const b=await page.locator('#throw').boundingBox();
      assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=v.width&&b.y+b.height<=v.height);
    }
    await page.keyboard.press('ArrowUp');await wait(140);await page.keyboard.press('b');
    assert.deepEqual(errors,[]);
    console.log('Full touch clear with lock, bridge, shard, shortcut, two-pin vault and reset; compact portrait and landscape fit');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
