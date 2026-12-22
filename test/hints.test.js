import assert from 'node:assert/strict';
import test from 'node:test';
import { nextHint, createLadder, createIdle, pickSolution } from '../src/games/bridge-builder/hints.js';
import { tryLay, hasMember } from '../src/games/bridge-builder/rules.js';
import { PUZZLES, hydrate, puzzleFor } from '../src/games/bridge-builder/puzzles.js';
import { cross } from '../src/games/bridge-builder/truss.js';

test('for every puzzle, hint after hint places the stored solution in order and the bridge passes', () => {
  for (const raw of PUZZLES) {
    const pz = raw.mend ? puzzleFor(raw.id, null, {}) : hydrate(raw); const placed = []; let guard = 0;
    for (;;) { const nh = nextHint(pz, placed); if (!nh) break; assert.ok(!nh.lift, `${raw.id} lift`); const r = tryLay(pz, placed, nh.piece.kind, nh.piece.a, nh.piece.b); assert.ok(r.ok, `${raw.id} ${nh.piece.a}-${nh.piece.b} ${r.why}`); placed.push(...r.links); assert.ok(++guard < 40); }
    assert.ok(cross(pz, placed, {}, 0.25).ok, `${raw.id} passes`);
  }
});
test('a hint never removes what she placed and prefers the solution she is nearest to', () => {
  const pz = hydrate(PUZZLES.find((p) => p.id === 'a-truss-for-the-cart')); const sol2 = pz.solutions[1];
  const placed = [...sol2.slice(0, 6)]; assert.equal(pickSolution(pz.solutions, placed), 1);
  const nh = nextHint(pz, placed); assert.ok(!hasMember(placed, nh.piece)); assert.ok(hasMember(sol2, nh.piece));
});
test('with the pile of the needed kind empty she is asked to lift a piece that is not in the solution', () => {
  const pz = hydrate(PUZZLES.find((p) => p.id === 'stones-in-the-stream')); const placed = [...pz.solutions[0].slice(0, 3), { kind: 'beam', a: 'A', b: 'sB' }, { kind: 'beam', a: 'B', b: 'sA' }];
  const nh = nextHint({ ...pz, solutions: [pz.solutions[0]] }, placed); assert.ok(nh.lift); assert.ok(!hasMember(pz.solutions[0], nh.lift));
});
test('the ladder resets when the board changes', () => {
  const l = createLadder(); const a = [{ kind: 'plank', a: 'L', b: 'S' }]; assert.equal(l.press(a), 1); assert.equal(l.press(a), 2); assert.equal(l.press(a), 3); assert.equal(l.press(a), 3);
  assert.equal(l.press([...a, { kind: 'plank', a: 'S', b: 'R' }]), 1);
});
test('the idle helper wiggles after 25 s, then after 60 s more, and never a third time', () => {
  const timers = []; let now = 0; const set = (fn, ms) => { const t = { fn, at: now + ms }; timers.push(t); return t; }; const clear = (t) => { if (t) t.dead = true; };
  const advance = (ms) => { now += ms; for (const t of timers.slice()) if (!t.dead && t.at <= now) { t.dead = true; t.fn(); } };
  const log = []; const idle = createIdle({ onWiggle: (n) => log.push(n), set, clear }); idle.poke();
  advance(24000); assert.deepEqual(log, []); advance(1500); assert.deepEqual(log, [1]);
  advance(59000); assert.deepEqual(log, [1]); advance(2000); assert.deepEqual(log, [1, 2]); advance(500000); assert.deepEqual(log, [1, 2]);
  const l2 = []; const i2 = createIdle({ onWiggle: (n) => l2.push(n), set, clear }); i2.poke(); advance(20000); i2.poke(); advance(20000); assert.deepEqual(l2, []); i2.pause(); advance(100000); assert.deepEqual(l2, []);
});
