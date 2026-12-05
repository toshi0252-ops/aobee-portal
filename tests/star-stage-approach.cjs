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
 P:platforms.map(p=>({...p,moving:p===moving,bridge:p===gearBridge})),S:starItems.map(p=>[p.x,p.y]),R:resonanceStars.map(p=>[p.x,p.y]),chest,
 E:enemies.map(e=>[e.x,e.y,e.type,e.w,e.h,e.min,e.max,e.vx,e.alive]),windZones,waterZones,conveyorZones,currentZones,vineZones,sporeZones,poisonZones,lavaZones,icicles,bombs,signs
 }},
 render(){draw()},
 actionProps(){return [...coursePropIds]},
 paintAllCourseProps(){const before=camera;try{
  for(const prop of [...coursePropSurfaces.values(),...coursePropLayers.back,...coursePropLayers.front]){
   camera=Math.max(0,prop.target.x-W*.45);paintCourseProp(prop,.52);
  }
 }finally{camera=before}},
 terraces(){return platforms.filter(isTerrainTerrace).map(p=>({x:p.x,y:p.y,anchor:terraceFooting(p)?.y??null}))},
 progress(){return {cleared:[...cleared],next:nextUncleared(),done:finished,page:endingPage}},
 // Isolated obstacle drill: only set the starting square and time; the player still uses game input.
 placeForDrill(x,feet,vy){intro=0;Object.assign(player,{x,y:feet-player.h,vx:0,vy,grounded:false,groundPlat:null})},
 drill(x){intro=0;Object.assign(player,{x,y:FLOOR-player.h,vx:0,vy:0,grounded:true,groundPlat:null})},
 landmark(){return {liftY:moving.y,lookout:resonanceStars[1].taken,ground:player.groundPlat?.x??null,below:player.y+player.h>FLOOR}},

 crossGoal(){boss.dead=true;intro=0;player.x=FINISH_X+4;player.y=FLOOR-player.h;player.grounded=true;update(STEP)},
 input(){return {left:keys.left,right:keys.right,jump:keys.jump,buffered:pressed.jump}},
 foes(){return enemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y}))}, close(){closeStory()}, get(){return {x:player.x,y:player.y,combo:stompCombo,bonus:!!resonanceStars[0]?.taken,feet:player.y+player.h,vx:player.vx,vy:player.vy,on:player.grounded,gameOver,dead:boss.dead,boss:boss.active,finished,room:bossRoom,door:enterReady()&&doorClose(),exit:bossRoom&&boss.dead&&bossOutroStep<0&&exitClose(),dialogue:bossIntroStep>=0||bossOutroStep>=0,active:gearNode.active,charge,hearts,bridge:gearBridge.active,checkpointActive,arena:s40.arena,groundPlat:player.groundPlat?.x??null}},
 ctl({right,left,jump,dash,gear,star,step=1}){const was=keys.jump;Object.assign(keys,{right:!!right,left:!!left,jump:!!jump,dash:!!dash});if(!was&&jump)pressed.jump=true;if(gear)pressed.gear=true;if(star)pressed.star=true;for(let i=0;i<step;i++)update(STEP)},
 };`);
assert.notEqual(html,raw);

let elements, c, fifo;
const saveStore=new Map();
const noop=()=>{};
const mockCtx=new Proxy({},{get(t,k){return t[k]??(()=>mockCtx)},set(t,k,v){t[k]=v;return true}});
const el=()=>{const sets=new Set(),ev={};return {
  textContent:'',hidden:false,children:[],disabled:false,firstChild:{nodeValue:''},onclick:null,dataset:{},
  classList:{add:x=>sets.add(x),remove:x=>sets.delete(x),contains:x=>sets.has(x),toggle:(x,v)=>v?sets.add(x):sets.delete(x)},
  addEventListener:(n,f)=>ev[n]=f,ev,querySelectorAll:()=>[],replaceChildren(){this.children=[]},appendChild(node){this.children.push(node)},contains(node){return this.children.includes(node)},setAttribute(key,value){this[key]=value},focus:noop,getContext:()=>mockCtx,getBoundingClientRect:()=>({left:0,width:844,height:390})
}};
const event={preventDefault:noop,pointerId:1};
function loadVM(s){
 elements=new Map();fifo=[];const elem=id=>{if(!elements.has(id)){const v=el();if(['#clearActions','#levelPicker','#pausedLevels'].includes(id))v.hidden=true;elements.set(id,v)}return elements.get(id)};
 const fakeAudio=new Proxy({gain:{setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop},frequency:{setValueAtTime:noop},state:'running',currentTime:0,addEventListener:noop,getChannelData:()=>new Float32Array(16000)},{get(t,k){return t[k]??(()=>fakeAudio)}});
 c=vm.createContext({URLSearchParams,location:{pathname:'/games/aobee_star_adventure_v01.html',search:s?'?stage='+s:'',hash:'',href:'',reload(){throw Error('Jump retried a cleared stage')}},localStorage:{getItem:k=>saveStore.get(k)??null,setItem:(k,v)=>saveStore.set(k,v)},devicePixelRatio:1,performance:{now:()=>250},document:{querySelector:elem,createElement:el},window:{AudioContext:function(){return fakeAudio}},Image:class {},addEventListener:(name,f)=>{if(name==='pointerup')c.pointerUp=f},removeEventListener:noop,requestAnimationFrame:noop,setTimeout:f=>fifo.push(f),setInterval:noop,clearTimeout:noop});
 vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],c);c.testAobee=c.window.testAobee;
 while(fifo.length)fifo.shift()();
}
const mode=process.argv[3]||'all';
if(mode==='all'){
 for(let id=1;id<=40;id++){
  loadVM(id);const a=c.testAobee;a.close();a.render();a.paintAllCourseProps();
  const ledges=a.terraces();
  const props=a.actionProps();if(id>1)assert.ok(props.length>0,'Stage '+id+' lacks a gameplay-bound illustrated prop');
  if(id===1)assert.equal(ledges.length,0,'The approved 1-1 rendering stays untouched');
  if(id===2) assert.ok(ledges.some(p=>p.x===620&&p.anchor===610),'The first wind-valley ledge connects to real ground');
  assert.ok(ledges.every(p=>p.anchor===null||p.anchor>=p.y+43),'Decoration never creates support over empty air');
 }
 console.log('Rendered all 40 approach scenes, with terrace art anchored to existing surfaces.');
 // A drawing must agree with the actual thing the player can do.
 loadVM(5);const stump=c.testAobee;stump.close();stump.drill(412);
 stump.ctl({right:true,step:37});assert.equal(stump.get().x,456,'The new stump blocks simple running at the visible edge');
 for(let i=0;i<85&&stump.get().groundPlat!==520;i++)stump.ctl({right:true,jump:i<8,step:1});
 assert.equal(stump.get().groundPlat,520,'A short jump lands on the actual stump');
 for(const [id,x] of [[12,760],[14,520]]){
  loadVM(id);const jet=c.testAobee;jet.close();jet.placeForDrill(x,590,0);
  jet.ctl({step:36});
  assert.ok(jet.get().vy<-25&&jet.get().feet<590,'The illustrated water jet at stage '+id+' actually lifts the player');
 }
 console.log('Verified the new stump collision and both visible bubble-lift actions.');

}

// This drill uses normal input from spawn; the two accelerations distinguish
// a dry jump from the first swim stroke without poking at engine internals.
if(mode==='all'){
 const lessons=['tide','current','wreck','light','palace','ice','icicle','chase','gust','snow'];
 for(let id=11;id<=20;id++){
  loadVM(id);
  const lesson=lessons[id-11],d=c.testAobee.data();
  assert.ok(d.P.some(p=>p.lesson===lesson&&p.x<1100&&p.w>=125),
    'World 3/4 stage '+id+' is missing its distinct early '+lesson+' landing');
  assert.ok(d.S.length===12&&d.R.length===3,'World 3/4 stage '+id+' reward count changed');
 }
 loadVM(11);const a=c.testAobee;a.close();a.ctl({step:400});
 let jump=false,stomp=false,stone=false,shore=false;
 for(let i=0;i<900;i++){
  const state=a.get();
  if(state.combo>0)stomp=true;
  if(state.groundPlat===756&&state.on)stone=true;
  if(state.x>825&&state.feet>430){shore=true;break;}
  if(state.x>440&&state.on)jump=true;
  const stoneLip=state.on&&state.x>=686&&state.x<695;
  a.ctl({right:true,jump:(!stomp&&jump&&state.x<535)||(stomp&&stoneLip)});
 }
 assert.ok(shore&&stomp&&stone&&a.get().hearts===3,
   '3-1 should permit a dry-ground stomp onto the stepping stone before the tide');
 a.ctl({right:true,step:2});a.ctl({right:true,jump:true});
 const stroke=a.get();
 assert.ok(stroke.vy<-260&&stroke.vy>-410&&!stroke.on,
  'The next jump input at the tide edge should be an upward water stroke, not a normal land jump');
 loadVM(18);const chase=c.testAobee;chase.close();chase.ctl({step:400});
 chase.ctl({right:true,step:290});
 assert.ok(chase.get().on&&chase.get().x===555&&chase.get().vx===0,
  '4-3’s first ice mound must stop a plain ground run');
 chase.ctl({right:true,jump:true,step:85});chase.ctl({right:true,step:30});
 assert.ok(chase.get().on&&chase.get().x>715&&chase.get().x<998&&chase.get().hearts===3,
  '4-3’s quick normal hop should cross the mound without damage or cutting the floor');
}


function approachFootprint(d){
 const ground=d.P.filter(p=>!p.bridge&&!p.moving&&p.y===610&&p.active!==false&&p.w>0).sort((a,b)=>a.x-b.x);
 const coverage=[];
 for(const p of ground){
  const last=coverage.at(-1);
  if(!last||p.x>last[1])coverage.push([p.x,p.x+p.w]);
  else last[1]=Math.max(last[1],p.x+p.w);
 }
 return [coverage,d.E.length,d.E.filter(e=>e[0]<1450&&e[8]!==false).length];
}
// Ground intervals and enemy counts for the authored W1–2 courses and the
// preserved floor footprint for W3–8. Exact intervals guard against regressions
// that enlarge pits or empty the opening runway while keeping the same count.
const baseline = [
 [[[0,2110],[2204,4420],[4532,6500]],9,0],
 [[[0,1430],[1550,2830],[2990,4140],[4270,6500]],9,2],
 [[[0,1220],[1360,2470],[2600,4090],[4220,5480],[5590,6500]],9,2],
 [[[0,1340],[1460,2880],[3020,4890],[5020,6500]],9,2],
 [[[0,1630],[1740,2390],[2490,6000]],7,2],
 [[[0,1470],[1580,3450],[3580,4900],[5040,5800],[5930,7200]],14,2],
 [[[0,1430],[1555,2660],[2810,3500],[3630,5280],[5400,7600]],14,2],
 [[[0,1050],[1190,2600],[2750,4060],[4210,4900],[5040,6030],[6170,7800]],10,2],
 [[[0,1450],[1580,2770],[2900,3940],[4070,5590],[5730,8000]],10,2],
 [[[0,1580],[1700,2350],[2470,6000]],9,2],
 [[[0,880],[1050,1520],[1700,2480],[2710,3230],[3500,4330],[4590,5110],[5380,6000],[6240,7400]],8,2],
 [[[0,8200]],9,2],
 [[[0,8500]],9,2],
 [[[0,9000]],9,2],
 [[[0,7200]],6,1],
 [[[0,900],[1050,1610],[1760,2400],[2540,3100],[3240,3940],[4180,4640],[4780,5320],[5560,6120],[6260,7400]],7,2],
 [[[0,780],[920,1440],[1580,2180],[2480,2840],[2980,3620],[3760,4280],[4420,4920],[5160,5680],[5820,6460],[6600,7800]],9,2],
 [[[0,1000],[1120,1820],[1940,2700],[2820,3520],[3820,4400],[4520,5220],[5520,6100],[6220,6920],[7040,8600]],5,1],
 [[[0,820],[960,1500],[1640,2240],[2540,2920],[3060,3680],[3820,4360],[4500,5100],[5400,5780],[5920,6540],[6680,8200]],8,2],
 [[[0,2500],[2600,4600],[4700,6800]],8,2],
 [[[0,1500],[1650,2900],[3200,4400],[4550,5900],[6050,7400]],9,2],
 [[[0,1200],[1350,2250],[2400,3300],[3450,4350],[4650,5400],[5550,6450],[6600,8200]],8,1],
 [[[0,1400],[1550,2800],[3100,4250],[4400,5700],[5850,7800]],8,2],
 [[[0,1500],[1650,2900],[3200,4400],[4550,5900],[6050,8200]],8,1],
 [[[0,6800]],5,1],
 [[[0,1200],[1560,3150],[3510,7400]],12,1],
 [[[0,1250],[1610,5650],[6010,7800]],12,1],
 [[[0,1350],[1710,5650],[6010,8200]],12,1],
 [[[0,1250],[1610,5650],[6010,7800]],12,1],
 [[[0,1150],[1250,6800]],10,2],
 [[[0,900],[1050,1750],[1900,2550],[2720,3420],[3600,4250],[4450,5150],[5350,6050],[6250,7600]],8,1],
 [[[0,920],[1080,1800],[1980,2700],[2880,3600],[3780,4500],[4680,5400],[5580,6300],[6480,8000]],8,1],
 [[[0,850],[1010,1660],[1840,2460],[2630,3280],[3460,4080],[4260,4920],[5100,5740],[5920,6580],[6760,8200]],8,1],
 [[[0,900],[1080,1760],[1940,2600],[2780,3440],[3620,4280],[4460,5120],[5300,5960],[6140,6800],[6980,8400]],8,1],
 [[[0,7000]],6,1],
 [[[0,1900],[2050,3800],[3950,4850],[5900,7600]],8,1],
 [[[0,1400],[1550,2800],[4400,5600],[6900,8000]],8,1],
 [[[0,2900],[3450,4550],[5350,5500],[5650,8000]],8,1],
 [[[0,2100],[2250,4200],[4350,5500],[5860,6200],[6500,8400]],8,1],
 [[[0,1150],[1300,3550],[4350,7000]],6,1]
];
if(mode==='all'){
for(const [id,wait,x,y,want] of [
 [3,130,575,530,'crumble'],[4,22,600,540,'spring'],[7,22,500,543,'mushroom']
]){
 loadVM(id);const a=c.testAobee;a.close();a.placeForDrill(x,y,80);let minVy=0;
 for(let i=0;i<wait;i++){a.ctl({step:1});minVy=Math.min(minVy,a.get().vy)}
 if(want==='crumble')assert.ok(a.data().P.some(p=>p.x===535&&p.active===false)&&a.get().feet===610&&a.get().hearts===3,'first crumble falls to its real recovery floor');
 else assert.ok(minVy<(want==='spring'?-760:-860),'press-free bounce uses the intended leaf/mushroom impulse');
}
{
 loadVM(6);const a=c.testAobee;a.close();a.drill(737);
 let peak=Infinity;
 for(let i=0;i<150;i++){a.ctl({jump:i<105,step:1});peak=Math.min(peak,a.get().feet)}
 assert.ok(peak<420,'hold jump on the first visible vine reaches above a regular jump');
}
{
 loadVM(2);const a=c.testAobee;a.close();a.drill(650);
 let peak=Infinity;
 for(let i=0;i<150;i++){a.ctl({jump:i<105,step:1});peak=Math.min(peak,a.get().feet)}
 assert.ok(peak<470,'first visible wind column changes a regular jump');
}
{
 loadVM(9);const a=c.testAobee;a.close();a.placeForDrill(3972,630,100);
 a.ctl({step:55});assert.equal(a.get().groundPlat,3938);
 for(let i=0;i<120&&a.get().x<4135;i++)a.ctl({right:true,jump:i<55,step:1});
 a.ctl({step:46});assert.ok(a.get().x>=4135&&a.get().hearts===3,'lower creek floor and ordinary jump bring the player back onto the intended route');
}
console.log('Passed first crumble recovery, control-free spring and mushroom bounces, wind/vine lift, and treehouse creek escape.');

 for(let id=1;id<=40;id++){
   loadVM(id);const a=c.testAobee;const d=a.data();const got=approachFootprint(d), expected=baseline[id-1];
   assert.ok(JSON.stringify(got[0])===JSON.stringify(expected[0]),'Stage '+id+' floor coverage changed unexpectedly');
   assert.ok(got[1]===expected[1], 'Stage '+id+' lost or duplicated an enemy');
   assert.ok(got[2]>=expected[2], 'Stage '+id+' entrance lost an active enemy');
   if(id>1) for(const [x,y] of d.S)for(const [u,v] of d.R)assert.ok(Math.hypot(x-u,y-v)>=21,'Overlapping reward sprites in stage '+id);
 }
 loadVM(1);const a=c.testAobee;a.close();const initial=a.data();
 const land=approachFootprint(initial)[0];
 assert.deepEqual(JSON.parse(JSON.stringify(land)),[[0,2110],[2204,4420],[4532,6500]],'Authored runway, creek and bridge floor; only two cuts');
 assert.ok(initial.cp===3860&&initial.chest.x===5750&&initial.gear[0]===4260,'Checkpoint, choice of bridge, and downhill finish have new positions');
 const first=initial.E[0], second=initial.E[1];
 assert.ok(first[0]>500&&first[6]<land[0][1]-86&&first[1]+first[4]===610,'First Kororin patrol is visibly on safe floor');
 assert.ok(second[5]>1000&&second[6]<land[0][1]-120&&second[1]+second[4]===610,'Second Kororin lives under the optional ridge on solid grass');
 a.ctl({step:400});
 let tries=0;while(a.get().x<461&&tries++<220)a.ctl({right:true,step:1});
 assert.ok(a.get().x>=461&&a.get().on,'Reach the first jump point by running on the ground');
 for(let i=0;i<92&&a.get().combo===0;i++)a.ctl({right:true,jump:i<44,step:1});
 assert.ok(a.get().combo===1&&a.get().hearts===3&&a.data().E[0][8]===false,'Standard run and jump stomps real Kororin without damage');
 assert.ok(a.get().vy<=-850,'1-1 first Kororin converts a normal stomp into the high bounce');
 let bonusLanding=false;
 for(let i=0;i<125;i++){
   a.ctl({right:a.get().x<777,step:1});
   if(a.get().on&&a.get().groundPlat===705)bonusLanding=true;
   if(a.get().bonus&&bonusLanding)break;
 }
 assert.ok(a.get().bonus&&bonusLanding&&a.get().hearts===3,'First stomp reaches the optional upper shelf and its Resonance Star after releasing jump');
 // Separate ordinary-input run: an early jump clears the patrol; no stomp or bonus needed.
 loadVM(1);const low=c.testAobee;low.close();low.ctl({step:400});
 for(let i=0;i<260&&low.get().x<550;i++)low.ctl({right:true,step:1});
 for(let i=0;i<250&&low.get().x<800;i++)low.ctl({right:true,jump:i<35,step:1});
 assert.ok(low.get().x>=800&&low.get().groundPlat===0&&!low.get().bonus&&low.data().E[0][8]&&low.get().hearts===3,'Pass the Kororin and continue on the main floor without a stomp or bonus');
 const pad=elements.get('#movePad'), jump=elements.get('#jump');
 const pointer=(pointerId,clientX)=>({pointerId,clientX,preventDefault:noop});
 low.ctl({step:1});pad.ev.pointerdown(pointer(11,650));jump.ev.pointerdown(pointer(12,760));
 assert.ok(low.input().right&&low.input().jump&&low.input().buffered,'A separate jump pointer does not cancel movement');
 pad.ev.pointermove(pointer(11,422));assert.ok(!low.input().left&&!low.input().right&&low.input().jump,'Center pause only releases direction');
 pad.ev.pointermove(pointer(11,85));c.pointerUp(pointer(12,760));
 assert.ok(low.input().left&&!low.input().right&&!low.input().jump,'Releasing jump leaves direction held');
 c.pointerUp(pointer(11,85));assert.ok(!low.input().left&&!low.input().right&&!low.input().jump,'Releasing both clears input');
 // Walking into a log really stops movement; a short tap jumps over it.
 loadVM(1);const log=c.testAobee;log.close();log.drill(900);
 log.ctl({right:true,step:64});assert.equal(log.get().x,946,'Log blocks forward movement at its drawn edge');
 assert.equal(log.get().feet,610);assert.equal(log.get().hearts,3);
 for(let i=0;i<92&&log.get().groundPlat!==1010;i++)log.ctl({right:true,jump:i<8,step:1});
 assert.ok(log.get().groundPlat===1010&&log.get().hearts===3,'A short normal jump lands on the log');
 // The finish hill must play as steps, not as a cosmetic platform.
 loadVM(1);const hill=c.testAobee;hill.close();hill.drill(4610);
 hill.ctl({right:true,step:66});assert.equal(hill.get().x,4676);
 for(let i=0;i<95&&hill.get().groundPlat!==4740;i++)hill.ctl({right:true,jump:i<8,step:1});
 assert.equal(hill.get().groundPlat,4740,'First hill step can be landed on with a short tap');
 hill.ctl({right:true,step:37});assert.equal(hill.get().x,4816);
 for(let i=0;i<95&&hill.get().groundPlat!==4880;i++)hill.ctl({right:true,jump:i<8,step:1});
 assert.equal(hill.get().groundPlat,4880,'A second hop takes the player to the ridge');
 assert.equal(hill.get().hearts,3);
 // Intentionally step into the shallow creek, stop on the real lower floor, then
 // walk to the step and jump out without losing a heart or triggering a reset.
 loadVM(1);const creek=c.testAobee;creek.close();creek.drill(2124);
 creek.ctl({step:70});
 assert.equal(creek.landmark().ground,2108,'The dry bed physically catches a missed first jump');
 assert.equal(creek.get().feet,665);assert.equal(creek.get().hearts,3);
 for(let i=0;i<145&&creek.get().x<2250;i++)creek.ctl({right:true,jump:i<64,step:1});
 creek.ctl({step:32});
 assert.equal(creek.landmark().ground,2204,'Standard jump gets back onto the right bank');
 assert.equal(creek.get().hearts,3);
 // Second drill: time the lift from its base and dismount onto the high lookout.
 loadVM(1);const lift=c.testAobee;lift.close();lift.drill(3190);
 lift.ctl({step:120});
 let mounted=false;
 for(let i=0;i<900;i++){
  const l=lift.landmark();
  lift.ctl({jump:!mounted&&l.liftY>470&&i%85<52,step:1});
  if(lift.landmark().ground===3160){mounted=true;break}
 }
 assert.ok(mounted,'The optional lift can be boarded with a normal jump');
 for(let i=0;i<600&&lift.landmark().liftY>438;i++)lift.ctl({step:1});
 assert.ok(lift.landmark().liftY<=438&&lift.landmark().ground===3160,'Ride the lift up to the lookout');
 for(let i=0;i<145&&!lift.landmark().lookout;i++)lift.ctl({right:true,jump:i<72,step:1});
 assert.ok(lift.landmark().lookout&&lift.get().hearts===3,'A timed lift jump collects the lookout Resonance Star');
 console.log('Passed visible creek-bed landing and jump-out; timed lift ride collects the lookout star.');
 console.log('Passed floor profiles and active patrols in all 40; 1-1 optional Resonance Star, safe main route and two-pointer input passed.');
}

if(mode==='all'||mode==='save'){
 saveStore.clear();loadVM(1);const p=c.testAobee;p.close();
 assert.equal(elements.get('#clearActions').hidden,true);
 p.crossGoal();assert.ok(p.progress().done);assert.equal(p.progress().next,2);assert.equal(elements.get('#clearActions').hidden,false);
 p.ctl({jump:true,step:8});assert.equal(c.location.href,'','Jump after clear must neither navigate nor retry');
 elements.get('#clearNext').onclick();assert.equal(c.location.href,'/games/aobee_star_adventure_v01.html?stage=2&v=0300');
 loadVM();assert.ok(c.testAobee.progress().cleared.includes(1));assert.equal(elements.get('#resumeGame').textContent,'続きから 1-2');
 elements.get('#titleLevels').onclick();const list=elements.get('#levelList').children;
 assert.equal(list.length,40);assert.ok(!list[0].disabled&&!list[1].disabled&&list[2].disabled);
 list[0].onclick();assert.equal(c.location.href,'/games/aobee_star_adventure_v01.html?stage=1&v=0300');
 loadVM(1);c.testAobee.close();c.testAobee.crossGoal();assert.equal(c.testAobee.progress().next,2,'Replay cannot roll the save back');
 loadVM(5);const boss5=c.testAobee;boss5.close();boss5.crossGoal();while(fifo.length)fifo.shift()();
 assert.equal(elements.get('#clearActions').hidden,true,'World memory precedes clear choices');
 boss5.close();assert.equal(c.location.href,'','Dismiss memory without moving to the next level');
 elements.get('#clearNext').onclick();assert.equal(c.location.href,'/games/aobee_star_adventure_v01.html?stage=6&v=0300');
 loadVM(40);const final=c.testAobee;final.close();final.crossGoal();while(fifo.length)fifo.shift()();final.close();
 elements.get('#clearNext').onclick();assert.equal(final.progress().page,1);assert.equal(elements.get('#clearNext').hidden,true);
 final.ctl({jump:true,step:8});assert.equal(c.location.href,'','No retry after epilogue');
 saveStore.clear();
 console.log('Passed clear controls, persistent reload, unlocked/replay stage selection, boss memory and epilogue.');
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
  const endShelf=surface&&surface.y<580&&mid+46>surface.x+surface.w;
  const threat=es.find(e=>e.x>mid+15&&e.x<mid+92&&Math.abs(e.y-s.y)<70);
  const hot=hazards.find(z=>z.x<=mid+w.width+27&&mid<z.x+10&&!(s.bridge&&z.x>=d.gear[0]-80));
  const obstacle=d.P.find(p=>p.courseBlock&&s.feet>p.y&&p.x>=s.x+63&&p.x<=s.x+140);
 let want=false;
  if(s.on&&hold<=0&&!armed&&(fall||hot||threat||endShelf||obstacle))want=true;
  if(inWater&&hold<=0&&!armed&&(s.feet>545||threat||fall))want=true;
  if(!s.on&&s.vy>45&&inWater&&hold<=0&&!armed)want=true;
  if(want)hold=w.jumpDur;
  const gear=!w.noGear&&(s.door||(id===40&&!s.arena&&Math.abs(mid-5620)<95&&s.feet>=520)||(!s.active&&d.gear[2]&&Math.abs(mid-d.gear[0])<110&&Math.abs(s.y+41-d.gear[1])<95));
  if(gear)gearCount++;
  const bigGap=fall&&(fall[1]-fall[0])>=180;
  const dash=(!w.noGear&&(w.dash||bigGap))&&(!inWater||s.feet>250);
  const star=w.attack&&!s.on&&d.worldNo>=4&&s.charge>=1&&s.vy>140&&Boolean(fall);
  const pulse=hold>0;
  a.ctl({right:!s.door,jump:pulse,dash,gear,star,step:4});
  armed=pulse;hold=Math.max(0,hold-4);if(!pulse)armed=false;
  if(tick%220===0){const buck=Math.floor(s.x/120);visited.add(buck)}
 }
 return{good:false,id,tick,max,falls:startOil,gearCount,at:a.get(),via:[...visited].slice(-12)};
}
if(mode==='all'||mode.split(',').includes('1')){
 const routes=WAYS.map(w=>run(1,{...w,dash:false,noGear:true}));
 assert.ok(routes.some(r=>r.good&&r.gearCount===0&&r.falls===0),'New 1-1 main route is clearable by simple run and jump, no dash, gear, or fall');
 console.log('Passed new 1-1 main course with normal jumps, no dash/GEAR or fall.');
}
const reached=[];
for(let id=1;id<=40;id++){
 if(mode!=='all'&&!mode.split(',').map(Number).includes(id))continue;
 let best;
 for(let i=0;i<WAYS.length;i++){const r=run(id,WAYS[i]);r.style=i;if(!best||best.max<r.max||r.good)best=r;if(r.good)break}
 assert.ok(best?.good,`stage ${id} did not reach a goal/arena: ${JSON.stringify(best)}`);
 assert.ok(best.max>3900,`stage ${id} left its approach early`);
 reached.push(best);
 console.log(JSON.stringify(best));
}

console.log(`Passed ${reached.length} continuous approach routes (input-only, enemies and stage physics enabled).`);
