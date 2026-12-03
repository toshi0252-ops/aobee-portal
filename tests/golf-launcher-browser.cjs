const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {createReadStream} = require('node:fs');
const {createServer} = require('node:http');
const {once} = require('node:events');
const {chromium} = require('playwright');

(async () => {
  const executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(executablePath ? {executablePath} : {channel:'msedge'});
  const server = createServer((request,response) => {
    const uri = new URL(request.url,'http://localhost');
    const path = uri.pathname;
    if(path === '/games/aobee_golf.html') {
      response.writeHead(301,{location:'/games/aobee_golf'+uri.search});
      return response.end();
    }
    const file = path === '/' ? '/index.html' :
      path === '/games/aobee_golf' ? path+'.html' : path;
    const mime = file.endsWith('.js') ? 'text/javascript' :
      file.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8';
    const stream = createReadStream(resolve('.'+file));
    stream.once('open', () => { response.writeHead(200,{'content-type':mime}); stream.pipe(response); });
    stream.once('error', () => { response.writeHead(404); response.end(); });
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin = 'http://127.0.0.1:'+server.address().port;
  try {
    const ctx = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    let blockEmbed = false, blockEnhancement = false, fetchAttempts = 0, embedded = 0;
    const errors = [];
    ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    await ctx.route('**/*', async route => {
      const request = route.request(), uri = new URL(request.url());
      const path = uri.pathname;
      if(uri.origin !== origin) return route.abort();
      if(path === '/games/aobee_golf.html') {
        if(request.resourceType() !== 'document') {
          fetchAttempts++;
          return route.abort();
        }
        if(request.frame().parentFrame()) {
          embedded++;
          if(blockEmbed) return route.fulfill({status:503,body:'Unavailable'});
        }
      }
      if(path === '/assets/golf-short-putt11.js' && blockEnhancement) return route.abort();
      return route.continue();
    });

    const portal = await ctx.newPage();
    await portal.goto(origin+'/#games');
    const link = portal.locator('#grid').getByRole('link',{name:/^あおびーゴルフを遊ぶ/});
    assert.match(await link.getAttribute('href'),/aobee-golf\.html\?v=golf12$/);
    const [page] = await Promise.all([ctx.waitForEvent('page'),link.tap()]);
    const game = page.frameLocator('iframe');
    await page.locator('iframe[data-ready]').waitFor({state:'visible'});
    await game.getByRole('button',{name:'練習場へ'}).tap();
    await game.getByRole('button',{name:/^3mパット/}).tap();
    await game.locator('#shot').tap();
    await game.locator('#meterLabel').filter({hasText:'青い印の近くでゆっくり'}).waitFor();
    await game.locator('#shot').tap();
    await game.locator('#shot').filter({hasText:'インパクト'}).waitFor();
    await game.locator('#shot').tap();
    await game.getByRole('button',{name:'次の球へ'}).waitFor();
    assert.equal(fetchAttempts,0);
    assert(embedded > 0);

    blockEmbed = true;
    await page.reload();
    await page.getByText(/読み込めなかったよ/).waitFor();
    await page.getByRole('link',{name:'通常版で遊ぶ'}).tap();
    await page.waitForURL('**/games/aobee_golf?v=golf10');
    await page.getByRole('combobox',{name:'ラウンドのホール数'}).selectOption('3');
    await page.getByRole('button',{name:'ティーオフ'}).tap();
    await page.waitForFunction(() => !!localStorage.getItem('aobee-golf-v019-progress'));

    blockEmbed = false;
    blockEnhancement = true;
    await page.goto(origin+'/games/aobee-golf.html?v=golf12');
    await page.locator('iframe[data-ready]').waitFor({state:'visible'});
    await game.getByRole('button',{name:/^つづきから/}).waitFor();
    await game.getByRole('link',{name:'あおびーポータルへ'}).tap();
    await page.waitForURL('**/index.html#games');
    assert.deepEqual(errors,[]);
    console.log('PASS mobile: blocked fetch, redirect and short putt; direct fallback when embedded game fails; save continuity and portal return when enhancement fails');
  } finally { server.close(); await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1});
