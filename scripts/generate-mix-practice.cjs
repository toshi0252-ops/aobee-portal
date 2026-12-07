'use strict';
const W=6,H=12;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const colors=['⭐','⚙','💧','❤️','⚡'];
const makeGrid=cols=>Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>cols[x][H-1-y]??-1));
function matches(grid){
 const kill=[],seen=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const v=grid[y][x], idx=y*W+x;
  if(v<0||seen[idx])continue;
  const group=[idx];seen[idx]=1;
  for(let i=0;i<group.length;i++){
   const n=group[i],u=n%W,q=n/W|0;
   for(const [a,b] of [[u-1,q],[u+1,q],[u,q-1],[u,q+1]]){
    const j=b*W+a;
    if(a<0||a>=W||b<0||b>=H||seen[j]||grid[b][a]!==v)continue;
    seen[j]=1;group.push(j);
   }
  }
  if(group.length>=4)kill.push(...group);
 }
 return kill;
}
function settle(grid){
 for(let x=0;x<W;x++){
  let j=H-1;
  for(let y=H-1;y>=0;y--)if(grid[y][x]>=0)grid[j--][x]=grid[y][x];
  while(j>=0)grid[j--][x]=-1;
 }
}
// All 22 positions reachable by ordinary rotation/translation at spawn; banks are capped at height 8.
function solve(cols,tokens,base=makeGrid(cols)){
 const placements=[];
 for(let x=0;x<W;x++)for(let r=0;r<4;r++){
  const [dx,dy]=dirs[r],u=x+dx;if(u<0||u>=W)continue;
  let y=Math.min(H-1-cols[x].length,H-1-cols[u].length-dy);
  if(y<2)continue;
  const grid=base.map(row=>row.slice());grid[y][x]=tokens[0];grid[y+dy][u]=tokens[1];settle(grid);
  const signature=grid.map(a=>a.join(',')).join(';');
  let flow=0,seq=[];
  for(let kill;(kill=matches(grid)).length;){
   flow++;
   seq.push([...new Set(kill.map(z=>grid[z/W|0][z%W]))].sort());
   for(const z of kill)grid[z/W|0][z%W]=-1;
   settle(grid);
  }
  placements.push({x,r,flow,seq,signature});
 }
 return placements;
}
function canonical(cols,tokens){
 function encode(c,t){const names=new Map();return [t,...c].map(a=>a.map(k=>{if(!names.has(k))names.set(k,names.size);return names.get(k)}).join('')).join('/');}
 return [cols,cols.slice().reverse()].flatMap(a=>[encode(a,tokens),encode(a,tokens.slice().reverse())]).sort()[0];
}
const rules=[
 {label:'やさしい',flow:1,len:10},
 {label:'ふつう',flow:2,len:10},
 {label:'むずかしい',flow:3,len:10},
 {label:'超むず',flow:4,len:10}
];
const titles=[
 ['まずは4つ','一手を見つけよう','しるしを探そう','ぴたりの一手','でこぼこのすき間','マークをそろえて','となりの仲間','上から届く','両側を見て','肩ならしの一手'],
 ['落ちて、もう一度','上段がカギ','次のつながり','一段下がると','待っている4つ','底を先に','ふたつのまとまり','段差をならして','先に消すのは？','二つ目まで読む'],
 ['三段落とし','奥のマーク','つながる順番','回転のワナ','両端のリレー','落ち先を読め','回り道の3連鎖','離れた最後の一手','見えているのは途中','ここで向きを変える'],
 ['深い谷の4連鎖','片側から始まる','四つ目はどこ？','ひっくり返る盤面','沈んだ起点','ギリギリの回転','短い組、長い連鎖','沈黙の連鎖','連鎖の迷路','最後の大連鎖']
];
let seed=3895377631;
const next=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
const n=m=>next()%m;
function generate(){
 const buckets=rules.map(()=>[]), seen=new Set();
 for(let tries=0;tries<210000 && (buckets.some((a,i)=>a.length<rules[i].len)||!buckets[3].some(p=>p.flow>=5));tries++){
  const tier=tries%4;
  if(buckets[tier].length>=(tier===3?42:10))continue;
  const height=[3,4,6,8][tier];
  const concentration=tier>1?(n(5)?4:3):3+n(2);
  const count=[3,4,5,5][tier],of=n(6-count+1),c=[];
  for(let x=0;x<W;x++){
   const h=x>=of&&x<of+count?(tier>=2?2:1)+n(height-(tier>=2?2:1)+1):n(tier>=2?4:3);
   c.push(Array.from({length:h},()=>n(concentration)));
  }
  const size=c.reduce((z,a)=>z+a.length,0);
  if(size<[5,9,12,15][tier]||size>[12,21,29,41][tier])continue;
  const grid=makeGrid(c);if(matches(grid).length)continue;
  const tokens=[n(concentration),n(concentration)];
  const ps=solve(c,tokens,grid);
  const top=Math.max(...ps.map(a=>a.flow));
  const wanted=tier===0&&buckets[0].length>=6?2:rules[tier].flow;
  if(top!==wanted&&!(tier===3&&top===5))continue;
  const wins=ps.filter(p=>p.flow===top);
  const ways=new Set(wins.map(p=>p.signature)).size;
  if(ways<(tier===0&&wanted===2?2:[4,2,1,1][tier])||ways>[16,7,3,2][tier])continue;
  if(tier>=2&&wins.some(p=>p.x===2&&p.r===0))continue;
  if(tier===3&&top===4&&buckets[tier].length>=12)continue;
  const code=canonical(c,tokens);if(seen.has(code))continue;seen.add(code);
  const sol=wins[0], swap=(tries*13+tier)%5, turn=k=>(k+swap)%5;
  const icon=colors[turn(sol.seq[0][0])];
  const hint=tier===0?icon+'を4つつなげてみよう。':tier===1?icon+'を先に消すと、上のブロックが落ちるよ。':tier===2?'最初は'+icon+'。消えた後、どの列が何段落ちるか見てみよう。':'最初の'+icon+'が消えた後まで読もう。横置きでは、左右の列で落ちる高さが違うよ。';
  buckets[tier].push({cols:c.map(col=>col.map(turn)),tokens:tokens.map(turn),flow:top,ways,hint,solution:[sol.x,sol.r]});
 }
 if(buckets.some(a=>a.length<10))throw new Error('Insufficient puzzles '+buckets.map(a=>a.map(p=>p.flow).join('')));
 return buckets.flatMap((ps,tier)=>{
   const clip=tier===3?[...ps.filter(p=>p.flow===4).slice(0,10-Math.min(3,ps.filter(p=>p.flow===5).length)),...ps.filter(p=>p.flow===5).slice(0,3)]:ps;
   return clip.sort((a,b)=>a.flow-b.flow||b.ways-a.ways).map(({cols,tokens,flow,hint},i)=>({id:['easy','normal','hard','expert'][tier]+'-'+(i+1),tier:tier+1,name:titles[tier][i],goal:flow+' FLOW',flow,cols,tokens,hint}));
 });
}
if(require.main===module){
 const data=generate();
 console.error(data.reduce((a,p)=>(a[p.flow]=(a[p.flow]||0)+1,a),{}));
 process.stdout.write("/* Stable practice boards generated by scripts/generate-mix-practice.cjs. */\n(function(g){\n'use strict';\ng.MIX_PRACTICE_EXTRA = [\n"+data.map(a=>'  '+JSON.stringify(a)).join(',\n')+"\n];\n})(globalThis);\n");
}
module.exports={makeGrid,matches,solve,canonical,rules,generate};
