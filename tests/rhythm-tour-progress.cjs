const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.resolve(__dirname, '../games/aobee_rhythm_kobo.html'), 'utf8');
const start = html.indexOf('    var TOUR_STAGES =');
const end = html.indexOf('    applyOptions();\n    refreshTitleMeta();', start);
assert.ok(start >= 0 && end > start);

function newGame(data, accept = false) {
  const prefix = `
    var nodes = {}, screen, stageOpened, sounds = 0, calibration = null;
    var TIERS = ['いまいち','まあまあ','なかなか','スッキリ！'];
    var store = { get: function(key) { return storage.get(key) || null; },
      set: function(key, val) { storage.set(key, val); },
      remove: function(key) { storage.delete(key); } };
    var window = { confirm: function() { return canRestart; } };
    function $(id) {
      if (!nodes[id]) nodes[id] = {
        classList: { toggle: function(c, v) { nodes[id][c] = v; }, add: function() {}, remove: function() {} },
        addEventListener: function(type, handler) { this[type] = handler; }
      };
      return nodes[id];
    }
    function showScreen(id) { screen = id; }
    function openStage() { stageOpened = 'hoshi'; }
    function openGearStage() { stageOpened = 'gear'; }
    function openPostStage() { stageOpened = 'post'; }
    function openIkaStage() { stageOpened = 'ika'; }
    function openBellStage() { stageOpened = 'bell'; }
    function openLiveStage() { stageOpened = 'live'; }
    function initAudio() {}
    function openCalib(id) { calibration = id; }
    function sndFanfare() { sounds++; }
    function setExpr() {}
    function fxPulse() {}
    function goTitle() { tour = null; showScreen('scr-title'); }
  `;
  const hooks = `
  return {
    menu: function() { refreshTourEntry(); return $('btnTour').textContent; },
    click: function(id) { $(id).click(); },
    result: function(key, tier, n) { return tourInterceptResult(key,tier,{perfect:n,good:0},10); },
    current: function() { return { screen:screen, stage:stageOpened, idx:tour && tour.idx,
      heading: $('tourHeading').textContent, stamp: $('tourStamp').textContent,
      restartHidden: $('btnTourRestart').hidden, sounds:sounds, calibration:calibration }; }
  };
  `;
  return new Function('storage','canRestart',prefix + html.slice(start,end) + hooks)(data, accept);
}
const key = 'aobeeRhythmKoboTourProgressV1';
const originalBest = 'まあまあ';
const data = new Map([['aobeeTourBest',originalBest]]);
let g = newGame(data);
assert.match(g.menu(), /ツアーモード/);
g.click('btnTour'); assert.equal(g.current().calibration,'tour');
data.set('aobeeHoshiCalibMs','0');
g.click('btnTour'); g.click('btnTourNext'); g.click('btnTourNext');
assert.equal(g.current().stage,'hoshi');
assert.equal(data.has(key),false);
assert.equal(g.result('gear','なかなか',8),false);
assert.equal(g.result('hoshi','なかなか',8),true);
assert.equal(g.current().stamp,'なかなか');
const first = data.get(key);
g.click('btnTourRetry'); g.result('hoshi','まあまあ',6);
assert.equal(data.get(key),first);
g.click('btnTourRetry'); g.result('hoshi','スッキリ！',10);
assert.equal(JSON.parse(data.get(key)).results[0].tier,'スッキリ！');
g.click('btnTourQuit');
assert.equal(g.current().screen,'scr-title');
g = newGame(data);
assert.match(g.menu(),/2\/6 はぐるま工房/);
assert.equal(g.current().restartHidden,false);
g.click('btnTourRestart'); assert.ok(data.has(key));
g.click('btnTour'); assert.equal(g.current().idx,1);
g.click('btnTourNext'); assert.equal(g.current().stage,'gear');
assert.equal(data.get('aobeeTourBest'),originalBest);
for(const stage of ['gear','post','ika','bell','live']) {
  assert.equal(g.result(stage,'スッキリ！',10),true);
  if(stage !== 'live') { g.click('btnTourNext'); g.click('btnTourNext'); }
}
g = newGame(data);
assert.match(g.menu(),/エンディング/);
g.click('btnTour'); assert.match(g.current().heading,/音楽祭/);
g.click('btnTourNext'); assert.equal(g.current().screen,'scr-tour-result');
assert.equal(data.has(key),false);
assert.equal(data.get('aobeeTourBest'),'スッキリ！');

data.set(key,first);
g = newGame(data,true);
g.click('btnTourRestart'); assert.equal(data.has(key),false);
assert.equal(data.get('aobeeTourBest'),'スッキリ！');
for (const malformed of ['{', '{}', JSON.stringify({version:1,results:[{key:'live',tier:'まあまあ',score:1}]}),
  JSON.stringify({version:1,results:[{key:'hoshi',tier:'スッキリ！',score:-1}]})]) {
  data.set(key,malformed);
  g = newGame(data);
  assert.match(g.menu(), /ツアーモード/);
  assert.equal(g.current().restartHidden,true);
}
console.log('Rhythm tour checkpoint, retry, resume, ending, reset and malformed-save checks passed.');
