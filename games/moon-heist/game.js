(()=>{
"use strict";
const M=globalThis.MoonHeist,$=id=>document.getElementById(id),canvas=$("field"),ctx=canvas.getContext("2d"),dlg=$("modal");
const U=40,CW=M.W*U,CH=M.H*U,store="aobee-moon-heist-v2";
const keys=new Set(),fine=matchMedia("(prefers-reduced-motion: reduce)").matches;
let s, tileArt, pointer=null, joy=[0,0], dash=false,dashAim=null,last=0,paused=false,clickAfter=()=>{},cancelAfter=()=>{},storySeen=false,sound=true,ac,musicGain,lastBeat=-1, sparks=[],lastHud="",progress=[];
try{const current=localStorage.getItem(store),o=JSON.parse(current||localStorage.getItem("aobee-moon-heist-v1")||"{}");
 if(Array.isArray(o?.progress))progress=o.progress.slice(0,current?M.layouts.length:1);sound=o?.sound!==false;storySeen=o?.storySeen===true||progress.some(Boolean);}catch{}
function save(){try{localStorage.setItem(store,JSON.stringify({progress,sound,storySeen}));}catch{}}
// A sparse four-bar original motif, with the bass changing by stage.
const melody=[62,-1,69,65,-1,67,60,-1,62,-1,70,69,-1,65,64,-1,58,-1,65,62,-1,67,65,-1,57,-1,64,67,-1,65,61,-1];
const pulses=[.34,.32,.29,.28,.25], bass=[38,38,34,33];
function note(n,t,len,amp,bus,type){
 const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=440*2**((n-69)/12);
 a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(amp,t+.023);
 a.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(a);a.connect(bus);o.start(t);o.stop(t+len+.01);
 o.onended=()=>{o.disconnect();a.disconnect();};
}
function quietMusic(silent){
 if(musicGain)musicGain.gain.setTargetAtTime(silent ? .0001 : .55,ac.currentTime,.035);
}
function tickMusic(){
 if(!sound||!ac||ac.state!=="running")return;
 const pulse=pulses[s.i],beat=Math.floor(s.time/pulse);if(beat===lastBeat)return;lastBeat=beat;
 if(!musicGain){musicGain=ac.createGain();musicGain.gain.value=.55;musicGain.connect(ac.destination);}
 quietMusic(false);
 const j=beat%32,n=melody[j],t=ac.currentTime+.012;
 if(n>=0)note(n,t,pulse*1.48,s.i>=3 ? .058 : .045,musicGain,"triangle");
 if(j%8===0)note(bass[Math.floor(j/8)],t,pulse*4.7,.065,musicGain,"sine");
 if(s.i>=2&&j%4===2)note(86,t,.085,.017,musicGain,"sine");
}
const sounds={start:[60,67,76],dash:[61,69],warn:[62,59],crystal:[74,81,86],caught:[66,62,55],clear:[67,74,79,86]};
function cue(k){if(!sound)return;try{
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 ac??=new A();if(ac.state==="suspended")ac.resume().catch(()=>{});
 (sounds[k]||[]).forEach((n,i)=>{const t=ac.currentTime+i*.078,o=ac.createOscillator(),a=ac.createGain();o.type=i===0?"triangle":"sine";o.frequency.value=440*2**((n-69)/12);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(k==="warn" ? .045 : .10,t+.018);a.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+.27);o.onended=()=>{o.disconnect();a.disconnect();};});
}catch{}}
const sprite=new Image();sprite.src="../grand/assets/warubee-front-v1.png";
const svg="http://www.w3.org/2000/svg";
for(let i=0;i<110;i++){let n=document.createElementNS(svg,"circle");n.setAttribute("cx",(i*123.456)%559);n.setAttribute("cy",(i*197.79)%319);n.setAttribute("r",.55+(i%5)*.22);n.setAttribute("opacity",.27+(i%7)*.10);$("cover-stars").append(n);}
function star(x,y,r,color){
 ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,d=i%2?r*.34:r;const px=x+d*Math.cos(a),py=y+d*Math.sin(a);i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function ellipse(x,y,rx,ry,f){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=f;ctx.fill();}
function line(x,y,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();}
function paintFloor(){
 const cvs=document.createElement("canvas");cvs.width=CW;cvs.height=CH;
 const c=cvs.getContext("2d"),[floor,deep,wall,edge]=s.level.palette;
 const bg=c.createLinearGradient(0,0,0,CH);bg.addColorStop(0,floor);bg.addColorStop(1,deep);c.fillStyle=bg;c.fillRect(0,0,CW,CH);
 for(let y=0;y<M.H;y++)for(let x=0;x<M.W;x++){
  const v=s.level.rows[y][x],a=x*U,b=y*U,seed=(x*13+y*29)%11;
  if(v!=="#"){
   c.fillStyle=seed%2?"#fff3ec06":"#07091a14";c.fillRect(a+1,b+1,U-2,U-2);
   c.strokeStyle="#aa99d41b";c.strokeRect(a+.5,b+.5,U-1,U-1);
   c.fillStyle="#ebe1cd39";c.fillRect(a+5+seed,b+6+seed,1.4,1.4);
   if(v==="s"){
    c.fillStyle="#352558";c.fillRect(a+2,b+2,U-4,U-4);
    c.strokeStyle="#b899eea9";c.lineWidth=1.4;c.setLineDash([3,3]);c.strokeRect(a+3,b+3,U-6,U-6);c.setLineDash([]);
    c.fillStyle="#d5baf3";c.font="700 12px system-ui";c.textAlign="center";c.fillText("影",a+20,b+24);c.textAlign="start";
   }
   continue;
  }
  c.fillStyle="#11101e";c.fillRect(a,b,U,U);
  c.fillStyle=wall;c.fillRect(a+1,b+1,U-2,31);
  c.fillStyle="#100c24a0";c.fillRect(a+2,b+29,U-4,10);
  c.fillStyle=edge+"48";c.fillRect(a+3,b+3,U-6,2);c.fillRect(a+3,b+5,2,22);
  c.strokeStyle="#0b0b2450";c.beginPath();c.moveTo(a,b+15.5);c.lineTo(a+40,b+15.5);c.moveTo(a+seed+10,b+16);c.lineTo(a+seed+10,b+29);c.stroke();
 }
 return cvs;
}
function paintBeam(b){
 const bx=b.x*U,by=b.y*U,grad=ctx.createRadialGradient(bx,by,0,bx,by,b.len*U);
 grad.addColorStop(0,"#fff1ad8e");grad.addColorStop(.64,"#f2c67e68");grad.addColorStop(1,"#ffe8a331");
 ctx.beginPath();ctx.moveTo(bx,by);
 for(let j=0;j<=30;j++){const a=b.a-b.width+2*b.width*j/30,d=M.ray(s.level,b.x,b.y,a,b.len)*U;ctx.lineTo(bx+Math.cos(a)*d,by+Math.sin(a)*d);}
 ctx.closePath();ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle="#ffdb934c";ctx.lineWidth=.9;ctx.stroke();
}
function paintGates(){
 if(!s.level.gates)return;
 for(let y=1;y<M.H-1;y++)for(let x=1;x<M.W-1;x++){
  const state=M.gate(s,s.level.rows[y][x]);if(state==="none")continue;
  const a=x*U,b=y*U,on=state==="active",warm=state==="warning";
  ctx.fillStyle=on?"#b338514e":warm?"#bd781c47":"#1d8b8240";
  ctx.fillRect(a+1,b+1,U-2,U-2);
  ctx.strokeStyle=on?"#ff8795c7":warm?"#ffd37f":"#75d2c4a1";ctx.lineWidth=1;
  ctx.strokeRect(a+1.5,b+1.5,U-3,U-3);
  for(let n=0;n<3;n++){const t=b+11+n*8;
   if(on||warm)line(a+3,t,a+U-3,t,on?"#ff6775bf":"#ffd37fa6",on?2:1);
   else {line(a+3,t,a+9,t,"#78d8c1b0",1);line(a+U-9,t,a+U-3,t,"#78d8c1b0",1);}
  }
 }
}
function frameArt(){
 ctx.setTransform(canvas.width/CW,0,0,canvas.height/CH,0,0);ctx.drawImage(tileArt,0,0);paintGates();
 const ready=s.crystals.every(c=>c.taken),ex=s.exit.x*U,ey=s.exit.y*U;
 ellipse(ex,ey+9,18,8,"#110d21");
 ctx.beginPath();ctx.roundRect(ex-13,ey-15,26,30,6);ctx.fillStyle=ready?"#23443b":"#36283f";ctx.fill();ctx.strokeStyle=ready?"#a7f9c4":"#e8ad80";ctx.lineWidth=1.7;ctx.stroke();ctx.fillStyle=ready?"#c9ffe0":"#f6d8bb";ctx.font="800 12px sans-serif";ctx.textAlign="center";ctx.fillText(ready?"出口":"🔒",ex,ey+4);
 const bs=M.beams(s);bs.forEach(paintBeam);
 for(const b of bs){
  const x=b.x*U,y=b.y*U;
  ellipse(x,y,7.5,7.5,"#2b233d");ellipse(x,y,4.2,4.2,"#ffe8a0");
  line(x,y,x+Math.cos(b.a)*9,y+Math.sin(b.a)*9,"#fff5cc",2.4);
 }
 for(const c of s.crystals){
  if(c.taken)continue;
  const x=c.x*U,y=c.y*U+(fine?0:2*Math.sin(s.time*5+c.x));
  ellipse(x,y+9,10,4,"#120e23ba");const aura=ctx.createRadialGradient(x,y,1,x,y,23);aura.addColorStop(0,"#ffca6dbb");aura.addColorStop(1,"#ffca6d00");ellipse(x,y,23,23,aura);
  star(x,y,13,"#dd9b63");star(x,y,10,"#fff3b7");star(x-1,y-2,4,"#fffefa");
 }
 if(!fine)for(let n=sparks.length-1;n>=0;n--){let p=sparks[n],age=s.time-p.t;if(age>.5){sparks.splice(n,1);continue;}for(let j=0;j<7;j++){const a=j*.897;ctx.globalAlpha=1-age*2;star(p.x+Math.cos(a)*age*70,p.y+Math.sin(a)*age*70,4,"#fff0a0");}ctx.globalAlpha=1;}
 const x=s.p.x*U,y=s.p.y*U;
 if(s.dash>0&&!fine){const f=ctx.createLinearGradient(x,y,x-s.dir[0]*30,y-s.dir[1]*30);f.addColorStop(0,"#f9adf9cc");f.addColorStop(1,"#d974ff00");line(x,y,x-s.dir[0]*30,y-s.dir[1]*30,f,9);}
 ellipse(x,y+9,14,7,s.shadow?"#bb9df176":s.lit?"#ff8194c9":"#080812b3");
 ellipse(x,y,14,14,s.shadow?"#654fa0":"#251b36");
 if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,x-16,y-22,32,32);else{ellipse(x,y-5,12,12,"#bb8fda");star(x+4,y-4,5,"#fff0ae");}
 if(s.lit){ctx.font="900 17px system-ui";ctx.fillStyle="#ff9b9f";ctx.fillText("!",x,y-22);}
}
function hud(){
 const n=s.crystals.filter(c=>c.taken).length,f=Math.round(s.alert*100),cd=s.cool>.01,kind=s.shadow?"shadow":s.lit?"lit":"neutral";
 const next=[n,f,cd,kind,Math.floor(s.time*10)].join("|");if(lastHud===next)return;lastHud=next;
 $("game").dataset.status=kind;$("loot").textContent="◆ "+n+" / "+s.crystals.length;$("meter").style.transform="scaleX("+s.alert+")";$("meter").parentNode.setAttribute("aria-valuenow",f);$("time").textContent=(Math.floor(s.time*10)/10).toFixed(1)+"s";
 $("det").textContent=s.shadow?"影の中":s.gridLit?"警報床":s.lit?"探照灯":"警戒";$("dash").classList.toggle("cool",cd);$("cool").textContent=cd?s.cool.toFixed(1)+" 秒":"READY";
 $("guide").classList.toggle("shade",s.shadow);$("guide").textContent=n===s.crystals.length?"出口が開いた！ 緑の扉へ。":s.i===0?"かけらを全部集めて緑の扉へ。スティックで移動、ダッシュボタンでダッシュ。":s.level.hint;
}
function panelCards(cards){
 const panel=$("extra");panel.replaceChildren();panel.hidden=!cards?.length;
 for(const [mark,title,copy] of cards||[]){
  const card=document.createElement("div"),icon=document.createElement("span"),text=document.createElement("div"),head=document.createElement("b"),body=document.createElement("p");
  card.className="guide-card";card.dataset.mark=mark;icon.className="guide-icon";icon.textContent=mark;icon.setAttribute("aria-hidden","true");
  head.textContent=title;body.textContent=copy;text.append(head,body);card.append(icon,text);panel.append(card);
 }
}
function dialog({tag,title,body,action,run,list=false,cards,showHow,back="タイトル",backRun=showTitle,cancelRun=backRun}){
 $("kicker").textContent=tag;$("heading").textContent=title;$("detail").textContent=body||"";$("detail").hidden=!body;$("accept").hidden=list||!run;$("accept").textContent=action||"進む";$("back").textContent=back;
 const p=$("pick");p.hidden=!list;if(!list)p.replaceChildren();panelCards(cards);
 $("modal-how").hidden=!showHow;$("outactions").classList.toggle("with-how",!!showHow);
 $("modal-how").onclick=showHow?()=>showHow():null;
 clickAfter=run||(()=>{});cancelAfter=cancelRun;$("back").onclick=()=>{dlg.close();backRun();};
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 (list||!run?$("back"):$("accept")).focus({preventScroll:true});
}
$("accept").onclick=()=>{dlg.close();clickAfter();};
dlg.addEventListener("cancel",e=>{e.preventDefault();dlg.close();cancelAfter();});
function story(fromPlay=false){
 const back=()=>{$(fromPlay?"play":"story").focus({preventScroll:true});};
 dialog({tag:"PROLOGUE ／ 月のない夜",title:"月を、ひと晩だけ。",cards:[
  ["☾","月明かりは、だれのもの？","「毎晩タダで空に出てるんだ。ひと晩くらい、ぼくのでもいいよね」わるびーは空っぽのびんを手に取った。"],
  ["◆","夜の番人の見回り","この町の月は、五つの場所に落ちたかけらで輝いている。夜の番人は庭から鐘楼まで、探照灯でかけらを守っている。"],
  ["↗","鐘が鳴る前に","かけらをひとつ取るたび、帰り道の明かりが消えていく。わるびーはそれに気づかず、最初の庭へ忍び込んだ。"]
 ],action:fromPlay?"月光の庭へ":null,run:fromPlay?()=>{storySeen=true;save();start(0);}:null,back:"タイトル",backRun:back});
}
function how(fromPause=false){
 const back=fromPause?pauseDialog:()=>$("how").focus({preventScroll:true});
 dialog({tag:"HOW TO PLAY",title:"月泥棒の遊び方",cards:[
  ["◆","かけらを全部集める","スティックで移動して、光るかけらに触れよう。全部集めると扉が緑になる。そこまで逃げたらクリア。"],
  ["!","光を避けて、影で待つ","黄色の探照灯と赤い警報床は危険。警戒ゲージが満タンになると失敗。紫の「影」で待つと安全に下がる。"],
  ["↗","短い隙はダッシュ","赤い線が消えたら進む。橙の線は赤に戻る合図。ダッシュが READY なら一気に抜けられる。PC：矢印キー／WASDで移動、Spaceでダッシュ。"]
 ],back:fromPause?"一時停止に戻る":"タイトル",backRun:back});
}
function showTitle(){
 quietMusic(true);clearInput();paused=false;s=undefined;$("title").hidden=false;updateTitle();$("game").hidden=true;$("play").focus({preventScroll:true});
}
function start(i){
 if(dlg.open)dlg.close();clearInput();paused=false;lastHud="";lastBeat=-1;s=M.create(i);tileArt=paintFloor();sparks=[];
 $("title").hidden=true;$("game").hidden=false;$("stage").textContent=s.level.name;$("code").textContent=s.level.subtitle;
 frameArt();hud();
 const intros=[
 "はじめのびんはまだ空っぽ。わるびーは、庭を横切る黄色い光をやり過ごして、最初のかけらに手を伸ばした。",
 "庭の奥で、番人の鐘が鳴った。回廊の床が赤く染まる。わるびーは紫の影に滑り込み、赤い線が消えるのを待った。",
 "屋上に出ると、下の町から明かりがひとつ消えた。「……いまの、ぼくが取ったから？」立ち止まる間にも、床の赤い線が戻ってくる。",
 "金庫の中で、びんの光が小さくなった。かけらは集めたのに、帰り道の目印だった塔がもう見えない。",
 "最後のかけらは鐘楼の向こう。これを取れば月はぼくのもの。でも真っ暗な町に、どうやって帰ればいい？"
 ];
 dialog({tag:s.level.subtitle,title:s.level.name,body:intros[i],action:"潜入する",run:()=>{M.start(s);$("pause").focus({preventScroll:true});}});
}
function replay(i){start(i);dlg.close();M.start(s);$("pause").focus({preventScroll:true});}
function result(){
 quietMusic(true);clearInput();
 if(s.state==="caught"){dialog({tag:"見つかった！",title:s.gridLit?"警報床に見つかった":"ライトにつかまった",body:s.gridLit?"赤い線の上にいると一気に警戒が上がる。床の線が消えるまで、紫の影で待とう。":"黄色い光の中にいると警戒ゲージが上がるよ。壁の裏か、紫の影でひと息つこう。",action:"もう一度",run:()=>replay(s.i)});return;}
 const best=progress[s.i],time=+s.time.toFixed(2),perfect=s.peak<.10,personal=!best||time<best.time;
 progress[s.i]={time:personal?time:best.time,perfect:perfect||!!best?.perfect};save();
 const final=s.i===M.layouts.length-1;
 dialog({tag:perfect?"見つからずに脱出 ／ PERFECT":"月のかけら 奪取成功",title:final?"月は、みんなの帰り道。":"脱出成功！",body:(final?"わるびーがびんのふたを開けると、かけらは空で月に戻った。帰り道の石畳がひとつずつ光る。「明日も貸してね。空に置いたままでいいから」":"次の逃げ道が開いた。")+"　"+time.toFixed(1)+" 秒"+(personal?" ／ 自己ベスト":"")+"。",action:final?"ステージ選択":"次のステージ",run:()=>final?picker():start(s.i+1)});
}
function picker(){
 const p=$("pick");p.replaceChildren();
 M.layouts.forEach((l,i)=>{
  const b=document.createElement("button"),text=document.createElement("span"),stamp=document.createElement("small");
  b.type="button";b.dataset.stage=i;text.textContent=(i+1)+"　"+l.name;
  stamp.textContent=progress[i]?(progress[i].perfect?"★ ":"✓ ")+progress[i].time.toFixed(1)+" 秒":"未クリア";
  b.append(text,stamp);b.onclick=()=>{dlg.close();start(i);};p.append(b);
 });
 dialog({tag:"SELECT STAGE",title:"潜入先を選ぶ",body:"好きな場所から遊べるよ。見つからずに逃げ切ると★。",list:true});
}
function pause(){
 if(s?.state!=="running"||paused||dlg.open)return;paused=true;quietMusic(true);clearInput();
 pauseDialog();
}
function resume(){paused=false;$("pause").focus({preventScroll:true});}
function pauseDialog(){
 dialog({tag:"PAUSE",title:"一時停止",body:"ここでひと休み。再開するまで、光もタイマーも止まってるよ。",action:"再開",run:resume,back:"タイトル",cancelRun:resume,showHow:()=>how(true)});
}
function nextStage(){const i=M.layouts.findIndex((_,idx)=>!progress[idx]);return i<0?0:i;}
function updateTitle(){
 const clear=M.layouts.filter((_,i)=>progress[i]).length,stars=M.layouts.filter((_,i)=>progress[i]?.perfect).length;
 $("tally").textContent="全"+M.layouts.length+"面　クリア "+clear+" ／ "+M.layouts.length+"　★ "+stars;
 $("play").textContent=clear>0&&clear<M.layouts.length?"続きから":"盗みにいく";
}
function soundLabel(){$("mute").textContent=sound?"音 ON":"音 OFF";$("mute").setAttribute("aria-pressed",sound);}
$("mute").onclick=()=>{sound=!sound;soundLabel();save();if(sound)cue("dash");else quietMusic(true);};
soundLabel();$("pause").onclick=pause;updateTitle();$("play").onclick=()=>!storySeen&&nextStage()===0?story(true):start(nextStage());$("select").onclick=picker;$("story").onclick=()=>story();$("how").onclick=()=>how();
const map={ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",ArrowUp:"up",w:"up",ArrowDown:"down",s:"down"};
function clearInput(){keys.clear();dash=false;dashAim=null;if(pointer!==null){const id=pointer;pointer=null;if($("pad").hasPointerCapture(id))$("pad").releasePointerCapture(id);}joy=[0,0];$("knob").style.transform="none";}
function stick(e){
 const r=$("pad").getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5,d=Math.hypot(x,y),radius=r.width*.29,k=Math.min(d,radius);
 joy=d>r.width*.075?[x/d*Math.min(1,d/radius),y/d*Math.min(1,d/radius)]:[0,0];
 $("knob").style.transform=d?"translate("+x/d*k+"px,"+y/d*k+"px)":"none";
}
$("pad").onpointerdown=e=>{if(s?.state!=="running"||paused||pointer!==null)return;e.preventDefault();pointer=e.pointerId;$("pad").setPointerCapture(pointer);stick(e);};
$("pad").onpointermove=e=>{if(e.pointerId===pointer)stick(e);};
for(const type of ["pointerup","pointercancel","lostpointercapture"]){$("pad").addEventListener(type,e=>{if(e.pointerId===pointer){pointer=null;joy=[0,0];$("knob").style.transform="none";}});}
function currentInput(){return [joy[0]+(+keys.has("right"))-(+keys.has("left")),joy[1]+(+keys.has("down"))-(+keys.has("up"))];}
function pressDash(){if(s?.state!=="running"||paused)return;const aim=currentInput();dashAim=Math.hypot(aim[0],aim[1])>.1?aim:null;dash=true;}
$("dash").onpointerdown=e=>{e.preventDefault();pressDash();};
document.addEventListener("keydown",e=>{
 if(!s||dlg.open||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=map[e.key.length===1?e.key.toLowerCase():e.key];
 if(k){e.preventDefault();keys.add(k);}
 else if(e.code==="Space"){e.preventDefault();if(!e.repeat)pressDash();}
 else if(e.key==="Enter"&&e.target===$("dash")){e.preventDefault();if(!e.repeat)pressDash();}
 else if(e.key==="Escape"||e.key==="p"){e.preventDefault();if(!e.repeat)pause();}
});
document.addEventListener("keyup",e=>keys.delete(map[e.key.length===1?e.key.toLowerCase():e.key]));
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
window.addEventListener("blur",clearInput);
function loop(now){
 const dt=last?(now-last)/1000:0;last=now;
 if(s&&!$("game").hidden){
  if(!paused&&!dlg.open&&s.state==="running"){
   const [ix,iy]=currentInput(),aim=dash&&dashAim?dashAim:null,x=aim?aim[0]:ix,y=aim?aim[1]:iy;
   M.step(s,dt,x,y,dash);dash=false;dashAim=null;
   for(const event of s.events.splice(0)){cue(event);if(event==="crystal")sparks.push({x:s.p.x*U,y:s.p.y*U,t:s.time});}
   if(s.state==="caught"||s.state==="clear")result();else tickMusic();
  }
  frameArt();hud();
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();


