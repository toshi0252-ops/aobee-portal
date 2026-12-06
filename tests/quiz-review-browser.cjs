// Usage: CHROMIUM_PATH=/path/to/chromium node tests/quiz-review-browser.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'..');
const game='/games/aobee_quiz_v126_timer_gauge_motion_fix.html';
const source=fs.readFileSync(path.join(root,'.'+game),'utf8');
const html=source.replace('function rememberMiss(question){',
  'globalThis.testAnswer=()=>reviewRun?reviewRun.questions[reviewRun.idx].question.a:qs[idx].a;\nfunction rememberMiss(question){');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+url.pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  if(url.pathname===game)return res.end(html);
  fs.createReadStream(file).pipe(res);
});

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+game);
    const tap=(id)=>page.locator('#'+id).tap();
    const question=()=>page.locator('#question').textContent();
    const choices=async()=> (await page.locator('.ans').allTextContents()).sort();
    const answer=async(right)=>{
      const value=await page.evaluate(()=>testAnswer());
      const opts=await page.locator('.ans').allTextContents();
      const index=opts.findIndex(x=>right?x===value:x!==value);
      assert.ok(index>=0);
      await page.locator('.ans').nth(index).tap();
    };
    const records=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('aobee_best_')||k.startsWith('aobee_stat_'))));
    await tap('start');
    await page.locator('#genreGrid .all').tap();
    await page.locator('.timebtn[data-time="5"]').tap();
    await tap('begin');
    const wrong=await question(), wrongOpts=await choices();
    await answer(false);await tap('next');
    const timed=await question(), timedOpts=await choices();
    await page.locator('#feedbackStamp').filter({hasText:'時間切れ'}).waitFor({state:'visible',timeout:9000});
    await tap('next');
    for(let i=0;i<8;i++){await answer(true);await tap('next');}
    assert.equal(await page.locator('#finalScore').textContent(),'800点');
    const initial=await records();
    assert.equal(initial.aobee_stat_plays,'1');
    assert.equal(initial.aobee_stat_correct,'8');
    assert.match(await page.locator('#reviewStart').textContent(),/2問/);
    const reviewButton=await page.locator('#reviewStart').boundingBox();
    assert.ok(reviewButton && reviewButton.y+reviewButton.height <= 844,'review CTA visible without scrolling on mobile');
    if(process.env.QUIZ_SCREENSHOTS) await page.screenshot({path:process.env.QUIZ_SCREENSHOTS+'/normal-result.png'});
    await tap('reviewStart');
    assert.equal(await question(),wrong);
    assert.deepEqual(await choices(),wrongOpts);
    assert.match(await page.locator('#quizMeta').textContent(),/時間制限なし/);
    assert.equal(await page.locator('#quizTimer').isVisible(),false);
    await tap('quizBack');
    assert.equal(await page.locator('#result').isVisible(),true);
    assert.deepEqual(await records(),initial);
    await tap('reviewStart');await answer(true);await tap('next');
    assert.equal(await question(),timed);
    assert.deepEqual(await choices(),timedOpts);
    await answer(false);await tap('next');
    assert.equal(await page.locator('#reviewScore').textContent(),'1 / 2問 正解');
    assert.match(await page.locator('#reviewAgain').textContent(),/1 問/);
    await tap('reviewAgain');assert.equal(await question(),timed);
    await answer(true);await tap('next');
    assert.equal(await page.locator('#reviewScore').textContent(),'1 / 1問 正解');
    assert.equal(await page.locator('#reviewAgain').isVisible(),false);
    assert.deepEqual(await records(),initial);
    await tap('reviewBack');
    assert.equal(await page.locator('#finalScore').textContent(),'800点');
    await tap('retry');assert.equal(await page.locator('#quizTimer').isVisible(),true);
    await tap('quizBack');await page.locator('.timebtn[data-time="0"]').tap();
    await tap('begin');
    for(let i=0;i<10;i++){await answer(true);await tap('next');}
    assert.equal(await page.locator('#reviewStart').isVisible(),false,'no review if all correct');
    assert.equal((await records()).aobee_stat_perfect,'1');
    await tap('change');
    await page.locator('.mode[data-v="e1"]').tap();
    await tap('begin');const endlessWrong=await question();
    await answer(false);await tap('next');
    const endless=await records();
    assert.match(await page.locator('#reviewStart').textContent(),/1問/);
    await tap('reviewStart');assert.equal(await question(),endlessWrong);
    await answer(true);await tap('next');
    assert.deepEqual(await records(),endless);
    assert.deepEqual(errors,[]);
    console.log('390px touch browser: actual timeout, exact missed questions/options, untimed retries, return, perfect and endless cases; main records untouched.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
