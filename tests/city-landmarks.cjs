"use strict";
const assert=require("node:assert/strict");
const f=require("../games/city/city-landmarks.js");
const N=16,I=(x,y)=>y*N+x,grid=Array.from({length:N*N},()=>({t:"grass",l:0}));
assert.equal(f.valid(grid,N),true,"old default save accepted");
assert.deepEqual(f.footprint(N,I(14,0),"airport"),[],"does not wrap columns");
assert.deepEqual(f.footprint(N,I(0,15),"stadium"),[],"does not wrap rows");
assert.deepEqual(f.footprint(N,-1,"mall"),[]);
assert.deepEqual(f.footprint(N,I(0,0),"__proto__"),[]);
assert.deepEqual(f.footprint(N,I(9,9),"mall"),[I(9,9),I(10,9),I(9,10),I(10,10)]);
let p;
p=f.plan(grid,N,"airport",[I(14,2)]);assert.equal(p.valid,false);
assert.equal(f.apply(grid,N,"airport",p),false);assert.equal(grid[I(14,2)].t,"grass");
const locations={stadium:[3,1],mall:[8,2],airport:[3,6],aobee_statue:[10,5],aobee_tower:[11,7],star_park:[12,12]};
for(const key of f.keys){
  const origin=I(...locations[key]), info=f.catalog[key], size=info.w*info.h;
  const cells=f.footprint(N,origin,key);
  grid[cells.at(-1)]={t:"hill",l:0};
  p=f.plan(grid,N,key,[origin]);
  assert.equal(p.valid,false,"one occupied/blocked cell rejects entire placement");
  assert.equal(f.apply(grid,N,key,p),false);assert.equal(grid[origin].t,size===1?"hill":"grass");
  grid[cells.at(-1)]={t:"tree",l:0};
  p=f.plan(grid,N,key,[origin]);
  assert.equal(p.valid,true);assert.equal(p.price,info.price,"construction charged once");
  assert.equal(p.cells.length,size);
  assert.equal(f.apply(grid,N,key,p),true);
  for(const i of p.cells){
    assert.equal(grid[i].t,key);
    assert.equal(grid[i].landmarkOrigin,origin);
    if(i!==origin)assert.equal(f.effect(grid,N,i,()=>true),null,"no duplicate simulation effects");
  }
  let e=f.effect(grid,N,origin,i=>i===origin-1-N);
  assert.equal(e.active,false,"diagonal approach does not activate");
  e=f.effect(grid,N,origin,i=>i===cells.at(-1)+N);
  assert.equal(e.active,true,"road on far side of exterior activates");
  assert.equal(e.facility,info);
  assert.ok(p.cells.includes(e.center));
  assert.equal(f.valid(grid,N),true);
  if(size>1){
    const detached=structuredClone(grid);detached[cells.at(-1)]={t:"grass",l:0};
    assert.equal(f.valid(detached,N),false,"import must reject orphan footprint");
    const alien=structuredClone(grid);alien[cells.at(-1)].landmarkOrigin=cells.at(-1);
    assert.equal(f.valid(alien,N),false,"import must reject split origins");
  }
  // Paint all six layouts as real finite shapes in both projections.
  const commands=[];
  const ctx={beginPath(){},closePath(){},save(){},restore(){},clip(){},fill(){commands.push(this.fillStyle);},
    rect(...a){assert.ok(a.every(Number.isFinite));},
    moveTo(...a){assert.ok(a.every(Number.isFinite));},lineTo(...a){assert.ok(a.every(Number.isFinite));}};
  const last=cells.at(-1);
  assert.equal(f.drawIso(ctx,grid[last],80,60,{index:last,N,halfW:24,halfH:12,dusk:1}),true);
  assert.ok(commands.length>=10,"distinct artwork has multiple colored faces");
  commands.length=0;
  assert.equal(f.drawClassic(ctx,grid[last],80,60,24,last,N,0),true);
  assert.ok(commands.length>=8);
}
const saved=JSON.parse(JSON.stringify(grid));
assert.equal(f.valid(saved,N),true);
const airport=f.footprint(N,I(...locations.airport),"airport");
saved[I(9,8)]={t:"road",l:0};
p=f.plan(saved,N,"clear",[airport.at(-1),airport[3],I(9,8),I(15,15)]);
assert.equal(p.valid,true);assert.equal(p.cells.length,airport.length+1);assert.equal(p.price,160);
assert.ok(airport.every(i=>p.cells.includes(i)));
assert.equal(f.apply(saved,N,"clear",p),true);
assert.equal(f.valid(saved,N),true);
assert.ok(airport.every(i=>saved[i].t==="grass"));
assert.equal(saved[I(9,8)].t,"grass");
assert.equal(f.plan(saved,N,"clear",[I(15,15)]),null,"ordinary clear behavior unchanged");
console.log("City landmarks: six atomic footprints, funds, roads/effects, import integrity, teardown and both projections pass.");
