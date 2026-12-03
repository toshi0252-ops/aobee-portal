const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {readFileSync}=require('node:fs');
const legacy='/games/oshite_aobee_superhard_reina_v15_hint';
// Model an edge or client still serving the pre-workshop script and styles.
const oldJs=readFileSync('assets/puzzle-polish.js','utf8').split('// Optional expert route:')[0];
const oldCss=readFileSync('assets/puzzle-polish.css','utf8').split('#aobeeWorkshop')[0];
(async()=>{
  const exe=process.env.CHROMIUM_PATH;
  const browser=await chromium.launch(exe?{executablePath:exe}:{channel:'msedge'});
  try {
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const requests=[];
    await ctx.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.origin!=='https://portal.test') return r.abort();
      requests.push(u.pathname+u.search);
      const headers={'cache-control':'public, max-age=31536000'};
      if(u.pathname==='/assets/puzzle-polish.js')return r.fulfill({body:oldJs,headers,contentType:'text/javascript'});
      if(u.pathname==='/assets/puzzle-polish.css')return r.fulfill({body:oldCss,headers,contentType:'text/css'});
      const p=u.pathname==='/'?'/index.html':u.pathname===legacy?legacy+'.html':u.pathname;
      await r.fulfill({path:resolve('.'+p),headers}).catch(()=>r.fulfill({status:404,body:'Not found'}));
    });
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('https://portal.test'+legacy+'?v=workshop17');
    await page.evaluate(()=>localStorage.setItem(TUTORIAL_KEY,'shown'));
    await page.getByRole('button',{name:/^超むず 覚悟/}).tap();
    assert.equal(await page.locator('#aobeeWorkshop').count(),0,'old asset reproduces the missing button');
    assert.equal(await page.locator('#stageGrid button').count(),10);
    await page.goto('https://portal.test/');
    const card=page.locator('a.lib-card').filter({hasText:'押して！あおびー'});
    const start=requests.length;
    const [game]=await Promise.all([ctx.waitForEvent('page'),card.tap()]);
    game.on('pageerror',e=>errors.push(e.message));
    await game.getByRole('button',{name:/^超むず 覚悟/}).tap();
    await game.getByRole('button',{name:/あおびーの挑戦状 · 全5面/}).tap();
    assert.equal(await game.locator('#stageGrid button').count(),5);
    await game.getByRole('button',{name:/押し戻しの間/}).tap();
    assert.equal(await game.locator('#board[role=grid] .cell').count(),49);
    await game.getByRole('button',{name:'上へ移動'}).tap();
    assert.equal(await game.locator('#moves').textContent(),'1');
    assert(requests.slice(start).includes('/assets/puzzle-workshop18.js'));
    assert(!requests.slice(start).includes('/assets/puzzle-polish.js'));
    assert.deepEqual(errors,[]);
    console.log('PASS mobile: stale legacy asset reproduced, new portal path uses distinct assets, five stages and board input verified');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
