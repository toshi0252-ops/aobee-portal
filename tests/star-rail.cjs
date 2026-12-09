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
const stopped=R.create(1);
R.start(stopped);R.step(stopped,.7);stopped.mode="paused";
const before=JSON.stringify(stopped);R.step(stopped,10);assert(before===JSON.stringify(stopped),"paused step changed state");
for(const q of [.006,.016,.06,.22])expect(run(1,s=>R.toggle(s,"right"),null,25,q),"won",2);
return "Passed: 3 level solutions, incorrect destination / shared-track conflict / missed service track, live switch, pause, and 4 integration step sizes.";
};
console.log(run(R));
