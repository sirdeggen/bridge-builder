import assert from 'node:assert/strict';
import test from 'node:test';
import { cross, solve, assemble, inPile, MATERIAL } from '../src/games/bridge-builder/truss.js';
import { PUZZLES, hydrate, puzzleById, TRAINS } from '../src/games/bridge-builder/puzzles.js';

const peg = (id, x, y, fix = null, deck = false) => ({ id, x, y, ...(fix ? { fix } : {}), ...(deck ? { deck: true } : {}) });
const mk = (pegs, train, extra = {}) => ({ pegs, start: pegs[0].id, end: pegs[pegs.length - 1].id, train, pile: {}, ...extra });
const m = (kind, a, b) => ({ kind, a, b });

test('a plank over a span of 1 passes, over a span of 2 fails', () => {
  const one = mk([peg('L', 0, 0, 'pin', 1), peg('R', 1, 0, 'pin', 1)], TRAINS.light);
  const r1 = cross(one, [m('plank', 'L', 'R')], {}, 0.25);
  assert.ok(r1.ok); assert.ok(Math.abs(r1.worstUse - 0.45) < 0.12, `use ${r1.worstUse}`);
  const two = mk([peg('L', 0, 0, 'pin', 1), peg('R', 2, 0, 'pin', 1)], TRAINS.light);
  assert.equal(cross(two, [m('plank', 'L', 'R')], {}, 0.25).ok, false);
});

test('a post under a joint holds it', () => {
  const pz = hydrate(puzzleById('stones-in-the-stream'));
  const sag = (ms) => cross(pz, ms, {}, 0.25).sag;
  const road = pz.solutions[0].slice(0, 3);
  assert.ok(sag([...road, m('beam', 'A', 'sA'), m('beam', 'B', 'sB')]) < sag(road));
});

test('a square of beams folds and a triangle does not', () => {
  const pz = hydrate(puzzleById('the-square-that-leans'));
  const road = pz.solutions[0].slice(0, 4);
  assert.ok(cross(pz, road, {}, 0.25).sag > 1);
  assert.ok(cross(pz, pz.solutions[0], {}, 0.25).ok);
});

test('a rope that is pushed goes slack', () => {
  const pz = mk([peg('P', 0, 0, 'pin'), peg('Q', 1, 0, null, 1)], TRAINS.light);
  const model = assemble(pz, [m('rope', 'P', 'Q')]);
  const res = solve(model, [{ node: 1, fy: -0 }]);
  const down = solve(assemble({ pegs: [peg('P', 0, 1, 'pin'), peg('Q', 0, 0)] }, [m('rope', 'P', 'Q')]), [{ node: 1, fy: -1 }]);
  assert.ok(down.N[0] > 0, 'hanging rope is pulled');
  const up = solve(assemble({ pegs: [peg('P', 0, -1, 'pin'), peg('Q', 0, 0)] }, [m('rope', 'P', 'Q')]), [{ node: 1, fy: -1 }]);
  assert.equal(up.active[0], false); assert.ok(res.N.length === 1);
});

test('a 3 ken beam buckles where a 1 ken beam carries the same load', () => {
  const pz = hydrate(puzzleById('short-and-sturdy'));
  assert.ok(cross(pz, pz.solutions[0], {}, 0.25).ok);
  assert.ok(cross(pz, pz.traps[0].members, {}, 0.25).worstUse > 1.25);
  assert.ok(MATERIAL.beam.C === 8);
});

test('a bow arch carries a cart; soft feet fail; the tie fixes it', () => {
  assert.ok(cross(hydrate(puzzleById('the-rainbow')), hydrate(puzzleById('the-rainbow')).solutions[0], {}, 0.25).ok);
  const soft = hydrate(puzzleById('soft-ground'));
  assert.equal(cross(soft, soft.traps[0].members, {}, 0.25).ok, false);
  assert.ok(cross(soft, soft.solutions[0], {}, 0.25).ok);
});

test('results are identical across runs, and never NaN on random subsets', () => {
  const pz = hydrate(puzzleById('a-truss-for-the-cart'));
  const a = JSON.stringify(cross(pz, pz.solutions[0], {}, 0.25).worstUse); const b = JSON.stringify(cross(pz, pz.solutions[0], {}, 0.25).worstUse);
  assert.equal(a, b); assert.equal(a, JSON.stringify(cross(pz, pz.solutions[0], {}, 0.25).worstUse));
  let seed = 5; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const raw of PUZZLES) {
    const q = hydrate(raw); const empty = cross(q, [], {}, 0.5); assert.ok(!Number.isNaN(empty.sag ?? 0));
  }
  const q = hydrate(puzzleById('the-lantern-supper')); const pool = [...q.solutions[0], ...q.solutions[1]];
  for (let i = 0; i < 40; i++) { const sub = pool.filter(() => rnd() < 0.5); const r = cross(q, sub, {}, 1); assert.ok(r.reason === 'gap' || (Number.isFinite(r.sag) && Number.isFinite(r.worstUse)), `fuzz ${i}`); }
  assert.ok(inPile(q, q.solutions[0]));
});
