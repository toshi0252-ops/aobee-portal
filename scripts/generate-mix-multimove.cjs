"use strict";
const {makeGrid,matches,canonical}=require("./generate-mix-practice.cjs");
let rng=process.argv.includes("--expansion")?239044516:288604473;
const rnd=n=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)%n;};
const moves=[[0,-1],[1,0],[0,1],[-1,0]];
function settle(g){for(let x=0;x<6;x++){
 let y=11;for(let r=11;r>=0;r--)if(g[r][x]>=0)g[y--][x]=g[r][x];while(y>=0)g[y--][x]=-1;
}}
function branches(cols,pair){
 if(cols.some(c=>c.length>9))return [];
 const result=[],prev=new Set();
 for(let x=0;x<6;x++)for(let r=0;r<4;r++){
  const [dx,dy]=moves[r],u=x+dx;if(u<0||u>=6)continue;
  const y=Math.min(11-cols[x].length,11-cols[u].length-dy);
  if(y<2)continue;
  const c=cols.map(a=>a.slice());
  if(x===u)c[x].push(...(dy<0?pair:pair.slice().reverse()));
  else {c[x].push(pair[0]);c[u].push(pair[1]);}
  const key=c.map(a=>a.join("")).join("/");
  if(prev.has(key))continue;prev.add(key);
  const g=makeGrid(c);let flow=0;const seq=[];
  for(let kill;(kill=matches(g)).length;){
   flow++;seq.push([...new Set(kill.map(i=>g[i/6|0][i%6]))].sort());
   for(const i of kill)g[i/6|0][i%6]=-1;
   settle(g);
  }
  const end=Array.from({length:6},(_,i)=>g.map(row=>row[i]).reverse().filter(t=>t>=0));
  result.push({x,r,flow,end,key,seq});
 }
 return result;
}
function analyze(cols,queue){
 let states=[{end:cols,history:[]}],layers=[],wins=null;
 for(let i=0;i<queue.length;i++){
  const found=new Map(),cs=[];
  for(const p of states){
   const k=p.end.map(a=>a.join("")).join("/");
   let r=found.get(k);if(!r){r=branches(p.end,queue[i]);found.set(k,r);}
   for(const b of r)cs.push({end:b.end,history:p.history.concat(b)});
  }
  layers.push(Math.max(0,...cs.map(s=>s.history.at(-1).flow)));
  if(i===queue.length-1){
   const top=layers.at(-1);
   wins=cs.filter(s=>s.history.at(-1).flow===top);
  }
  states=cs;
 }
 return {layers,wins};
}
const data=[];
const expansion=process.argv.includes("--expansion");
const targets=expansion?[[2,4],[2,4],[2,4],[2,4],[2,5],[2,5],[2,5],[2,5],[3,4],[3,4],[3,4],[3,5],[3,5],[3,5],[3,5],[3,5]]:[[2,3],[2,3],[2,4],[2,4],[2,5],[2,5],[3,4],[3,4],[3,5],[3,5],[3,5],[3,5]];
const titles=expansion?["向きを変える一手","四連鎖の呼び水","深い列に崩せ","ずらして五段","逆向きの着火","消える足場","ふたつの谷を越えて","落ちる順番","三組のかみ合わせ","消す順番、残す順番","空けておく一列","連鎖の折り返し","一段ずらした未来","くぼみの向こう","分岐する五連鎖","五連鎖の最終盤"] : ["仕込みの一段","隣の列に置く理由","消さずに待つ","二組の落とし穴","静かな仕込み","五つ先の落ち先","橋を架ける順番","先に土台を作れ","途中で消すな","最後に開く道","三手先の五連鎖","深い谷の大仕掛け"];
const used=new Set(expansion?require("../tests/mix-multimove-solutions.json").filter(a=>Number(a.puzzle.id.split("-").at(-1))<=6).map(({puzzle:p})=>canonical(p.cols,p.queue[0])):[]);
for(let j=0;j<targets.length;j++){
 if(expansion&&process.argv[3]!==undefined&&j!==+process.argv[3])continue; if(expansion)rng=(239044516+(j+1)*1299827)|0;
 const [n,needed]=targets[j];let winner;const partial=expansion&&(j===1||j===9||j===13);const narrow=expansion&&(j%4===3||needed>=6);
 for(let tries=0;tries<(expansion?50000:12000);tries++){
  const count=3+(rnd(4)!==0?1:0), cols=Array.from({length:6},()=>Array.from({length:2+rnd(5)},()=>rnd(count)));
  const size=cols.flat().length;if(size<16||size>31||matches(makeGrid(cols)).length)continue;
  const queue=Array.from({length:n},()=>[rnd(count),rnd(count)]);
  if(new Set(queue.map(p=>p.slice().sort().join(''))).size<n)continue;
  const main=canonical(cols,queue[0]);if(used.has(main))continue;
  const early=analyze(cols,queue.slice(0,n-1));if(Math.max(...early.layers)>=needed)continue;
  const a=analyze(cols,queue);
  if(a.layers.at(-1)!==needed)continue;
  const firstKeys=new Set(a.wins.map(w=>w.history[0].key));
  if(firstKeys.size>(narrow?1:2)||a.wins.length>(narrow?4:8))continue;
  const feasible=a.wins.filter(w=>(partial?w.history.slice(0,-1).some(h=>h.flow>0):w.history.slice(0,-1).some(h=>h.flow===0))&&(expansion||w.history[0].x!==2));
  if(!feasible.length||(!expansion&&a.wins.some(w=>w.history.every(h=>h.flow>0))))continue;
  const win=feasible[0].history;const shift=(j*3+rnd(5))%5,rename=k=>(k+shift)%5;
  // All states keep their compact-settling semantics after remapping. Exact engine tests below
  // independently check that any accumulated MIX gauges do not introduce a shorter clear.
  winner={id:"plan-"+n+"-"+(expansion?7+j%8:j%6+1),tier:n+3,name:titles[j],goal:n+"手目で "+needed+" FLOW",flow:needed,
    cols:cols.map(c=>c.map(rename)),tokens:queue[0].map(rename),queue:queue.map(p=>p.map(rename)),
    hint:expansion?(partial?(win[0].flow?"最初の小さな連鎖で盤面を崩そう。大きく消すより、どの列が落ちるかが大事。":"途中で一度だけ盤面を崩す置き方を探そう。"):(n===3?"最後の組がそろう高さから逆算しよう。途中の組は連鎖の足場になる。":"最後の組が横に並んだとき、左右で落ちる高さが同じとは限らないよ。")):(win[0].flow===0?"最初の組は消さず、次の組が乗る高さを作ろう。":"最初に消したあと、どの列が落ちるか見てみよう。")};
  data.push({puzzle:winner,solution:win.map(({x,r,flow})=>[x,r,flow]),layerMax:a.layers,firstChoices:firstKeys.size});used.add(main);break;
 }
 if(!winner)throw new Error("No puzzle at slot "+j);
 console.error(j+1,winner.id,winner.goal);
}
process.stdout.write(JSON.stringify(data,null,2)+"\n");
