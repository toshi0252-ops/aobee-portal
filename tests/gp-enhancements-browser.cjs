const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {once}=require('node:events');
const {createReadStream,readFileSync}=require('node:fs');
const path=require('node:path');
const {createServer}=require('node:http');
// Usage: CHROMIUM_PATH=/path/to/chromium node tests/gp-enhancements-browser.cjs
const root=path.resolve(__dirname,'..');
const gamePath='/games/aobee_grand_prix_v47_visual_lobby.html';
const server=createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
 if(pathname===gamePath){
  const s=readFileSync(file,'utf8');
  const hook=`
   globalThis.test = {
     info:()=>({course:courseType,position:car.idx, charge:R.driftCharge, stage:R.driftStage, boost:R.boost, steer:keys.right, drift:keys.drift, speed:car.v,
      signs:curveGuides?.signs.length, rendered:sprites.filter(s=>s.kind==='curveGuide').map(s=>[s.x,s.y,s.ref.dir]), rivals:rivals.length,
      laps:el.lap.textContent,rank:el.rank.textContent,boxes:boxes.length,options:[...el.mode.options].map(o=>o.value)}),
     step(n=1){
       for(let i=0;i<n;i++){
         car.x=road[0].x;car.y=road[0].y;car.idx=0;
         car.a=Math.atan2(road[1].y-car.y,road[1].x-car.x);car.v=150;update(1/60);
       }
     },
     begin(){countdown=0;updateHud();},
     ghostLoaded:()=>R.ghost?.length>20 && !!ghostPos(),
     showGuides(){
       // Find a representative approach with the driver's centered tangent view.
       const n=road.length;
       function lookAt(i){
         car.idx=i;car.x=road[i].x;car.y=road[i].y;
         const next=road[(i+1)%n], prev=road[(i+n-1)%n];
         car.a=Math.atan2(next.y-prev.y,next.x-prev.x);car.v=90;
         view.back=TUNE.camBack;view.fov=1;updateView(0.1);
         render();
         const boards=sprites.filter(s=>s.kind==='curveGuide');
         if(new Set(boards.map(s=>s.ref.dir)).size>1)throw Error('conflicting board directions');
         return boards.filter(s=>s.x>32 && s.x<288 && s.k>0.85);
       }
       const previews = [];
       for(const dir of [-1,1]){
         let count=0;
         for(let i=0;i<n;i+=2){
           if(lookAt(i).some(s=>s.ref.dir===dir)){count++;if(count===1)previews.push([dir,i]);}
         }
       }
       if(previews.length)lookAt(previews[0][1]);
       return previews;
     },
     finishPractice(){
       const n=road.length;
       // Feed positions along the actual course; leave the checkpoint/finish/storage logic untouched.
       for(let j=0;j<=n;j+=2){
         const i=j%n, next=road[(i+1)%n];
         car.idx=i;car.x=road[i].x;car.y=road[i].y;
         car.a=Math.atan2(next.y-car.y,next.x-car.x);car.v=0;update(1/30);
       }
       updateHud();
     }
   };
  `;
  res.setHeader('Content-Type',mime['.html']);
  res.end(s.replace(/\}\)\(\);\s*<\/script>\s*<\/body>/,hook+'})();</script></body>'));
  return;
 }
 const stream=createReadStream(file);
 stream.on('open',()=>{res.setHeader('Content-Type', mime[path.extname(file)]||'application/octet-stream');stream.pipe(res);});
 stream.on('error',()=>{res.writeHead(404);res.end();});
});
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await c.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.fulfill({body:''}));
  await c.addInitScript(()=>{if(location.pathname.endsWith('v47_visual_lobby.html')) window.requestAnimationFrame=()=>0;});
  const p=await c.newPage();await p.goto(origin+'/#games');
  const link=p.locator('#grid').getByRole('link',{name:/^あおびー GRAND PRIXを遊ぶ/});
  assert.match(await link.getAttribute('href'),/race47e$/);
  const [race]=await Promise.all([c.waitForEvent('page'),link.tap()]);
  const f=await (await race.locator('#gameFrame').elementHandle()).contentFrame();
  const start=f.locator('#start'),mode=f.locator('#raceMode'),course=f.locator('#course');
  await start.tap();await f.evaluate(()=>test.begin());
  const cdp=await c.newCDPSession(race);
  const pt=async (k,id)=>{const x=await f.locator('[data-key="'+k+'"]').boundingBox();assert.ok(x.y>=0&&x.y+x.height<=844,k+' visible');return {x:x.x+x.width/2,y:x.y+x.height/2,id};};
  const d=await pt('drift',1),s=await pt('right',2);
  const event=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await event('touchStart',[d]);await event('touchStart',[d,s]);
  await f.evaluate(()=>test.step(36));assert.equal((await f.evaluate(()=>test.info())).stage,1);
  await event('touchEnd',[s]);await f.evaluate(()=>test.step(5));assert.equal((await f.evaluate(()=>test.info())).steer,false);
  await event('touchEnd');await f.evaluate(()=>test.step());assert.equal((await f.evaluate(()=>test.info())).boost,0.9);
  console.log('Portal launch and multi-touch mini-turbo pass.');
  for(const [type,count,dirs] of [['coast',9,[1]],['star',29,[-1,1]]]){
    await f.locator('#reset').tap();await course.selectOption(type);await start.tap();await f.evaluate(()=>test.begin());
    const shown = await f.evaluate(()=>test.showGuides());
    assert.ok(dirs.every(n=>shown.some(([d])=>d===n)),type+': visible direction');
    assert.equal((await f.evaluate(()=>test.info())).signs,count);

  }
  console.log('Visible roadside sign sprites on coast and star in the 390px game iframe.');
  await f.locator('#reset').tap();
  await f.evaluate(()=>localStorage.setItem('aobee_gp_records',JSON.stringify({star:{best:81,bestLap:25}})));
  await mode.selectOption('practice');assert.equal(await course.inputValue(),'meadow');assert.equal(await course.isDisabled(),true);
  await start.tap();await f.evaluate(()=>test.begin());
  assert.equal(await f.locator('#lapBig').textContent(),'1 / 1');
  assert.equal(await f.locator('#rankTile').isVisible(),false);
  assert.equal(await f.locator('[data-key="item"]').isVisible(),false);
  const practice=await f.evaluate(()=>test.info());
  assert.deepEqual([practice.rivals,practice.boxes,practice.signs],[0,0,undefined]);
  await f.evaluate(()=>test.finishPractice());
  assert.match(await f.locator('#panelTitle').textContent(),/完走/);
  assert.equal(await start.textContent(),'もう一周走る');
  const saved=await f.evaluate(()=>JSON.parse(localStorage.getItem('aobee_gp_practice_meadow_v1')));
  assert.ok(saved.best>0&&saved.ghost.length>20);
  assert.deepEqual(await f.evaluate(()=>JSON.parse(localStorage.getItem('aobee_gp_records'))),{star:{best:81,bestLap:25}});
  await start.tap();await f.evaluate(()=>test.begin());
  assert.equal(await f.evaluate(()=>test.ghostLoaded()),true);
  await f.locator('#reset').tap();await mode.selectOption('single');
  assert.equal(await course.inputValue(),'star');assert.equal(await course.isEnabled(),true);
  await start.tap();await f.evaluate(()=>test.begin());
  const standard=await f.evaluate(()=>test.info());
  assert.deepEqual([standard.laps,standard.rivals,standard.boxes],['1 / 3',3,12]);
  await race.reload();
  const f2=await (await race.locator('#gameFrame').elementHandle()).contentFrame();
  await f2.locator('#raceMode').selectOption('practice');await f2.locator('#start').tap();
  await f2.evaluate(()=>test.begin());assert.equal(await f2.evaluate(()=>test.ghostLoaded()),true);
  console.log('Practice menu, 1-lap finish, no CPU/items, independent saved ghost, retry and reload pass.');
  assert.deepEqual(errors,[]);
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
