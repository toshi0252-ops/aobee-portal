const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const guides = require('../assets/gp-curve-guides.js');

const game = fs.readFileSync(path.join(__dirname, '../games/aobee_grand_prix_v47_visual_lobby.html'), 'utf8');
const read = (re) => {
  const m = game.match(re);
  assert.ok(m, 'game source contains ' + re);
  return m[0];
};
const data = {};
vm.runInNewContext(
  read(/const MAP = .*;/) + '\n' +
  read(/const TUNE = \{[\s\S]*?\n\};/) + '\n' +
  read(/const COURSES = \{[\s\S]*?\n\};/) + '\n' +
  'const road = [];\n' + read(/function interp\([\s\S]*?\n\}/) + '\n' +
  read(/function lanePos\([\s\S]*?\n\}/) + '\n' +
  read(/function placeOnRoad\(.*\n/) + '\n' +
  'Object.assign(result, { N_ROAD, TUNE, COURSES, road, placeOnRoad });',
  { result: data }
);
const { N_ROAD, TUNE, COURSES, road, placeOnRoad } = data;
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const results = [];
for (const [course, definition] of Object.entries(COURSES)) {
  road.splice(0, road.length, ...Array.from({ length: N_ROAD }, (_, i) => definition.shape(i / N_ROAD * Math.PI * 2)));
  const decor = Array.from({length: 8}, (_, i) => placeOnRoad({s: (i + .18) / 8, lane: (i % 2 ? 1 : -1) * 72}));
  const rails = course === 'coast' ? Array.from({length: 18}, (_, i) => i).filter(i => i % 6 < 3)
    .map(i => placeOnRoad({s: (i + .2) / 18, lane: i % 2 ? 76 : -76})) : [];
  const blockers = [...decor, ...rails];
  const track = guides.build(course, road, TUNE.roadHalf, blockers);
  if (course === 'meadow') { assert.equal(track, null); continue; }
  assert.ok(track);
  const apexSigns = new Map();
  const wrap = d => ((d % track.loop) + track.loop) % track.loop;
  const indexAt = d => track.arc.findIndex(a => a >= wrap(d)) % N_ROAD;
  for (const sign of track.signs) {
    assert.ok(sign.dir === -1 || sign.dir === 1);
    assert.ok(Math.min(...road.map(q => dist(q, sign))) >= TUNE.roadHalf + 2);
    assert.ok(blockers.every(q => dist(q, sign) >= 18));
    const lead = wrap(sign.apex - sign.d);
    assert.ok(lead >= 5 && lead <= 102);
    assert.ok(guides.isAhead(track, sign, indexAt(sign.d - 75), sign.vx, sign.vy));
    assert.ok(!guides.isAhead(track, sign, indexAt(sign.d - 75), -sign.vx, -sign.vy));
    assert.ok(!guides.isAhead(track, sign, indexAt(sign.d + 30), sign.vx, sign.vy));
    assert.ok(!guides.isAhead(track, sign, indexAt(sign.d - 370), sign.vx, sign.vy));
    if (!apexSigns.has(sign.apex)) apexSigns.set(sign.apex, []);
    apexSigns.get(sign.apex).push(sign);
  }
  assert.equal(apexSigns.size, course === 'coast' ? 3 : 10);
  assert.ok([...apexSigns.values()].every(group => group.length >= 2 && group.some(sign => wrap(sign.apex - sign.d) >= 72)));
  for (const [apex, group] of apexSigns) {
    const frames = [200, 175, 150, 125, 100];
    assert.ok(frames.some(lead => {
      const i = indexAt(apex - lead), p = road[i], next = road[(i + 1) % N_ROAD];
      if (guides.nextApex(track, i) !== apex) return false;
      const heading = Math.atan2(next.y - p.y, next.x - p.x);
      const cs = Math.cos(heading), sn = Math.sin(heading), back = TUNE.camBack + 2.5;
      return group.some(sign => {
        if (!guides.isAhead(track, sign, i, cs, sn)) return false;
        const dx = sign.x - (p.x - cs * back), dy = sign.y - (p.y - sn * back);
        const front = dx * cs + dy * sn;
        if (front < 12 || front > 560) return false;
        const k = 160 / (0.95 * 1.105 * (front - 8));
        const center = 160 + (-dx * sn + dy * cs) * k;
        const board = Math.min(64, 17 * k) * 2.58;
        return center - board / 2 >= 0 && center + board / 2 <= 320 && board >= 16;
      });
    }), course + ' bend should have a readable eligible board before the apex: ' + apex);
  }
  if (course === 'star') {
    assert.deepEqual([...new Set(track.signs.map(s => s.dir))].sort(), [-1, 1]);
    assert.ok(track.signs.some(s => s.apex === 0 && s.d > track.loop - 120), 'signs carry into turn across lap line');
  }
  results.push(course + ': ' + track.signs.length + ' signs, ' + apexSigns.size + ' bends');
}
for (const dir of [-1, 1]) {
  const arrows = [], legs = [];
  const noop = () => {};
  const canvas = { save: noop, restore: noop, translate: noop, scale: noop, strokeRect: noop,
    fillRect(...a) { legs.push(a); }, beginPath() { arrows.push([]); },
    moveTo(x) { arrows.at(-1).push(x); }, lineTo(x) { arrows.at(-1).push(x); }, stroke: noop };
  guides.draw(canvas, 100, 95, 13, { course: 'star', dir });
  assert.ok(legs.slice(0, 2).every(([, y, , h]) => y + h === 0), 'posts remain on the ground');
  assert.equal(arrows.length, 3);
  for (const [first, tip, last] of arrows) {
    assert.equal(first, last);
    assert.equal(Math.sign(tip - first), dir);
  }
}
console.log(results.join('; ') + '; sightline, direction, wrap and drawn chevrons verified.');
