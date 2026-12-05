// Engine route regression: no placement, damage suppression, combat shortcuts, or geometry changes.
// Each stage starts at its normal spawn; the test stops after the normal goal or active boss.
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const raw=fs.readFileSync(process.argv[2]||path.join(__dirname,'../games/aobee_star_adventure_v01.html'),'utf8');
const html=raw.replace(' requestAnimationFrame(t=>{last=t;frame(t)});', ` window.testAobee={
 setupBoss(edge){
  showBossRoom();bossGateOpen=true;bossIntroStep=-1;
  Object.assign(boss,{x:edge<0?BOSS_LEFT:edge>0?BOSS_RIGHT-boss.w:BOSS_LEFT+320,active:true,state:'stunned',stateTime:1.5,inv:0});
  Object.assign(player,{x:boss.x+boss.w/2-player.w/2,y:boss.y-player.h+12,vy:600,vx:0,grounded:false});
  return {hp:boss.hp,heart:hearts};
 },
 stats(){return {hp:boss.hp,grace:boss.stompGrace,heart:hearts,vx:player.vx,dir:player.facing,dead:boss.dead}},
 safe(){Object.assign(player,{x:BOSS_LEFT+25,y:FLOOR-player.h,vy:0,vx:0,grounded:true})},
 collide(){
  Object.assign(boss,{x:BOSS_LEFT+320,state:'idle',timer:2});
  Object.assign(player,{x:boss.x+boss.w/2-player.w/2,y:boss.y+5,vy:0,vx:0,grounded:false})
 },
 collect(kind,i){
  const item=kind==='stars'?starItems[i]:kind==='resonance'?resonanceStars[i]:chest;
  const isChest=kind==='chest';
  const x=isChest?item.x+item.w/2:item.x;
  const support=platforms.filter(p=>p.active!==false&&p!==moving&&p.x+12<x&&x<p.x+p.w-12&&p.y>=item.y).sort((a,b)=>a.y-b.y)[0];
  if(!support)throw Error('No solid support '+stageIndex+' '+kind+' '+x);
  if(!isChest&&Math.abs(support.y-player.h/2-item.y)>(kind==='stars'?54:58))throw Error('Item too high from support '+stageIndex+' '+kind+' '+x);
  Object.assign(player,{x:x-player.w/2,y:support.y-player.h,vx:0,vy:0,grounded:true});
  update(STEP);return isChest?chestOpen:item.taken;
 },
 data(){return {
 stageNo,stageName,worldNo,boss:bossStage,door:bossDoorStop,goal:FINISH_X,cp:checkpoint.x,
 gear:[gearNode.x,gearNode.y,hasStageGear,gearBridge.x,gearBridge.w,platforms.includes(gearBridge)],
 moving:{...moving,solid:platforms.includes(moving)},
 P:platforms.map(p=>({...p,moving:p===moving,bridge:p===gearBridge})),S:starItems.map(p=>[p.x,p.y]),R:resonanceStars.map(p=>[p.x,p.y]),chest,
 E:enemies.map(e=>[e.x,e.y,e.type]),windZones,waterZones,conveyorZones,currentZones,vineZones,sporeZones,poisonZones,lavaZones,icicles,bombs,signs
 }},
 foes(){return enemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y}))}, close(){closeStory()}, get(){return {x:player.x,y:player.y,feet:player.y+player.h,vx:player.vx,vy:player.vy,on:player.grounded,gameOver,dead:boss.dead,boss:boss.active,finished,room:bossRoom,door:enterReady()&&doorClose(),exit:bossRoom&&boss.dead&&bossOutroStep<0&&exitClose(),dialogue:bossIntroStep>=0||bossOutroStep>=0,active:gearNode.active,charge,hearts,bridge:gearBridge.active,checkpointActive,arena:s40.arena,groundPlat:player.groundPlat?.x??null}},
 ctl({right,left,jump,dash,gear,star,step=1}){const was=keys.jump;Object.assign(keys,{right:!!right,left:!!left,jump:!!jump,dash:!!dash});if(!was&&jump)pressed.jump=true;if(gear)pressed.gear=true;if(star)pressed.star=true;for(let i=0;i<step;i++)update(STEP)},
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

const ids=[5,10,15,20,25,30,35,40];
const counts={5:[11,2,'chest'],10:[11,2,'chest'],15:[10,11],20:[10,11],25:[8,10,11],30:[11]};
for(const id of ids){
 loadVM(id);let a=c.testAobee;a.close();a.ctl({step:200});
 const d=a.data();assert.equal(d.S.length,12);assert.equal(d.R.length,3);
 assert.ok(d.S.every(([x])=>x<=d.door-50),'ordinary stars '+id);
 assert.ok(d.R.every(([x])=>x<=d.door-50),'resonance stars '+id);
 assert.ok(d.chest.x+d.chest.w<=d.door,'chest '+id);
 for(const [j,i] of (counts[id]||[]).entries()){
  assert.ok(a.collect(i==='chest'?'chest':((id===5||id===10)&&j===1)?'resonance':'stars',i),id+' collect '+i)
 }
 for(const edge of [-1,0,1]){
  loadVM(id);a=c.testAobee;a.close();a.ctl({step:200});
  const before=a.setupBoss(edge);
  a.ctl({step:3});
  assert.equal(a.stats().hp,before.hp-1,id+' boss stomp '+edge);
  assert.equal(a.stats().heart,before.heart);
  assert.ok(a.stats().grace>.9);
  if(edge)assert.ok(a.stats().vx*-edge>0);
  a.collide();a.ctl({step:1});assert.equal(a.stats().heart,before.heart,'contact during grace '+id);
  a.safe();a.ctl({step:145});assert.equal(a.stats().grace,0);
  const remaining=a.stats().heart;
  a.collide();a.ctl({step:1});assert.equal(a.stats().heart,remaining-1,'normal contact after grace '+id);
 }
 console.log('PASS stage '+id+': 12+3 collectible coordinates, moved items takeable, 3 stomp cases, normal damage remains');
}
