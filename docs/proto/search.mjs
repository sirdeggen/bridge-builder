// Finds solutions to a puzzle by search, so a designer can see how many ways there are in.
// Randomised greedy: lay a road, then keep adding the member that most reduces the worst strain/sag. Then prune to a minimal set.
import { candidates, cross, inPile, deckPath, SAG_LIMIT } from './truss.mjs';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const keyOf = (ms) => ms.map((m) => `${m.kind[0]}${[m.a, m.b].sort().join('-')}`).sort().join(' ');
const score = (res, puzzle) => (res.reason === 'gap' || res.reason === 'steep') ? 99 : Math.max(res.worstUse, res.sag / (puzzle.sagLimit || SAG_LIMIT));

export function search(puzzle, { tries = 200, seed = 1, step = 0.5, top = 4, extra = 0 } = {}) {
  const r = rng(seed); const cands = candidates(puzzle);
  const planks = cands.filter((c) => c.kind === 'plank'); const others = cands.filter((c) => c.kind !== 'plank');
  const found = new Map(); let evals = 0; const fixed = puzzle.fixed || [];
  const ev = (ms) => { evals++; return cross(puzzle, ms, {}, step); };
  for (let t = 0; t < tries; t++) {
    // 1. a random road
    let road = []; let cur = puzzle.start; let guard = 0; const seen = new Set([cur]);
    if (!deckPath(puzzle, fixed)) {
      while (cur !== puzzle.end && guard++ < 16) {
        const opts = planks.filter((p) => (p.a === cur && !seen.has(p.b)) || (p.b === cur && !seen.has(p.a)));
        if (!opts.length) break; const p = opts[Math.floor(r() * opts.length)];
        road.push(p); const nxt = p.a === cur ? p.b : p.a; seen.add(nxt); cur = nxt;
        if (deckPath(puzzle, [...fixed, ...road])) break;
      }
    }
    if (!deckPath(puzzle, [...fixed, ...road]) || !inPile(puzzle, road)) continue;
    let ms = road; let res = ev(ms);
    // 2. greedy additions
    for (let k = 0; k < 14 && !res.ok; k++) {
      const used = new Set(ms.map((m) => `${m.kind}${m.a}${m.b}`)); const scored = [];
      for (const c of others) {
        if (used.has(`${c.kind}${c.a}${c.b}`)) continue;
        const next = [...ms, c]; if (!inPile(puzzle, next)) continue;
        scored.push({ c, s: score(ev(next), puzzle) + r() * 0.05 });
      }
      if (!scored.length) break; scored.sort((a, b) => a.s - b.s);
      const pick = scored[Math.floor(r() * Math.min(top, scored.length))].c; ms = [...ms, pick]; res = ev(ms);
    }
    if (!res.ok) continue;
    // 3. prune to a minimal set (try dropping beams/ropes/planks in random order)
    let cur2 = ms; const order = cur2.map((_, i) => i).sort(() => r() - 0.5);
    for (const i of order) { const m = ms[i]; const tryMs = cur2.filter((x) => x !== m); if (tryMs.length === cur2.length) continue; if (cross(puzzle, tryMs, {}, step).ok) cur2 = tryMs; }
    const k = keyOf(cur2); if (!found.has(k)) found.set(k, cur2);
  }
  return { found: [...found.values()], evals };
}
