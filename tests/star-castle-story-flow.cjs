const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=fs.existsSync(path.join(__dirname,'games'))?__dirname:path.dirname(__dirname);
const raw=fs.readFileSync(path.join(root,'games/aobee_star_adventure_v01.html'),'utf8');
const html=raw.replace(' requestAnimationFrame(t=>{last=t;frame(t)});', ` window.testAobee={
  tick(n=1){for(let i=0;i<n;i++)update(STEP);draw()},
  place(x,y=FLOOR-82){Object.assign(player,{x,y,vx:0,vy:0,grounded:true,groundPlat:null});invincible=100;intro=0},
  simBossWin(){defeatBoss()},
  simLoss(){triggerGameOver()},
  state(){return {x:player.x,y:player.y,h:player.h,room:bossRoom,fade:roomFade?.t??null,door:bossDoorStop,exit:exitSpot(),camera,bossLeft:BOSS_LEFT,bossRight:BOSS_RIGHT,
     steps:s40.steps?.filter(p=>p.active).length,plat:platforms.length, liftIsSolid:platforms.includes(moving),liftX:moving.x,
     liftY:moving.y,liftOn:s40.liftOn, arena:s40.arena,gate:bossGateOpen, before:bossIntroStep, after:bossOutroStep,boss:boss.active,dead:boss.dead,finished,
     bridge:hasStageGear&&gearBridge.active,fallCount:icicles.length, canGear:hasStageGear, floor:FLOOR, dropEnemies:enemies.filter(e=>e.alive).length,
     gearX:gearNode.x, finishX:FINISH_X, gearEffect:msg.textContent, bossScript:bossTalk?.pre[bossIntroStep], linkedBelts:conveyorZones.filter(linkedAffects).length,
     checkpointX:checkpoint.x, stars:starItems.map(s=>s.x),resonance:resonanceStars.length, endingPage, part:stageNo, photo:storyArt.getAttribute('src'),
     roomPlatforms:platforms.map(p=>[p.x,p.y,p.w,p.active!==false])
  }},ride(){Object.assign(player,{x:moving.x+25,y:moving.y-player.h,vx:0,vy:0,grounded:true,groundPlat:moving})}
 };`);
