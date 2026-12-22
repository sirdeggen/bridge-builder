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
  if (slid > 0.5) return 'slide';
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
