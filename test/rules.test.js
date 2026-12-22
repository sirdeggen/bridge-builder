import assert from 'node:assert/strict';
import test from 'node:test';
import { tryLay, whyNot, between, snapPeg, GRAB, pileLeft, workshopPuzzle, hasMember, counts } from '../src/games/bridge-builder/rules.js';
import { hydrate, puzzleById } from '../src/games/bridge-builder/puzzles.js';

const P = (id) => hydrate(puzzleById(id));
const lay = (pz, placed, kind, a, b) => tryLay(pz, placed, kind, a, b);

test('a drag from L to R over the stone lays two planks in one go', () => {
  const pz = P('first-plank'); const r = lay(pz, [], 'plank', 'L', 'R');
  assert.ok(r.ok); assert.deepEqual(r.links.map((l) => `${l.a}-${l.b}`), ['L-S', 'S-R']);
});
test('a chain is refused whole when the pile is short', () => {
  const pz = P('first-plank'); const placed = [{ kind: 'plank', a: 'L', b: 'S' }, { kind: 'plank', a: 'S', b: 'R' }];
  assert.equal(lay(pz, placed.slice(0, 1), 'plank', 'L', 'R').ok, true);
  const short = { ...pz, pile: { ...pz.pile, plank: 1 } }; const r = lay(short, [], 'plank', 'L', 'R'); assert.equal(r.ok, false); assert.equal(r.why, 'pile');
  assert.equal(lay(pz, placed, 'plank', 'L', 'S').why, 'pair');
});
test('the rope chain of P14: F1 to F2 over T lays two ropes', () => {
  const pz = P('soft-ground'); const r = lay(pz, [], 'rope', 'F1', 'F2'); assert.ok(r.ok); assert.equal(r.links.length, 2);
});
test('reach, road pegs only for planks, grade and one piece per pair', () => {
  const pz = P('stones-in-the-stream');
  assert.equal(lay(P('short-and-sturdy'), [], 'beam', 'tA', 'R').why, 'reach'); assert.equal(lay(pz, [], 'plank', 'A', 'sA').why, 'pegs');
  assert.equal(whyNot(pz, 'beam', 'A', 'sA'), null);
  const steep = { ...pz, pegs: pz.pegs.map((p) => (p.id === 'B' ? { ...p, y: 1.5 } : p)) }; assert.equal(whyNot(steep, 'plank', 'A', 'B'), 'grade');
  const placed = [{ kind: 'beam', a: 'A', b: 'sA' }]; assert.equal(lay(pz, placed, 'beam', 'sA', 'A').why, 'pair');
});
test('a piece may not pass through a third peg within 0.12 ken', () => {
  const pz = P('first-plank'); assert.equal(between(pz, 'L', 'R').length, 1); assert.equal(whyNot(pz, 'plank', 'L', 'R'), 'line');
});
test('fixed pieces count as taken pairs and the pile counts what is placed', () => {
  const pz = P('the-square-that-leans'); assert.equal(lay(pz, [], 'beam', 'D1', 'T1').why, 'pair');
  const placed = [{ kind: 'beam', a: 'L', b: 'T1' }]; assert.equal(pileLeft(pz, placed).beam, 3); assert.equal(counts(placed).beam, 1); assert.ok(hasMember(placed, { kind: 'beam', a: 'T1', b: 'L' }));
});
test('the snap picks the nearest peg inside max(0.45 ken, 32 px)', () => {
  const pz = P('stones-in-the-stream'); const at = (p) => ({ x: p.x * 100, y: -p.y * 100 });
  assert.equal(snapPeg(pz, 112, 6, 100, at), 'A'); assert.equal(snapPeg(pz, 140, 0, 100, at), 'A'); assert.equal(snapPeg(pz, 150, 60, 100, at), null);
  assert.equal(snapPeg(pz, 100, 0, 30, at), 'A');
  assert.equal(snapPeg(pz, 104, 0, 100, at, (id) => id !== 'A'), null);
});
test('the first press must be close to a peg, so the middle of a 1 ken plank is free for a finger to poke', () => {
  const pz = P('stones-in-the-stream'); const at = (p) => ({ x: p.x * 100, y: -p.y * 100 });
  assert.equal(snapPeg(pz, 112, 6, 100, at, null, false), 'A'); assert.equal(snapPeg(pz, 126, 0, 100, at, null, false), 'A');
  assert.equal(snapPeg(pz, 135, 0, 100, at, null, false), null); assert.equal(snapPeg(pz, 150, 0, 100, at, null, false), null);
  assert.equal(snapPeg(pz, 135, 0, 100, at, null, true), 'A'); // the second peg of a drag or a tap-tap is caught from further away
  assert.ok(GRAB.near < GRAB.far);
});
test('the Workshop lattice has rock columns, a bed row and a road row', () => {
  const w = workshopPuzzle({ width: 5, creek: 'shallow' }); const peg = (id) => w.pegs.find((p) => p.id === id);
  assert.equal(peg('0,3').fix, 'pin'); assert.equal(peg('5,-1').fix, 'pin'); assert.equal(peg('2,-2').fix, 'pin'); assert.equal(peg('2,1').fix, undefined);
  assert.ok(peg('2,0').deck && !peg('2,1').deck); assert.equal(w.start, '0,0'); assert.equal(w.end, '5,0');
  const g = workshopPuzzle({ width: 5, creek: 'gorge' }); assert.equal(g.pegs.find((p) => p.id === '2,-2').fix, undefined); assert.equal(workshopPuzzle({ width: 99 }).banks[1], 8);
});
