// A finished (or damaged) bridge drawn still, from members, with the same piece art as the board.
import { makePiece, makePeg, svgEl } from './pieces.js';
import { pairKey } from '../rules.js';

const Z = { rope: 0, beam: 1, rib: 2, plank: 3 };
/** Draw pz.fixed and `members` into svg group `parent`. map(x, y) turns ken into px. Returns { pieces, remove }. */
export function paintBridge(parent, pz, members, map, K, { lacquer = false, pegs = false, bandage = null, fixedWeathered = true, thin = 1 } = {}) {
  const g = svgEl('g', {}, parent); const peg = new Map(pz.pegs.map((p) => [p.id, p]));
  const list = [...(pz.fixed || []).map((m) => ({ ...m, fixed: true })), ...members].sort((a, b) => Z[a.kind] - Z[b.kind]);
  const out = []; const items = [];
  for (const m of list) {
    const a = peg.get(m.a); const b = peg.get(m.b); if (!a || !b) continue;
    const v = makePiece(m.kind, `${m.kind}${pairKey(m.a, m.b)}`, g);
    v.set({ a: map(a.x, a.y), b: map(b.x, b.y), mid: null, use: 0, mode: 'calm' }, { K, lacquer: lacquer && !m.fixed || (lacquer && !fixedWeathered), fixed: !!m.fixed && fixedWeathered && !lacquer, noChevrons: true, thin });
    out.push(v); items.push({ key: `${m.kind}:${pairKey(m.a, m.b)}`, view: v, m });
    if (bandage && bandage.has(`${m.kind}:${pairKey(m.a, m.b)}`)) { const p = map((a.x + b.x) / 2, (a.y + b.y) / 2); const q = Math.max(0.4, Math.min(1, K / 106)); svgEl('path', { d: `M${p.x - 7 * q} ${p.y - 9 * q}l${14 * q} ${18 * q}M${p.x + 7 * q} ${p.y - 9 * q}l${-14 * q} ${18 * q}`, stroke: '#F4EEDC', 'stroke-width': 5 * q, 'stroke-linecap': 'round' }, g); }
  }
  if (pegs) for (const p of pz.pegs) { const v = makePeg(p, g); const q = map(p.x, p.y); v.place(q.x, q.y, Math.max(0.6, K / 106)); }
  return { g, pieces: out, items, remove: () => g.remove() };
}
