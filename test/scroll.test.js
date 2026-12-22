import assert from 'node:assert/strict';
import test from 'node:test';
import { mapGeometry, rowCounts, SITE_IDS } from '../src/games/bridge-builder/view/scroll.js';

test('every crossing but the storm has a place on the road, the middle rows are odd, and the counts add up', () => {
  assert.equal(SITE_IDS.length, 14); assert.ok(!SITE_IDS.includes('the-storm'));
  for (let rows = 3; rows <= 5; rows++) {
    const c = rowCounts(rows); assert.equal(c.length, rows); assert.equal(c.reduce((a, b) => a + b, 0), 14);
    for (let i = 1; i < rows - 1; i++) assert.equal(c[i] % 2, 1, `row ${i} of ${rows} is odd`);
  }
});
test('the map fits its paper on every screen: crossings in order along the road, river and road inside the paper, the river on the outside of each bend', () => {
  for (const [w, h, phone] of [[776, 560, false], [640, 760, false], [366, 560, true], [740, 700, false]]) {
    const g = mapGeometry(w, h, phone);
    assert.equal(g.sites.length, 14);
    g.sites.forEach((s, i) => { assert.equal(s.k, i); assert.ok(s.x > 0 && s.x < w && s.y > 0 && s.y < h, `site ${i} is on the paper`); });
    const pad = 6; for (const [x, y] of [...g.river, ...g.road]) assert.ok(x > -pad && x < w + pad && y > -pad && y < h + pad, `${w}x${h}: ${x | 0},${y | 0} is on the paper`);
    // along the road, crossings come in the order of the story
    const at = (s) => { let best = 0; let bd = 1e9; g.road.forEach(([x, y], i) => { const d = Math.hypot(x - s.x, y - s.y); if (d < bd) { bd = d; best = i; } }); return best; };
    const idx = g.sites.map(at); for (let i = 1; i < idx.length; i++) assert.ok(idx[i] > idx[i - 1]);
    // the river crosses the road at every crossing: it is on one side just before and the other just after
    for (const s of g.sites) { const row = g.rows[s.row]; const before = g.sign(row, s.x - s.dir * row.d * 0.3); const after = g.sign(row, s.x + s.dir * row.d * 0.3); assert.ok(before * after < 0, 'the river changes sides at a crossing'); }
  }
});
