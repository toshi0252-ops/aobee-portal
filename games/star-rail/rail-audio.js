(() => {
"use strict";
// Original score: a quieter station theme and three arrangements for the night shift.
const KEY="aobee-star-rail-sound-v1";
let mode="all", chapter=0, scene="title", active=false, ctx, music, fx, timer=0, beat=0, next=0, duck=0;
try{let v=localStorage.getItem(KEY);if(["all","effects","off"].includes(v))mode=v;}catch{}
const themes=[
 {tempo:83,bass:[48,45,41,43],chords:[[60,64,67,71],[57,60,64,67],[57,60,65,69],[59,62,67,69]],top:[72,76,79,76,74,null,72,null,69,72,76,79,76,null,74,null,72,77,81,77,76,null,72,null,71,74,79,81,79,null,74,null]},
 {tempo:97,bass:[45,41,48,43],chords:[[57,60,64,67],[57,60,65,69],[60,64,67,71],[59,62,67,74]],top:[76,null,81,79,76,72,null,76,77,null,81,84,81,77,null,72,76,null,79,83,79,76,null,74,74,79,null,81,79,74,71,null]},
 {tempo:108,bass:[45,41,48,40],chords:[[57,60,64,71],[57,60,65,69],[60,64,67,74],[56,59,64,71]],top:[81,76,null,79,76,72,74,null,77,72,null,81,79,77,72,null,76,79,83,86,83,79,76,null,80,76,71,null,74,71,68,null]},
 {tempo:116,bass:[48,43,45,41],chords:[[60,64,67,74],[59,62,67,71],[57,60,64,67],[57,60,65,69]],top:[79,76,74,76,84,null,79,76,79,83,81,79,74,null,71,74,76,81,79,76,72,null,76,79,77,81,84,88,86,84,81,null]}
];
const cues={
 click:[[82,0,.055,"sine",.075]], points:[[59,0,.06,"triangle",.11],[74,.042,.11,"sine",.12]],
 hold:[[65,0,.10,"triangle",.1],[60,.07,.09,"sine",.09]],release:[[67,0,.07,"triangle",.1],[76,.075,.13,"sine",.11]],
 depart:[[57,0,.39,"triangle",.09],[69,.025,.34,"sine",.065],[72,.15,.31,"sine",.04]],
 arrive:[[76,0,.14,"sine",.10],[83,.09,.28,"triangle",.09]],
 clear:[[72,0,.27,"triangle",.14],[76,.10,.32,"triangle",.13],[79,.20,.36,"triangle",.14],[84,.32,.62,"sine",.16],[60,.31,.65,"triangle",.07]],
 fail:[[69,0,.17,"triangle",.10],[65,.15,.24,"sine",.12],[60,.30,.44,"triangle",.09]]
};
const hz=n=>440*2**((n-69)/12);
function note(bus,n,t,d,type,v,attack=.013){
 const o=ctx.createOscillator(),g=ctx.createGain(), peak=Math.min(attack,d*.35);
 o.type=type;o.frequency.value=hz(n);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+peak);
 g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.025);
 o.onended=()=>{o.disconnect();g.disconnect();};
}
function pump(){
 if(ctx?.state!=="running"||mode!=="all"||document.hidden||!active)return;
 const T=themes[scene==="game"?chapter+1:0], step=30/T.tempo, now=ctx.currentTime;
 if(next<now)next=now+.045;
 while(next<now+.15){
  const pos=beat%32,b=pos%8,measure=Math.floor(pos/8), chord=T.chords[measure], top=T.top[pos];
  if(b===0||b===4)note(music,T.bass[measure]+(b?7:0),next,step*3.4,"sine",.15,.055);
  note(music,chord[[0,2,1,3,2,1,3,1][b]],next,step*1.75,"triangle",.043,.04);
  if(top!==null)note(music,top,next,step*1.9,"sine",.073,.032);
  next+=step;beat++;
 }
}
function mix(){
 if(!ctx)return;
 const t=ctx.currentTime;
 music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(mode==="all"&&active&&!document.hidden?(duck>t ? .13 : scene==="game" ? .37 : .46):.0001,t,.06);
 fx.gain.setTargetAtTime((mode==="off"||document.hidden) ? .0001 : .55,t,.025);
}
function unlock(){
 if(mode==="off")return;
 try{
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ctx=new Audio();music=ctx.createGain();fx=ctx.createGain();music.gain.value=0;fx.gain.value=0;
   music.connect(ctx.destination);fx.connect(ctx.destination);
   if(!timer)timer=setInterval(pump,80);
  }
  if(ctx.state==="suspended")ctx.resume().then(pump,()=>{});
  mix();pump();
 }catch{}
}
function setScene(name,c=0,on=true){
 if(scene!==name||chapter!==c){beat=0;next=0;duck=0;}
 scene=name;chapter=Math.max(0,Math.min(2,c));active=on;mix();pump();
}
function play(id){
 if(mode==="off"||document.hidden||!ctx||ctx.state!=="running"||!cues[id])return;
 const now=ctx.currentTime+.014;
 if(id==="clear"||id==="fail"){
   duck=now+1.0;mix();
   if(active&&mode==="all")music.gain.setTargetAtTime(.37,duck,.1);
 }
 for(const [n,t,d,type,v] of cues[id])note(fx,n,now+t,d,type,v);
}
function cycle(){
 mode=mode==="all"?"effects":mode==="effects"?"off":"all";
 try{localStorage.setItem(KEY,mode);}catch{}
 unlock();mix();if(mode!=="off")play("click");return mode;
}
function label(){return mode==="all"?"音：すべて":mode==="effects"?"音：効果音":"音：オフ";}
document.addEventListener("pointerdown",unlock,{capture:true,passive:true});
document.addEventListener("keydown",unlock,{capture:true});
document.addEventListener("visibilitychange",()=>{
 mix();
 if(ctx){if(document.hidden&&ctx.state==="running")ctx.suspend().then(()=>{if(!document.hidden)unlock();},()=>{});else if(!document.hidden&&mode!=="off")unlock();}
});
window.RailAudio={setScene,play,cycle,label};
})();
