// Usage: CHROMIUM_PATH=/path/to/chromium node tests/mix-training-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root=path.resolve(__dirname,'..');
const game='/games/AOBEE_MIX_POWER_v2.32_4GAUGE.html';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+u.pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto('http://127.0.0.1:'+server.address().port+game);
    const tap=id=>p.locator('#'+id).tap();
    const ctl=k=>p.locator('[data-act="'+k+'"]').tap();
    const tokens=()=>p.locator('#board .cell').allTextContents();
    const end=()=>p.locator('#trainingEnd.show').waitFor({state:'visible'});
    await p.locator('.mix-title-upper').evaluate(el=>el.decode());
    assert.equal(await p.locator('.mix-title-upper').evaluate(el=>el.naturalWidth),941);
    const menu=p.locator('.title-actions button');
    assert.equal(await menu.count(),6);
    const boxes=await Promise.all((await menu.all()).map(b=>b.boundingBox()));
    for(let i=1;i<boxes.length;i++)assert.ok(boxes[i-1].y+boxes[i-1].height<=boxes[i].y,'menu rows must not overlap');
    if(process.env.MIX_SCREENSHOTS)await p.screenshot({path:process.env.MIX_SCREENSHOTS+'/title.png'});
    for(const name of ['遊び方','ブロック紹介','ギャラリー','設定']){
      await p.getByRole('button',{name,exact:true}).tap();
      assert.ok(await p.locator('#titleModal').isVisible());
      await tap('titleModalClose');
    }
    await tap('titlePractice');
    assert.equal(await p.locator('#practicePicker').isVisible(),true);
    assert.match(await p.locator('#practiceProgress').textContent(),/0 \/ 43/);
    await p.locator('[data-practice-id=classic-1]').tap();
    assert.match(await p.locator('#trainingGoal').textContent(),/1 \/ 3.*2 FLOW/);
    assert.equal(await p.locator('#warubeeBattle').isVisible(),false);
    assert.equal(await p.locator('#fallState').textContent(),'操作待ち');
    await p.waitForFunction(()=>document.querySelector('[data-act=drop]').getBoundingClientRect().bottom<=innerHeight);
    const original=await tokens();
    await p.waitForTimeout(1100);assert.deepEqual(await tokens(),original);
    if(process.env.MIX_SCREENSHOTS)await p.screenshot({path:process.env.MIX_SCREENSHOTS+'/practice.png'});
    await ctl('left');
    assert.equal(await p.locator('#fallState').textContent(),'動作中');
    const afterFirstInput=await tokens();
    assert.notDeepEqual(afterFirstInput,original);
    await p.waitForTimeout(1100);assert.notDeepEqual(await tokens(),afterFirstInput,'first move starts gravity');
    await tap('trainingPick');
    const whilePicking=await tokens();await p.waitForTimeout(1100);assert.deepEqual(await tokens(),whilePicking,'picker pauses gravity');
    await tap('practiceClose');
    await ctl('drop');await end();
    assert.equal(await p.locator('#trainingEndTitle').textContent(),'もう一回！');
    assert.equal(await p.locator('#trainingNext').isVisible(),false);
    await tap('trainingRetry');assert.deepEqual(await tokens(),original);
    assert.equal(await p.locator('#fallState').textContent(),'操作待ち');
    await p.waitForTimeout(1100);assert.deepEqual(await tokens(),original,'retry waits again');
    await ctl('drop');await end();
    assert.equal(await p.locator('#trainingEndTitle').textContent(),'クリア！');
    assert.match(await p.locator('#trainingFeedback').textContent(),/2 FLOW/);
    await tap('trainingNext');
    assert.match(await p.locator('#trainingGoal').textContent(),/2 \/ 3.*3 FLOW/);
    assert.equal(await p.locator('#fallState').textContent(),'操作待ち','next question waits again');
    await p.keyboard.press('x');
    assert.equal(await p.locator('#fallState').textContent(),'動作中','rotation alone can start gravity');
    await ctl('right');await ctl('drop');await end();
    assert.match(await p.locator('#trainingFeedback').textContent(),/3 FLOW/);
    await tap('trainingNext');
    assert.match(await p.locator('#trainingGoal').textContent(),/3 \/ 3.*STAR SPLASH/);
    assert.equal(await p.locator('#mixText0').textContent(),'92%');
    assert.equal(await p.locator('#mixText2').textContent(),'84%');
    await ctl('right');await ctl('drop');await end();
    assert.match(await p.locator('#trainingFeedback').textContent(),/STAR SPLASH 発動/);
    assert.equal(await p.locator('#mixText0').textContent(),'0%');
    assert.equal(await p.locator('#mixText2').textContent(),'0%');
    assert.equal(await p.locator('#trainingEndTitle').textContent(),'クリア！');
    await tap('trainingList');
    assert.match(await p.locator('#practiceProgress').textContent(),/3 \/ 43/);
    for(const [label,n] of [['やさしい',10],['ふつう',10],['むずかしい',10],['超むず',10]]){
      await p.getByRole('button',{name:label,exact:true}).tap();
      assert.equal(await p.locator('#practiceList button').count(),n);
    }
    await p.locator('[data-practice-id=expert-10]').tap();
    assert.match(await p.locator('#trainingGoal').textContent(),/10 \/ 10.*5 FLOW/);
    await tap('trainingPick');await p.locator('#practiceTiers button').first().tap();
    assert.equal(await p.locator('#practiceList .done').count(),3);
    await tap('practiceClose');
    await p.reload();
    await tap('titlePractice');assert.match(await p.locator('#practiceProgress').textContent(),/3 \/ 43/);
    await tap('practiceClose');
    await tap('titleStart');
    assert.equal(await p.locator('#warubeeBattle').isVisible(),true);
    assert.equal(await p.locator('#trainingBar').isVisible(),false);
    assert.equal(await p.locator('#score').textContent(),'0');
    assert.equal(await p.locator('#mixText0').textContent(),'0%');
    const firstNormal=await tokens();await p.waitForTimeout(1100);
    assert.notDeepEqual(await tokens(),firstNormal,'normal drop timer still running');
    assert.deepEqual(errors,[]);
    for(const v of [{width:320,height:568},{width:680,height:360}]){
      await p.setViewportSize(v);await p.reload();
      const settings=p.getByRole('button',{name:'設定',exact:true});
      await settings.tap();assert.ok(await p.locator('#titleModal').isVisible());await tap('titleModalClose');
      await tap('titlePractice');const pick=await p.locator('#practicePicker').boundingBox();
      assert.ok(pick.y>=0&&pick.y+pick.height<=v.height);
      await p.getByRole('button',{name:'超むず',exact:true}).tap();
      await p.locator('[data-practice-id=expert-10]').tap();
      assert.match(await p.locator('#trainingGoal').textContent(),/5 FLOW/);
    }
    await p.setViewportSize({width:390,height:844});await p.reload();
    await tap('titlePractice');await p.locator('[data-practice-id=classic-1]').tap();
    await p.clock.install();
    const idle=await tokens();
    await p.clock.runFor(1400);assert.deepEqual(await tokens(),idle);
    // Rotate right and back to start the clock without changing the solution.
    await p.keyboard.press('x');await p.keyboard.press('z');
    await p.clock.runFor(15000);await end();
    assert.match(await p.locator('#trainingFeedback').textContent(),/2 FLOW/);
    assert.equal(await p.locator('#fallState').textContent(),'停止');
    assert.equal(await p.locator('#pieces').textContent(),'1');
    assert.deepEqual(errors,[]);
    console.log('Touch and keyboard start gravity only after input; picker pauses, retry resets, gravity can clear a single pair; normal battle unchanged.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
