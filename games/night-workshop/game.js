(()=>{
const {Game,levels,D,TRAINING}=Workshop,$=id=>document.getElementById(id),c=$('field'),ctx=c.getContext('2d'),K=60,storeKey='aobee-night-workshop-v1';
let unlock=0;try{unlock=Math.max(0,Math.min(TRAINING-1,Number(localStorage.getItem(storeKey))||0))}catch{}
let guide=0;const learnKey=storeKey+'-intro';
let n=0,g,playing=false,aim=false,held=null,next=0,previous=0,total=0,lastNote,phrase='';
const pad=[...document.querySelectorAll('[data-dir]')];
function card(tag,title,copy,cta,cb){$('tag').textContent=tag;$('heading').textContent=title;$('copy').textContent=copy;$('begin').textContent=cta;$('begin').onclick=cb;$('cover').hidden=false;held=null;pad.forEach(b=>b.classList.remove('pressed'));}
const guideText=['① ↑ で、光っている床まで進もう。','② 「音コマ」を押して、水色の◎をタップ。','見張りが音の方へ向かってる…','③ 今だ！ 通路に出て、右の星の歯車を拾おう。','④ 緑に光った扉へ。右に進めば脱出！'];
const inGuide=()=>n===TRAINING;
const target={x:2,y:4};
function go(i,show=true){
 n=i;guide=0;playing=false;aim=false;lastNote=null;held=null;next=0;
 c.height=inGuide()?360:540;c.parentElement.classList.toggle('intro',inGuide());
 g=new Game(n);total=g.gears.size;phrase=levels[n].hint;
 $('chapter').textContent=inGuide()?'はじめての潜入':'ステージ '+String(n+1).padStart(2,'0');
 $('stage').textContent=levels[n].name;
 $('levels').replaceChildren(...[TRAINING,0,1,2].map(j=>{
  const b=document.createElement('button');b.textContent=j===TRAINING?'入門':String(j+1);
  b.classList.toggle('on',j===n);b.disabled=j!==TRAINING&&j>unlock;
  b.setAttribute('aria-label',j===TRAINING?'入門を遊ぶ':'ステージ '+(j+1));
  if(j===n)b.setAttribute('aria-current','true');
  b.onclick=()=>go(j);return b;
 }));
 if(show)card(inGuide()?'わるびーの潜入作戦':'潜入作戦 '+(n+1),inGuide()?'星の歯車を取り返せ！':levels[n].name,
  inGuide()?'見張りのロボが工房をうろうろ。音コマでよそ見させて、星の歯車を拾って帰ろう。':levels[n].hint,
  '潜入する',start);else start();
 hud();draw();
}
function start(){playing=true;$('cover').hidden=true;}
function hud(){
 const v=Math.min(100,Math.round(g.alert/.68*100));
 document.querySelector('.meter').setAttribute('aria-valuenow',v);document.querySelector('.meter i').style.width=v+'%';
 const update=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t;};
 update('count','星の歯車 '+(total-g.gears.size)+' / '+total+'　'+(g.gears.size?'🔒 出口':'🔓 脱出できる'));
 update('time',inGuide()?'':Math.floor(g.time/60)+':'+String(Math.floor(g.time)%60).padStart(2,'0'));
 update('ammo',String(g.lures));
 update('note',!playing?levels[n].hint:inGuide()?(aim?'② 水色の◎をタップして投げよう。':guideText[guide]):aim?'水色の床をタップして音コマを投げる。◎なら見張りに届く。':phrase);
 $('toss').disabled=!playing||!g.lures||(inGuide()&&guide!==1);
 $('sneak').disabled=!playing||inGuide();
 $('toss').setAttribute('aria-pressed',String(aim));
 $('sneak').setAttribute('aria-pressed',String(g.stealth));
}
function tileRect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function path(points,fill){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function gem(x,y,t){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*3)*.18);ctx.shadowBlur=20;ctx.shadowColor='#f7cc72';path([[0,-16],[5,-6],[16,-5],[8,3],[11,15],[0,9],[-11,15],[-8,3],[-16,-5],[-5,-6]],'#ffda85');circle(0,0,4,'#fff2bd');ctx.restore();}
function line(x1,y1,x2,y2,style,w=2){
 ctx.strokeStyle=style;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function badge(x,y,t,color){
 ctx.font='bold 13px system-ui';const w=Math.max(36,ctx.measureText(t).width+12);
 ctx.fillStyle='#131921';ctx.beginPath();ctx.roundRect(x-w/2,y-9,w,18,5);ctx.fill();
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y);ctx.textAlign='start';ctx.textBaseline='alphabetic';
}
function ring(x,y,r,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function tileOutline(x,y,ink){ctx.lineWidth=3;ctx.strokeStyle=ink;ctx.beginPath();ctx.roundRect(x+4,y+4,52,52,7);ctx.stroke();}
function wall(x,y,dx,dy){
 const below=g.floor(x,y+1),seed=(x*17+y*7)%15;
 tileRect('#242838',dx,dy,K,K);
 for(let j=0;j<4;j++){const ox=dx+(j%2?10:0);tileRect('#394252',dx+1,dy+2+j*13,58,10);tileRect('#242838',ox+17,dy+2+j*13,3,10);tileRect('#242838',ox+37,dy+2+j*13,3,10);}
 if(below){
  tileRect('#171c28',dx,dy+36,K,24);tileRect('#54596a',dx,dy+36,K,4);
  if(seed%4===0){circle(dx+30,dy+46,9,'#594344');circle(dx+30,dy+46,5,'#ffd989');tileRect('#e3aa5c42',dx+17,dy+55,26,4);}
 }else if(seed===1||seed===7){tileRect('#232832',dx+9,dy+12,42,38);tileRect('#816456',dx+10,dy+13,40,5);tileRect('#584538',dx+14,dy+21,32,24);line(dx+18,dy+25,dx+42,dy+42,'#967354',3);line(dx+42,dy+25,dx+18,dy+42,'#967354',3);}
}
function floor(t,x,y,dx,dy){
 if(t==='~'){
  tileRect('#324f62',dx,dy,K,K);tileRect('#425e71',dx+2,dy+2,56,56);
  for(let i=8;i<=52;i+=11)line(dx+i,dy+30,dx+i+5,dy+24,'#7b9caf',2);
  for(let j of [6,54])for(let k of [6,54])circle(dx+j,dy+k,2,'#a0c7d4');
 }else{
  const shades=['#6a5146','#634a40','#74574a','#684d44'];
  for(let j=0;j<4;j++){
   const yy=dy+j*15+1,c=shades[(x+2*y+j)%4];
   tileRect(c,dx,yy,K,14);line(dx+8,yy+3,dx+48,yy+3,'#aa82662f');
   line(dx+5+(x*9+j*4)%20,yy+10,dx+48,yy+10,'#382b292c',1);
  }
 }
}
function guardArt(a){
 const x=a.x*K+30,y=a.y*K+30,[dx,dy]=D[a.dir];
 circle(x,y+14,19,'#171522a8');tileRect('#473e4a',x-14,y+8,28,9);
 ctx.fillStyle='#2b313d';ctx.beginPath();ctx.roundRect(x-18,y-15,36,29,8);ctx.fill();
 ctx.fillStyle=a.target?'#ffe09a':'#fa9f7d';ctx.beginPath();ctx.roundRect(x-14,y-12,28,19,6);ctx.fill();
 ctx.fillStyle='#3a2730';ctx.beginPath();ctx.roundRect(x-11,y-9,22,13,5);ctx.fill();
 circle(x+dx*5-dy*4,y-3+dy*4+dx*4,2.5,'#fff0a2');
 circle(x+dx*5+dy*4,y-3+dy*4-dx*4,2.5,'#fff0a2');
 path([[x+dx*28,y+dy*28],[x+dx*21-dy*4,y+dy*21+dx*4],[x+dx*21+dy*4,y+dy*21-dx*4]],a.target?'#aef2ff':'#ffb288');
 if(a.target)badge(x,y-23,'！','#aef2ff');
}
const portrait=document.querySelector('.hero');
function playerArt(){
 const x=g.player.x*K+30,y=g.player.y*K+30;
 circle(x,y+15,22,'#180f27bb');ring(x,y,24,g.stealth?'#cba6fb':'#ff92cd',3);
 if(portrait.naturalWidth){ctx.drawImage(portrait,x-22,y-23,44,43);}
 else {circle(x,y-3,18,'#734473');circle(x,y+5,12,'#ffcce6');}
}
function draw(){
 ctx.clearRect(0,0,c.width,c.height);ctx.save();
 if(inGuide())ctx.translate(0,-180);
 g.map.forEach((r,y)=>[...r].forEach((t,x)=>{
  const dx=x*K,dy=y*K;
  if(t==='#')wall(x,y,dx,dy);else floor(t,x,y,dx,dy);
 }));
 g.map.forEach((r,y)=>[...r].forEach((t,x)=>{
  const dx=x*K,dy=y*K,isTarget=x===target.x&&y===target.y;
  if(t!=='#'&&g.guards.some(a=>g.sees(a,{x,y}))){
   tileRect('#fa60462f',dx+1,dy+1,K-2,K-2);
   for(let i=0;i<5;i++)line(dx+7+i*10,dy+50,dx+13+i*10,dy+44,'#ffc2a67a',2);
  }
  if(inGuide()&&playing&&((guide===0&&x===2&&y===6)||(guide===1&&isTarget))){
   tileOutline(dx,dy,guide===0?'#ffda8b':'#a7ecff');ring(dx+30,dy+30,15,guide===0?'#ffda8b':'#a7ecff',2.5);
  }
  if(aim&&g.canToss(x,y)&&(!inGuide()||isTarget)){
   const heard=g.guards.some(a=>g.willHear(a,x,y));
   tileRect('#84e4ff36',dx+1,dy+1,K-2,K-2);tileOutline(dx,dy,'#9ce9ff');
   if(heard)ring(dx+30,dy+30,11,'#c4f2ff',2);
   circle(dx+30,dy+30,4,'#bfeaff');
  }
 }));
 for(let a of g.guards)if(a.target){
  ctx.save();ctx.setLineDash([4,6]);line(a.x*K+30,a.y*K+30,a.target.x*K+30,a.target.y*K+30,'#a5edffb5');ctx.restore();
  ring(a.target.x*K+30,a.target.y*K+30,21,'#92dfea',2);
 }
 const ex=g.exit.x*K,ey=g.exit.y*K,open=!g.gears.size;
 tileRect('#20212b',ex+8,ey+7,44,47);tileRect(open?'#78d8a4':'#bb8763',ex+11,ey+10,38,42);
 tileRect(open?'#1c453f':'#4f3639',ex+15,ey+15,30,36);tileRect(open?'#76cf9c':'#7e5650',ex+18,ey+46,24,4);
 if(open)path([[ex+38,ey+31],[ex+28,ey+22],[ex+28,ey+27],[ex+21,ey+27],[ex+21,ey+35],[ex+28,ey+35],[ex+28,ey+40]],'#c9ffda');
 else {ctx.strokeStyle='#ffd5a1';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ex+30,ey+27,5,Math.PI,0);ctx.stroke();tileRect('#f0b67f',ex+23,ey+27,14,10);}
 for(let id of g.gears){const x=(id%9)*K+30,y=Math.floor(id/9)*K+30;ring(x,y,22,'#ffdd7c85',2);gem(x,y,g.time);}
 for(let a of g.guards)guardArt(a);
 playerArt();
 if(inGuide()&&playing){
  if(guide===0)badge(150,510,'わるびー','#ffc5e0');
  if(guide===1)badge(150,245,'ここに投げる','#aef2ff');
  if(guide===3)badge(330,303,'星の歯車','#ffe39d');
  if(guide===4)badge(ex+30,ey-5,'出口','#b9ffcd');
 }
 for(let a of g.noises){const f=(g.time-a.born)/.75;ring(a.x*K+30,a.y*K+30,8+f*Math.min(a.r,5)*27,'rgba(141,228,255,'+(.9*(1-f))+')',3);}
 if(g.alert){ctx.strokeStyle='rgba(255,114,113,'+Math.min(.9,g.alert*1.6)+')';ctx.lineWidth=10;ctx.strokeRect(5,5,530,530);}
 ctx.restore();
}
function move(d){
 if(!playing)return;
 if(inGuide()&&((guide===0&&d!==3)||guide===1||guide===2||(guide>=3&&d!==(g.player.y===6?3:0))))return;
 aim=false;
 if(g.move(d)&&inGuide()){
  if(guide===0)guide=1;
  else if(guide===3&&!g.gears.size)guide=4;
 }
}
function claim(d){if(!playing)return;held=d;move(d);next=g.time+(g.stealth?.38:.235);}
function toggleAim(){if(playing&&g.lures&&(!inGuide()||guide===1)){aim=!aim;resetHeld();}}
function resetHeld(){held=null;pad.forEach(b=>b.classList.remove('pressed'));}
pad.forEach(b=>{let d=+b.dataset.dir;b.addEventListener('pointerdown',e=>{if(!playing)return;e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');claim(d);});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{b.classList.remove('pressed');if(held===d)held=null;});b.addEventListener('click',e=>{if(e.detail===0&&playing)move(d);});});
$('sneak').onclick=()=>{if(playing&&!inGuide())g.stealth=!g.stealth;};$('toss').onclick=toggleAim;$('reset').onclick=()=>go(n,false);
c.addEventListener('pointerdown',e=>{if(!playing||!aim)return;e.preventDefault();const r=c.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*9),y=Math.floor((e.clientY-r.top)/r.height*(inGuide()?6:9))+(inGuide()?3:0);if(inGuide()&&(x!==target.x||y!==target.y))return;if(g.toss(x,y)){aim=false;if(inGuide())guide=2;}});
const keys={ArrowRight:0,ArrowDown:1,ArrowLeft:2,ArrowUp:3,d:0,s:1,a:2,w:3};
addEventListener('keydown',e=>{if(!playing)return;const k=e.key;if(k in keys){e.preventDefault();if(!e.repeat)claim(keys[k]);}else if(k==='Shift'&&!e.repeat&&!inGuide())g.stealth=true;else if(k.toLowerCase()==='e'&&!e.repeat)toggleAim();else if(k==='Escape')aim=false;});
addEventListener('keyup',e=>{if(e.key in keys&&held===keys[e.key])resetHeld();if(e.key==='Shift'&&g)g.stealth=false;});
addEventListener('blur',resetHeld);document.addEventListener('visibilitychange',resetHeld);
function frame(t){
 const dt=Math.min(.05,Math.max(0,(t-previous)/1000));previous=t;
 if(playing&&!document.hidden){
  const active=!inGuide()||guide===2;
  if(active&&held!==null&&g.time>=next){move(held);next=g.time+(g.stealth?.38:.235);}
  if(active)g.tick(dt);
  if(inGuide()&&guide===2&&g.guards[0].y<5){guide=3;resetHeld();}
  if(!inGuide()&&g.note&&g.note!==lastNote){phrase=g.note;lastNote=g.note;}
  if(g.status==='caught'){playing=false;card('やり直し','見つかった！','赤い光から外れて、音で見張りを別の方に誘おう。','もう一度潜入',()=>go(n,false));}
  else if(g.status==='clear'){
   playing=false;
   if(inGuide()){
    try{localStorage.setItem(learnKey,'1');}catch{}
    card('潜入のコツをつかんだ！','脱出成功！','音で道が開いたね。次は見張りが動き回る本番の工房だ。','ステージ1へ',()=>go(0));
   }else{
    unlock=Math.max(unlock,Math.min(TRAINING-1,n+1));try{localStorage.setItem(storeKey,String(unlock));}catch{}
    const final=n===TRAINING-1;
    card(final?'全ステージクリア':'ステージクリア',final?'工房を抜けた！':'歯車を取り返した！',final?'すべての星の歯車を持って帰れたよ。':'次の工房にも星の歯車が残っている。',final?'ステージ1へ':'次の工房へ',()=>go(final?0:n+1));
   }
  }
 }
 hud();draw();requestAnimationFrame(frame);
}
let initial=TRAINING;
try{if(localStorage.getItem(learnKey)||localStorage.getItem(storeKey)!==null)initial=0;}catch{}
go(initial);requestAnimationFrame(frame);
})();
