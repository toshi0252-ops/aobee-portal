'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {solve,makeGrid,matches,canonical}=require('../scripts/generate-mix-practice.cjs');
const pack=fs.readFileSync(path.join(root,'games/mix/practice-puzzles.js'),'utf8');
const html=fs.readFileSync(path.join(root,'games/AOBEE_MIX_POWER_v2.32_4GAUGE.html'),'utf8');
const start=html.indexOf("(()=>{const root=document.getElementById('app')");
const end=html.indexOf("})();",html.indexOf('updateBattleHud();render()',start));
assert.ok(start>0&&end>start);
const nodes=new Map(),time=[],saved=new Map();
function node(){return {dataset:{},style:{setProperty(){}},children:[],hidden:false,
 classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelectorAll(){return[]},closest(){return this;},
 getBoundingClientRect(){return {left:0,top:0,width:220,height:440}},appendChild(n){this.children.push(n)},append(...ns){this.children.push(...ns)},replaceChildren(){this.children=[]},setAttribute(){},focus(){}};}
const doc={getElementById(k){if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},createElement:node,querySelector(){return node()}};
const ctx=vm.createContext({document:doc,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
 performance:{now:()=>1000},requestAnimationFrame:fn=>time.push(fn),cancelAnimationFrame(){},setTimeout:fn=>time.push(fn)});
ctx.window=ctx;
vm.runInContext(pack,ctx);
vm.runInContext(html.slice(start,end)+';globalThis.testGame={PRACTICE,startTraining,move,rotate,hardDrop,stats:()=>[maxFlow,pair?.x,pair?.rot]};})();',ctx);
const {PRACTICE,startTraining,move,rotate,hardDrop,stats}=ctx.testGame;
assert.equal(PRACTICE.length,43);
for(let i=1;i<=4;i++)assert.equal(PRACTICE.filter(p=>p.tier===i).length,10);
const seen=new Set();
for(const [i,p] of PRACTICE.entries()){
 assert.equal(p.cols.length,6);
 assert.equal(matches(makeGrid(p.cols)).length,0,'no pre-cleared groups '+p.id);
 const normal=canonical(p.cols,p.tokens);assert.ok(!seen.has(normal),'unique board '+p.id);seen.add(normal);
 const positions=solve(p.cols,p.tokens);
 for(const {x,r,flow} of positions){
  startTraining(i);
  const dir=x>=2?1:-1;
  for(let j=0;j<r;j++)rotate(1);
  for(let j=0;j<Math.abs(x-2);j++)move(dir,0);
  assert.deepEqual(Array.from(stats()).slice(1),[x,r],'reachable '+p.id);
  hardDrop();
  for(let budget=0;time.length;budget++){assert.ok(budget<350);time.shift()();}
  if(!p.mix)assert.equal(stats()[0],flow,'actual game rules '+p.id+' '+x+' '+r);
 }
 const solution=positions.find(a=>a.flow>=p.flow);
 assert.ok(solution,'has a one-drop solution '+p.id);
 assert.ok(JSON.parse(saved.get('aobee-mix-practice-clear-v1')).includes(p.id),'actual clear registered '+p.id);
}
assert.ok(PRACTICE.some(p=>p.flow>=5));
console.log('43 distinct stable boards, each solver move cross-checked against actual game; all 43 clearable and recorded.');