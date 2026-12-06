// Usage: CHROMIUM_PATH=/path/to/chromium node tests/runner-opening-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const game = fs.readFileSync(path.join(__dirname, '../games/hashire_aobee_v3.2.html'), 'utf8');
const anchor = 'requestAnimationFrame(loop);\n</script>';
assert.equal(game.split(anchor).length, 2);
const testGame = game.replace(anchor, `
globalThis.test = {
  state:()=>({frame:f,over,ready,start,ground:p.ground,foot:p.y+p.h,base:GY(),foes:ens.length,speed:spd(),
    next:[nextO,nextI,nextPower,nextE],gates:OPENING_GATES,
    lessons:obs.filter(s=>s.lesson).map(s=>[s.x,s.y,s.h,s.lesson]),
    obstacles:obs.length,best}),
  step(n=1){for(let i=0;i<n;i++)update();},
  paint(){draw();},
  runClock(hz,seconds){
    lastFrame=null;carried=0;
    for(let i=0;i<=hz*seconds;i++)loop(1000*i/hz);
  },
};
</script>`);
const server = http.createServer((req, res) => {
  if (req.url === '/games/hashire_aobee_v3.2.html') res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(testGame);
  else res.writeHead(404).end();
});

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const url = 'http://127.0.0.1:' + server.address().port + '/games/hashire_aobee_v3.2.html';
  try {
    for (const width of [320, 390, 800]) {
      const page = await browser.newPage({ viewport:{width,height:844}, isMobile:true, hasTouch:true });
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{window.requestAnimationFrame=()=>0; localStorage.setItem('aobeeBest','99999');});
      await page.goto(url);
      const state=()=>page.evaluate(()=>test.state());
      const step=n=>page.evaluate(n=>test.step(n),n);
      const touch=await page.context().newCDPSession(page);
      const press=()=>touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:45,y:530,id:1}]});
      const lift=()=>touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      const to=async f=>step(f-(await state()).frame);
      const jump=async (at,lead,hold)=>{
        await to(at-lead-1);await press();
        if(hold)await step(hold);
        await lift();
        await to(at+20);
      };
      await page.locator('#menuStart').tap();
      await step(55);
      assert.equal((await state()).ready,0);
      const plan=(await state()).gates;
      assert.deepEqual(plan.map(x=>x.lesson),['tap','hold','tap','hold']);
      if(width===320){
        await to(plan[0].at+20);assert.equal((await state()).over,1,'first low crate must collide if ignored');
        await press();await lift();await step(55);
        assert.equal((await state()).frame,0,'retry starts at the same course');
        await jump(plan[0].at,plan[0].lead,0);
        assert.equal((await state()).over,0);
        await jump(plan[1].at,plan[1].lead,0);
        assert.equal((await state()).over,1,'short tap cannot clear tall crate by itself');
        await press();await lift();await step(55);
      }
      for(const gate of plan){
        await to(gate.at-23);
        const info=await state(), block=info.lessons.find(o=>o[3]===gate.lesson&&o[0]>110);
        assert.ok(block && block[0]<width-20,'cue and obstacle visible in time');
        await page.evaluate(()=>test.paint());
        if(process.env.RUNNER_SCREENSHOTS&&width===390&&gate===plan[1]){
          await page.screenshot({path:process.env.RUNNER_SCREENSHOTS+'/runner-hold.png'});
        }
        assert.equal(info.foes,0);
        await jump(gate.at,gate.lead,gate.lesson==='hold'?14:0);
        assert.equal((await state()).over,0,'authored gate '+gate.at+' cleared at width '+width);
      }
      await to(900);
      assert.equal((await state()).obstacles,0);
      assert.equal((await state()).speed,5.2);
      await step(35);
      assert.ok((await state()).obstacles>0,'normal random course starts after 15 seconds');
      assert.equal(await page.evaluate(()=>localStorage.getItem('aobeeBest')),'99999');
      if(width===390){
        // The same elapsed time must advance the same simulation ticks at both refresh rates.
        await page.reload();await page.locator('#menuStart').tap();
        await page.evaluate(()=>test.runClock(120,2));
        const fast=(await state()).frame;
        await page.reload();await page.locator('#menuStart').tap();
        await page.evaluate(()=>test.runClock(60,2));
        assert.equal((await state()).frame,fast);
        assert.equal(fast,65); // 120 ticks minus READY's 55.
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('320/390/800px: tap, long press, retry, all four authored gates, random handoff and 60/120 Hz timing passed.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
