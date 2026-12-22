// Exhaustive check over a restricted candidate list: every subset of size k (beams/ropes), planks fixed to a given road.
import { cross, inPile, legal } from './truss.mjs';
import { keyOf } from './search.mjs';
export function exhaust(puzzle, road, cands, k, { step = 0.5, limit = 1e7 } = {}) {
  const out = []; let n = 0; const idx = [];
  const rec = (start) => {
    if (idx.length === k) { n++; const ms = [...road, ...idx.map((i) => cands[i])]; if (!inPile(puzzle, ms)) return; if (cross(puzzle, ms, {}, step).ok) out.push(ms); return; }
    for (let i = start; i < cands.length && n < limit; i++) { idx.push(i); rec(i + 1); idx.pop(); }
  };
  rec(0); return { out, n };
}
