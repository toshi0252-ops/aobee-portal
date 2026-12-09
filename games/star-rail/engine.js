(function (root) {
"use strict";
const points = {
  west:[39,208], left:[130,208], right:[286,208], east:[380,208], spur:[345,315]
};
function edge(id, a, b, via=[], lane=null) {
  const path=[points[a],...via,points[b]];
  const length=path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);
  return {id,a,b,path,length,lane};
}
const edges = {
  inWest:edge("inWest","west","left"),
  main:edge("main","left","right",[],"main"),
  nearEast:edge("nearEast","right","east"),
  spur:edge("spur","left","spur",[[163,242],[199,279],[237,309],[265,315]]),
  side:edge("side","left","right",[[151,232],[177,266],[197,278],[221,278],[243,265],[268,231]],"side")
};
const train=(id,from,to,start=0,needs=null,by=null)=>({id,from,to,start,needs,by});
const LEVELS = [
  {title:"はじめての夜行便",desc:"西口から、星見駅へ。分岐を「本線」にして、青い列車を届けよう。",fail:"青い列車の行き先は星見駅。分岐を本線に切り替えてみよう。",switches:{left:"spur"},edges:["inWest","main","nearEast","spur"],speed:60,
    trains:[train("01","west","east")]},
  {title:"星灯りのすれちがい",desc:"列車が両端から出発。同じ線に入ると止まるよ。片方を待避線に通そう。",fail:"本線と待避線に1台ずつ通すと、2台がすれ違えるよ。",switches:{left:"main",right:"main"},edges:["inWest","main","nearEast","side"],speed:64,
    trains:[train("01","west","east"),train("02","east","west")]},
  {title:"銀河の交代ダイヤ",desc:"途中の指定線も守ろう。第2便は第1便と逆の線を通る。運行表を見て切り替えてね。",fail:"運行表の「本線／待避線」を確認。第2便の発車前に左右の分岐を交代しよう。",switches:{left:"main",right:"side"},edges:["inWest","main","nearEast","side"],speed:65,
    trains:[train("01","west","east",0,"main"),train("02","east","west",0,"side"),train("03","west","east",8.5,"side"),train("04","east","west",8.5,"main")]},
  {title:"午前零時の優先便",desc:"2台とも本線指定。西口の青便は待たせ、到着期限の早い金便を先に通そう。",fail:"運行表で青01を「止める」。金02の到着を確認したら青01を発車させよう。",signals:true,switches:{left:"main",right:"main"},edges:["inWest","main","nearEast","side"],speed:67,
    trains:[train("01","west","east",0,"main",15),train("02","east","west",0,"main",6.5)]},
  {title:"三つの時計",desc:"速達02を本線へ。待避線は西からの01と東からの03が使う。03をいつ通す？",fail:"到着期限は便ごとに違う。反対向きの待避線便は、先発が到着してから発車できるよ。",signals:true,switches:{left:"side",right:"main"},edges:["inWest","main","nearEast","side"],speed:68,
    trains:[train("01","west","east",0,"side",7.5),train("02","east","west",0,"main",6.4),train("03","east","west",1.4,"side",15.5),train("04","west","east",8.8,"main",16.5)]},
  {title:"月影の交差点",desc:"向かい合う便が4本。先に届ける2本を選び、反対側で待つ2本を入れ替えよう。",fail:"02と03は期限が近い。まず進路の違う2本を通し、01・04の分岐をそれぞれ切り替えよう。",signals:true,switches:{left:"main",right:"side"},edges:["inWest","main","nearEast","side"],speed:71,
    trains:[train("01","west","east",0,"main",14.3),train("02","east","west",0,"main",6.2),train("03","west","east",1,"side",8),train("04","east","west",1.2,"side",15.4)]},
  {title:"夜明け前の最終ダイヤ",desc:"行き交う6便。先発・折返し・最終の順で、締切と本線／待避線を見比べよう。",fail:"01と02は最初の組。03／04、05／06もそれぞれ違う線へ。駅の手前で向かい合わないよう、到着した便を確認してから次を出そう。",signals:true,switches:{left:"side",right:"main"},edges:["inWest","main","nearEast","side"],speed:74,
    trains:[train("01","west","east",0,"main",6.4),train("02","east","west",0,"side",7.2),train("03","west","east",1.8,"side",14.7),train("04","east","west",2,"main",12.9),train("05","west","east",6.5,"main",20.8),train("06","east","west",7,"side",22.2)]}
];
// Later routes use the actual painted geometry for travel, timing and collisions.
const variants = {
  2: {main:[[165,209],[242,209]],side:[[151,196],[176,162],[209,150],[245,155],[267,180]]},
  3: {main:[[162,187],[251,187]],side:[[148,226],[174,245],[208,250],[245,246],[268,226]]},
  4: {main:[[163,193],[249,193]],side:[[153,226],[164,271],[189,290],[226,285],[252,262],[268,228]]},
  5: {main:[[159,230],[185,244],[228,242],[258,228]],side:[[147,197],[160,153],[181,132],[218,130],[244,146],[267,189]]},
  6: {main:[[152,190],[177,186],[211,211],[236,225],[260,223]],side:[[151,227],[161,261],[184,295],[225,304],[252,283],[273,234]]}
};
for(const [index,layout] of Object.entries(variants)) {
 const tracks={...edges};
 for(const [id,path] of Object.entries(layout)) tracks[id]=edge(id,"left","right",path,id);
 LEVELS[index].tracks=tracks;
}
const tracksFor=level=>level.tracks||edges;
const stations={west:"西口駅",east:"星見駅",spur:"工房の車庫"};
const lanes={main:"本線",side:"待避線",spur:"車庫"};
function create(index) {
  const level=LEVELS[index], tracks=tracksFor(level);
  return {level,index,time:0,mode:"ready",reason:"",switches:{...level.switches},trains:level.trains.map(x=>({...x,tracks,status:"waiting",edge:x.from==="west"?"inWest":"nearEast",dir:x.from==="west"?1:-1,pos:0,lane:null,held:false})),deliveries:0};
}
function toggle(s,node) {
  if(!Object.hasOwn(s.switches,node)||s.mode==="lost"||s.mode==="won")return;
  const alt=s.index===0?"spur":"side";
  s.switches[node]=s.switches[node]==="main"?alt:"main";
}
function hold(s,id){
  if(!s.level.signals||s.mode==="lost"||s.mode==="won")return false;
  const t=s.trains.find(x=>x.id===id);
  if(t?.status!=="waiting")return false;
  t.held=!t.held;
  return true;
}
function start(s) {if(s.mode==="ready")s.mode="running";}
function lose(s,reason) {s.mode="lost";s.reason=reason;}
function route(s,t,n) {
  let id;
  if(n==="left") id=t.edge==="inWest"?s.switches.left:"inWest";
  if(n==="right") id=t.edge==="nearEast"?s.switches.right:"nearEast";
  if(!id){
    if(n!==t.to){lose(s,"列車 "+t.id+" が "+stations[n]+" に入りました。");return;}
    if(t.needs&&t.needs!==t.lane){lose(s,"列車 "+t.id+" は "+lanes[t.needs]+" を通る便でした。");return;}
    t.status="arrived";
    s.deliveries+=1;
    return;
  }
  let e=t.tracks[id];
  t.edge=id;
  t.dir=e.a===n?1:-1;
  t.pos=0;
  if(e.lane)t.lane=e.lane;
}
function distance(t){let e=t.tracks[t.edge];return t.dir===1?t.pos:e.length-t.pos;}
function step(s,seconds) {
  if(s.mode!=="running")return;
  for(let rem=Math.max(0,seconds);rem>0.00001&&s.mode==="running";){
    let dt=Math.min(rem,1/60);rem-=dt;s.time+=dt;
    for(let t of s.trains){
      if(t.status!=="arrived"&&t.by&&s.time>t.by+1e-9){lose(s,"列車 "+t.id+" が到着期限に間に合いませんでした。");break;}
      if(t.status==="waiting"&&!t.held&&s.time+1e-9>=t.start)t.status="moving";
      if(t.status!=="moving")continue;
      let e=t.tracks[t.edge];
      t.pos+=s.level.speed*dt;
      while(t.pos>=e.length&&s.mode==="running"&&t.status==="moving"){
        const spare=t.pos-e.length;
        route(s,t,t.dir===1?e.b:e.a);
        if(t.status==="moving"&&s.mode==="running"){t.pos=spare;e=t.tracks[t.edge];}
      }
    }
    if(s.mode!=="running")break;
    let active=s.trains.filter(t=>t.status==="moving");
    for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
      const a=active[i],b=active[j];
      if(a.edge===b.edge&&Math.abs(distance(a)-distance(b))<26)lose(s,"信号が赤に。2台が同じ線で向かい合いました。");
    }
    if(s.mode==="running"&&s.deliveries===s.trains.length)s.mode="won";
  }
}
function pose(t) {
  if(t.status==="waiting"){const [x,y]=points[t.from];return {x,y,angle:t.dir===1?0:180};}
  const p=t.tracks[t.edge].path;
  let d=Math.max(0,Math.min(t.tracks[t.edge].length,distance(t)));
  for(let i=1;i<p.length;i++){
    const [x0,y0]=p[i-1],[x1,y1]=p[i],len=Math.hypot(x1-x0,y1-y0);
    if(d<=len+1e-6||i===p.length-1){const f=Math.min(1,d/len);return {x:x0+(x1-x0)*f,y:y0+(y1-y0)*f,angle:Math.atan2(y1-y0,x1-x0)*180/Math.PI+(t.dir===1?0:180)};}
    d-=len;
  }
}
const api={LEVELS,stations,lanes,points,edges,tracksFor,create,toggle,hold,start,step,pose};
if(typeof module==="object"&&module.exports)module.exports=api;
else root.StarRail=api;
})(typeof globalThis!=="undefined"?globalThis:this);
