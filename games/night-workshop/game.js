(()=>{
const {Game,levels,D}=Workshop,$=id=>document.getElementById(id),c=$('field'),ctx=c.getContext('2d'),K=60,storeKey='aobee-night-workshop-v1';
let unlock=0;try{unlock=Math.max(0,Math.min(levels.length-1,Number(localStorage.getItem(storeKey))||0))}catch{}
let n=0,g,playing=false,aim=false,held=null,next=0,previous=0,total=0,lastNote,phrase='';
const pad=[...document.querySelectorAll('[data-dir]')];
function card(tag,title,copy,cta,cb){$('tag').textContent=tag;$('heading').textContent=title;$('copy').textContent=copy;$('begin').textContent=cta;$('begin').onclick=cb;$('cover').hidden=false;held=null;pad.forEach(b=>b.classList.remove('pressed'));}
function go(i,show=true){n=i;playing=false;aim=false;lastNote=null;held=null;next=0;g=new Game(n);total=g.gears.size;phrase=levels[n].hint;$('chapter').textContent='STAGE '+String(n+1).padStart(2,'0');$('stage').textContent=levels[n].name;$('levels').replaceChildren(...levels.map((_,j)=>{let b=document.createElement('button');b.textContent=String(j+1);b.classList.toggle('on',j===n);b.disabled=j>unlock;b.setAttribute('aria-label','ステージ '+(j+1));b.onclick=()=>go(j);return b}));if(show)card(n===0?'MISSION • 歯車を回収':'MISSION 0'+(n+1),levels[n].name,levels[n].hint,'潜入する',start);else start();hud();draw();}
function start(){playing=true;$('cover').hidden=true;}
function hud(){const v=Math.min(100,Math.round(g.alert/.68*100));document.querySelector('.meter').setAttribute('aria-valuenow',v);document.querySelector('.meter i').style.width=v+'%';const update=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t;};update('count','歯車 '+(total-g.gears.size)+' / '+total);update('time',Math.floor(g.time/60)+':'+String(Math.floor(g.time)%60).padStart(2,'0'));update('ammo',String(g.lures));update('note',aim?'光った床をタップして音コマを投げる。':phrase);$('toss').disabled=!g.lures;$('toss').setAttribute('aria-pressed',String(aim));$('sneak').setAttribute('aria-pressed',String(g.stealth));}
function tileRect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function path(points,fill){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function gem(x,y,t){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*3)*.18);ctx.shadowBlur=20;ctx.shadowColor='#f7cc72';path([[0,-16],[5,-6],[16,-5],[8,3],[11,15],[0,9],[-11,15],[-8,3],[-16,-5],[-5,-6]],'#ffda85');circle(0,0,4,'#fff2bd');ctx.restore();}
function draw(){
 ctx.clearRect(0,0,540,540);g.map.forEach((r,y)=>[...r].forEach((t,x)=>{
 const dx=x*K,dy=y*K;
 if(t==='#'){tileRect('#392945',dx,dy,K,K);tileRect('#4b3758',dx+2,dy+2,56,7);tileRect('#231d35',dx+2,dy+44,56,14);tileRect('#42304e',dx+4,dy+12,23,11);tileRect('#503958',dx+31,dy+12,25,11);if((x*9+y*5)%7===0){circle(dx+30,dy+25,6,'#7b5849');circle(dx+30,dy+25,3,'#ffc481');}}
 else{tileRect(t==='~'?'#2d415d':(x+y)%2?'#2b2439':'#2f273d',dx,dy,K,K);ctx.strokeStyle='#15142166';ctx.strokeRect(dx+.5,dy+.5,K-1,K-1);if(t==='~'){for(let i=11;i<58;i+=11)tileRect('#96b7e226',dx+5,dy+i,50,2);for(let j of [6,54])for(let k of [6,54])circle(dx+j,dy+k,1.5,'#b2c7ec');}else{tileRect('#6752742c',dx+5,dy+19,50,1);tileRect('#17132144',dx+9,dy+40,45,1);}}
 }));
 g.map.forEach((r,y)=>[...r].forEach((t,x)=>{if(t!=='#'&&g.guards.some(a=>g.sees(a,{x,y}))){tileRect('#f478702c',x*K+1,y*K+1,K-2,K-2);tileRect('#ef8a6c78',x*K+5,y*K+53,50,3);}if(aim&&g.canToss(x,y)){tileRect('#adcefc36',x*K+1,y*K+1,K-2,K-2);circle(x*K+30,y*K+30,3,'#bfe0ff');}}));
 const ex=g.exit.x*K,ey=g.exit.y*K,open=!g.gears.size;
 tileRect(open?'#314e4b':'#564155',ex+10,ey+8,40,45);tileRect(open?'#5d927e':'#846686',ex+13,ey+11,34,5);tileRect('#191826',ex+18,ey+18,25,35);circle(ex+38,ey+34,2.5,open?'#83efad':'#e1b373');if(open)tileRect('#86dfb45c',ex+18,ey+54,25,4);
 for(let id of g.gears)gem((id%9)*K+30,Math.floor(id/9)*K+30,g.time);
 for(let a of g.guards){const x=a.x*K+30,y=a.y*K+30,[dx,dy]=D[a.dir];circle(x,y+11,18,'#11111c99');circle(x,y,18,'#dab5a7');circle(x,y,14,a.target?'#e8b579':'#947887');tileRect('#362234',x-11,y-8,22,16);circle(x+dx*5-dy*4,y+dy*5+dx*4,3,'#ffe3a0');circle(x+dx*5+dy*4,y+dy*5-dx*4,3,'#ffcf7f');if(a.target){ctx.fillStyle='#ffe8a1';ctx.font='bold 19px system-ui';ctx.fillText('?',x-4,y-23);}}
 const x=g.player.x*K+30,y=g.player.y*K+30;circle(x,y+12,18,'#09081288');if(g.stealth)circle(x,y,22,'#bca6ff35');path([[x-16,y],[x-23,y-22],[x-5,y-12],[x+5,y-12],[x+23,y-22],[x+16,y]],'#8c63c4');circle(x,y,18,'#a67de3');circle(x,y+6,13,'#decbfb');gem(x,y-15,g.time);circle(x-7,y,3,'#2f204b');circle(x+7,y,3,'#2f204b');tileRect('#594075',x-3,y+8,6,2);
 for(let a of g.noises){const f=(g.time-a.born)/.75;ctx.beginPath();ctx.arc(a.x*K+30,a.y*K+30,8+f*Math.min(a.r,5)*27,0,Math.PI*2);ctx.strokeStyle='rgba(227,191,255,'+(.9*(1-f))+')';ctx.lineWidth=3;ctx.stroke();}
 if(g.alert){ctx.strokeStyle='rgba(238,108,111,'+Math.min(.9,g.alert*1.6)+')';ctx.lineWidth=10;ctx.strokeRect(5,5,530,530);}
}
function move(d){if(!playing)return;aim=false;g.move(d);}
function claim(d){if(!playing)return;held=d;move(d);next=g.time+(g.stealth?.38:.235);}
function resetHeld(){held=null;pad.forEach(b=>b.classList.remove('pressed'));}
pad.forEach(b=>{let d=+b.dataset.dir;b.addEventListener('pointerdown',e=>{if(!playing)return;e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');claim(d);});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{b.classList.remove('pressed');if(held===d)held=null;});b.addEventListener('click',e=>{if(e.detail===0&&playing)move(d);});});
$('sneak').onclick=()=>{if(playing)g.stealth=!g.stealth;};$('toss').onclick=()=>{if(playing&&g.lures)aim=!aim;};$('reset').onclick=()=>go(n,false);
c.addEventListener('pointerdown',e=>{if(!playing||!aim)return;e.preventDefault();const r=c.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*9),y=Math.floor((e.clientY-r.top)/r.height*9);if(g.toss(x,y))aim=false;});
const keys={ArrowRight:0,ArrowDown:1,ArrowLeft:2,ArrowUp:3,d:0,s:1,a:2,w:3};
addEventListener('keydown',e=>{if(!playing)return;const k=e.key;if(k in keys){e.preventDefault();if(!e.repeat)claim(keys[k]);}else if(k==='Shift'&&!e.repeat)g.stealth=true;else if(k.toLowerCase()==='e'&&!e.repeat&&g.lures)aim=!aim;else if(k==='Escape')aim=false;});
addEventListener('keyup',e=>{if(e.key in keys&&held===keys[e.key])resetHeld();if(e.key==='Shift'&&g)g.stealth=false;});
addEventListener('blur',resetHeld);document.addEventListener('visibilitychange',resetHeld);
function frame(t){let dt=Math.min(.05,Math.max(0,(t-previous)/1000));previous=t;if(playing&&!document.hidden){if(held!==null&&g.time>=next){move(held);next=g.time+(g.stealth?.38:.235);}g.tick(dt);if(g.note&&g.note!==lastNote){phrase=g.note;lastNote=g.note;}if(g.status==='caught'){playing=false;card('MISSING SIGNAL','見つかった！','赤い視界から外れて、音で見張りを引き離そう。','もう一度潜入',()=>go(n,false));}else if(g.status==='clear'){playing=false;unlock=Math.max(unlock,Math.min(levels.length-1,n+1));try{localStorage.setItem(storeKey,String(unlock));}catch{};const final=n===levels.length-1;card(final?'ALL CLEAR':'MISSION CLEAR',final?'工房を抜けた！':'歯車を回収した！',final?'見張りと戦わず、すべての星の歯車を取り戻したよ。':'次の工房にも星の歯車が残っている。',final?'最初から遊ぶ':'次の工房へ',()=>go(final?0:n+1));}}hud();draw();requestAnimationFrame(frame);}
go(0);requestAnimationFrame(frame);
})();
