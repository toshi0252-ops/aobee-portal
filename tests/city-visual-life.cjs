/* Standalone visual contracts without DOM, image assets, or simulation changes. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const match={matches:false};
const outside={matchMedia:()=>match};
outside.window=outside;
const api=vm.createContext(outside);
const modules=fs.existsSync(path.join(__dirname,'isometric-sprites.js'))?__dirname:path.join(__dirname,'../games/city');
for(const name of ['isometric-sprites.js','city-life.js']){
 vm.runInContext(fs.readFileSync(path.join(modules,name),'utf8'),api);
}
const sprites=api.AobeeCityIsoSprites,life=api.AobeeCityLife;
function logger(){
 const ops=[];
 return {
  ops,style:'',
  set fillStyle(s){this.style=s;},
  beginPath(){ops.push('[');},
  closePath(){ops.push(']');},
  moveTo(...p){ops.push(p);},
  lineTo(...p){ops.push(p);},
  fill(){ops.push(this.style);},
  fillRect(...p){ops.push([this.style,...p]);},
 };
}
for(const t of ['r','c','i']){
 const levels=[];
 for(let l=0;l<=3;l++){
  const designs=new Set();
  for(let seed=0;seed<48;seed++){
   const c=logger(),tile=Object.freeze({t,l,power:true});
   assert.equal(sprites.drawTile(c,tile,100,100,{halfW:32,halfH:16,seed}),true);
   assert(c.ops.length>20);
   designs.add(JSON.stringify(c.ops));
  }
  assert(l===0?designs.size===1:designs.size>=4,t+' level '+l);
  levels.push(designs);
 }
 for(let i=1;i<=3;i++)for(const d of levels[i])assert(!levels[i-1].has(d),'adjacent levels differ');
}
assert.equal(sprites.smokeSources({t:'i',l:1},1).length,0);
assert.equal(sprites.smokeSources({t:'i',l:2},1).length,1);
assert.equal(sprites.smokeSources({t:'i',l:3},1).length,2);
assert.equal(sprites.smokeSources({t:'plant'},1).length,2);
const N=9,grid=Array.from({length:N*N},(_,i)=>Object.freeze({
 t:Math.floor(i/N)===4?'road':Math.floor(i/N)===3?'r':'grass',l:2
}));
Object.freeze(grid);
const q={N,grid,local:[]};
function streets(time,hw=32,overlay=false){
 const c=logger();
 for(let j=0;j<N;j++){
  const f={i:4*N+j,j,k:4,x:100+j*hw,y:100+j*hw*.5,halfW:hw,halfH:hw*.5};
  life.drawRoad(c,{...q,time,overlay},f);
 }
 return c.ops;
}
const a=streets(0),b=streets(.6);
assert(a.length>0);
assert.notDeepEqual(a,b);
assert.deepEqual(streets(0,11),[]);
assert.deepEqual(streets(.6,40,'access'),[]);
match.matches=true;
assert.deepEqual(streets(0),streets(5));
const factory={i:3,x:100,y:100,halfW:32,halfH:16};
const industry=Array.from({length:N*N},()=>Object.freeze({t:'i',l:3}));
function smoke(time,motion,overlay=false){
 const c=logger();
 life.drawSmoke(c,{...q,grid:industry,time,reducedMotion:motion,overlay},factory);
 return c.ops;
}
assert.equal(smoke(0,false).length,6);
assert.notDeepEqual(smoke(0,false),smoke(.6,false));
assert.deepEqual(smoke(0,true),smoke(.6,true));
assert.deepEqual(smoke(0,false,true),[]);
console.log('city street-life and level visuals: 4+ variants per built level, traffic paths, smoke, zoom/overlays and reduced motion passed');
