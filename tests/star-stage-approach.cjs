// Engine route regression: no placement, damage suppression, combat shortcuts, or geometry changes.
// Each stage starts at its normal spawn; the test stops after the normal goal or active boss.
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const raw=fs.readFileSync(process.argv[2]||path.join(__dirname,'../games/aobee_star_adventure_v01.html'),'utf8');
const html=raw.replace(' requestAnimationFrame(t=>{last=t;frame(t)});', ` window.testAobee={
 data(){return {
 stageNo,stageName,worldNo,boss:bossStage,door:bossDoorStop,goal:FINISH_X,cp:checkpoint.x,
 gear:[gearNode.x,gearNode.y,hasStageGear,gearBridge.x,gearBridge.w,platforms.includes(gearBridge)],
 moving:{...moving,solid:platforms.includes(moving)},
 C:playFirstSurfaces.map(p=>({...p})),P:platforms.map(p=>({...p,moving:p===moving,bridge:p===gearBridge})),S:starItems.map(p=>[p.x,p.y]),R:resonanceStars.map(p=>[p.x,p.y]),chest,
 E:enemies.map(e=>[e.x,e.y,e.type]),windZones,waterZones,conveyorZones,currentZones,vineZones,sporeZones,poisonZones,lavaZones,icicles,bombs,signs
 }},
 input(){return {left:keys.left,right:keys.right,jump:keys.jump,buffered:pressed.jump}},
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
  addEventListener:(n,f)=>ev[n]=f,ev,querySelectorAll:()=>[],setAttribute:noop,focus:noop,getContext:()=>mockCtx,getBoundingClientRect:()=>({left:0,width:844,height:390})
}};
const event={preventDefault:noop,pointerId:1};
function loadVM(s){
 elements=new Map();fifo=[];const elem=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)};
 const fakeAudio=new Proxy({gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop},frequency:{setValueAtTime:noop},state:'running',currentTime:0,addEventListener:noop,getChannelData:()=>new Float32Array(16000)},{get(t,k){return t[k]??(()=>fakeAudio)}});
 c=vm.createContext({URLSearchParams,location:{pathname:'/games/aobee_star_adventure_v01.html',search:s?'?stage='+s:'',hash:'',reload:noop},devicePixelRatio:1,performance:{now:()=>250},document:{querySelector:elem,createElement:el},window:{AudioContext:function(){return fakeAudio}},Image:class {},addEventListener:(name,f)=>{if(name==='pointerup')c.pointerUp=f},removeEventListener:noop,requestAnimationFrame:noop,setTimeout:f=>fifo.push(f),setInterval:noop,clearTimeout:noop});
 vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);c.testAobee=c.window.testAobee;
 while(fifo.length)fifo.shift()();
}
const mode=process.argv[3]||'all';
if(mode==='all'){
 loadVM(1);const a=c.testAobee;a.close();
 a.ctl({step:400});a.ctl({right:true,step:164});a.ctl({step:75});
 const catchState=a.get(), first=a.data();
 assert.ok(catchState.on&&catchState.feet===686&&catchState.hearts===3,'Missed first jump should be caught without damage');
 a.ctl({right:true,jump:true,step:82});a.ctl({step:50});
 const recovered=a.get();
 assert.ok(recovered.on&&recovered.x>first.C[1].x&&recovered.x<first.C[1].x+first.C[1].w,'Recover from the lower shelf with ordinary movement and jump');
 const pad=elements.get('#movePad'), jump=elements.get('#jump');
 const p=(pointerId,clientX)=>({pointerId,clientX,preventDefault:noop});
 pad.ev.pointerdown(p(11,650));jump.ev.pointerdown(p(12,760));
 assert.ok(a.input().right&&a.input().jump&&a.input().buffered,'Movement and jump coexist on distinct pointers');
 pad.ev.pointermove(p(11,422));
 assert.ok(!a.input().left&&!a.input().right&&a.input().jump,'Dragging across center releases direction only');
 pad.ev.pointermove(p(11,85));c.pointerUp(p(12,760));
 assert.ok(a.input().left&&!a.input().right&&!a.input().jump,'Left remains held when jump finger is released');
 c.pointerUp(p(11,85));
 assert.ok(!a.input().left&&!a.input().right&&!a.input().jump,'Release clears the last held control');
}
const WAYS=[
 {width:32, dash:true,  jumpDur:39, attack:true},
 {width:13, dash:true,  jumpDur:43, attack:true},
 {width:47, dash:true,  jumpDur:34, attack:false},
 {width:11, dash:false, jumpDur:30, attack:true},
 {width:51, dash:false, jumpDur:43, attack:true},
 {width:65, dash:true,  jumpDur:35, attack:true},
];
function run(id,w){
 loadVM(id);const a=c.testAobee;a.close();const d=a.data();let tick=0,hold=0,max=0,armed=false,prev=0,iterations=14500;const visited=new Set();let startOil=0,gearCount=0;
 const initialFloor=d.P.filter(p=>p.y===610&&p.w>0&&!p.bridge&&p.active!==false).sort((a,b)=>a.x-b.x);
 const pits=[];
 for(let i=0;i<initialFloor.length-1;i++){const end=initialFloor[i].x+initialFloor[i].w,next=initialFloor[i+1].x;if(next-end>18)pits.push([end,next]);}
 const hazards=[...d.poisonZones,...d.lavaZones.map(z=>({...z,hot:true}))];
 for(;tick<iterations;tick+=4){
  const s=a.get();const es=a.foes();const mid=s.x+32; const inWater=d.waterZones.some(z=>mid>z.x&&mid<z.x+z.w&&s.feet>z.top);
  if(s.x>max)max=s.x;
  if(s.x+220<prev)startOil++;
  prev=s.x;
  if(d.boss&&s.room&&s.boss)return{good:true,id,tick,max,falls:startOil,gearCount,via:'arena'};
  if(!d.boss&&s.finished)return{good:true,id,tick,max,falls:startOil,gearCount,via:'goal'};
  if(s.dialogue){a.ctl({gear:true,step:4});continue;}
  const fall=pits.find(([x,y])=>mid<x+20 && mid+w.width+34>x&&!(s.bridge&&d.gear[3]<=x+5&&d.gear[3]+d.gear[4]>=y-5));
  const surface=d.P.filter(p=>p.active!==false&&!p.bridge&&Math.abs(p.y-s.feet)<1&&mid>p.x-20&&mid<p.x+p.w+18).sort((a,b)=>b.w-a.w)[0];
  const courseGround=d.C.find(p=>p.x===s.groundPlat&&Math.abs(p.y-s.feet)<1);
  const courseZone=s.x<d.C.at(-1).x+d.C.at(-1).w-60;
  const timing=w.width>=47?26:w.width<=13?-6:12;
  const groundSpan=courseGround??(courseZone&&s.bridge&&s.groundPlat===d.gear[3]?{x:d.gear[3],w:d.gear[4]}:null);
  const courseJump=groundSpan&&groundSpan!==d.C.at(-1)&&mid+timing>=groundSpan.x+groundSpan.w;
  const endShelf=surface&&surface.y<580&&mid+46>surface.x+surface.w;
  const threat=es.find(e=>e.x>mid+15&&e.x<mid+92&&Math.abs(e.y-s.y)<70);
  const hot=hazards.find(z=>z.x<=mid+w.width+27&&mid<z.x+10&&!(s.bridge&&z.x>=d.gear[0]-80));
  let want=false;
  if(s.on&&hold<=0&&!armed&&(courseZone?(courseJump||threat):(fall||hot||threat||endShelf)))want=true;
  if(inWater&&hold<=0&&!armed&&(s.feet>545||threat||fall))want=true;
  if(!s.on&&s.vy>45&&inWater&&hold<=0&&!armed)want=true;
  if(want)hold=w.jumpDur;
  const gear=s.door||(id===40&&!s.arena&&Math.abs(mid-5620)<95&&s.feet>=520)||(!s.active&&d.gear[2]&&Math.abs(mid-d.gear[0])<110&&Math.abs(s.y+41-d.gear[1])<95);
  if(gear)gearCount++;
  const bigGap=fall&&(fall[1]-fall[0])>=180;
  const dash=(courseZone?w.dash:w.dash||bigGap)&&(!inWater||s.feet>250);
  const star=w.attack&&!s.on&&d.worldNo>=4&&s.charge>=1&&s.vy>140&&Boolean(fall);
  const pulse=hold>0;
  a.ctl({right:!s.door,jump:pulse,dash,gear,star,step:4});
  armed=pulse;hold=Math.max(0,hold-4);if(!pulse)armed=false;
  if(tick%220===0){const buck=Math.floor(s.x/120);visited.add(buck)}
 }
 return{good:false,id,tick,max,falls:startOil,gearCount,at:a.get(),via:[...visited].slice(-12)};
}
const reached=[];
for(let id=1;id<=40;id++){
 if(mode!=='all'&&!mode.split(',').map(Number).includes(id))continue;
 let best;
 for(const i of (id===5?[3,4,0,1,2,5]:[0,1,2,3,4,5])){const r=run(id,WAYS[i]);r.style=i;if(!best||best.max<r.max||r.good)best=r;if(r.good)break}
 assert.ok(best?.good,`stage ${id} did not reach a goal/arena: ${JSON.stringify(best)}`);
 assert.ok(best.max>3900,`stage ${id} left its approach early`);
 reached.push(best);
 console.log(JSON.stringify(best));
}

console.log(`Passed ${reached.length} continuous approach routes (input-only, enemies and stage physics enabled).`);
