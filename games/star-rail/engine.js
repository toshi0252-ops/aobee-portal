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
  {title:"見習い最後のダイヤ",desc:"行き交う6便。先発・折返し・最終の順で、締切と本線／待避線を見比べよう。",fail:"01と02は最初の組。03／04、05／06もそれぞれ違う線へ。駅の手前で向かい合わないよう、到着した便を確認してから次を出そう。",signals:true,switches:{left:"side",right:"main"},edges:["inWest","main","nearEast","side"],speed:74,
    trains:[train("01","west","east",0,"main",6.4),train("02","east","west",0,"side",7.2),train("03","west","east",1.8,"side",14.7),train("04","east","west",2,"main",12.9),train("05","west","east",6.5,"main",20.8),train("06","east","west",7,"side",22.2)]}
];
// Chapter two: wind, lighthouse; chapter three: first light and connecting services.
LEVELS.push(
  {"title":"風待ちの鉄橋","brief":"風が止んだら東西を交代。","desc":"峠へ入る最初の二便は別々の線へ。折り返しは先発が駅へ入ってから。","fail":"01と02で先に谷を越える。03と04は先発の到着まで止めよう。","signals":true,"switches":{"left":"main","right":"main"},"edges":["inWest","main","nearEast","side"],"speed":69,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":6.5},{"id":"02","from":"east","to":"west","start":0,"needs":"side","by":7.1},{"id":"03","from":"east","to":"west","start":2,"needs":"main","by":13},{"id":"04","from":"west","to":"east","start":3,"needs":"side","by":13.7}]},
  {"title":"岩棚の二連便","brief":"西口から来る二便を先に。","desc":"西口から続けて出る二便は同じ線を使う。追突しない間隔を取り、その後で逆行便を通す。","fail":"青01のすぐ後ろに02を出さず、1秒以上空けよう。金03は駅が空いてから。","signals":true,"switches":{"left":"side","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":70,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":6.5},{"id":"02","from":"west","to":"east","start":0,"needs":"main","by":7.3},{"id":"03","from":"east","to":"west","start":1.2,"needs":"side","by":13.5}]},
  {"title":"灯台の速達便","brief":"灯台の金便が最優先。","desc":"同じ本線指定でも締切が違う。灯台の補給を運ぶ金02から出発。","fail":"金02が先。青01を止め、02が西口に着いてから青01を送り出そう。","signals":true,"switches":{"left":"main","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":72,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":11.9},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":6},{"id":"03","from":"east","to":"west","start":2.2,"needs":"side","by":18.3}]},
  {"title":"分水嶺の行き違い","brief":"逆向きの二組を入れ替える。","desc":"峠の上枝と谷の本線を使う。01より先に03を出す必要がある。","fail":"先発は金02と青03。両方の到着を確認してから残りを通そう。","signals":true,"switches":{"left":"main","right":"main"},"edges":["inWest","main","nearEast","side"],"speed":73,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":12.9},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":6.2},{"id":"03","from":"west","to":"east","start":0.7,"needs":"side","by":7.3},{"id":"04","from":"east","to":"west","start":2.5,"needs":"side","by":13.2}]},
  {"title":"追い風の連結便","brief":"同じ駅から三便、間隔を守る。","desc":"先発と次便は本線、三便目は曲がる待避線。最後は反対から走る。","fail":"青01と青02は少し間を空ける。03を待避線へ切り替え、金04は駅の手前が空いてから。","signals":true,"switches":{"left":"side","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":73,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":6},{"id":"02","from":"west","to":"east","start":0,"needs":"main","by":7},{"id":"03","from":"west","to":"east","start":0,"needs":"side","by":9.3},{"id":"04","from":"east","to":"west","start":2,"needs":"main","by":15.1}]},
  {"title":"霧の折り返し","brief":"長い待避線の到着を見て折り返す。","desc":"締切の短い本線便と長い待避便を同時に走らせる。二組目は左右の指定線が逆。","fail":"青01と金03から出し、両方が着いてから、金02と青04に進路を渡す。","signals":true,"switches":{"left":"main","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":74,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":6},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":12.5},{"id":"03","from":"east","to":"west","start":0.2,"needs":"side","by":7.5},{"id":"04","from":"west","to":"east","start":1,"needs":"side","by":13.8},{"id":"05","from":"west","to":"east","start":4,"needs":"main","by":19.2}]},
  {"title":"嵐の灯台線","brief":"嵐が来る前に六便を届ける。","desc":"同じ線へ並ぶ01と03を先に通し、金便と折り返しを順に放つ。速さより発車順。","fail":"青01・03は間隔を取り連続発車。金02は待避、次の組は各駅到着後に切り替える。","signals":true,"switches":{"left":"main","right":"main"},"edges":["inWest","main","nearEast","side"],"speed":76,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":5.8},{"id":"02","from":"east","to":"west","start":0,"needs":"side","by":7},{"id":"03","from":"west","to":"east","start":0,"needs":"main","by":6.9},{"id":"04","from":"east","to":"west","start":2,"needs":"main","by":12.3},{"id":"05","from":"west","to":"east","start":4,"needs":"side","by":13.3},{"id":"06","from":"east","to":"west","start":6,"needs":"side","by":19.7}]},
  {"title":"夜明けの荷渡し","brief":"西口に先に荷物を届ける。","desc":"最初は東から来る金02の単独便。続く東西の二便を違う線で合わせ、終便を通す。","fail":"01は止める。金02が着いたら青01と金03を別の線へ。青04は二便の到着を確認。","signals":true,"switches":{"left":"side","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":74,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":11.2},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":5.8},{"id":"03","from":"east","to":"west","start":1.5,"needs":"side","by":12},{"id":"04","from":"west","to":"east","start":5,"needs":"main","by":17.9}]},
  {"title":"三連の谷越え","brief":"西へ続く三便の間隔を守る。","desc":"今度は東口発の三便が短い間隔で続く。同一方向でも追突を避け、最後の便だけ別線にする。","fail":"金01と02を約1秒差で。次に金03を待避へ、青04は全便がそろってから。","signals":true,"switches":{"left":"main","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":76,"trains":[{"id":"01","from":"east","to":"west","start":0,"needs":"main","by":5.7},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":6.5},{"id":"03","from":"east","to":"west","start":0,"needs":"side","by":8.9},{"id":"04","from":"west","to":"east","start":5,"needs":"main","by":14.2},{"id":"05","from":"east","to":"west","start":6,"needs":"side","by":14.9}]},
  {"title":"薄明の迂回路","brief":"長い上枝を先に走らせる。","desc":"高い崖沿いを回る線は長く、同じ発車時刻でも到着順は逆になる。期限の短い順だけでは足りない。","fail":"青01は長い待避線。金02と別線で出し、02の到着だけで次便を出さない。","signals":true,"switches":{"left":"main","right":"main"},"edges":["inWest","main","nearEast","side"],"speed":77,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"side","by":6.9},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":5.8},{"id":"03","from":"west","to":"east","start":1.5,"needs":"main","by":12.6},{"id":"04","from":"east","to":"west","start":2,"needs":"side","by":13.6}]},
  {"title":"灯のリレー","brief":"二度の折り返しをつなぐ。","desc":"届けた便と同じ向きの次便を先に送り出す。両方を一律に待たなくてもよいが、同一の駅の手前に注意。","fail":"最初の01と02は別線。次は03と04、最後に05と06。折り返しを待って出そう。","signals":true,"switches":{"left":"side","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":78,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":5.8},{"id":"02","from":"east","to":"west","start":0,"needs":"side","by":7},{"id":"03","from":"east","to":"west","start":1.9,"needs":"main","by":12.3},{"id":"04","from":"west","to":"east","start":2.2,"needs":"side","by":13.5},{"id":"05","from":"west","to":"east","start":5,"needs":"main","by":18.8},{"id":"06","from":"east","to":"west","start":5.5,"needs":"side","by":20.1}]},
  {"title":"雲海の三本時計","brief":"締切が近い便を二方向から。","desc":"便番号と締切の順が違う。青03と金02、次は金04と青01の順で谷を越える。","fail":"先発は金02と青03。青01・金04の分岐は、先発が着いた後に切り替える。","signals":true,"switches":{"left":"main","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":80,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":11.6},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":5.4},{"id":"03","from":"west","to":"east","start":0,"needs":"side","by":6.2},{"id":"04","from":"east","to":"west","start":0,"needs":"side","by":12.2},{"id":"05","from":"east","to":"west","start":6.2,"needs":"main","by":17.5}]},
  {"title":"朝焼けの信号所","brief":"早便と続行便を混ぜて通す。","desc":"二方向の先発後に、東から二便を続ける。最後の組はその便が駅の手前を抜けてから。","fail":"03と04は東から約1秒差。発車方向が違う05は、04の到着を待ってから。","signals":true,"switches":{"left":"main","right":"main"},"edges":["inWest","main","nearEast","side"],"speed":81,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":5.8},{"id":"02","from":"east","to":"west","start":0,"needs":"side","by":5.7},{"id":"03","from":"east","to":"west","start":1.5,"needs":"main","by":11.5},{"id":"04","from":"east","to":"west","start":2,"needs":"main","by":12.4},{"id":"05","from":"west","to":"east","start":4,"needs":"side","by":17.8},{"id":"06","from":"east","to":"west","start":4.2,"needs":"main","by":17.6}]},
  {"title":"はじまりの連絡線","brief":"最終六便を、朝の駅へ。","desc":"長い回り道と短い本線。最初は青01と金03、続いて青04と金02、最後に青05と金06で両駅をつなぐ。","fail":"最初は01と03。残りは停車で待たせ、駅に着いた組から次の二便へ切り替えよう。","signals":true,"switches":{"left":"side","right":"side"},"edges":["inWest","main","nearEast","side"],"speed":82,"trains":[{"id":"01","from":"west","to":"east","start":0,"needs":"main","by":5.4},{"id":"02","from":"east","to":"west","start":0,"needs":"main","by":11.6},{"id":"03","from":"east","to":"west","start":0,"needs":"side","by":6.6},{"id":"04","from":"west","to":"east","start":1.5,"needs":"side","by":12.8},{"id":"05","from":"west","to":"east","start":5,"needs":"main","by":18},{"id":"06","from":"east","to":"west","start":5.3,"needs":"side","by":19.1}]}
);
// Later routes use the actual painted geometry for travel, timing and collisions.
const variants = {
  2: {main:[[165,209],[242,209]],side:[[151,196],[176,162],[209,150],[245,155],[267,180]]},
  3: {main:[[162,187],[251,187]],side:[[148,226],[174,245],[208,250],[245,246],[268,226]]},
  4: {main:[[163,193],[249,193]],side:[[153,226],[164,271],[189,290],[226,285],[252,262],[268,228]]},
  5: {main:[[159,230],[185,244],[228,242],[258,228]],side:[[147,197],[160,153],[181,132],[218,130],[244,146],[267,189]]},
  6: {main:[[152,190],[177,186],[211,211],[236,225],[260,223]],side:[[151,227],[161,261],[184,295],[225,304],[252,283],[273,234]]},
  7: {"main":[[154,202],[179,192],[228,192],[260,199]],"side":[[145,228],[166,253],[190,265],[220,265],[253,247],[271,226]]},
  8: {"main":[[156,192],[182,177],[223,176],[258,191]],"side":[[154,226],[190,246],[228,248],[262,234]]},
  9: {"main":[[151,204],[176,216],[206,217],[242,207],[268,200]],"side":[[152,181],[174,146],[211,142],[247,157],[268,184]]},
  10: {"main":[[151,215],[182,241],[210,246],[239,238],[266,218]],"side":[[146,187],[172,166],[218,161],[251,172],[271,191]]},
  11: {"main":[[148,196],[174,190],[208,197],[233,212],[261,213]],"side":[[148,222],[170,251],[187,278],[225,279],[248,265],[270,232]]},
  12: {"main":[[151,210],[179,207],[202,200],[242,193],[263,198]],"side":[[151,223],[170,262],[184,294],[218,304],[242,281],[266,242]]},
  13: {"main":[[150,195],[179,177],[212,178],[248,185],[268,198]],"side":[[146,229],[163,267],[186,286],[221,293],[250,270],[268,240]]},
  14: {"main":[[153,221],[182,234],[213,233],[240,223],[268,214]],"side":[[151,192],[180,147],[207,136],[236,140],[268,181]]},
  15: {"main":[[154,209],[178,204],[218,194],[248,188],[269,198]],"side":[[147,223],[170,238],[184,257],[211,269],[245,273],[266,236]]},
  16: {"main":[[159,222],[185,229],[209,241],[233,249],[263,237]],"side":[[146,193],[160,162],[172,130],[203,117],[232,121],[256,147],[274,178]]},
  17: {"main":[[148,195],[172,180],[208,184],[222,197],[249,209],[267,210]],"side":[[149,230],[163,264],[186,302],[215,307],[243,292],[263,256],[276,229]]},
  18: {"main":[[155,214],[178,232],[204,236],[236,226],[266,219]],"side":[[145,190],[158,158],[183,142],[219,147],[245,164],[266,186]]},
  19: {"main":[[151,192],[172,171],[203,161],[231,170],[262,188]],"side":[[149,220],[176,244],[195,253],[224,252],[250,237],[270,224]]},
  20: {"main":[[145,201],[172,212],[198,226],[223,227],[250,215],[270,202]],"side":[[145,183],[155,154],[174,125],[201,116],[227,120],[246,147],[265,181]]}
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
      if(a.edge===b.edge&&Math.abs(distance(a)-distance(b))<26)lose(s,a.dir===b.dir?"信号が赤に。前の列車に追いつきました。":"信号が赤に。2台が同じ線で向かい合いました。");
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
