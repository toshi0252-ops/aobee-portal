// Run: node tests/city-road-access.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.join(__dirname,'../games'), js=fs.readFileSync(path.join(base,'city/road-access.js'),'utf8');
const q={window:{}};vm.runInNewContext(js,q);const m=q.window.AobeeCityTraffic;
const N=10, ix=(x,y)=>x+y*N, empty=()=>Array.from({length:N*N},()=>({t:'grass',l:0}));
const put=(g,x,y,t,l=0)=>{g[ix(x,y)]={t,l}};
let grid=empty();put(grid,0,3,'plant');put(grid,1,3,'road');put(grid,1,8,'road');
let r=m.walkMap(grid,N,m.powerRoads(grid,N));
assert.deepEqual([1,2,3,4,5].map(x=>r.distance[ix(x,3)]),[0,1,2,3,-1]);
assert.equal(r.distance[ix(1,8)],-1,'an unpowered disconnected road is not a growth source');
put(grid,2,3,'sea');r=m.walkMap(grid,N,m.powerRoads(grid,N));
assert.equal(r.distance[ix(3,3)],-1,'the 3-cell walk cannot jump across water');
assert.equal(r.distance[ix(2,3)],-1);
grid=empty();put(grid,0,1,'plant');
for(let j=1;j<=8;j++)for(let i=1;i<=8;i++)if(i===1||i===8||j===1||j===8)put(grid,i,j,'road');
r=m.walkMap(grid,N,m.powerRoads(grid,N));
let deepest=0;for(let y=2;y<8;y++)for(let x=2;x<8;x++){const d=r.distance[ix(x,y)];assert.ok(d>=1&&d<=3);deepest=Math.max(deepest,d);}
assert.equal(deepest,3);
const code=fs.readFileSync(path.join(base,'aobee_city.html'),'utf8'),script=code.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(script);
const sim=code.slice(code.indexOf('    function neighbors(i)'),code.indexOf('    function ui()'));
assert.ok(sim.includes('const ok=zoneRoadDistance[i]>=0'));
const cast={window:{AobeeCityTraffic:m},cityLandmarks:undefined,N,Math:Object.assign(Object.create(Math),{random:()=>0}),
 grid:empty(),pop:0,jobs:0,cap:0,need:0,dem:[1,1,1],net:0,cityScaleCost:0,
 cash:20000,month:0,debt:0,tourism:0,cost:0,mode:'sandbox',effects:[],won:false,speed:1,
 local:Array.from({length:100},()=>({water:1,happy:80,land:80})),
 $:()=>({value:'9',addEventListener(){}}),effectSum:()=>0,events(){},recordMonth(){},checkGoal(){},offerPolicy(){},ui(){}};
put(cast.grid,0,4,'plant');for(let y=3;y<=5;y++)put(cast.grid,1,y,'road');
for(const [j,t] of [[3,'r'],[4,'c'],[5,'i']]){
 put(cast.grid,4,j,t);put(cast.grid,5,j,t);
}
put(cast.grid,5,6,'r',2);
const context=vm.createContext(cast);
vm.runInContext(sim+"\nfunction analyze(){zoneRoadDistance=accessMap(poweredRoads()).distance;} tick();",context);
for(let j=3;j<=5;j++){
 assert.equal(cast.grid[ix(4,j)].l,1,'real growth loop develops R/C/I at distance 3');
 assert.equal(cast.grid[ix(5,j)].l,0,'real growth loop does not develop at distance 4');
}
assert.equal(cast.grid[ix(5,6)].l,1,'existing isolated households decline instead of disappearing immediately');
assert.ok(code.includes('version: 11,')&&code.includes('aobeeCity01'));
console.log('Three-tile R/C/I access, sixth-row roads on both sides, barriers, powered access, active development and persistent save schema pass.');
