import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LOOP_Q, PLUCK_FEEDBACK } from '../src/games/bridge-builder/sound.js';

// The largest gain of a Web Audio lowpass whose Q is in decibels.
const peak = (dB) => { const q = 10 ** (dB / 20); return q <= Math.SQRT1_2 ? 1 : q / Math.sqrt(1 - 1 / (4 * q * q)); };

test('the default filter would make the loop grow, so the check itself works', () => { assert.ok(peak(1) * 0.94 > 1); });
test('a sound loop always fades: feedback times the filter peak stays under 1', () => { assert.ok(peak(LOOP_Q) * PLUCK_FEEDBACK < 0.97); });
test('the filter in the loop really uses the safe Q', () => {
  const src = readFileSync(new URL('../src/games/bridge-builder/sound.js', import.meta.url), 'utf8'); assert.match(src, /(lp|damp)\.Q\.value = LOOP_Q/);
});
