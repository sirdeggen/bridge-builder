// The three-rung hint ladder and the quiet helper (docs/DESIGN.md 3.6, 3.7). Pure; the view does the drawing.
import { pairKey, sameMember, hasMember } from './rules.js';

/** Stored solutions as lists of {kind,a,b}; fixed pieces never appear in them as pieces to place. */
export function pickSolution(solutions, placed) {
  let best = null; let bestN = -1;
  solutions.forEach((sol, i) => {
    const n = sol.filter((m) => hasMember(placed, m)).length;
    if (n > bestN) { bestN = n; best = i; }
  });
  return best;
}

/**
 * What a hint should point at. Returns { sol, piece } where piece is the first stored piece not on the board, or
 * { lift } when the pile of the needed kind is empty and she must take one back, or null when the board holds the whole solution.
 * `stress(member)` (optional) returns the use of a piece so the least stressed non-solution piece is the one to lift.
 */
export function nextHint(pz, placed, stress = null) {
  const sols = pz.solutions || []; if (!sols.length) return null;
  const si = pickSolution(sols, placed); const sol = sols[si];
  const piece = sol.find((m) => !hasMember(placed, m)); if (!piece) return null;
  const have = placed.filter((m) => m.kind === piece.kind).length;
  if (have >= (pz.pile[piece.kind] || 0)) {
    const extra = placed.filter((m) => m.kind === piece.kind && !sol.some((s) => sameMember(s, m)));
    if (!extra.length) return null;
    const least = extra.slice().sort((u, v) => (stress ? stress(u) - stress(v) : 0))[0];
    return { sol: si, piece, lift: least };
  }
  return { sol: si, piece };
}

/** Rung state belongs to the current structure: any change resets it to 0. */
export function createLadder() {
  let rung = 0; let key = '';
  const keyOf = (placed) => placed.map((m) => `${m.kind}${pairKey(m.a, m.b)}`).sort().join(',');
  return {
    get rung() { return rung; },
    sync(placed) { const k = keyOf(placed); if (k !== key) { key = k; rung = 0; } },
    /** Move to the next rung (1 look, 2 ghost, 3 show me) and return it. After 3 it stays at 3 until the board changes. */
    press(placed) { this.sync(placed); rung = Math.min(3, rung + 1); return rung; },
    /** Put a saved rung back after the board was rebuilt (a turned screen); the structure must be synced first. */
    restore(r) { rung = Math.max(0, Math.min(3, r | 0)); },
    reset() { rung = 0; key = ''; },
  };
}

/** The idle helper: wiggle after `first` ms of quiet, a second time after `second` more, never more than twice. */
export function createIdle({ onWiggle, first = 25000, second = 60000, set = setTimeout, clear = clearTimeout }) {
  let timer = null; let count = 0; let paused = false;
  const arm = () => {
    clear(timer); timer = null;
    if (paused || count >= 2) return;
    timer = set(() => { timer = null; count++; onWiggle(count); arm2(); }, count === 0 ? first : second);
  };
  const arm2 = () => { if (count < 2 && !paused) { clear(timer); timer = set(() => { timer = null; count++; onWiggle(count); }, second); } };
  return {
    /** Any input restarts the quiet clock; the count of wiggles for this puzzle is kept. */
    poke() { arm(); },
    pause() { paused = true; clear(timer); timer = null; },
    resume() { paused = false; arm(); },
    stop() { clear(timer); timer = null; paused = true; },
    get count() { return count; },
  };
}
