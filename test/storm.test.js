import assert from 'node:assert/strict';
import test from 'node:test';
import { puzzleById, hydrate, makeStorm, puzzleFor, toM } from '../src/games/bridge-builder/puzzles.js';
import { storm } from '../src/games/bridge-builder/storm.js';
import { cross } from '../src/games/bridge-builder/truss.js';

const base = hydrate(puzzleById('a-truss-for-the-cart'));
test('the storm damages every stored truss and restoring the removed pieces passes', () => {
  for (const sol of base.solutions) {
    const st = storm(base, sol); const pz = { ...base, fixed: st.fixed, pile: st.pile };
    assert.equal(cross(pz, [], {}, 0.25).ok, false); assert.equal(cross(pz, [], {}, 0.25).reason, 'gap');
    assert.ok(cross(pz, st.solution, {}, 0.25).ok);
    const n = { plank: 0, beam: 0, rope: 0, rib: 0 }; st.solution.forEach((m) => n[m.kind]++);
    assert.deepEqual(st.pile, n); assert.equal(st.solution.length, 4);
  }
});
test('without a saved bridge the canned damage of solution 1 is used', () => {
  const snap = makeStorm(null); const names = toM(snap.solution).map((m) => `${m.kind}:${m.a}-${m.b}`).sort();
  assert.deepEqual(names, ['beam:D2-T1', 'beam:D2-T3', 'plank:D1-D2', 'plank:D2-D3']);
  assert.deepEqual(snap.pile, { plank: 2, beam: 2, rope: 0, rib: 0 });
  const pz = puzzleFor('the-storm', null, {}); assert.ok(cross(pz, pz.solutions[0], {}, 0.25).ok);
});
