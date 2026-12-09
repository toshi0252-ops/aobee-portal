const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'sound.js'),'utf8');
function fake(state=new Map(), enabled=true){
 const samples=[], instances=[], intervals=new Map(), callbacks={};
 let timerId=0;
 class Param {
   value=0;
   cancelScheduledValues(){}
   setTargetAtTime(v){this.value=v;}
   setValueAtTime(v){this.value=v;}
   exponentialRampToValueAtTime(v){assert(v>0);}
 }
 class Node{
   gain=new Param();
   connect(){}
   disconnect(){}
 }
 class Context{
   state='suspended';
   currentTime=0;
   destination=new Node();
   constructor(){instances.push(this);}
   createGain(){return new Node();}
   createOscillator(){
     return {frequency:new Param(),type:'sine',connect(){},disconnect(){},
       start(t){samples.push([t,this.frequency.value,this.type]);},
       stop(t){assert(t>=0);}
     };
   }
   async resume(){this.state='running';}
   async suspend(){this.state='suspended';}
 }
 const win={
  ...(enabled?{AudioContext:Context}:{}),
  localStorage:{getItem:k=>state.get(k)||null,setItem:(k,v)=>state.set(k,v)},
  document:{hidden:false,addEventListener:(e,f)=>callbacks[e]=f},
  setInterval(f){intervals.set(++timerId,f);return timerId;}, clearInterval:n=>intervals.delete(n),setTimeout:f=>{f();return ++timerId;}
 };
 vm.runInNewContext(source,{window:win},{filename:'sound.js'});
 return {samples,instances,intervals,sound:win.WorkshopSound,tick(seconds){const c=instances[0];for(let i=0;i<seconds*25;i++){c.currentTime+=.04;intervals.forEach(fn=>fn());}},visibility:async h=>{win.document.hidden=h;await callbacks.visibilitychange();}};
}
(async()=>{
 const storage=new Map();
 const b=fake(storage),{sound,instances,intervals,samples}=b;
 sound.setScene('title');sound.cue('toss');assert.equal(instances.length,0,'no autoplay');
 await sound.unlock();assert.equal(instances.length,1);assert.equal(intervals.size,1);
 b.tick(3);assert(samples.length>20,'title loop emits notes');
 let start=samples.length;
 sound.setScene('stage',2);b.tick(2);const workshop=samples.slice(start).map(s=>s.slice(1));
 assert(workshop.length>8);assert.equal(intervals.size,1);
 start=samples.length;
 sound.setScene('stage',0);b.tick(2);assert.notDeepEqual(samples.slice(start).map(s=>s.slice(1)),workshop);
 for(const effect of ['toss','gear','clear','caught']){start=samples.length;sound.cue(effect);assert(samples.length>start);}
 start=samples.length;sound.cue('toString');assert.equal(samples.length,start);
 await b.visibility(true);assert.equal(intervals.size,0);assert.equal(instances[0].state,'suspended');
 sound.cue('gear');assert.equal(samples.length,start);
 await b.visibility(false);assert.equal(intervals.size,1);assert.equal(instances[0].state,'running');
 sound.setMuted(true);await Promise.resolve();assert.equal(intervals.size,0);assert.equal(instances[0].state,'suspended');
 assert.equal(fake(storage).sound.isMuted(),true);
 sound.setMuted(false);await sound.unlock();assert.equal(intervals.size,1);
 start=samples.length;sound.setScene('ending');b.tick(4);assert(samples.length>start+10);
 const d=fake(new Map(),false);d.sound.unlock();d.sound.setScene('stage');d.sound.cue('clear');assert.equal(d.instances.length,0);
 console.log('No autoplay, title and ending music, chapter variations, four cues, visibility, persisted mute and unsupported-browser fallback passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
