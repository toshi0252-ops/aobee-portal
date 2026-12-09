/* Original music and sound effects for わるびーの夜の工房.
 * Scores use eighth-note slots and MIDI pitches. No audio is fetched or
 * constructed before the first user gesture. */
(function(global){
  'use strict';
  const doc=global.document;
  const key='aobee-night-workshop-mute';
  let muted=false;
  try{muted=global.localStorage.getItem(key)==='1';}catch{}
  let ctx,master,fx,music,clock=null,scene='title',chapter=0,next=0,step=0;
  const title={
    bpm:116,
    roots:[45,45,41,43,45,48,41,44],
    chords:[[57,60,64],[57,60,64],[57,60,65],[55,59,62],[57,60,64],[55,60,64],[57,60,65],[56,59,64]],
    lead:[
      [69,0,72,76,0,74,72,0],[71,0,67,69,0,0,64,67],
      [69,72,77,0,76,0,72,0],[71,0,74,79,0,77,74,71],
      [69,0,72,76,81,0,79,76],[79,0,76,74,0,72,76,0],
      [77,0,76,72,0,69,72,0],[71,0,68,71,76,0,68,0]
    ]
  };
  const stage={
    bpm:102,
    roots:[45,45,41,40,45,43,41,40],
    chords:[[57,60,64],[55,60,64],[57,60,65],[56,59,64],[57,60,64],[55,59,62],[57,60,65],[56,59,64]],
    lead:[
      [0,69,0,72,0,0,71,0],[67,0,0,64,0,67,0,0],
      [0,69,0,72,77,0,0,76],[0,0,71,0,68,0,0,0],
      [69,0,0,76,0,72,0,71],[0,74,0,71,0,0,67,0],
      [0,65,0,69,72,0,69,0],[0,68,0,71,0,0,64,0]
    ]
  };
  const ending={
    bpm:92,roots:[45,41,43,48,41,43,48,48],
    chords:[[57,60,64],[57,60,65],[55,59,62],[55,60,64],[57,60,65],[55,59,62],[55,60,64],[55,60,64]],
    lead:[
      [69,0,72,76,0,74,72,0],[69,0,72,77,0,0,76,72],
      [71,0,74,79,0,77,74,0],[76,0,72,0,0,67,0,0],
      [69,0,72,77,0,76,72,0],[71,0,74,79,0,0,77,74],
      [76,0,79,84,0,79,76,0],[72,0,0,0,0,0,0,0]
    ]
  };
  // Same small melodic theme, re-orchestrated across the five rooms.
  const rooms=[
    {rate:0,shift:0,style:'pick',click:false},
    {rate:5,shift:-2,style:'bell',click:true},
    {rate:-6,shift:2,style:'pick',click:true},
    {rate:10,shift:-3,style:'bell',click:true},
    {rate:13,shift:0,style:'bell',click:true}
  ];
  const hz=n=>440*Math.pow(2,(n-69)/12);
  const hidden=()=>!!doc?.hidden;
  function audible(){
    return ctx&&!muted&&!hidden()&&ctx.state==='running';
  }
  function voice(bus,t,h,length,peak,type='sine',endHz=h){
    if(!ctx||!bus)return;
    const osc=ctx.createOscillator(),amp=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(h,t);
    if(endHz!==h)osc.frequency.exponentialRampToValueAtTime(endHz,t+length);
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(peak,t+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(amp);amp.connect(bus);
    osc.onended=()=>{osc.disconnect();amp.disconnect();};
    osc.start(t);osc.stop(t+length+.018);
  }
  function tone(bus,t,n,length,peak,kind){
    const h=hz(n);
    voice(bus,t,h,length,peak,kind==='pick'?'triangle':'sine');
    if(kind==='bell'){
      voice(bus,t,h*2.01,length*.58,peak*.21);
      voice(bus,t,h*3.015,length*.37,peak*.065);
    }
  }
  function build(){
    const AC=global.AudioContext||global.webkitAudioContext;
    if(!AC)return false;
    try{
      ctx=new AC();
      master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
      fx=ctx.createGain();fx.gain.value=.75;fx.connect(master);
      return true;
    }catch{ctx=null;return false;}
  }
  function stopSchedule(reset=false){
    if(clock!==null){global.clearInterval(clock);clock=null;}
    if(music){
      const t=ctx.currentTime,retired=music;
      retired.gain.cancelScheduledValues(t);
      retired.gain.setTargetAtTime(0,t,.022);
      global.setTimeout(()=>retired.disconnect(),180);
      music=null;
    }
    if(reset)step=0;
  }
  function schedule(){
    if(!audible()||!music)return;
    const room=rooms[chapter],
      song=scene==='title'?title:scene==='ending'?ending:stage,
      shift=scene==='stage'?room.shift:0,
      rate=song.bpm+(scene==='stage'?room.rate:0),
      leadKind=scene==='stage'?room.style:'bell';
    const tick=30/rate;
    if(next<ctx.currentTime)next=ctx.currentTime+.025;
    while(next<ctx.currentTime+.14){
      const bar=Math.floor(step/8)%song.roots.length,pos=step%8,base=song.roots[bar]+shift,t=next;
      if(pos===0||pos===4||((scene==='title'||chapter>=2)&&pos===6))
        tone(music,t,base+(pos===0?0:pos===4?7:12),tick*(pos===0?1.9:1.2),pos===0?.114:.068,'pick');
      const chord=song.chords[bar];
      if(pos===1||pos===3||pos===5||pos===7)
        tone(music,t,chord[(pos-1)/2%3]+shift,tick*1.44,.047,scene==='ending'?'bell':'pick');
      if(scene==='title'&&pos===3&&bar%2===0)
        tone(music,t+.035,chord[1]+shift+12,tick*1.35,.04,'bell');
      const n=song.lead[bar][pos];
      if(n)tone(music,t+.014,n+shift,tick*(scene==='stage'?.94:1.8),scene==='stage'?.075:.101,leadKind);
      if(scene==='stage'&&room.click&&(pos===2||pos===6))
        voice(music,t,920+pos*45,.046,.023,'triangle',460);
      if(scene==='ending'&&pos===0)
        for(let i=0;i<3;i++)tone(music,t+i*.018,chord[i]+shift,tick*4.1,.031,'bell');
      next+=tick;step=(step+1)%(song.roots.length*8);
    }
  }
  function startSchedule(){
    if(!audible()||clock!==null)return;
    music=ctx.createGain();music.gain.value=scene==='stage'?.67:.74;music.connect(master);
    next=ctx.currentTime+.035;schedule();clock=global.setInterval(schedule,46);
  }
  function sync(){
    if(!ctx)return;
    const shouldPlay=!muted&&!hidden(), t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(shouldPlay?.46:0,t,.025);
    if(!shouldPlay){
      stopSchedule();
      if(ctx.state==='running')return ctx.suspend().then(()=>{if(!muted&&!hidden())sync();}).catch(()=>{});
      return;
    }
    if(ctx.state!=='running'){
      // Keep resume inside the call stack of a click when available.
      return ctx.resume().then(()=>{if(audible())startSchedule();else if(muted||hidden())sync();}).catch(()=>{});
    }
    startSchedule();
    return;
  }
  function unlock(){if(!ctx&&!build())return;return sync();}
  function setScene(which,index=0){
    if(!['title','stage','ending'].includes(which))return;
    const chapterIndex=Math.max(0,Math.min(4,Number.isFinite(index)?Math.floor(index):0));
    if(which===scene&&(scene!=='stage'||chapterIndex===chapter))return;
    scene=which;chapter=chapterIndex;stopSchedule(true);sync();
  }
  function setMuted(value){
    muted=!!value;
    try{global.localStorage.setItem(key,muted?'1':'0');}catch{}
    sync();
    return muted;
  }
  const effects={
    toss:[[0,87,.085,.095,'bell'],[.05,78,.14,.098,'bell'],[.15,70,.1,.04,'pick']],
    gear:[[0,77,.12,.12,'bell'],[.055,84,.18,.13,'bell'],[.107,89,.2,.088,'bell']],
    clear:[[0,69,.21,.10,'pick'],[.095,72,.21,.105,'bell'],[.19,76,.23,.11,'bell'],[.285,81,.37,.14,'bell']],
    caught:[[0,49,.11,.15,'pick'],[.093,48,.18,.13,'pick'],[.173,41,.23,.09,'pick']]
  };
  function cue(name){
    if(!audible()||!Object.hasOwn(effects,name))return;
    const t=ctx.currentTime+.008;
    for(const [delay,n,len,vol,kind] of effects[name])tone(fx,t+delay,n,len,vol,kind);
  }
  doc?.addEventListener('visibilitychange',sync);
  global.WorkshopSound={unlock,setScene,cue,setMuted,isMuted:()=>muted};
})(typeof window!=='undefined'?window:globalThis);
