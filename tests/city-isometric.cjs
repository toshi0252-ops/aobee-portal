// Run: node tests/city-isometric.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'),path=require('node:path');
const base=path.join(__dirname,'../games');
let strokeCount=0;
const h=()=>{};
const ctx=new Proxy({beginPath(){strokeCount++;},createLinearGradient(){return {addColorStop:h}},createRadialGradient(){return {addColorStop:h}}},{get(o,k){return o[k]||h;}});
const sandbox={window:{},console};
for(const f of ['isometric-terrain.js','isometric-sprites.js','isometric-view.js'])vm.runInNewContext(fs.readFileSync(path.join(base,'city',f),'utf8'),sandbox);
const v=sandbox.window.AobeeCityView;
for(const iso of [false,true])for(const scale of [10,28,64])for(const i of [0,1,8,27,63])for(const j of [0,1,16,40,63]){
  const a=[i+.5,j+.5],b=v.project(iso,...a,scale,-180,143),p=v.unproject(iso,...b,scale,-180,143);
  assert.ok(p.every((x,n)=>Math.abs(x-a[n])<1e-9));
  assert.deepEqual(p.map(Math.floor).join(','),[i,j].join(','));
}
const N=16,types=['grass','tree','sea','hill','road','rail','seawall','r','c','i','plant','park','water','police','fire','school','hospital','shelter','station','leisure','aquarium','museum','golf'];
const grid=Array.from({length:N*N},(_,i)=>({t:types[i%types.length],l:(i>>4)%4}));
const before=JSON.stringify(grid);
const center=v.project(true,8,8,24);
const q={w:960,h:480,grid,N,ox:480-center[0],oy:240-center[1],scale:24,dusk:.14,time:4,
 local:grid.map(()=>({traffic:24,water:0,happy:82})),overlay:'water',target:5,preview:[2,3,4],valid:true,hover:6,hoverValid:false,
 hazards:[{i:108,type:'fire'},{i:109,type:'wave'},{i:110,type:'quake'}],dragLabel:'3区画'};
assert.ok(v.draw(ctx,q));assert.ok(v.draw(ctx,{...q,overlay:'',time:8}));assert.ok(v.stats().frames===2&&v.stats().visible>50);assert.ok(strokeCount>100);
assert.equal(JSON.stringify(grid),before,'drawing must not change city data');
const src=fs.readFileSync(path.join(base,'aobee_city.html'),'utf8');
assert.ok(src.includes('version: 11,')&&src.includes('aobeeCity01'));
assert.ok(src.includes('aobeeCityViewStyle')&&src.includes('focusWorld('));
const inline=src.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(inline);
console.log('City dimetric and classic picking round trips, all terrain/sprite kinds, service overlays, hazard effects and read-only drawing passed. Save schema remains v11.');
