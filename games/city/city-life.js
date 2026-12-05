/* Non-simulated streetscape: use existing roads and traffic but never change the save. */
(function(g){
'use strict';
const motion=g.matchMedia?.('(prefers-reduced-motion: reduce)');
const greens=['#adc37b','#91b76d','#7fac75'];
const carColors=['#f2ce73','#ec8078','#b9e1eb','#f3e7ce','#a3c6a0'];
const mod=(n,m)=>((n%m)+m)%m;
const still=q=>q.reducedMotion??motion?.matches??false;
const T=(q,x,y)=>x<0||y<0||x>=q.N||y>=q.N?null:q.grid[y*q.N+x];
const shade=(p,u,v,z=0)=>[
  Math.round(p.x+(u-v)*p.halfW),Math.round(p.y+(u+v)*p.halfH-z*p.halfW)
];
function polygon(c,p,points,color){
 c.beginPath();
 for(let i=0;i<points.length;i++){
  const xy=shade(p,...points[i]);
  if(i===0)c.moveTo(...xy);else c.lineTo(...xy);
 }
 c.closePath();c.fillStyle=color;c.fill();
}
function floor(c,p,u,v,w,d,color,z=0){
 polygon(c,p,[[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]],color);
}
function vehicle(c,p,axis,t,direction,ix,dusk){
 const lateral=direction*.085;
 const w=axis===0?.20:.106,d=axis===0?.106:.20;
 const u=(axis===0?t:lateral)-w*.5,v=(axis===0?lateral:t)-d*.5;
 const color=carColors[ix%carColors.length],z=.082;
 floor(c,p,u+.015,v+.026,w+.026,d+.024,'#23334386');
 polygon(c,p,[[u,v+d,0],[u+w,v+d,0],[u+w,v+d,z],[u,v+d,z]],'#75939e');
 polygon(c,p,[[u+w,v,0],[u+w,v+d,0],[u+w,v+d,z],[u+w,v,z]],'#506474');
 floor(c,p,u,v,w,d,color,z);
 if(axis===0)floor(c,p,u+.067,v+.014,.065,d-.028,'#4e7188',z+.025);
 else floor(c,p,u+.013,v+.068,w-.026,.067,'#4e7188',z+.025);
 if(dusk){
  if(axis===0)floor(c,p,u+(direction>0?w-.038:0),v+.01,.039,d-.02,'#fff6b7',z+.014);
  else floor(c,p,u+.01,v+(direction>0?d-.038:0),w-.02,.039,'#fff6b7',z+.014);
 }
}
function tree(c,p,u,v,ix){
 const [x,y]=shade(p,u,v),k=p.halfW/20,h=Math.max(5,Math.round(k*6));
 floor(c,p,u-.069,v-.064,.14,.13,'#a6a28b');
 c.fillStyle='#25394152';c.fillRect(x,y,Math.max(2,k*4),Math.max(1,k));
 c.fillStyle='#68574a';c.fillRect(x-1,y-h*.50,2,h*.56);
 c.fillStyle='#42765c';c.fillRect(x-h*.47,y-h,h*.94,h*.62);
 c.fillStyle=greens[ix%greens.length];c.fillRect(x-h*.37,y-h*1.15,h*.64,h*.64);
 c.fillStyle='#c2ca8b';c.fillRect(x-h*.28,y-h*1.18,h*.32,Math.max(1,k));
}
function lamp(c,p,u,v,dusk){
 const [x,y]=shade(p,u,v),s=Math.max(1,Math.round(p.halfW/22)),h=s*5+2;
 if(dusk){
  floor(c,p,u-.20,v-.14,.40,.28,'#ffe59121');
  c.fillStyle='#f4d47c61';c.fillRect(x-s*2,y-h-s,s*4,s*3);
 }
 c.fillStyle='#536474';c.fillRect(x,y-h,s,h);
 c.fillStyle=dusk?'#fff3a9':'#dfddbb';c.fillRect(x-s,y-h,s*3,s);
}
function walker(c,p,axis,t,side,ix,clock){
 const u=axis===0?t:side,v=axis===0?side:t,[x,y]=shade(p,u,v);
 const k=Math.max(1,Math.round(p.halfW/26)),stride=clock?Math.floor(clock*7+ix)%2:0;
 c.fillStyle='#26384051';c.fillRect(x-k,y,k*3,k);
 c.fillStyle='#404e62';c.fillRect(x-k,y-2*k,k,stride?k:2*k);
 c.fillRect(x+k,y-(stride?2:1)*k,k,stride?2*k:k);
 c.fillStyle=carColors[ix%carColors.length];c.fillRect(x-k,y-4*k,k*3,k*2);
 c.fillStyle='#dbaf8e';c.fillRect(x,y-5*k,k,k);
}
function drawRoad(c,q,p){
 if(q.overlay||p.halfW<13||q.grid[p.i]?.t!=='road')return false;
 const n=T(q,p.j,p.k-1),e=T(q,p.j+1,p.k),s=T(q,p.j,p.k+1),w=T(q,p.j-1,p.k);
 const hor=e?.t==='road'&&w?.t==='road', ver=n?.t==='road'&&s?.t==='road';
 const near=[n,e,s,w];
 const row=p.k,col=p.j,seed=((p.i*37+11)>>>0)%101,linkCount=near.filter(a=>a?.t==='road').length;
 const useful=t=>t&&t.t!=='sea'&&t.t!=='seawall'&&t.t!=='hill'&&t.t!=='road'&&t.t!=='rail';
 const activity=near.some(t=>t&&(/^[rci]$/).test(t.t)&&t.l>0)||(q.local?.[p.i]?.traffic||0)>0;
 if(p.halfW>=15&&linkCount===2&&seed%5<2){
  if(hor){
   if(useful(n))tree(c,p,-.27,-.30,seed);
   if(useful(s)&&(!useful(n)||seed%2))tree(c,p,.28,.31,seed+1);
  }else if(ver){
   if(useful(w))tree(c,p,-.30,-.27,seed);
   if(useful(e)&&(!useful(w)||seed%2))tree(c,p,.31,.28,seed+1);
  }
 }
 if(p.halfW>=18&&linkCount===2&&seed%7===3){
  if(hor&&useful(n))lamp(c,p,.27,-.24,q.dusk);
  else if(ver&&useful(w))lamp(c,p,-.24,.27,q.dusk);
 }
 if(!activity||linkCount<2)return true;
 const axes=hor&&ver?[0,1]:hor?[0]:ver?[1]:[];
 for(const axis of axes){
  const lane=axis===0?row:col,tile=axis===0?col:row;
  if(linkCount===2&&p.halfW>=24){
   const clock=still(q)?0:(q.time||0);
   const pedestrian=mod(lane*.83+clock*.44-tile+.5,3.9)-.5;
   if(pedestrian<.5){
    const side=axis===0?(useful(n)?-.205:.205):(useful(w)?-.205:.205);
    if(axis===0?(useful(n)||useful(s)):(useful(w)||useful(e)))walker(c,p,axis,pedestrian,side,lane,clock);
   }
  }
  for(const direction of [1,-1]){
   // One shared clock and spacing along the axis, so a car crosses connected tile seams
   // rather than restarting its motion in every cell. Adjacent lanes run opposite ways.
   const gap=direction>0?4.75:6;
   const clock=still(q)?0:(q.time||0),speed=.65+mod(lane,4)*.12;
   const absolute=lane*.71+axis*1.23+direction*.83+clock*speed*direction-tile+.5;
   const routeId=Math.floor(absolute/gap),phase=mod(absolute,gap)-.5;
   if(phase>=.5)continue;
   vehicle(c,p,axis,phase,direction,mod(lane*57+routeId*7+direction,carColors.length),q.dusk);
  }
 }
 return true;
}
function drawSmoke(c,q,p){
 if(q.overlay||p.halfW<15)return false;
 const tile=q.grid[p.i];
 if(tile?.t!=='i'&&tile?.t!=='plant')return false;
 const stacks=g.AobeeCityIsoSprites?.smokeSources(tile,(p.i*7919)%991,p.i);
 if(!stacks?.length)return false;
 const freeze=still(q), small=p.halfW<28, k=p.halfW;
 for(const [u,v,h] of stacks.slice(0,small?1:2)){
  const [x,y]=shade(p,u+.051,v+.053,h+.038);
  for(let j=0;j<(small?2:3);j++){
   const age=freeze ? .27+.25*j :mod((q.time||0)*.43+j*.34+(p.i%19)*.052,1);
   const r=Math.max(1,Math.round(k*(.043+age*.056)));
   const dx=Math.round(age*k*.28),dy=Math.round(age*k*.36);
   const alpha=(.53-age*.45).toFixed(2);
   c.fillStyle=q.dusk?'rgba(161,175,186,'+alpha+')':'rgba(221,221,205,'+alpha+')';
   c.fillRect(x+dx-r,y-dy-r,2*r+1,Math.max(1,r*1.37));
  }
 }
 return true;
}
g.AobeeCityLife=Object.freeze({drawRoad,drawSmoke});
})(typeof window==='undefined'?globalThis:window);
