"use strict";
const R=require("../games/star-rail/engine.js");
const run=(R)=>{
function assert(p,m){if(!p)throw Error(m)}
function run(i,setup,drive,seconds=22,quantum=.016){
 let s=R.create(i);
 R.step(s,100);
 assert(s.mode==="ready"&&s.time===0&&s.deliveries===0,"ready must not advance");
 setup?.(s);R.start(s);
 for(let t=0;t<seconds&&s.mode==="running";t+=quantum){drive?.(s);R.step(s,quantum);}
 return s;
}
const expect=(s,mode,n)=>assert(s.mode===mode&&(n===undefined||s.deliveries===n),JSON.stringify([s.index,s.mode,s.deliveries,s.reason,s.time]));
expect(run(0), "lost");
expect(run(0,s=>R.toggle(s,"left")),"won",1);
expect(run(0,null,s=>{if(s.time>0.9&&s.switches.left!=="main")R.toggle(s,"left");}),"won",1);
expect(run(1),"lost");
expect(run(1,s=>R.toggle(s,"right")),"won",2);
expect(run(1,s=>R.toggle(s,"left")),"won",2);
expect(run(2),"lost",2);
expect(run(2,null,s=>{
 if(s.deliveries===2&&s.switches.left==="main"){R.toggle(s,"left");R.toggle(s,"right");}
}),"won",4);
const same=(s,node,lane)=>{if(s.switches[node]!==lane)R.toggle(s,node)};
const train=(s,n)=>s.trains.find(x=>x.id===n);
const isIn=(s,n)=>train(s,n).status==="arrived";
const release=(s,n)=>{if(train(s,n).held)R.hold(s,n)};
const schedules=[
 [3,s=>R.hold(s,"01"),s=>{if(isIn(s,"02"))release(s,"01")}],
 [4,s=>R.hold(s,"03"),s=>{
   if(isIn(s,"02"))same(s,"left","main");
   if(isIn(s,"01")){same(s,"right","side");release(s,"03")}
 }],
 [5,s=>{R.hold(s,"01");R.hold(s,"04");same(s,"left","side");same(s,"right","main")},s=>{
   if(isIn(s,"02")&&train(s,"03").status!=="waiting"){same(s,"left","main");release(s,"01")}
   if(isIn(s,"03")){same(s,"right","side");release(s,"04")}
 }],
 [6,s=>{["03","04","05","06"].forEach(n=>R.hold(s,n));same(s,"left","main");same(s,"right","side")},s=>{
   if(isIn(s,"02")&&train(s,"03").held){same(s,"left","side");release(s,"03")}
   if(isIn(s,"01")&&train(s,"04").held){same(s,"right","main");release(s,"04")}
   if(isIn(s,"04")&&train(s,"05").held){same(s,"left","main");release(s,"05")}
   if(isIn(s,"03")&&train(s,"06").held){same(s,"right","side");release(s,"06")}
 }]
];
for(const [i,setup,go] of schedules){
 expect(run(i), "lost");
 for(const q of [.006,.016,.06,.22]) expect(run(i,setup,go,27,q),"won",R.LEVELS[i].trains.length);
}
const wrongPriority=run(3,s=>R.hold(s,"02"),s=>{if(isIn(s,"01"))release(s,"02")});
expect(wrongPriority,"lost",1);assert(wrongPriority.reason.includes("到着期限"),"incorrect priority should be late");
const missedTime=run(3,s=>{R.hold(s,"01");R.hold(s,"02")});
expect(missedTime,"lost",0);assert(missedTime.reason.includes("列車 02"),"earlier deadline should be named");
assert(!R.hold(R.create(0),"01"),"intro should not show operational holds");
const underway=R.create(3);R.start(underway);R.step(underway,.3);assert(!R.hold(underway,"01"),"can't hold a moving train");
const stopped=R.create(1);
R.start(stopped);R.step(stopped,.7);stopped.mode="paused";
const before=JSON.stringify(stopped);R.step(stopped,10);assert(before===JSON.stringify(stopped),"paused step changed state");
for(const q of [.006,.016,.06,.22])expect(run(1,s=>R.toggle(s,"right"),null,25,q),"won",2);

assert(R.LEVELS.length===21,"three chapters of seven stages");
const timetableSolutions=[[0,0,6.7,6.7],[0,1.1,6.8],[5.6,0,11.2],[6.7,0,0.8,6.7],[0,0.9,2.5,9],[0,6.4,0.2,6.4,13],[0,0,0.9,6.3,6.3,12.7],[5.2,0,5.2,11.9],[0,0.85,2.4,8.4,8.4],[0,0,6.6,6.6],[0,0,6.45,6.45,12.9,12.9],[6,0,0,6,11.8],[0,0,5.8,6.7,11.9,11.9],[0,6.2,0,6.2,12.4,12.4]];
for(const [k,departure] of timetableSolutions.entries()){
 const i=k+7,level=R.LEVELS[i],station={west:"left",east:"right"};
 assert(level.brief.length<=24,"brief must fit the small-screen layout: "+level.title);
 assert(level.trains.length<=6,"all dispatch controls must remain on one screen");
 const prepare=s=>s.trains.forEach((t,k)=>{
  if(departure[k]===0)same(s,station[t.from],t.needs);
  else assert(R.hold(s,t.id),"set initial signal");
 });
 const dispatch=s=>s.trains.forEach((t,k)=>{
  if(t.status==="waiting"&&t.held&&s.time>=departure[k]){
   same(s,station[t.from],t.needs);
   release(s,t.id);
  }
 });
 const flawed=run(i,undefined,undefined,35,.016);
 assert(flawed.mode==="lost","new stages must not win with no input: "+level.title);
 for(const q of [.006,.016,.06,.22])expect(run(i,prepare,dispatch,35,q),"won",level.trains.length);
}
const variants=R.LEVELS.slice(1).map(l=>R.tracksFor(l).side);
assert(new Set(variants.map(t=>JSON.stringify(t.path))).size===20,"each siding after the tutorial has unique geometry");
assert(variants[1].path.some(p=>p[1]<175)&&variants[4].path.some(p=>p[1]<140),"upper sidings must be genuine");
assert(variants[5].length-variants[2].length>70,"the final and priority sidings must take materially different times");
const late=R.create(6);
assert(late.trains[0].tracks.side===variants[5],"final trains must navigate the new rails, not just display them");
return "Passed: twenty distinct siding layouts, twenty-one stage solutions at 4 integration cadences, beginner tracks, signals, priority deadlines, collision, switching, and pause.";
};
console.log(run(R));
