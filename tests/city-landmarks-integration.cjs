"use strict";
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm"), assert=require("node:assert/strict");
const game=path.join(__dirname,"../games");
const html=fs.readFileSync(path.join(game,"aobee_city.html"),"utf8");
const noop=()=>{};
function node(tag) {
  return {tagName:tag,children:[],dataset:{},classList:{add:noop,toggle:noop,remove:noop,contains:()=>false},
    style:{setProperty:noop},setAttribute:noop, addEventListener:noop, append(...args){this.children.push(...args);},
    replaceChildren(...args){this.children=[...args];}, click(){this.onclick?.();},clientWidth:390,clientHeight:650,
    querySelector:()=>node("option"), querySelectorAll:()=>[],getBoundingClientRect:()=>({left:0,top:0}),
    setPointerCapture:noop,hasPointerCapture:()=>false,value:"",
    getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})};
}
const dom=new Map(),storage=new Map();
const document={getElementById(id){
  if(!dom.has(id))dom.set(id,node(id==="c"?"canvas":"div"));
  return dom.get(id);
},createElement:node, createTextNode:t=>t, addEventListener:noop, hidden:false, querySelector:()=>null,
querySelectorAll:selector=>{
  const id=selector.startsWith("#tools ")?"tools":selector.startsWith("#categories ")?"categories":"";
  return id ? document.getElementById(id).children : [];
}};
const world=vm.createContext({document,console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  location:{search:""},URLSearchParams,requestAnimationFrame:noop,setInterval:noop,clearInterval:noop,confirm:()=>true});
world.window=world;
const exec=(script,name)=>vm.runInContext(script,world,{filename:name||"landmark-assertion"});
for(const m of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)){
  if(m[1]) {
    const file=m[1].split("?")[0];
    if(fs.existsSync(path.join(game,file)))exec(fs.readFileSync(path.join(game,file),"utf8"),file);
  }else exec(m[2],"aobee_city.html");
}
exec(`
function must(x,msg){if(!x)throw new Error(msg);}
const I=(x,y)=>y*N+x;
const click=(x,y)=>{
  const e={pointerId:1, clientX:x,clientY:y};
  C.onpointerdown(e);C.onpointerup(e);
};
$("tax").value=9;
startCity("free");
must(tool==="move","default move");
grid=Array.from({length:N*N},()=>({t:"grass",l:0}));
pop=800;s=20;ox=oy=0;
recalc();
pop=800;
showCategory("名所");
must(categories["名所"].length===6,"six available build tools");
selectTool("stadium");
const a=I(3,3), cells=cityLandmarks.footprint(N,a,"stadium");
const before=cash;
grid[cells.at(-1)]={t:"hill",l:0};
click(70,70);
must(cash===before&&grid[a].t==="grass","obstructed click does not spend or partially build");
grid[cells.at(-1)]={t:"grass",l:0};
click(70,70);
must(cash===before-defs.stadium[1],"one build charge");
must(cells.every(i=>grid[i].t==="stadium"&&grid[i].landmarkOrigin===a),"touch footprint");
must(jobs===0,"no employment without an adjacent powered road");
grid[I(3,2)]={t:"road",l:0};
recalc();
must(jobs===0,"a disconnected frontage does not power it");
grid[I(3,1)]={t:"plant",l:0};
recalc();analyze();
must(jobs===12&&need===5&&cost===42,"frontage enables jobs and power");
save();
grid=Array.from({length:N*N},()=>({t:"grass",l:0}));
must(load()&&cells.every(i=>grid[i].t==="stadium")&&jobs===12,"load preserves entire rooted landmark");
useIso=false;ox=oy=0;
selectTool("clear");
const prior=cash;
click(110,90);
must(cells.every(i=>grid[i].t==="grass"),"demolishing far corner clears whole facility");
must(cash===prior-10*cells.length&&jobs===0,"demolition charges per cleared plot and removes its effect");
`);
assert.ok(storage.has("aobeeCity01"));
console.log("City landmark integration: running game script accepts real canvas pointer handlers, effects, save/load and whole footprint demolition.");
