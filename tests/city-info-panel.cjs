const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../games/aobee_city.html'),'utf8');
const setup=html.slice(html.indexOf('    const narrowInfo ='),html.indexOf('    function resetCamera()'));
function run(compact,stored={}) {
 const panel={hidden:false}, button={focus(){this.focused=true},setAttribute(k,v){this[k]=v}};
 const media={matches:compact,addEventListener(_,callback){this.change=callback}};
 const callbacks={}; const c={get clientWidth(){return media.matches?390:(panel.hidden?1000:830)}};
 let focus, modal=false;
 const scope=vm.createContext({window:{matchMedia:q=>{assert.match(q,/max-width:760px/);return media}},
  document:{addEventListener:(k,f)=>callbacks[k]=f,querySelector:()=>modal},
  localStorage:{getItem:k=>stored[k]??null,setItem:(k,v)=>{stored[k]=v}},C:c,
  $:id=>id==='cityInfoPanel'?panel:button,screenSize:()=>[c.clientWidth,400],worldFromScreen:(x,y)=>[x,y],
  focusWorld:(x,y)=>{focus=[x,y]}});
 vm.runInContext(setup,scope);
 return {panel,button,media,c,callbacks,stored,focus:()=>focus,setModal:v=>{modal=v},
   set:(...args)=>vm.runInContext('setCityInfoPanel('+args.join(',')+')',scope)};
}
const mobile=run(true);assert.equal(mobile.panel.hidden,true);
mobile.set(true);assert.equal(mobile.panel.hidden,false);assert.equal(mobile.button['aria-expanded'],'true');assert.equal(mobile.c.clientWidth,390);
mobile.setModal(true);mobile.callbacks.keydown({key:'Escape'});assert.equal(mobile.panel.hidden,false);
mobile.setModal(false);mobile.callbacks.keydown({key:'Escape'});assert.equal(mobile.panel.hidden,true);assert.equal(mobile.button.focused,true);
mobile.set(true);assert.equal(run(true,mobile.stored).panel.hidden,false);mobile.media.matches=false;mobile.media.change();assert.equal(mobile.panel.hidden,false);
const desktop=run(false);assert.equal(desktop.panel.hidden,false);desktop.set(false);assert.deepEqual(desktop.focus(),[415,200]);assert.equal(desktop.c.clientWidth,1000);
assert.match(html,/#cityInfoPanel\[hidden\]\s*\{\s*display:\s*none/);
assert.match(html,/aria-controls="cityInfoPanel"/);
console.log('City information panel: compact closed by default, overlay width, keyboard/ARIA, separate layout preferences, and camera center verified.');
