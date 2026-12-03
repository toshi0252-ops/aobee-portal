const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const raw=fs.readFileSync(path.join(__dirname,'../games/aobee_star_adventure_v01.html'),'utf8');
const html=raw.replace(' requestAnimationFrame(t=>{last=t;frame(t)});', ` window.testAobee={
  tick(n=1){for(let i=0;i<n;i++)update(STEP);draw()},
  place(x,y=FLOOR-82){Object.assign(player,{x,y,vx:0,vy:0,grounded:true,groundPlat:null});invincible=100;intro=0},
  setRight(v){keys.right=v},
  standLift(){Object.assign(player,{x:moving.x+25,y:moving.y-player.h,vx:0,vy:0,grounded:true,groundPlat:moving})},
  simBossWin(){defeatBoss()},
  state(){return {x:player.x,y:player.y,h:player.h,steps:s40.steps?.filter(p=>p.active).length,plat:platforms.length, liftIsSolid:platforms.includes(moving),
     liftY:moving.y,liftOn:s40.liftOn, arena:s40.arena,gate:bossGateOpen, before:bossIntroStep, after:bossOutroStep,boss:boss.active, dead:boss.dead,finished,
     bridge:hasStageGear&&gearBridge.active,falls:icicles.length, canGear:hasStageGear,
     gearX:gearNode.x, finishX:FINISH_X, gearEffect:msg.textContent, bossScript:bossTalk?.pre[bossIntroStep], linkedBelts:conveyorZones.filter(linkedAffects).length,
     endingPage, signTexts:signs.map(s=>s.text), light:storyText.textContent, layout:platforms.map(p=>[p.x,p.y,p.w,p.active!==false]), stars:starItems.length,resonance:resonanceStars.length};
  }
 };`);
assert.notEqual(html,raw);