assert.notEqual(html,raw);
(async()=>{
const b=await chromium.launch({...(process.env.AOBEE_CHROMIUM?{executablePath:process.env.AOBEE_CHROMIUM}:{}),args:['--no-sandbox']});
try {
 const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const p=await ctx.newPage(),errs=[];
 const game='http://localhost:8188/games/aobee_star_adventure_v01.html';
 p.on('pageerror',e=>errs.push(String(e)));
 await p.route('http://localhost:8188/**',route=>{
  const u=new URL(route.request().url());
  if(u.pathname.endsWith('.html'))return route.fulfill({contentType:'text/html',body:html});
  if(u.pathname.startsWith('/assets/adventure-story/'))return route.fulfill({contentType:'image/webp',path:path.join(root,u.pathname.slice(1))});
  return route.fulfill({status:404,body:''});
 });
 const load=async s=>{await p.goto(game+(s?'?stage='+s:'')); await p.waitForFunction(()=>window.testAobee)};
 const evaluate=(fn,arg)=>p.evaluate(fn,arg),tick=n=>evaluate(n=>testAobee.tick(n),n),state=()=>evaluate(()=>testAobee.state()),place=(x,y)=>evaluate(([x,y])=>testAobee.place(x,y),[x,y]),key=async selector=>{await p.tap(selector);await tick(1)};
 const photo=async()=>{await p.locator('#storyOverlay.open').waitFor();await p.waitForFunction(()=>document.querySelector('#storyArt').naturalWidth>=1400);const st=await state();assert.match(st.photo,/\.webp$/);return st.photo};
 await load(null);await p.tap('#startGame');assert.match(await photo(),/world-1-meadow/);await p.tap('#storyNext');await tick(350);await key('#jump');assert.ok((await state()).y<528);
 const art=new Set();
 for(let s=1;s<=40;s++){
  await load(s); art.add(await photo());
  const st=await state();assert.match(await p.locator('#storyKicker').textContent(),new RegExp(st.part));
  assert.equal(st.stars.length,12);assert.equal(st.resonance,3);
  await p.tap('#storyNext');assert.equal(await p.locator('#storyOverlay').getAttribute('aria-hidden'),'true');
 }
 assert.equal(art.size,8);
 for(const s of [6,33,34,36]){
  await load(s);await p.tap('#storyNext');const st=await state();
  assert.ok(st.roomPlatforms.some(([x,y,w,active])=>active&&y===st.floor&&st.checkpointX+30>=x&&st.checkpointX+94<=x+w),`checkpoint s${s}`);
 }
 for(const s of [11,12,13,14]){
  await load(s);await p.tap('#storyNext');const st=await state();await place(st.finishX+3);await tick(1);assert.equal((await state()).finished,true);
  await key('#gearAction');await p.locator('#clearNext').click();await p.waitForURL('**?stage='+(s+1)+'&v=0298');await photo();
 }
 await load(38);await p.tap('#storyNext');let st=await state();await place(st.gearX-32);await key('#gearAction');st=await state();
 assert.equal(st.bridge,true);assert.equal(st.linkedBelts,2);
 await load(39);await p.tap('#storyNext');await place(160);st=await state();assert.ok(st.liftIsSolid);const before=st.liftX;await tick(130);assert.notEqual((await state()).liftX,before);
 for(const s of [5,10,15,20,25,30,35,40]){
  await load(s);await photo();await p.tap('#storyNext');let st=await state();const orig=st.plat;
  if(s===40){
   await place(3428);await key('#gearAction');assert.equal((await state()).bridge,true);
   await place(4488);await key('#gearAction');assert.equal((await state()).liftOn,true);
   await evaluate(()=>testAobee.ride());await tick(100);st=await state();assert.ok(Math.abs(st.y+st.h-st.liftY)<2);
   await place(st.door+6);await tick(1);assert.equal(await p.locator('#roomDoorAction').isVisible(),false);
   await place(5588);await key('#gearAction');assert.equal((await state()).steps,5);
  }
  await place(st.door+6);await tick(2);st=await state();assert.equal(st.before,-1);assert.equal(st.room,false);assert.ok(st.x<=st.door);
  if(s===5){await p.tap('#roomDoorAction');await tick(1)}else await key('#gearAction');
  assert.equal((await state()).fade,0);await tick(32);st=await state();assert.equal(st.room,true);assert.notEqual(st.plat,orig);assert.equal(st.boss,false);assert.equal(st.before,-1);
  await tick(40);st=await state();assert.equal(st.before,0);assert.equal(st.fade,null);const steps=s===40?4:3;
  for(let i=0;i<steps;i++)await key(['#jump','#starAction','#gearAction'][i%3]);
  await tick(1);st=await state();assert.equal(st.before,-1);assert.equal(st.gate,true);assert.equal(st.boss,true);
  if(s===40){await evaluate(()=>testAobee.simLoss());await tick(220);st=await state();assert.equal(st.room,true);assert.equal(st.before,-1);assert.equal(st.boss,true);}
  await place(st.bossLeft-20);await tick(1);assert.ok((await state()).x>=st.bossLeft);
  await evaluate(()=>testAobee.simBossWin());st=await state();assert.equal(st.after,0);
  await key('#starAction');await key('#gearAction');assert.equal((await state()).after,-1);
  await place(st.exit);await tick(1);await p.tap('#roomDoorAction');await tick(72);st=await state();assert.equal(st.room,false);assert.equal(st.plat,orig);assert.equal(st.finished,false);
  await place(st.finishX+3);await tick(2);assert.equal((await state()).finished,true);
  await photo();assert.match(await p.locator('#storyTitle').textContent(),/星の記憶/);
  if(s===40){await p.tap('#storyNext');await p.tap('#clearNext');assert.equal((await state()).endingPage,1);}
 }
 assert.deepEqual(errs,[]);
 console.log('PASS: 40 touch stage openings decode 8 source images; 4 sea stage GEAR advances; safe checkpoints; castle belt, ferry, and lift; all 8 bosses enter/exit through distinct rooms, gated conversation and combat, retries, and finale.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
