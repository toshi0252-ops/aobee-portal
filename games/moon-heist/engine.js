((g)=>{
"use strict";
const W=13,H=9, TAU=Math.PI*2;
const layouts=[
 {name:"月光の庭",subtitle:"01 ／ THE MOON GARDEN",hint:"黄色の光に注意。紫の影なら、光が当たっても見つからないよ。",palette:["#282742","#171f33","#464466","#b2a6ee"],rows:["#############","#...*......E#","#.###..s.##.#","#...#.......#","#.s.#..###..#","#...s.....*.#","#.##...##...#","#P.....s....#","#############"],lights:[[6.5,2.5,1.8,1.52,4.9,6.9,.22]]},
 {name:"からくり回廊",subtitle:"02 ／ CLOCKWORK GALLERY",hint:"壁の裏にも光は届かない。ふたつのライトがすれ違う瞬間を狙おう。",palette:["#322741","#291b36","#604366","#df9ddd"],rows:["#############","#*.#.....*.E#","#..#s.####..#","#.....#.....#","#.##..#..#..#","#..s.....#*.#","###.###..#..#","#P........s.#","#############"],lights:[[5.5,4.5,1.25,2.35,4.6,7.8,.08],[10.5,3.5,4.3,1.8,4.55,6.2,.68]]},
 {name:"星見の屋上",subtitle:"03 ／ LAST LIGHT",hint:"3つの光の切れ目を読もう。あと少しならダッシュで抜けられるよ。",palette:["#273449","#152934","#455d6f","#8de0da"],rows:["#############","#*...#s...*E#","#.##.#..##..#","#...s...#...#","#.###...#...#","#...#.*.....#","#...##..#.#.#","#P.s....#...#","#############"],lights:[[3.5,3.5,3.65,2.4,4.7,7.3,.31],[6.5,4.5,1.8,2.45,5.1,8.8,.71],[10.5,5.5,4.85,1.85,4.9,7.6,.44]]}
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
 s.lit=!s.shadow&&beams(s).some(b=>detects(s,b));
 const prev=s.alert;
 s.alert=Math.max(0,Math.min(1,s.alert+dt*(s.lit?1.42:s.shadow?-2.35:-1.45)));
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
g.MoonHeist={W,H,layouts,create,tile,wall,room,ray,beams,detects,start,step};
if(typeof module==="object")module.exports=g.MoonHeist;
})(globalThis);
