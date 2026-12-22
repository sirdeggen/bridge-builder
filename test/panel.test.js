import assert from 'node:assert/strict';
import test from 'node:test';
import { SITES } from '../src/games/bridge-builder/art/panel.js';
import { PUZZLES } from '../src/games/bridge-builder/puzzles.js';
import { ICON_NAMES } from '../src/games/bridge-builder/art/icons.js';

test('every puzzle but the storm has a place on its chapter panel, and the bridges of a panel do not overlap', () => {
  const placed = Object.values(SITES).flatMap((c) => Object.keys(c));
  for (const q of PUZZLES) if (!q.mend) assert.ok(placed.includes(q.id), q.id);
  assert.equal(placed.length, PUZZLES.length - 1);
  for (const [ch, sites] of Object.entries(SITES)) {
    const spans = Object.entries(sites).map(([id, [cx, , w]]) => ({ id, a: cx - w / 2, b: cx + w / 2 })).sort((u, v) => u.a - v.a);
    spans.forEach((s, i) => { assert.ok(s.a >= 0 && s.b <= 1, `${ch} ${s.id}`); if (i) assert.ok(s.a >= spans[i - 1].b - 1e-9, `${ch} ${s.id} overlaps ${spans[i - 1].id}`); });
    for (const id of Object.keys(sites)) assert.equal(PUZZLES.find((q) => q.id === id).chapter, Number(ch));
  }
});
test('every icon a seal asks for is drawn', () => {
  for (const n of ['torii', 'paw', 'undo', 'lantern', 'scroll', 'arch', 'next', 'brush', 'hand', 'speaker', 'mute', 'note', 'wave', 'lantern2', 'ox', 'flute', 'stay', 'skip', 'plank', 'beam', 'rope', 'rib', 'plus', 'minus']) assert.ok(ICON_NAMES.includes(n), n);
});
