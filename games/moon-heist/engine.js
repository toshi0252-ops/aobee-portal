((g)=>{
"use strict";
const W=13,H=9, TAU=Math.PI*2;
const layouts=[
 {name:"月光の庭",subtitle:"01 ／ THE MOON GARDEN",hint:"黄色の光に注意。紫の影なら、光が当たっても見つからないよ。",palette:["#282742","#171f33","#464466","#b2a6ee"],rows:["#############","#...*......E#","#.###..s.##.#","#...#.......#","#.s.#..###..#","#...s.....*.#","#.##...##...#","#P.....s....#","#############"],lights:[[6.5,2.5,1.8,1.52,4.9,6.9,.22]]},
 {"name":"からくり回廊","subtitle":"02 ／ CLOCKWORK GALLERY","hint":"赤い床が消えたら渡ろう。紫の影では、次の切れ目まで安全に待てるよ。","palette":["#322741","#291b36","#604366","#df9ddd"],"rows":["#############","#...*...#..E#","#.###...#.###","#...s...#...#","####.###s.#*#","#P.*saaas.#.#","###########.#","#############","#############"],"lights":[[6.5,1.5,2.35,1.1,4.5,5.8,0.12],[11.5,6.5,-1.57,1.4,3.6,5.2,0.3]],"gates":{"a":[3.8,2.14,0.08]}},
 {"name":"星見の屋上","subtitle":"03 ／ ROOFTOP WATCH","hint":"赤は止まって、消えたら進む。消える時間が短い床はダッシュで抜けよう。","palette":["#273449","#152934","#455d6f","#8de0da"],"rows":["#############","#*...#*...*E#","#.##.#.######","#...s#.s....#","###..#.###..#","#...sbbbs...#","#.##.#..###.#","#P...#......#","#############"],"lights":[[1.5,3.5,0.22,1.15,4.2,5.7,0.31],[8.5,5.5,3.15,1.3,4.95,5.5,0.18],[10.5,7.5,3.7,0.8,4,5.2,0.44]],"gates":{"b":[3.45,2.27,0.31]}},
 {"name":"月読の金庫","subtitle":"04 ／ THE MOON VAULT","hint":"金庫の警報床は２列。真ん中の影で、次の色が消えるのを待とう。","palette":["#3c2f36","#271c2d","#695064","#ffc2a6"],"rows":["#############","#...*#...*..#","#.##.#.####.#","#P..scccs...#","###########s#","#..*..sddds.#","#.#.#.#######","#E..#########","#############"],"lights":[[1.5,2.5,1.57,0.85,3.9,4.8,0.28],[9.5,3.5,-0.8,0.95,4.1,5.2,0.36],[5.5,6.5,-1.57,1.35,4.1,4.9,0.42]],"gates":{"c":[3.4,2.21,0.42],"d":[3.1,2.04,0.04]}},
 {"name":"夜明けの鐘楼","subtitle":"05 ／ BEFORE DAWN","hint":"鐘楼の光は床と探照灯の二重。影で両方を見てから、最後のかけらへ。","palette":["#3f3349","#201e36","#645374","#e4bbf5"],"rows":["#############","#*.seees..*E#","#s#####.###s#","#...*#..#...#","####s#s#.s.##","#.##f#g#s...#","#.##f#sggs#s#","#P..s#....#*#","#############"],"lights":[[10.5,4.5,-1.2,1.2,4.7,5.8,0.35],[1.5,2.17,1.05,1.4,4.7,6.2,0.1],[8.5,5.5,.85,1.1,4.9,5.2,0.55]],"gates":{"e":[3.7,2.39,0.69],"f":[3.3,2.15,0.18],"g":[3.6,2.35,0.44]}}
];
const tile=(l,x,y)=>l.rows[Math.floor(y)]?.[Math.floor(x)]||"#";
function create(i){
 const level=layouts[i], crystals=[];let p,exit;
 level.rows.forEach((row,y)=>[...row].forEach((c,x)=>{
  if(c==="P")p={x:x+.5,y:y+.5};
  if(c==="E")exit={x:x+.5,y:y+.5};
  if(c==="*")crystals.push({x:x+.5,y:y+.5,taken:false});
 }));
 return {i,level,p,exit,crystals,time:0,state:"ready",alert:0,cool:0,dash:0,dir:[1,0],peak:0,events:[],shadow:false,lit:false};
}
function wall(l,x,y){return tile(l,x,y)==="#";}
function room(l,x,y,r=.215){
 return ![[r,r],[r,-r],[-r,r],[-r,-r]].some(([dx,dy])=>wall(l,x+dx,y+dy));
}
function ray(l,x,y,a,len){
 const dx=Math.cos(a),dy=Math.sin(a);
 for(let d=.06;d<len;d+=.055)if(wall(l,x+d*dx,y+d*dy))return d;
 return len;
}
function beams(s){
 return s.level.lights.map(([x,y,base,swing,len,period,phase])=>({x,y,len,a:base+Math.sin(TAU*(s.time/period+phase))*swing,width:.35}));
}
const angleDist=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
function detects(s,b){
 const dx=s.p.x-b.x,dy=s.p.y-b.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
 return d<.29||(d<b.len&&angleDist(a,b.a)<b.width&&ray(s.level,b.x,b.y,a,d)+.008>=d);
}
function gate(s,glyph){
 const q=s.level.gates?.[glyph];if(!q)return "none";
 const [period,on,offset]=q, t=((s.time+offset)%period+period)%period;
 return t<on?"active":t>period-.30?"warning":"open";
}
function start(s){if(s.state==="ready"){s.state="running";s.events.push("start");}}
function step(s,dt,x=0,y=0,boost=false){
 if(s.state!=="running")return;
 dt=Math.min(.05,Math.max(0,dt));let mag=Math.hypot(x,y);if(mag>1){x/=mag;y/=mag;mag=1;}
 s.time+=dt;s.cool=Math.max(0,s.cool-dt);
 if(mag>.1&&s.dash<=0)s.dir=[x/mag,y/mag];
 if(boost&&s.cool<=0){s.dash=.19;s.cool=1.6;s.events.push("dash");}
 const dash=s.dash>0;
 if(dash){[x,y]=s.dir;s.dash=Math.max(0,s.dash-dt);}
 const speed=dash?8.3:3.12;
 const px=s.p.x+x*speed*dt,py=s.p.y+y*speed*dt;
 if(room(s.level,px,s.p.y))s.p.x=px;
 if(room(s.level,s.p.x,py))s.p.y=py;
 s.shadow=tile(s.level,s.p.x,s.p.y)==="s";
 s.gridLit=gate(s,tile(s.level,s.p.x,s.p.y))==="active";
 s.lit=!s.shadow&&(s.gridLit||beams(s).some(b=>detects(s,b)));
 const prev=s.alert;
 s.alert=Math.max(0,Math.min(1,s.alert+dt*(s.gridLit?2.9:s.lit?1.42:s.shadow?-2.35:-1.45)));
 s.peak=Math.max(s.peak,s.alert);
 if(prev<.10&&s.alert>=.10)s.events.push("warn");
 if(s.alert>=1){s.state="caught";s.events.push("caught");return;}
 for(const c of s.crystals){
  if(!c.taken&&Math.hypot(c.x-s.p.x,c.y-s.p.y)<.34){c.taken=true;s.events.push("crystal");}
 }
 if(s.crystals.every(c=>c.taken)&&Math.hypot(s.exit.x-s.p.x,s.exit.y-s.p.y)<.36){
  s.state="clear";s.events.push("clear");
 }
}
g.MoonHeist={W,H,layouts,create,tile,wall,room,ray,beams,detects,gate,start,step};
if(typeof module==="object")module.exports=g.MoonHeist;
})(globalThis);