let elements, c, fifo;
const noop=()=>{};
const mockCtx=new Proxy({},{get(t,k){return t[k]??(()=>mockCtx)},set(t,k,v){t[k]=v;return true}});
const el=()=>{const sets=new Set(),ev={};return {
  textContent:'',hidden:false,firstChild:{nodeValue:''},onclick:null,dataset:{},
  classList:{add:x=>sets.add(x),remove:x=>sets.delete(x),contains:x=>sets.has(x),toggle:(x,v)=>v?sets.add(x):sets.delete(x)},
  addEventListener:(n,f)=>ev[n]=f,ev,querySelectorAll:()=>[],setAttribute:noop,focus:noop,getContext:()=>mockCtx,getBoundingClientRect:()=>({width:844,height:390})
}};
const event={preventDefault:noop,pointerId:1};
function loadVM(s){
 elements=new Map();fifo=[];const elem=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)};
 const fakeAudio=new Proxy({gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop},frequency:{setValueAtTime:noop},state:'running',currentTime:0,addEventListener:noop,getChannelData:()=>new Float32Array(16000)},{get(t,k){return t[k]??(()=>fakeAudio)}});
 c=vm.createContext({URLSearchParams,location:{pathname:'/games/aobee_star_adventure_v01.html',search:s?'?stage='+s:'',hash:'',reload:noop},devicePixelRatio:1,performance:{now:()=>250},document:{querySelector:elem,createElement:el},window:{AudioContext:function(){return fakeAudio}},Image:class {},addEventListener:(name,f)=>{if(name==='pointerup')c.pointerUp=f},removeEventListener:noop,requestAnimationFrame:noop,setTimeout:f=>fifo.push(f),setInterval:noop,clearTimeout:noop});
 vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);c.testAobee=c.window.testAobee;
 while(fifo.length)fifo.shift()();
}
const errs=[];
const p={
 evaluate(fn,arg){c.testArg=arg;const result=vm.runInContext('('+fn.toString()+')(testArg)',c);return typeof result==='object'&&result!==null?JSON.parse(JSON.stringify(result)):result},
 async tap(x){const a=elements.get(x);assert.ok(a,x);a.onclick?.();a.ev.pointerdown?.(event);c.pointerUp?.(event)},
 locator(x){return {textContent:async()=>elements.get(x).textContent,waitFor:async()=>{while(fifo.length)fifo.shift()();assert.ok(elements.get('#storyOverlay').classList.contains('open'));}}}
};
(async()=>{ const load=async s=>loadVM(s);
 const evaluate=(fn,arg)=>p.evaluate(fn,arg), tick=n=>evaluate(n=>testAobee.tick(n),n), state=()=>evaluate(()=>testAobee.state()), place=(x,y)=>evaluate(([x,y])=>testAobee.place(x,y),[x,y]), key=async selector=>{await p.tap(selector);await tick(1)};
 await load(null);await p.tap('#startGame');assert.match(await p.locator('#storyTitle').textContent(),/草原/);await p.tap('#storyNext');await tick(350);await key('#jump');assert.ok((await state()).y<528);
 for(const s of [36,37,38,39,40]){
  await load(s);
  if(s===36){assert.match(await p.locator('#storyText').textContent(),/光がどこへ/);await p.tap('#storyNext')}
  await tick(1);let st=await state();assert.equal(st.stars,12);assert.equal(st.resonance,3);
  if(s===36||s===37||s===39)assert.equal(st.canGear,false);
  if(s===38){await place(st.gearX-32);await key('#gearAction');st=await state();assert.equal(st.bridge,true);assert.equal(st.linkedBelts,2);assert.match(st.gearEffect,/ベルトが遅く/);}
  if(s===39){await place(160);st=await state();assert.ok(st.liftIsSolid);const before=st.layout.find(x=>x[1]===555)[0];await tick(130);assert.notEqual((await state()).layout.find(x=>x[1]===555)[0],before)}
 }
 let st=await state(), n=st.plat;assert.ok(n<=20);assert.equal(st.arena,false);assert.equal(st.bridge,false);assert.equal(st.before,-1);
 await place(3500);await tick(1);assert.equal((await state()).bridge,false);
 await place(3428);await key('#gearAction');assert.equal((await state()).bridge,true);
 await place(4488);await key('#gearAction');assert.equal((await state()).liftOn,true);
 await evaluate(()=>testAobee.standLift());await tick(100);st=await state();assert.ok(st.liftY<480);assert.ok(Math.abs(st.y+st.h-st.liftY)<2);
 await place(5785); await tick(1);st=await state();assert.equal(st.arena,false);assert.equal(st.gate,false);assert.equal(st.before,-1);assert.ok(st.x<=5780);
 await place(5588);await key('#gearAction');st=await state();assert.equal(st.steps,5);assert.equal(st.arena,true);
 await place(5785);await tick(1);st=await state();assert.equal(st.before,0);assert.match(st.bossScript[0],/ノクス/);assert.equal(st.boss,false);
 for(const button of ['#jump','#starAction','#gearAction','#jump'])await key(button);
 st=await state();assert.equal(st.before,-1);assert.equal(st.gate,true);await tick(1);assert.equal((await state()).boss,true);
 await place(st.finishX+2);await tick(1);assert.equal((await state()).finished,false);
 await evaluate(()=>testAobee.simBossWin());assert.equal((await state()).after,0);
 await place(st.finishX+3);await key('#starAction');assert.equal((await state()).finished,false);await key('#gearAction');await tick(2);assert.equal((await state()).finished,true);
 await p.locator('#storyOverlay.open').waitFor();assert.match(await p.locator('#storyText').textContent(),/光は城から七つの世界へ/);await p.tap('#storyNext');await key('#gearAction');assert.equal((await state()).endingPage,1);
 assert.deepEqual(errs,[]);
 console.log('PASS (engine, emulated touch events): title/start/jump; World 8 artwork overlay & stage initialization, 8-3 gear and both belts, 8-4 real moving platform, 8-5 bridge, rider lift, locked door, activated arena, multi-button pre/post dialogue, boss-gated clear, ending.');
})().catch(e=>{console.error(e);process.exitCode=1})
