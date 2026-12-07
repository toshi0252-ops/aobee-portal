const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  const portal=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const context=portal.context(),errors=[];
  context.on("page",p=>p.on("pageerror",e=>errors.push(String(e))));
  await portal.goto(process.env.TEST_ORIGIN||"http://127.0.0.1:8972",{waitUntil:"domcontentloaded"});
  await portal.locator("#search").fill("あおびー RPG");
  const [p]=await Promise.all([context.waitForEvent("page"),portal.locator('.lib-card[href="games/rpg/index.html?v=areamap1"]').tap()]);
  await p.waitForURL("**/games/rpg/index.html?v=areamap1");
  await p.locator("#new-game").tap();
  await p.locator("#opening-begin").tap();
  for(let i=0;i<16;i++){
   if(!(await p.locator("#dialogue").isVisible()))break;
   await p.locator("#dialogue-next").tap();
  }
  const original=await p.evaluate(()=>JSON.stringify(AobeeGame.state));
  await p.locator("#menu-open").tap();
  await p.getByRole("button",{name:/エリア地図/}).tap();
  assert(await p.locator(".area-map-head").getByText("ルミナの家",{exact:true}).isVisible());
  assert.equal(await p.locator(".area-map-exits").innerText(),"ほしの丘へ");
  const canvas=p.locator("#area-map-canvas");
  assert(await canvas.isVisible());
  const bounds=await canvas.boundingBox();
  assert(bounds.width<=390&&bounds.x>=0&&bounds.y+bounds.height<=844);
  assert.equal(await canvas.evaluate(el=>[...el.getContext("2d").getImageData(84,90,1,1).data].slice(0,3).join(",")),"163,233,255","current location has a visible blue marker");
  await p.locator("#panel-back").tap();
  await p.locator("#panel-back").tap();
  assert.equal(await p.evaluate(()=>JSON.stringify(AobeeGame.state)),original);
  assert.equal(await p.evaluate(()=>AobeeGame.mode),"field");
  const summary=await p.evaluate(()=>{
   const a=AobeeGame;
   const get=(id,position,events)=>{
    const s=AobeeSave.createState();
    s.mapId=id;s.position={...position,direction:"down"};Object.assign(s.events,events);
    const m=AobeeStory.resolve(s,a.maps.maps),before=JSON.stringify(s);
    const r=AobeeAreaMap.inspect(m,s,a.maps);
    if(JSON.stringify(s)!==before)throw Error("map modified the save");
    return {labels:r.exits.map(e=>e.label),isReachable:r.reachable.has("12,13")};
   };
   const village={x:13,y:12}, road={x:21,y:10}, cave={x:3,y:10};
   return {
    morning:get("hoshi-village",village,{prologueStage:"morning"}),
    forest:get("hoshi-village",village,{prologueStage:"search"}),
    evening:get("hoshi-village",village,{prologueStage:"sunset"}),
    lockedRoad:get("wind-road",road,{chapter1Complete:true,chapter2Stage:"road"}),
    openRoad:get("wind-road",road,{chapter1Complete:true,chapter2Stage:"road",roadMarker:true}),
    lockedCity:get("chronoa-station",{x:4,y:13},{chapter3Stage:"station"}),
    openCity:get("chronoa-station",{x:4,y:13},{chapter3Stage:"station",EV301:true}),
    blockedCave:get("sea-cave",cave,{chapter1Complete:true,chapter2Stage:"cave"}),
    closedSpace:get("star-waste",{x:4,y:17},{chapter4Stage:"waste"}),
    openSpace:get("star-waste",{x:4,y:17},{chapter4Stage:"waste",EV401:true}),
    lockedAbyss:get("abyss-entry",{x:4,y:19},{chapter5Complete:true,chapter6Stage:"departure"}),
    openAbyss:get("abyss-entry",{x:4,y:19},{chapter5Complete:true,chapter6Stage:"departure",EV601:true})
   };
  });
  for(const [closed,open,pattern] of [["morning","forest",/森/],["forest","evening",/夕焼け/],["lockedRoad","openRoad",/ミナトリア/],["lockedCity","openCity",/歯車広場/],["closedSpace","openSpace",/谷/],["lockedAbyss","openAbyss",/回廊/]]){
   assert(!summary[closed].labels.some(l=>pattern.test(l)),closed+JSON.stringify(summary[closed]));
   assert(summary[open].labels.some(l=>pattern.test(l)),open+JSON.stringify(summary[open]));
  }
  assert.equal(summary.blockedCave.isReachable,false);
  assert(!JSON.stringify(summary).match(/宝箱|ほし草|記憶の断片/));
  await p.setViewportSize({width:320,height:640});
  await p.locator("#menu-open").tap();
  await p.getByRole("button",{name:/エリア地図/}).tap();
  assert((await canvas.boundingBox()).width<=320);
  assert.deepEqual(errors,[]);
  console.log("390px touch: portal to RPG, real opening, menu map, return with unchanged save; locked/open exits, unreachable tide tiles, and 320px fitting");
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
