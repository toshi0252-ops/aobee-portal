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
// A clear requires traversing the central alarm floor, not a perimeter shortcut.
function countReachable(i, blocked){
 const s=M.create(i), start=[s.p.x,s.p.y], pending=[start], reached=new Set([start.join(',')]);
 for(let j=0;j<pending.length;j++)for(const [dx,dy] of moves){
  const [x,y]=pending[j],a=x+dx,b=y+dy,k=[a,b].join(',');
  if(!reached.has(k)&&!M.wall(s.level,a,b)&&!blocked.includes(M.tile(s.level,a,b))){
   reached.add(k);pending.push([a,b]);
  }
 }
 return [s.exit,...s.crystals].filter(p=>reached.has([p.x,p.y].join(','))).length;
}
for(const [i,gates] of [[1,'a'],[2,'b'],[3,'cd'],[4,'ef']]){
 assert.equal(countReachable(i,''),M.create(i).crystals.length+1);
 for(const g of gates)assert(countReachable(i,g)<countReachable(i,''),'avoidable gate '+g);
}
for(let i=1;i<M.layouts.length;i++)for(const [glyph,[period,on,offset]] of Object.entries(M.layouts[i].gates)){
 const s=M.create(i);M.start(s);
 const y=s.level.rows.findIndex(row=>row.includes(glyph)),x=s.level.rows[y].indexOf(glyph);
 s.p={x:x+.5,y:y+.5};
 s.time=period-offset+.01;assert.equal(M.gate(s,glyph),'active');
 for(let j=0;j<14;j++)M.step(s,.03);
 assert(s.gridLit&&s.state==='caught');
 s.time=period-offset+on+.02;assert.equal(M.gate(s,glyph),'open');
 s.time=period*2-offset-.15;assert.equal(M.gate(s,glyph),'warning');
}
const solutions=M.layouts.map((l,i)=>{
 assert(l.rows.length===M.H&&l.rows.every(r=>r.length===M.W));
 const p=solve(i,.10);assert(p.time>5);return p;
});
console.log(JSON.stringify(solutions));

