import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { PUZZLES, META, hydrate, ORDER } from '../src/games/bridge-builder/puzzles.js';
import { cross, inPile } from '../src/games/bridge-builder/truss.js';
import { whyNot, pairKey } from '../src/games/bridge-builder/rules.js';
import { CAST } from '../src/cast.js';

test('the reference verifier prints all puzzles verified', () => {
  const r = spawnSync(process.execPath, ['docs/proto/verify.mjs'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout.slice(-400)); assert.match(r.stdout, /all puzzles verified/);
});

test('the shipped data validates', () => {
  const ids = new Set(); let last = 0;
  for (const raw of PUZZLES) {
    assert.ok(!ids.has(raw.id)); ids.add(raw.id);
    const pz = hydrate(raw); const pegIds = new Set(pz.pegs.map((p) => p.id));
    assert.equal(pegIds.size, pz.pegs.length, `${raw.id} peg ids`);
    assert.ok(pegIds.has(pz.start) && pegIds.has(pz.end)); assert.ok(pz.train);
    assert.ok(raw.difficulty >= last, `difficulty ${raw.id}`); last = raw.difficulty;
    assert.ok(META[raw.id] && (CAST[META[raw.id].who]), `who ${raw.id}`);
  }
  assert.equal(PUZZLES.at(-1).difficulty, 10); assert.ok(PUZZLES.length >= 12);
  assert.deepEqual([...new Set(PUZZLES.map((q) => q.chapter))], [1, 2, 3, 4, 5, 6]);
});

test('stored solutions pass inside the bands; traps fail by 125 percent', () => {
  for (const raw of PUZZLES.filter((q) => !q.mend)) {
    const pz = hydrate(raw); const lim = pz.sagLimit || 0.12;
    for (const sol of pz.solutions) {
      const r = cross(pz, sol, {}, 0.25);
      assert.ok(r.ok && r.sag <= 0.9 * lim && r.worstUse <= 0.9, `${raw.id} solution`);
      assert.ok(inPile(pz, sol)); assert.equal(new Set(sol.map((m) => pairKey(m.a, m.b))).size, sol.length);
      for (const m of sol) assert.equal(whyNot(pz, m.kind, m.a, m.b), null, `${raw.id} legal ${m.a}-${m.b}`);
    }
    for (const t of pz.traps) { assert.ok(inPile(pz, t.members)); const r = cross(pz, t.members, {}, 0.25); assert.ok(!r.ok && (r.reason === 'gap' || r.sag >= 1.25 * lim || r.worstUse >= 1.25), `${raw.id} trap ${t.name}`); }
  }
});
