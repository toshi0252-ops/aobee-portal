// Run with: node --test tests/city-festival.test.cjs
// Print a disposable, deterministic preview save: node tests/city-festival.test.cjs --fixture
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");
const { join } = require("node:path");

const N = 64;
const at = (x, y) => y * N + x;
function fixture() {
  const grid = Array.from({ length: N*N }, () => ({ t: "grass", l: 0 }));
  const put = (x, y, t, l = 0) => { grid[at(x,y)] = {t,l}; };
  for (let x = 8; x <= 24; x++) put(x, 10, "road");
  put(7,10,"plant"); put(8,9,"water");
  for (let x = 9; x <= 12; x++) put(x,9,"r",3);
  put(15,11,"c",1); put(16,11,"c",1); put(18,11,"c",1); put(20,11,"c",1);
  // Disconnected shop: not eligible, and has no festival traffic.
  put(45,45,"c",3); put(45,44,"road");
  // This keeps a late-established commercial strip ineligible for unrelated policy choices.
  return {version:11,grid,cash:10000,month:17,net:0,tax:"9",debt:0,best:0,
    eventLog:"星祭りの試遊用セーブ",eventHistory:[],disasters:false,mode:"free",won:false,
    policyHistory:[],effects:[],history:[],goalStreak:0,tsunamiDefended:false,tsunamiAttempts:0};
}

if (process.argv.includes("--fixture")) {
  process.stdout.write(JSON.stringify(fixture()));
} else {
  const html = fs.readFileSync(join(__dirname, "../games/aobee_city.html"), "utf8");
  const roadModel = fs.readFileSync(join(__dirname, "../games/city/road-access.js"), "utf8");
  function slice(from, to) {
    const a = html.indexOf(from), b = html.indexOf(to,a+1);
    assert.ok(a >= 0 && b > a, from);
    return html.slice(a,b);
  }
  function engine(saved = fixture(), random = 0.999) {
    const events = [], nodes = new Map();
    function el() {
      return { value:"9", checked:false, textContent:"", open:false, children:[], style:{},
        append(b){this.children.push(b)}, replaceChildren(){this.children=[]},
        close(){this.open=false}, showModal(){this.open=true} };
    }
    const $ = id => { if (!nodes.has(id)) nodes.set(id,el()); return nodes.get(id); };
    const m = Object.create(Math);
    m.random = () => random;
    const ctx = vm.createContext({ N, $, window:{}, eventsCalls:events,
      document:{ createElement:el }, Math:m, saved:JSON.parse(JSON.stringify(saved)) });
    vm.runInContext(roadModel,ctx);
    vm.runInContext(`
      let local, tourism, cost, pop, jobs, cap, need, happy, dem, net, cityScaleCost;
      let {grid, month, cash, mode, debt, won, effects:savedEffects, policyHistory:savedPolicies,
        eventLog,eventHistory} = saved;
      let speed=1;
      const cityLandmarks=null;
      const service={water:["水",18]};
      function events(){eventsCalls.push(month)}
      function recordMonth(){}
      function checkGoal(){}
      function ui(){analyze()}
    `+
      slice("    function neighbors(i)",'    if(!cityRoadModel)$("overlay")')+
      slice("    function facilityRoadTest()", "    function ui()")+
      slice("    function logEvent(text)", "    function showMajorEvent")+
      slice("    function analyze()", "    function runEarthquake()")+
      `\n effects=savedEffects; policyHistory=savedPolicies; recalc(); analyze();\n`,ctx);
    return {run:(s)=>vm.runInContext(s,ctx),$};
  }
  test("ordinary month-18 offer explains both actual choices and records a decision", () => {
    const a=engine(); a.run("tick()");
    assert.equal(a.$("policyDialog").open,true);
    assert.equal(a.$("policyName").textContent,"星祭りの開催");
    const [big,small] = a.$("policyChoices").children;
    assert.equal(big.textContent,"大通りで盛大に開催 ／ $400");
    assert.match(big.children[0].textContent,/\+\$109\/月 × 4か月.*混雑増.*\+\$36/);
    assert.match(small.children[0].textContent,/\+\$41\/月 × 3か月.*混雑なし.*\+\$43/);
    const before=a.run("cash"); big.onclick();
    assert.equal(a.run("cash"),before-400);
    assert.equal(a.run("effectSum('income')"),109);
    assert.equal(a.run("effectSum('traffic')"),0,"not a citywide penalty");
    assert.match(a.run("eventHistory[0].text"),/大通り.*商業収入/);
  });
  test("rush is confined to accessible shop approaches; small option does not add traffic", () => {
    const a=engine(); a.run("tick()");
    const traffic=i=>a.run("local["+i+"].traffic");
    const approach=at(15,10), isolated=at(45,44);
    const before=[traffic(approach),traffic(isolated),traffic(0)];
    a.$("policyChoices").children[0].onclick();
    assert.equal(traffic(approach),before[0]+8);
    assert.equal(traffic(isolated),before[1]);
    assert.equal(traffic(0),before[2]);
    const b=engine(); b.run("tick()");
    const old=b.run("local["+approach+"].traffic");
    b.$("policyChoices").children[1].onclick();
    assert.equal(b.run("local["+approach+"].traffic"),old);
    assert.equal(b.run("effectSum('income')"),41);
  });
  test("continued saved effects expire after their exact duration and history survives", () => {
    const a=engine(); a.run("tick()");
    a.$("policyChoices").children[0].onclick();
    a.run("tick()");
    assert.equal(a.run("effects[0].months"),3);
    const resumed=JSON.parse(a.run("JSON.stringify({...saved,grid,month,cash,net,policyHistory,effects,eventHistory})"));
    const b=engine(resumed);
    const c=engine({...resumed,effects:[]});
    assert.equal(b.run("effects[0].months"),3);
    for (let i=0;i<3;i++) {
      b.run("tick()"); c.run("tick()");
      assert.equal(b.run("net")-c.run("net"),109);
    }
    assert.equal(b.run("effects.length"),0);
    assert.match(b.run("eventHistory[0].text"),/大通り終了。商業収入 合計 \$436.*混雑が解消/);
    assert.equal(b.run("eventHistory.length"),2);
    b.run("tick()"); c.run("tick()");
    assert.equal(b.run("net"),c.run("net"));
  });
  test("passes, unaffordable options, and no-road shop forecasts work as before", () => {
    const data=fixture(); data.cash=40;
    const a=engine(data);
    a.run("month=18;cash=40;offerPolicy()");
    assert.equal(a.$("policyChoices").children[0].disabled,true);
    assert.equal(a.$("policyChoices").children[1].disabled,true);
    a.$("policyChoices").children[2].onclick();
    assert.equal(a.run("cash"),40);
    assert.equal(a.run("effects.length"),0);
    assert.match(a.run("eventHistory[0].text"),/開催を見送り/);
    const b=engine(); b.run('grid[grid.findIndex(a=>a.t==="plant")]={t:"grass",l:0};analyze();month=18;offerPolicy()');
    assert.match(b.$("policyChoices").children[0].children[0].textContent,/\+\$0\/月/);
  });
}
