// Runs the shipped game's input handlers and race simulation without a browser.
// Usage: node tests/gp-mini-turbo.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const launcher = fs.readFileSync(path.join(root, 'games/aobee_grand_prix_v41_portal.html'), 'utf8');
const src = launcher.match(/<iframe[^>]+src="([^"?]+)\?v=[^"]+"/)?.[1];
assert.ok(src, 'the portal iframe should load a versioned game');
const html = fs.readFileSync(process.argv[2] || path.join(root, 'games', src), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

const noop = () => {};
const canvas = new Proxy({
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  createLinearGradient: () => ({ addColorStop: noop }),
  createRadialGradient: () => ({ addColorStop: noop }),
}, { get: (obj, key) => obj[key] ?? noop });
class Element {
  constructor() {
    this.events = new Map();
    this.style = {};
    this.dataset = {};
    this.classList = { add: noop, remove: noop, toggle: noop };
    this.value = '';
  }
  addEventListener(name, fn) {
    if (!this.events.has(name)) this.events.set(name, []);
    this.events.get(name).push(fn);
  }
  emit(name, fields) {
    for (const fn of this.events.get(name) || []) fn({ preventDefault: noop, ...fields });
  }
  getContext() { return canvas; }
  setPointerCapture() {}
}
const nodes = new Map();
function select(selector) {
  if (!nodes.has(selector)) nodes.set(selector, new Element());
  return nodes.get(selector);
}
select('#course').value = 'meadow';
select('#difficulty').value = 'normal';
select('#raceMode').value = 'single';
const buttons = Object.fromEntries(['key', 'vs1', 'vs2'].map(group => [group,
  ['drift', 'left', 'right', 'brake', 'accel', 'item'].map(key => {
    const el = new Element();
    el.dataset[group] = key;
    return el;
  }),
]));
const document = Object.assign(new Element(), {
  querySelector: select, getElementById: id => select('#' + id),
  createElement: () => new Element(),
  querySelectorAll: sel => buttons[sel.match(/^\[data-(key|vs1|vs2)\]$/)?.[1]] || [],
});
const window = new Element();
const context = vm.createContext({
  window, document, navigator: {}, Image: Element, requestAnimationFrame: noop,
  GPConnectionDiagnostics: { create: () => ({ stop: noop }) },
});
const end = script.lastIndexOf('})();');
assert.ok(end > 0);
vm.runInContext(script.slice(0, end) + `
  globalThis.test = {
    reset(course = 'meadow', mode = 'single') {
      el.course.value = course; el.mode.value = mode;
      beginRace(); countdown = 0; setKey('accel', true); setKey2('accel', true);
    },
    step(frames = 1, speed = 150, slot = 1, fall = false) {
      const drive = () => {
        for (let i = 0; i < frames; i++) {
          // Keep the kart on the starting lane to isolate input from unrelated track collisions.
          car.x = fall ? 5 : road[0].x; car.y = fall ? 5 : road[0].y;
          car.idx = 0; car.a = Math.atan2(road[1].y - road[0].y, road[1].x - road[0].x);
          car.v = speed; updatePlayer(1 / 60);
        }
      };
      if (slot === 1) drive();
      else withPlayer(P2, keys2, 2, drive);
    },
    get: (slot = 1) => slot === 1 ? R : P2.R,
    hit: () => hitPlayer(0.5, 0.7, 0.2),
  };
` + script.slice(end), context, { filename: src });

const { reset, step, get, hit } = context.test;
const pointer = (key, type, pointerId, group = 'key') =>
  buttons[group].find(b => b.dataset[group] === key).emit(type, { pointerId, pointerType: 'touch' });
const keyboard = (type, code) => window.emit(type, { code });
function charge(key = 'right', frames = 36) {
  pointer('drift', 'pointerdown', 1); pointer(key, 'pointerdown', 2); step(frames);
}
function release(key = 'right', ev = 'pointerup') {
  pointer(key, ev, 2); pointer('drift', ev, 1);
}
function expectBoost(boost, why) { assert.equal(get().boost, boost, why); }

const cases = {
  'steering first, blue sparks': () => checkTier('left', 36, 1, 0.9),
  'steering first, orange sparks': () => checkTier('right', 60, 2, 1.55),
  'steering first, pink sparks': () => checkTier('left', 100, 3, 2.35),
  'two lifts in one frame'() { reset(); charge(); release(); step(); expectBoost(0.9); },
  'steering first, then keyboard DRIFT release'() {
    reset(); keyboard('keydown', 'ArrowLeft'); keyboard('keydown', 'Space'); step(36);
    keyboard('keyup', 'ArrowLeft'); step(5); keyboard('keyup', 'Space'); step(); expectBoost(0.9);
  },
  'touch cancellation'() { reset(); charge(); release('right', 'pointercancel'); step(); expectBoost(0); },
  'lost capture'() { reset(); charge(); release('right', 'lostpointercapture'); step(); expectBoost(0); },
  'blur after release before physics update'() { reset(); charge(); release(); window.emit('blur'); step(); expectBoost(0); },
  'not enough charge'() { reset(); charge('right', 19); release(); step(); expectBoost(0); },
  'holding DRIFT on a straight'() {
    reset(); pointer('drift', 'pointerdown', 1); step(110);
    assert.equal(get().driftCharge, 0); pointer('drift', 'pointerup', 1); step(); expectBoost(0);
  },
  'spun by a hazard'() { reset(); charge(); hit(); release(); step(); expectBoost(0); },
  'fall on the release frame'() {
    reset('coast'); charge(); release(); step(1, 150, 1, true);
    assert.ok(get().fallTimer > 0); expectBoost(0);
  },
  'slowdown with steering still held'() {
    reset(); charge(); step(1, 60); expectBoost(0); assert.equal(get().driftStage, 0);
    release(); step(); expectBoost(0);
  },
  'mixed keyboard and touch hold'() {
    reset(); charge(); keyboard('keydown', 'Space'); release(); step(); expectBoost(0);
    keyboard('keyup', 'Space'); step(); expectBoost(0.9);
  },
  'second player does not affect local charge'() {
    reset('meadow', 'online');
    pointer('drift', 'pointerdown', 1, 'vs2'); pointer('right', 'pointerdown', 2, 'vs2');
    step(36, 150, 2); pointer('right', 'pointerup', 2, 'vs2'); step(5, 150, 2);
    pointer('drift', 'pointerup', 1, 'vs2'); step(1, 150, 2);
    assert.equal(get(2).boost, 0.9); expectBoost(0);
  },
};
function checkTier(key, frames, stage, boost) {
  reset(); charge(key, frames); assert.equal(get().driftStage, stage);
  pointer(key, 'pointerup', 2);
  const chargeBefore = get().driftCharge;
  step(12); const heldCharge = get().driftCharge; assert.equal(get().driftStage, stage); expectBoost(0);
  pointer('drift', 'pointerup', 1);
  // The browser normally follows pointerup with lostpointercapture.
  pointer('drift', 'lostpointercapture', 1);
  step(); expectBoost(boost); assert.equal(heldCharge, chargeBefore);
  step(); assert.ok(get().boost < boost, 'boost fires only once');
}
for (const [name, run] of Object.entries(cases)) {
  try { run(); } catch (error) { throw new Error(name, { cause: error }); }
}
console.log(`${Object.keys(cases).length} mini-turbo regression scenarios passed.`);
