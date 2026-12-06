/* Trackside curve signs for the two technical courses. No physics state. */
((root, factory) => {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GPCurveGuides = factory();
})(globalThis, () => {
  'use strict';
  const SAMPLE_STEP = 4, CURVE_WINDOW = 36, MIN_BEND_GAP = 132, READ_AHEAD = 285;
  const LEADS = [87, 52, 20];
  function build(course, road, roadHalf, blockers = []) {
    if ((course !== 'coast' && course !== 'star') || road.length < 3) return null;
    const minTurn = course === 'coast' ? 0.36 : 0.39;
    const arc = [0];
    road.forEach((p, i) => {
      const q = road[(i + 1) % road.length];
      arc.push(arc[i] + Math.hypot(q.x - p.x, q.y - p.y));
    });
    const loop = arc[road.length];
    if (!Number.isFinite(loop) || loop < 2 * MIN_BEND_GAP) return null;
    const wrap = d => ((d % loop) + loop) % loop;
    function at(d) {
      d = wrap(d);
      let lo = 0, hi = road.length;
      while (hi - lo > 1) {
        const mid = (lo + hi) >>> 1;
        if (arc[mid] <= d) lo = mid; else hi = mid;
      }
      const a = road[lo], b = road[(lo + 1) % road.length];
      const f = (d - arc[lo]) / (arc[lo + 1] - arc[lo]);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    // Arc length measures real lead time even where track samples are uneven.
    const count = Math.floor(loop / SAMPLE_STEP), headings = [];
    for (let i = 0; i < count; i++) {
      const d = i * loop / count;
      const a = at(d - CURVE_WINDOW), b = at(d), c = at(d + CURVE_WINDOW);
      const delta = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
      headings.push({ d, turn: Math.atan2(Math.sin(delta), Math.cos(delta)) });
    }
    const strength = h => Math.abs(h.turn);
    const peaks = headings.filter((h, i) => strength(h) >= minTurn &&
      strength(h) > strength(headings[(i + count - 1) % count]) &&
      strength(h) >= strength(headings[(i + 1) % count])).sort((a, b) => strength(b) - strength(a));
    const bends = [], signs = [];
    for (const peak of peaks) {
      if (bends.some(b => Math.min(wrap(peak.d - b.d), wrap(b.d - peak.d)) < MIN_BEND_GAP)) continue;
      bends.push(peak);
      const dir = Math.sign(peak.turn);
      for (const lead of LEADS) {
        // Stagger around scenery and keep the purely visual signs off the driveable road.
        for (const shift of [0, -8, 8, -15, 15]) {
          const d = wrap(peak.d - lead + shift), p = at(d), a = at(d - 6), b = at(d + 6);
          const span = Math.hypot(b.x - a.x, b.y - a.y);
          if (span < 0.01) continue;
          const vx = (b.x - a.x) / span, vy = (b.y - a.y) / span;
          // On the star circuit this shoulder becomes visible sooner on tight left bends.
          const lane = (course === 'star' && dir < 0 ? 1 : dir) * (roadHalf + 13);
          const x = p.x + vy * lane, y = p.y - vx * lane;
          if (road.some(q => Math.hypot(q.x - x, q.y - y) < roadHalf + 2) ||
              blockers.some(q => Math.hypot(q.x - x, q.y - y) < 18) ||
              signs.some(q => Math.hypot(q.x - x, q.y - y) < 19)) continue;
          signs.push({ x, y, vx, vy, d, dir, apex: peak.d, course });
          break;
        }
      }
    }
    return signs.length ? { arc, loop, signs } : null;
  }
  function nextApex(track, index) {
    // Show the next bend only; close S-bends must not point both ways at once.
    const d = track.arc[index];
    let best = Infinity, apex = null;
    for (const sign of track.signs) {
      const delta = (sign.apex - d + track.loop) % track.loop;
      if (delta < best) { best = delta; apex = sign.apex; }
    }
    return apex;
  }
  function isAhead(track, sign, index, cs, sn) {
    const d = track.arc[index];
    return Number.isFinite(d) && ((sign.d - d + track.loop) % track.loop) <= READ_AHEAD &&
      cs * sign.vx + sn * sign.vy > 0.3;
  }
  function draw(c, x, y, scale, sign) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    c.fillStyle = sign.course === 'star' ? '#7d92d6' : '#c1cdd1';
    c.fillRect(-0.78, -0.71, 0.16, 0.71);
    c.fillRect(0.62, -0.71, 0.16, 0.71);
    c.fillStyle = '#10162c'; c.fillRect(-1.29, -1.62, 2.58, 1.05);
    c.strokeStyle = sign.course === 'star' ? '#d0bcff' : '#ffe07e';
    c.lineWidth = 0.1; c.strokeRect(-1.24, -1.57, 2.48, 0.95);
    c.strokeStyle = sign.course === 'star' ? '#f0d9ff' : '#ffe07e';
    c.lineWidth = 0.16; c.lineJoin = 'round';
    for (const center of [-0.65, 0, 0.65]) {
      c.beginPath();
      c.moveTo(center - sign.dir * 0.16, -1.4);
      c.lineTo(center + sign.dir * 0.10, -1.1);
      c.lineTo(center - sign.dir * 0.16, -0.8);
      c.stroke();
    }
    c.restore();
  }
  return { build, nextApex, isAhead, draw };
});
