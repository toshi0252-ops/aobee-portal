"use strict";
const {readFileSync}=require("node:fs"),assert=require("node:assert/strict");
const vm=require("node:vm");
const folder=__dirname+"/../games/";
const fixture=process.env.MIX_SOLUTIONS||__dirname+"/mix-multimove-solutions.json";
const src=readFileSync(folder+"AOBEE_MIX_POWER_v2.32_4GAUGE.html","utf8");
function section(a,b){const i=src.indexOf("function "+a+"("),j=src.indexOf("function "+b+"(",i);assert(i>=0&&j>i);return src.slice(i,j);}
const sim=new Function(`
 const W=6,H=12,GARBAGE=5;let grid,pair,mixPower,score=0,scoreEl={},msg={},waruCountdown=0;
 const boardEl={classList:{add(){},remove(){}}},showFx=()=>{},syncPower=()=>{},setTimeout=()=>{};
 ${section("cells","spawn")}
 ${section("neighbors","playFlowFx")}
 ${section("addElementPower","updateBattleHud")}
 function prime(after){grid=after.cols.length===6?Array.from({length:H},(_,y)=>after.cols.map(c=>c[H-1-y]??null)):null;mixPower=after.g.slice();}
 function scan(after,p){
  prime(after);
  const init={x:2,y:1,rot:0,a:p[0],b:p[1]},q=[],seen=new Set(),end=new Set();
  function push(t){const k=t.x+'|'+t.y+'|'+t.rot;if(!seen.has(k)&&valid(t)){seen.add(k);q.push(t);}}
  push(init);
  for(const t of q){
   const d={...t,y:t.y+1};
   if(!valid(d))end.add(t.x+'|'+t.y+'|'+t.rot);
   else push(d);
   for(const dx of [-1,1])push({...t,x:t.x+dx});
   for(const dr of [-1,1]){
    const r={...t,rot:(t.rot+dr+4)%4};
    for(const k of [0,-1,1]){const u={...r,x:r.x+k};if(valid(u)){push(u);break;}}
   }
  }
  return [...end].map(k=>{const [x,y,r]=k.split('|').map(Number);return {x,y,rot:r,a:p[0],b:p[1]};});
 }
 function finish(after,p){
  prime(after);const shape=cells(p);for(const n of shape)grid[n.y][n.x]=n.t;
  gravity();
  const types=new Set(),mix=new Set();let flow=0;
  for(let cleared;(cleared=clearStableBoardOnce()).removed;){
   flow++;
   addElementPower(cleared.types,cleared.removed,flow);
   cleared.types.forEach(t=>types.add(t));
   applyMix(types,flow,mix);gravity();
  }
  const cols=Array.from({length:W},(_,x)=>grid.map(r=>r[x]).reverse().filter(a=>a!==null));
  return {cols,g:mixPower.slice(),flow};
 }
 return {scan,finish};
`)();
const pack={};vm.runInNewContext(readFileSync(folder+"mix/practice-multimove.js","utf8"),pack);
const specs=JSON.parse(readFileSync(fixture,"utf8"));
assert.equal(pack.MIX_PRACTICE_MULTIMOVE.length,specs.length);
assert.equal(new Set(specs.map(s=>s.puzzle.id)).size,specs.length);
const {canonical}=require("../scripts/generate-mix-practice.cjs");
assert.equal(new Set(specs.map(({puzzle:p})=>canonical(p.cols,p.queue[0]))).size,specs.length,"No mirrored/recolored duplicates");
assert(specs.every(({puzzle:p},i)=>i===0||p.tier>=specs[i-1].puzzle.tier));
for(const {puzzle:p,solution} of specs){
 const published=pack.MIX_PRACTICE_MULTIMOVE.find(t=>t.id===p.id);assert.equal(JSON.stringify(published),JSON.stringify(p));
 let states=[{cols:p.cols,g:[0,0,0,0]}],max=[];const winningFirst=new Set();
 for(const [step,pair] of p.queue.entries()){
  let peak=0;const next=new Map();
  for(const s of states)for(const landing of sim.scan(s,pair)){
   const n=sim.finish(s,landing);
   peak=Math.max(peak,n.flow);
   const key=JSON.stringify([n.cols,n.g]);
   const first=step===0?[key]:s.first;
   if(step===p.queue.length-1&&n.flow>=p.flow) for(const f of first)winningFirst.add(f);
   if(step+1<p.queue.length){
    if(!next.has(key))next.set(key,{...n,first:new Set()});
    for(const f of first)next.get(key).first.add(f);
   }
  }
  states=[...next.values()];max.push(peak);
 }
 assert(max.slice(0,-1).every(v=>v<p.flow),p.id+": shorter clear "+max);
 assert(max.at(-1)>=p.flow,p.id+": maximum "+max);
 let exact={cols:p.cols,g:[0,0,0,0]};
 for(let i=0;i<p.queue.length;i++){
  const [x,r,f]=solution[i];
  const place=sim.scan(exact,p.queue[i]).filter(o=>o.x===x&&o.rot===r).sort((a,b)=>b.y-a.y)[0];
  assert(place,p.id+": witness move not reachable "+i);
  exact=sim.finish(exact,place);assert.equal(exact.flow,f,p.id+": witness at "+i);
 }
 assert(exact.flow>=p.flow);console.log(p.id,max.join(" → ")+"; valid first states: "+winningFirst.size);
}
