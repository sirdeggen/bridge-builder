import assert from 'node:assert/strict';
import test from 'node:test';
import { reasonFor, tint, bow, exaggeration, shown, poseOf, buildModel, roadOf, loadsAt } from '../src/games/bridge-builder/verdict.js';
import { hydrate, puzzleById } from '../src/games/bridge-builder/puzzles.js';
import { cross, solve, pieceUse } from '../src/games/bridge-builder/truss.js';

const snap = (over) => ({ pieces: [], slid: 0, sway: 0, slackNear: false, ...over });
test('the reason priority of 3.4.1', () => {
  assert.equal(reasonFor({}, { reason: 'gap' }, null), 'gap'); assert.equal(reasonFor({}, { reason: 'steep' }, null), 'steep');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ slid: 0.7, sway: 2 })), 'slide');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ sway: 1, pieces: [{ use: 0.2, mode: 'squeeze', kind: 'beam' }] })), 'sway');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ sway: 1, pieces: [{ use: 0.2, mode: 'squeeze', kind: 'plank' }] })), 'sag', 'planks alone cannot lean');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ pieces: [{ use: 1.3, mode: 'squeeze', kind: 'beam' }] })), 'squeeze');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ pieces: [{ use: 1.3, mode: 'pull', kind: 'rope' }] })), 'pull');
  assert.equal(reasonFor({}, { reason: 'strain' }, snap({ pieces: [{ use: 1.3, mode: 'pull', kind: 'rope' }], slackNear: true })), 'slack');
  assert.equal(reasonFor({}, { reason: 'sag' }, snap({ pieces: [{ use: 0.5, mode: 'squeeze', kind: 'plank' }] })), 'sag');
});
test('tint and bow are monotone in use', () => {
  const lum = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
  let last = Infinity; for (let u = 0.15; u <= 1.01; u += 0.1) { const l = lum(tint(u, 'squeeze')); assert.ok(l <= last + 1); last = l; }
  assert.equal(tint(0.1, 'squeeze'), '#E0BE86'); assert.equal(tint(1, 'squeeze'), '#d9432a'); assert.equal(tint(1, 'pull'), '#1b4f8c');
  let b = -1; for (let u = 0; u <= 1.6; u += 0.2) { const v = bow(2, u, 'squeeze'); assert.ok(v >= b); b = v; } assert.equal(bow(2, 1, 'pull'), 0); assert.ok(Math.abs(bow(3, 1, 'squeeze') - 0.54) < 1e-9);
});
test('the exaggeration makes a bridge at its limit dip about 0.3 ken and clamps at 1.4', () => {
  assert.ok(Math.abs(shown(0.12, exaggeration(0.12)) - 0.3) < 0.01); assert.equal(exaggeration(0.5), 1); assert.ok(shown(100, 1) <= 1.4); assert.ok(shown(-100, 1) >= -1.4);
});
test('a stressed squeezed post is reported squeezed, with a pose for every piece', () => {
  const pz = hydrate(puzzleById('short-and-sturdy')); const r = cross(pz, pz.traps[0].members, { keep: true }, 0.25);
  const road = roadOf(pz, r.model, [...pz.traps[0].members]); assert.ok(road && road.total === 3); assert.ok(loadsAt(road, pz.train, 1.5).length >= 2);
  const st = r.stations.find((s) => Math.abs(s.s - r.worstS) < 1e-9); const pose = poseOf(pz, r.model, st.u, st.uses, exaggeration(pz.sagLimit));
  assert.equal(pose.pieces.length, pz.traps[0].members.length); assert.ok(pose.pieces.some((p) => p.use > 1 && p.mode === 'squeeze'));
  assert.equal(reasonFor(pz, r, pose), 'squeeze');
});
