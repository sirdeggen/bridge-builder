// From a solver result to what the pieces show (docs/DESIGN.md 3.1 visual exaggeration, 3.4).
import { SAG_LIMIT, assemble, solve, pieceUse, dist } from './truss.js';

export const exaggeration = (sagLimit = SAG_LIMIT) => Math.max(1, 0.3 / sagLimit);
/** Displayed displacement: actual times k, softly clamped to 1.4 ken. */
export const shown = (d, k) => 1.4 * Math.tanh((d * k) / 1.4);

/** The reason a crossing stopped (3.4.1), from the worst piece at the stopping station. */
export function reasonFor(pz, res, snap) {
  if (!res || res.reason === 'gap') return 'gap';
  if (res.reason === 'steep') return 'steep';
  if (!snap) return res.reason === 'strain' ? 'squeeze' : 'sag';
  const { pieces, slid, sway, slackNear } = snap;
  if (slid > 0.15) return 'slide';
  if (sway > 0.8) return 'sway';
  const worst = pieces.reduce((w, p) => (p.use > (w?.use ?? -1) ? p : w), null);
  if (worst && worst.use > 1) {
    if (worst.mode === 'squeeze' && (worst.kind === 'beam' || worst.kind === 'rib')) return 'squeeze';
    if (worst.mode === 'pull' && (worst.kind === 'rope' || worst.kind === 'beam')) return slackNear ? 'slack' : 'pull';
    if (worst.mode === 'squeeze') return 'sag';
    return 'pull';
  }
  if (slackNear) return 'slack';
  return 'sag';
}

/**
 * The pose of every piece at one station (or live poke). `u` is the solver's displacement vector for `model`.
 * Returns pieces with displayed end and middle points in ken (y up).
 */
export function poseOf(pz, model, u, uses, k) {
  const at = (ni) => ({ x: model.nodes[ni].x + shown(u[ni * 3], k), y: model.nodes[ni].y + shown(u[ni * 3 + 1], k) });
  let slid = 0; let sway = 0;
  model.nodes.forEach((nd, i) => { if (nd.peg) { sway = Math.max(sway, Math.hypot(shownRaw(u[i * 3]), shownRaw(u[i * 3 + 1]))); if (nd.fix === 'roll') slid = Math.max(slid, Math.abs(u[i * 3])); } });
  const pieces = model.pieces.map((p, i) => {
    const use = uses[i];
    const mid = p.els.length > 1 ? at(model.elements[p.els[0]].j) : null;
    const slack = p.kind === 'rope' && use.N < -1e-6;
    return { mi: p.mi, kind: p.kind, a: at(p.a), b: at(p.b), mid, use: use.use, mode: slack ? 'slack' : use.mode, N: use.N, slack, fixed: !!p.fixed, ids: [p.a, p.b] };
  });
  return { pieces, slid, sway, slackNear: pieces.some((p) => p.slack) };
}
const shownRaw = (d) => d; // sway is judged on the true displacement

/** Solve one load case with the train's front load standing at ken position `s` along the road polyline. Used by the poke. */
export function pokeSolve(pz, model, polyline, loadNodes) {
  const res = solve(model, loadNodes);
  const uses = model.pieces.map((p) => pieceUse(model, res, p));
  return { res, uses };
}

// ---- colour and shape of stress ----
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (c1, c2, t) => { const a = hex(c1); const b = hex(c2); return `#${[0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t).toString(16).padStart(2, '0')).join('')}`; };
export const CEDAR = '#E0BE86';
/** Wood to tint by use (0.15 to 1.0): squeezed goes pink then vermilion, pulled goes pale blue then Prussian. */
export function tint(use, mode, base = CEDAR) {
  if (mode === 'slack' || use < 0.15) return base;
  const t = Math.min(1, (use - 0.15) / 0.85);
  const stops = mode === 'squeeze' ? ['#F2A28F', '#D9432A'] : ['#7FA7C4', '#1B4F8C'];
  return t < 0.5 ? mixc(base, stops[0], t * 2) : mixc(stops[0], stops[1], (t - 0.5) * 2);
}
/** Sideways bow of a squeezed beam, in ken: 0.18 L min(1.4, use). */
export const bow = (L, use, mode) => (mode === 'squeeze' ? 0.18 * L * Math.min(1.4, Math.max(0, use)) : 0);

export function buildModel(pz, members) {
  const all = [...(pz.fixed || []).map((m) => ({ ...m, fixed: true })), ...members];
  return { model: assemble(pz, all), all };
}
export { dist };

import { deckPath, STEP } from './truss.js';
/** The road as a polyline of model nodes, with cumulative lengths in ken; null when the planks do not join start to end. */
export function roadOf(pz, model, all, endId = pz.end) {
  const steps = deckPath({ ...pz, end: endId }, all); if (!steps) return null;
  const polyline = [];
  for (const s of steps) {
    const piece = model.pieces[s.mi]; const e0 = model.elements[piece.els[0]]; const e1 = model.elements[piece.els[1]];
    const chain = [e0.i, e0.j, e1.j]; const forward = model.nodes[piece.a].id === s.from; const seq = forward ? chain : chain.slice().reverse();
    if (!polyline.length) polyline.push(seq[0]);
    polyline.push(seq[1], seq[2]);
  }
  const cum = [0]; for (let i = 1; i < polyline.length; i++) cum.push(cum[i - 1] + dist(model.nodes[polyline[i]], model.nodes[polyline[i - 1]]));
  return { polyline, cum, total: cum[cum.length - 1], steps };
}

/** The furthest road peg reachable from the start by planks (for a road that does not get across yet). */
export function reachableEnd(pz, all) {
  const adj = new Map(); for (const m of all) if (m.kind === 'plank') { (adj.get(m.a) || adj.set(m.a, []).get(m.a)).push(m.b); (adj.get(m.b) || adj.set(m.b, []).get(m.b)).push(m.a); }
  const seen = new Set([pz.start]); const q = [pz.start]; let best = pz.start; const peg = new Map(pz.pegs.map((p) => [p.id, p]));
  while (q.length) { const c = q.shift(); if (peg.get(c).x > peg.get(best).x) best = c; for (const n of adj.get(c) || []) if (!seen.has(n)) { seen.add(n); q.push(n); } }
  return best;
}

/** Loads on the model for a train whose front stands `s` ken along the road. */
export function loadsAt(road, train, s) {
  const { polyline, cum, total } = road; const loads = [];
  for (const t of train) {
    const at = s - t.dx; if (at < 0 || at > total) continue;
    let seg = 0; while (seg < cum.length - 2 && cum[seg + 1] < at) seg++;
    const f = (at - cum[seg]) / (cum[seg + 1] - cum[seg]);
    loads.push({ node: polyline[seg], fy: -t.w * (1 - f) }, { node: polyline[seg + 1], fy: -t.w * f });
  }
  return loads;
}
/** A point (ken) at arc length `at` along the road polyline, given node coordinates `pos(ni)`. Also the slope angle. */
export function onRoad(road, pos, at) {
  const { polyline, cum, total } = road; const a = Math.max(0, Math.min(total, at));
  let seg = 0; while (seg < cum.length - 2 && cum[seg + 1] < a) seg++;
  const f = (a - cum[seg]) / ((cum[seg + 1] - cum[seg]) || 1); const p = pos(polyline[seg]); const q = pos(polyline[seg + 1]);
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, ang: Math.atan2(q.y - p.y, q.x - p.x) };
}
export { STEP };
