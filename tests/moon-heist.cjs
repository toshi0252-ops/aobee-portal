"use strict";
const M=require("../games/moon-heist/engine.js"), assert=require("node:assert/strict");
const dt=1/31.2, moves=[[1,0],[-1,0],[0,1],[0,-1],[0,0]];
function solve(i,maxAlert=1){
 const first=M.create(i);M.start(first);first.events=[];
 const list=[{s:first,route:[]}],seen=new Set();
 for(let q=0;q<list.length;q++){
  const {s,route}=list[q];if(route.length>=110)continue;
  for(const [x,y] of moves){
   if(M.wall(s.level,s.p.x+x,s.p.y+y))continue;
   const t={...s,p:{...s.p},crystals:s.crystals.map(c=>({...c})),events:[]};
   for(let f=0;f<10;f++)M.step(t,dt,x,y);
   if(t.state==="caught"||t.peak>=maxAlert)continue;
   if(t.state==="clear")return {route:[...route,[x,y]],peak:t.peak,time:t.time};
   const key=[Math.floor(t.p.x),Math.floor(t.p.y),t.crystals.map(c=>+c.taken).join(""),Math.round(t.time*3.12),Math.round(t.alert*5)].join("|");
   if(seen.has(key))continue;seen.add(key);list.push({s:t,route:[...route,[x,y]]});
  }
 }
 throw Error("No solution "+i);
}
const source=M.create(0);M.step(source,.03,1,0);assert.equal(source.time,0);M.start(source);const start={...source.p};
for(let i=0;i<18;i++)M.step(source,.025,-1,0);
assert(source.p.x>=1.21&&source.p.x<start.x);
M.step(source,.03,1,0,true);assert(source.dash>0&&source.cool>1.5);
const probe=M.create(0);M.start(probe);probe.p={x:6.52,y:2.5};for(let i=0;i<45;i++)M.step(probe,.024);assert.equal(probe.state,"caught");
const shadow=M.create(0);M.start(shadow);shadow.p={x:7.5,y:2.5};shadow.alert=.8;for(let i=0;i<45;i++)M.step(shadow,.024);assert(shadow.shadow&&!shadow.lit&&shadow.alert===0);
const locked=M.create(0);M.start(locked);locked.p={...locked.exit};M.step(locked,.025);assert.notEqual(locked.state,"clear");
assert(M.ray(M.layouts[0],6.5,2.5,Math.PI,6)<2);
const solutions=M.layouts.map((l,i)=>{
 assert(l.rows.length===M.H&&l.rows.every(r=>r.length===M.W));
 const p=solve(i,.10);assert(p.time>5);return p;
});
console.log(JSON.stringify(solutions));
