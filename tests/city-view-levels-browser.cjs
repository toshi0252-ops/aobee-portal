// Run with Playwright and PORTAL_URL set to a served repository root.
// Optional BASELINE_URL points to the previous release for pixel parity.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.PORTAL_URL||'http://127.0.0.1:8782';
const baseline=process.env.BASELINE_URL;
const route='/games/aobee_city.html';
const saveKey='aobeeCity01';
const viewKey='aobeeCityViewStyle';
const fixture={
 version:11,grid:Array.from({length:64*64},()=>({t:'grass',l:0})),
 cash:35010,month:8,net:0,tax:'9',debt:0,best:0,disasters:true,mode:'free',
 won:false,goalStreak:0,eventHistory:[],policyHistory:[],history:[],effects:[]
};
const tile=(x,y,t,l=0)=>fixture.grid[y*64+x]={t,l};
for(let x=5;x<17;x++){tile(x,10,'road');tile(x,9,'r',x%3+1);tile(x,11,x%4===0?'i':'c',x%3+1);}
for(const y of [7,8,9,11,12,13])tile(11,y,'road');
tile(10,8,'water');tile(5,9,'plant');tile(12,8,'park');
for(let x=13;x<18;x++)for(let y=12;y<15;y++)tile(x,y,'sea');
const input=JSON.stringify(fixture);
const center=page=>page.evaluate(()=>{
 const b=screenSize();return worldFromScreen(b[0]/2,b[1]/2);
});
const samePos=(a,b)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.002),a+' ≠ '+b);
async function view(page,style){
 await page.locator('#cityViewToggle').tap();
 await page.locator('[data-city-view="'+style+'"]').tap();
 await page.waitForFunction(()=>!document.querySelector('#cityViewDialog').open);
}
async function widthFits(page){
 const fits=await page.locator('#cityViewDialog').evaluate(e=>{
  const r=e.getBoundingClientRect();
  return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
 });
 assert.ok(fits);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const options={isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:740}};
  const context=await browser.newContext(options);
  const init=({input,saveKey,viewKey,initial})=>{
   Date.now=()=>1800000000000;
   if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,input);
   if(initial&&!localStorage.getItem(viewKey))localStorage.setItem(viewKey,initial);
  };
  await context.addInitScript(init,{input,saveKey,viewKey});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route);
  await page.locator('#continueCity').tap();
  const raw=()=>page.evaluate(k=>localStorage.getItem(k),saveKey);
  const snapshot=()=>page.evaluate(()=>JSON.stringify({save:snapshot(),pop,jobs,tool}));
  const bitmap=()=>page.locator('#c').evaluate(e=>e.toDataURL());
  // Measure the streets/buildings in a fixed central region, at phone scale without zooming.
  const centerPixels=()=>page.locator('#c').evaluate(e=>{
    const w=Math.floor(e.width*.60),h=Math.floor(e.height*.45);
    return Array.from(e.getContext('2d').getImageData(Math.floor(e.width*.20),Math.floor(e.height*.24),w,h).data);
  });
  const settle=()=>page.waitForTimeout(110);
  const before=await snapshot();
  const stored=await raw();
  assert.equal(JSON.parse(before).save.cash,35010);
  assert.equal(JSON.parse(before).tool,'move');
  assert.equal(JSON.parse(before).save.version,11);
  await page.locator('#cityViewToggle').tap();
  assert.equal(await page.locator('[data-city-view]').count(),3);
  assert.equal(await page.locator('[data-city-view=classic]').getAttribute('aria-pressed'),'true');
  await widthFits(page);
  await page.locator('#cityViewClose').tap();
  await view(page,'dimetric');
  await page.evaluate(()=>focusBuiltCity());
  await settle();
  const iso=await bitmap(), isoPixels=await centerPixels(), mapCenter=await center(page);
  if(process.env.CITY_SCREENSHOTS)await page.locator('#c').screenshot({path:'/tmp/city-level-2.png'});
  await view(page,'detail');
  await settle();
  assert.match(await page.locator('#cityViewToggle').textContent(),/立体＋/);
  samePos(mapCenter,await center(page));
  const detail=await bitmap();
  assert.notEqual(detail,iso);
  const newPixels=await centerPixels();
  let visibleDiff=0;
  for(let i=0;i<newPixels.length;i+=4)
    if(Math.max(...[0,1,2].map(j=>Math.abs(newPixels[i+j]-isoPixels[i+j])))>28)visibleDiff++;
  assert.ok(visibleDiff/(newPixels.length/4)>.22,'the Plus style reads as distinct at ordinary smartphone scale');
  if(process.env.CITY_SCREENSHOTS)await page.locator('#c').screenshot({path:'/tmp/city-level-3.png'});
  assert.equal(await raw(),stored);
  assert.equal(await snapshot(),before);
  await page.locator('#cityInfoToggle').tap();
  await page.locator('#cityLightToggle').tap();
  await settle();
  assert.notEqual(await bitmap(),detail);
  assert.equal(await page.locator('#cityLightToggle').getAttribute('aria-pressed'),'true');
  await page.locator('#cityLightToggle').tap();
  await page.locator('#cityInfoToggle').tap();
  await view(page,'dimetric');
  await settle();
  assert.equal(await bitmap(),iso,'normal 3D restores the same image after enhanced graphics');
  await view(page,'detail');
  await page.reload();
  await page.locator('#continueCity').tap();
  assert.match(await page.locator('#cityViewToggle').textContent(),/立体＋/);
  assert.equal(await raw(),stored);
  assert.equal(await snapshot(),before);
  await page.setViewportSize({width:320,height:568});
  await page.locator('#cityViewToggle').tap();await widthFits(page);
  assert.equal(await page.locator('[data-city-view=detail]').getAttribute('aria-pressed'),'true');
  await page.locator('#cityViewClose').tap();
  await page.setViewportSize({width:660,height:360});
  await page.locator('#cityViewToggle').tap();await widthFits(page);
  await page.locator('#cityViewClose').tap();
  await view(page,'classic');
  assert.equal(await page.locator('#cityLightToggle').isVisible(),false);
  assert.deepEqual(errors,[]);
  if(baseline){
   await page.setViewportSize(options.viewport);
   for(const style of ['classic','dimetric']){
    const old=await browser.newContext(options);
    await old.addInitScript(init,{input,saveKey,viewKey,initial:style});
    const oldPage=await old.newPage();
    await oldPage.goto(baseline+route);await oldPage.locator('#continueCity').tap();
    await view(page,style);
    await Promise.all([page,oldPage].map(p=>p.evaluate(()=>focusWorld(11.5,10.5))));
    await settle();
    assert.equal(await bitmap(),await oldPage.locator('#c').evaluate(c=>c.toDataURL()),style+' pixel-matches old build');
    await old.close();
   }
  }
  console.log('CITY: three touch-selectable views, visible detail, stable camera, optional old pixel parity, night, v11 and compact layouts');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
