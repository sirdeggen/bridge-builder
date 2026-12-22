// What may be laid, and the chain a drag lays. Pure functions (docs/DESIGN.md 3.2, 3.3, 5.3).
import { REACH, dist } from './truss.js';
const GRADE = 0.5; // steepest plank slope (a puzzle may override with puzzle.grade)
import { KINDS, TRAINS } from './puzzles.js';

export const KIND_CODE = { plank: 'p', beam: 'b', rope: 'r', rib: 'i' };
export const CODE_KIND = { p: 'plank', b: 'beam', r: 'rope', i: 'rib' };
export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const LINE_GAP = 0.12;

const cache = new WeakMap();
export function pegIndex(pz) {
  let m = cache.get(pz);
  if (!m) { m = new Map(pz.pegs.map((p) => [p.id, p])); cache.set(pz, m); }
  return m;
}

export function reachOf(pz, kind) { return (pz.reach && pz.reach[kind]) || REACH[kind]; }

/** Why a single piece cannot join a and b, ignoring the pile and other pieces; null when it can. */
export function whyNot(pz, kind, aId, bId) {
  const peg = pegIndex(pz); const a = peg.get(aId); const b = peg.get(bId);
  if (!a || !b || aId === bId) return 'same';
  if (kind === 'plank' && !(a.deck && b.deck)) return 'pegs';
  if (dist(a, b) > reachOf(pz, kind) + 1e-9) return 'reach';
  if (kind === 'plank' && Math.abs(b.y - a.y) > (pz.grade ?? GRADE) * Math.abs(b.x - a.x) + 1e-9) return 'grade';
  if (between(pz, aId, bId).length) return 'line';
  return null;
}

/** Pegs lying on the straight line between a and b (within 0.12 ken), nearest a first. */
export function between(pz, aId, bId) {
  const peg = pegIndex(pz); const a = peg.get(aId); const b = peg.get(bId); const d2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const out = [];
  for (const p of pz.pegs) {
    if (p.id === aId || p.id === bId) continue;
    const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / d2;
    if (t <= 0.02 || t >= 0.98) continue;
    if (Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y) < LINE_GAP) out.push({ id: p.id, t });
  }
  return out.sort((u, v) => u.t - v.t);
}

export const counts = (members) => { const c = { plank: 0, beam: 0, rope: 0, rib: 0 }; for (const m of members) c[m.kind]++; return c; };
export const pileLeft = (pz, members) => { const c = counts(members); const out = {}; for (const k of KINDS) out[k] = Math.max(0, (pz.pile[k] || 0) - c[k]); return out; };

/**
 * Try to lay a piece of `kind` from a to b. A drag through other pegs lays one piece between each neighbouring pair.
 * Returns { ok: true, links } or { ok: false, why } where why is reach, pegs, grade, pair, pile or same.
 */
export function tryLay(pz, placed, kind, aId, bId) {
  if (aId === bId) return { ok: false, why: 'same' };
  const peg = pegIndex(pz); if (!peg.get(aId) || !peg.get(bId)) return { ok: false, why: 'same' };
  const ids = [aId, ...between(pz, aId, bId).map((u) => u.id), bId];
  const taken = new Map(); for (const m of [...pz.fixed, ...placed]) taken.set(pairKey(m.a, m.b), m.kind);
  const links = [];
  for (let i = 0; i + 1 < ids.length; i++) {
    const why = whyNot(pz, kind, ids[i], ids[i + 1]);
    if (why) return { ok: false, why: why === 'line' ? 'reach' : why };
    const have = taken.get(pairKey(ids[i], ids[i + 1]));
    if (have && have !== kind) return { ok: false, why: 'pair' };
    if (!have) links.push({ kind, a: ids[i], b: ids[i + 1] });
  }
  if (!links.length) return { ok: false, why: 'pair' };
  if (counts(placed)[kind] + links.length > (pz.pile[kind] || 0)) return { ok: false, why: 'pile' };
  return { ok: true, links };
}

/** Pegs a piece of `kind` may reach from `aId` (for the snap highlight while dragging). */
export function legalTargets(pz, placed, kind, aId) {
  return pz.pegs.filter((p) => p.id !== aId && tryLay(pz, placed, kind, aId, p.id).ok).map((p) => p.id);
}

export function sameMember(m, n) { return m.kind === n.kind && pairKey(m.a, m.b) === pairKey(n.a, n.b); }
export const hasMember = (list, m) => list.some((n) => sameMember(n, m));

/**
 * The peg nearest (px, py), given pixels per ken. `at(p)` maps a peg to screen pixels. A press that starts a piece
 * (`wide` false) must be close to the peg, so the middle of a plank is free for a finger to poke; once a first peg is chosen
 * or a piece is being dragged (`wide` true) the second peg is caught from further away.
 */
export const GRAB = { near: 0.28, far: 0.45, nearMin: 30, farMin: 32 };
export function snapPeg(pz, px, py, K, at, accept = null, wide = true) {
  const radius = wide ? Math.max(GRAB.far * K, GRAB.farMin) : Math.max(GRAB.near * K, GRAB.nearMin); let best = null; let bd = radius;
  for (const p of pz.pegs) {
    if (accept && !accept(p.id)) continue;
    const s = at(p); const d = Math.hypot(s.x - px, s.y - py);
    if (d <= bd) { bd = d; best = p.id; }
  }
  return best;
}

// ---- the Workshop board (5.3) ----
export const CAT = [{ dx: 0, w: 0.4 }];
export const WHO_TRAIN = { audrey: 'light', mia: 'light', luke: 'light', mommy: 'basket', daddy: 'ox', lanterns: 'lanterns', cat: 'cat' };
export const WHO_LIST = ['audrey', 'mia', 'luke', 'mommy', 'daddy', 'lanterns', 'cat'];
export const trainOf = (who) => (who === 'cat' ? CAT : TRAINS[WHO_TRAIN[who] || 'light']);

export function workshopPuzzle({ width = 6, creek = 'shallow', who = 'audrey' } = {}) {
  const W = Math.min(8, Math.max(4, Math.round(width)));
  const pegs = [];
  for (let x = 0; x <= W; x++) for (let y = -2; y <= 3; y++) {
    const edge = x === 0 || x === W; const bed = creek === 'shallow' && y === -2;
    const p = { id: `${x},${y}`, x, y };
    if (edge || bed) p.fix = 'pin';
    if (y === 0) p.deck = true;
    pegs.push(p);
  }
  return {
    id: 'workshop', chapter: 0, difficulty: 0, train: trainOf(who), banks: [0, W], water: creek === 'shallow' ? -0.9 : null, floor: -2.6,
    pegs, fixed: [], start: '0,0', end: `${W},0`, sagLimit: 0.2, pile: { plank: 99, beam: 99, rope: 99, rib: 99 }, solutions: [], traps: [], workshop: true, creek,
  };
}
