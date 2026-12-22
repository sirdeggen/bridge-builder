import assert from 'node:assert/strict';
import test from 'node:test';
import { boardLayout, MIN_K } from '../src/games/bridge-builder/layout.js';
import { PUZZLES, hydrate } from '../src/games/bridge-builder/puzzles.js';

const VIEWS = [[1024, 768], [768, 1024], [1366, 1024], [744, 1133], [1133, 744], [820, 1180], [1194, 834], [834, 1194], [1180, 820], [1024, 1366], [390, 844]];
test('for every view the board fits or pans, at least 64 px per ken, and everything stays on screen', () => {
  for (const [W, H] of VIEWS) for (const raw of PUZZLES) {
    const pz = hydrate(raw); const l = boardLayout(pz, W, H, { top: 20, right: 0, bottom: 20, left: 0 });
    assert.ok(l.K >= MIN_K - 1e-9, `${W}x${H} ${raw.id} K ${l.K}`);
    const xs = pz.pegs.map((p) => l.ox + p.x * l.K); const ys = pz.pegs.map((p) => l.oy - p.y * l.K);
    if (!l.pan) { assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= W, `${W}x${H} ${raw.id} x`); } else assert.ok(l.stageW > W);
    assert.ok(Math.min(...ys) >= l.barH - 1 && Math.max(...ys) <= l.tray.y + 1, `${W}x${H} ${raw.id} y ${Math.min(...ys)} ${Math.max(...ys)} tray ${l.tray.y}`);
  }
});
test('the 8 ken puzzles never need pan mode on an iPad, and the phone pans', () => {
  for (const [W, H] of VIEWS.slice(0, 10)) for (const id of ['the-vine-road', 'the-lantern-supper']) assert.equal(boardLayout(hydrate(PUZZLES.find((p) => p.id === id)), W, H).pan, false, `${W}x${H}`);
  assert.equal(boardLayout(hydrate(PUZZLES.find((p) => p.id === 'the-lantern-supper')), 390, 844).pan, true);
});
