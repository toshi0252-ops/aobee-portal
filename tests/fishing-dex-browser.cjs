// Usage: CHROMIUM_PATH=/path/to/chromium node tests/fishing-dex-browser.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const wrapper = '/games/aobee_pico_fishing_v68_portal.html';
const body = '/games/aobee_pico_fishing_v68_dual_guide.html';
const original = fs.readFileSync(path.join(root, '.' + body), 'utf8');
const testGame = original.replace('</body>', `<script>
window.testFishingCatch = function () {
  const f = fish.find(f => !['長靴','宝箱','アジ','キス'].includes(f.c.name));
  target = f; end(true); return f.c.name;
};
</script></body>`);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + name);
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  if (name === body) return res.end(testGame);
  fs.createReadStream(file).pipe(res);
});

const saveKey='aobee_fishing_dex_v1';
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const width of [320, 390]) {
      const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(key=>{
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({'アジ':{count:2,max:31.2},'宝箱':{count:1,max:0},'キス':{count:3,max:25}}));
      },saveKey);
      await page.goto('http://127.0.0.1:'+server.address().port+wrapper);
      const f=await (await page.locator('#gameFrame').elementHandle()).contentFrame();
      const view=()=>f.locator('button[data-panel="fishPanel"]').tap();
      const filter=id=>f.locator('[data-dex-stage="'+id+'"]');
      const entries=f.locator('.dexList .dexEntry');
      await view();
      assert.match(f.url(),/v=dex1$/);
      const before=await f.evaluate(key=>localStorage.getItem(key),saveKey);
      const counts=async()=>await f.locator('.dexFilter span').allTextContents();
      assert.deepEqual(await counts(),['あと 26 種類','あと 21 種類','あと 16 種類','あと 24 種類']);
      assert.equal(await entries.count(),32);
      assert.match(await entries.filter({hasText:'アジ'}).textContent(),/最大 31.2 cm ／ 2匹/);
      assert.match(await entries.filter({hasText:'キス'}).textContent(),/出現する釣り場なし/);
      assert.equal(await f.locator('.dexEntry.lock img').count(),0);
      await filter('awaji').tap();
      assert.equal(await filter('awaji').getAttribute('aria-pressed'),'true');
      assert.equal(await entries.count(),27);
      assert.equal(await entries.filter({hasText:'キス'}).count(),0);
      assert.ok((await f.locator('.dexEntry.lock .dexHabitat').allTextContents()).includes('淡路の海'));
      await filter('night').tap();assert.equal(await entries.count(),18);
      await filter('port').tap();assert.equal(await entries.count(),24);
      assert.equal(await f.evaluate(key=>localStorage.getItem(key),saveKey),before);
      if(process.env.FISH_SCREENSHOTS&&width===390){
        await page.screenshot({path:process.env.FISH_SCREENSHOTS+'/dex.png'});
      }
      await f.locator('#fishPanel .backBtn').tap();
      await f.locator('#menuStart').tap();
      const caught=await f.evaluate(()=>window.testFishingCatch());
      await f.locator('#topReturn').tap();
      await view();
      assert.match(await filter('all').textContent(),/あと 25 種類/);
      assert.ok(await entries.filter({hasText:caught}).count()>=1);
      const after=await f.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
      assert.equal(after[caught].count,1);
      assert.deepEqual(after['アジ'],{count:2,max:31.2});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('320/390px: wrapper launch, habitat filters, hidden unknown names, old records preserved and real catch refresh passed.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
