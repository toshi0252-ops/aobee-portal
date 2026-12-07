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
    const client=await ctx.newCDPSession(page);
    const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
    const dirs={up:[0,-29],down:[0,29],left:[-29,0],right:[29,0]};
    const point=async()=>{const box=await page.locator('#moveZone').boundingBox();return [Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)];};
    const step=(dir,n=1)=>many(n,async()=>{
      const [x,y]=await point(),[dx,dy]=dirs[dir];
      await touch('touchStart',x,y);
      await touch('touchMove',x+dx,y+dy);
      await touch('touchEnd');await wait(112);
    });
    async function many(n,fn){for(let i=0;i<n;i++) await fn();}
    const status=()=>page.locator('#status').textContent();
    const inspect=()=>page.locator('#inspect').tap();
    const wind=async()=>{await page.locator('#throw').tap();await wait(1200);};
    assert.match(await page.locator('#room').textContent(),/水の消えた村/);
    assert.match(await status(),/昨日まで舟/);
    assert.ok(await page.locator('#throw').isDisabled());
    await step('left');await inspect();assert.match(await status(),/縄は、まだ濡れている/);
    await step('right');await step('up',2);
    assert.equal(await page.locator('#inspectLabel').textContent(),'話す');
    await inspect();assert.match(await status(),/弟と乗る舟/);
    assert.equal(await page.locator('#inspectLabel').textContent(),'話のつづき');
    assert.ok(await page.locator('#throw').isDisabled());
    await inspect();assert.match(await status(),/ぼくが見てくるよ/);
    assert.ok(await page.locator('#throw').isEnabled());
    const [ox,oy]=await point();
    await touch('touchStart',ox,oy);
    const before=await page.evaluate(()=>[player().x,player().y]);
    await touch('touchMove',ox+4,oy+4);
    assert.deepEqual(await page.evaluate(()=>[player().x,player().y]),before);
    await touch('touchMove',ox+29,oy);
    const toss=await page.locator('#throw').boundingBox();
    await client.send('Input.dispatchTouchEvent',{
      type:'touchStart',
      touchPoints:[{x:ox+29,y:oy,id:0},{x:Math.round(toss.x+toss.width/2),y:Math.round(toss.y+toss.height/2),id:1}]
    });
    assert.equal(await page.evaluate(()=>!!flight&&!!stick),true);
    await page.setViewportSize({width:740,height:360});
    await page.waitForFunction(()=>!document.querySelector('#moveZone').classList.contains('active'));
    const afterRotation=await page.evaluate(()=>[player().x,player().y]);
    await wait(780);
    assert.deepEqual(await page.evaluate(()=>[player().x,player().y]),afterRotation);
    await touch('touchEnd');
    await page.setViewportSize({width:390,height:800});
    await step('up',2);await step('left');await step('up');await wind();
    assert.match(await status(),/鐘が鳴り/);
    await step('right',4);await step('up',3);await step('left');await step('up');
    assert.match(await page.locator('#room').textContent(),/入口/);
    await step('up',8);assert.match(await status(),/鍵穴/);
    await step('down',4);await step('left',5);
    assert.match(await page.locator('#room').textContent(),/水路/);
    await step('left',5);assert.match(await status(),/水が深く/);
    await step('up',2);await step('left');
    await wind();assert.match(await status(),/石橋が、水からせり上がる/);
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
    await page.locator('#again').tap();assert.match(await page.locator('#room').textContent(),/水の消えた村/);
    assert.doesNotMatch(await page.locator('#items').textContent(),/鍵/);
    for(const v of [{width:320,height:568},{width:740,height:360}]){
      await page.setViewportSize(v);
      const b=await page.locator('#throw').boundingBox();
      assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=v.width&&b.y+b.height<=v.height);
    }
    await page.keyboard.press('ArrowUp');await wait(140);await page.keyboard.press('b');
    assert.deepEqual(errors,[]);
    console.log('Village onboarding, bell, reflected bridge; joystick full clear, second-finger throw, dead zone and rotation cancel; compact portrait and landscape fit');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
