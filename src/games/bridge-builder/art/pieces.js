// Planks, beams, ropes and bows drawn as live SVG: a printed outline, wood grain along the piece, lashings, a lit edge, a
// vermilion misregistration ghost. Stress shows by tint, by bow and by chevrons (docs/DESIGN.md 3.4, 6.5, 6.6).
import { PAL, hashStr, rng, r1 } from './palette.js';
import { tint, CEDAR } from '../verdict.js';

const NS = 'http://www.w3.org/2000/svg';
const THICK = { plank: 17, beam: 15, rope: 10, rib: 16 };
export const thickness = (kind, K) => THICK[kind] * Math.max(0.7, K / 106);
const el = (name, attrs = {}, parent = null) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const fmt = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');

/** Sample the centre line: straight, bowed sideways, through a middle joint, or hanging limp. */
export function centreline(a, b, { mid = null, bow = 0, limp = 0 }, n = 10) {
  const dx = b.x - a.x; const dy = b.y - a.y; const L = Math.hypot(dx, dy) || 1; const nx = dy / L; const ny = -dx / L;
  let cx = (a.x + b.x) / 2; let cy = (a.y + b.y) / 2;
  if (mid) { cx = 2 * mid.x - (a.x + b.x) / 2; cy = 2 * mid.y - (a.y + b.y) / 2; }
  if (bow) { cx += nx * bow * 2; cy += ny * bow * 2; }
  if (limp) { cy += limp * L * 1.6; }
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const u = 1 - t; out.push({ x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y }); }
  return out;
}

function outline(pts, w, jit) {
  const left = []; const right = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)]; const o = pts[Math.max(0, i - 1)]; const tx = q.x - o.x; const ty = q.y - o.y; const tl = Math.hypot(tx, ty) || 1;
    const nx = ty / tl; const ny = -tx / tl; const j = jit[i % jit.length];
    left.push([p.x + nx * (w / 2 + j), p.y + ny * (w / 2 + j)]); right.push([p.x - nx * (w / 2 - j), p.y - ny * (w / 2 - j)]);
  });
  // a rounded cap around one tip: from the side we arrive on, over the tip, to the other side
  const cap = (end) => {
    const p = pts[end ? pts.length - 1 : 0]; const q = pts[end ? pts.length - 2 : 1]; const tx = p.x - q.x; const ty = p.y - q.y; const tl = Math.hypot(tx, ty) || 1;
    const ux = tx / tl; const uy = ty / tl; const nx = uy; const ny = -ux; const r = w / 2 * 0.92; const out = [];
    for (let k = 1; k < 5; k++) { const a = (k / 5) * Math.PI; out.push([p.x + (nx * Math.cos(a) + ux * Math.sin(a)) * r, p.y + (ny * Math.cos(a) + uy * Math.sin(a)) * r]); }
    return out;
  };
  return { left, right, full: [...left, ...cap(true), ...right.slice().reverse(), ...cap(false)] };
}

/** One piece's elements, created once and then updated with `set`. */
export function makePiece(kind, key, parent) {
  const g = el('g', { class: `piece ${kind}` }, parent);
  const R = rng(hashStr(key)); const jit = Array.from({ length: 11 }, () => (R() - 0.5) * 1.2);
  const ghost2 = el('path', { fill: PAL.pale, opacity: '.65' }, g);
  const ghost = el('path', { fill: PAL.ver, opacity: '.75' }, g);
  const body = el('path', { stroke: PAL.key, 'stroke-width': '3', 'stroke-linejoin': 'round', fill: CEDAR }, g);
  const grain = el('path', { fill: 'none', stroke: PAL.cedarShade, 'stroke-width': '1.1', opacity: '.55', 'stroke-linecap': 'round' }, g);
  const lit = el('path', { fill: 'none', stroke: PAL.cedarLight, 'stroke-width': '2.2', opacity: '.8', 'stroke-linecap': 'round' }, g);
  const gold = el('path', { fill: 'none', stroke: PAL.lantern, 'stroke-width': '1.7', opacity: '0', 'stroke-linecap': 'round' }, g);
  const deco = el('path', { fill: 'none', stroke: PAL.key, 'stroke-width': '2', 'stroke-linecap': 'round' }, g);
  const wraps = el('path', { fill: 'none', stroke: PAL.straw, 'stroke-width': '4.5', 'stroke-linecap': 'butt' }, g);
  const wrapsK = el('path', { fill: 'none', stroke: PAL.key, 'stroke-width': '7', 'stroke-linecap': 'butt', opacity: '.9' }, g);
  g.insertBefore(wrapsK, wraps);
  const chev = el('path', { fill: 'none', stroke: PAL.key, 'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  const state = { kind, key };

  function set(pose, o = {}) {
    // pose: { a, b, mid, use, mode } in screen px; o: { K, lacquer, bow (px), limp, lift, fixed, ghostOnly, tremble }
    const K = o.K || 106; const w = thickness(kind, K) * (o.thin || 1) * (pose.slack ? 0.8 : 1);
    const pts = centreline(pose.a, pose.b, { mid: pose.mid, bow: o.bow || 0, limp: pose.slack ? 0.1 : 0 }, 10);
    const lift = o.lift || 0; const sh = o.tremble ? (Math.random() - 0.5) * 2 : 0;
    const P = pts.map((p) => ({ x: p.x + sh, y: p.y - lift }));
    const { left, right, full } = outline(P, w, jit);
    const d = `${fmt(full)}Z`;
    ghost.setAttribute('d', d); ghost.setAttribute('transform', `translate(3.2 2.8)`); ghost2.setAttribute('d', d); ghost2.setAttribute('transform', `translate(-2.4 -2)`); // two colour blocks printed a little off the line
    body.setAttribute('d', d); body.setAttribute('stroke-width', String(r1(Math.max(2, (kind === 'rope' ? 3.2 : 3.8) * Math.min(1, K / 90)))));
    let fill = o.fixed ? '#C9AA78' : tint(pose.use || 0, pose.mode, CEDAR);
    if (kind === 'rope') fill = PAL.straw; else if (kind === 'rib') fill = PAL.bamboo;
    if (kind === 'rope' && !pose.slack && pose.use > 0.15) fill = tint(pose.use, 'pull', PAL.straw);
    if (kind === 'rib' && pose.use > 0.15) fill = tint(pose.use, pose.mode === 'pull' ? 'pull' : 'squeeze', PAL.bamboo);
    if (o.lacquer) fill = kind === 'rope' ? PAL.straw : kind === 'rib' ? '#8FB070' : PAL.ver;
    body.setAttribute('fill', fill);
    // grain: three long strokes along the piece
    const line = (f) => fmt(P.map((p, i) => { const q = P[Math.min(P.length - 1, i + 1)]; const o2 = P[Math.max(0, i - 1)]; const tx = q.x - o2.x; const ty = q.y - o2.y; const tl = Math.hypot(tx, ty) || 1; return [p.x + (ty / tl) * w * f, p.y - (tx / tl) * w * f]; }).slice(1, -1));
    if (kind === 'rope') { grain.setAttribute('d', ''); lit.setAttribute('d', ''); }
    else { grain.setAttribute('d', `${line(0.12)}${line(-0.14)}${line(0.3)}`); lit.setAttribute('d', line(0.34)); }
    grain.setAttribute('stroke', o.lacquer && kind !== 'rope' ? PAL.verDeep : PAL.cedarShade);
    // lacquer is not a stress colour: it is a deep gloss with a bright highlight and two gold lines, where stress is an orange-red wash on bare wood
    lit.setAttribute('stroke', o.lacquer && kind !== 'rope' ? '#FFE9CF' : PAL.cedarLight); lit.setAttribute('stroke-width', o.lacquer && kind !== 'rope' ? '3' : '2.2'); lit.setAttribute('opacity', o.lacquer && kind !== 'rope' ? '.85' : '.8');
    const lq = o.lacquer && kind !== 'rope' && !o.hint; gold.setAttribute('d', lq ? `${line(0.4)}${line(-0.4)}` : ''); gold.setAttribute('opacity', lq ? '.9' : '0');
    // decoration along the centre line
    const total = P.reduce((s, p, i) => s + (i ? Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y) : 0), 0) || 1;
    const at = (f) => { let acc = 0; for (let i = 1; i < P.length; i++) { const seg = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (acc + seg >= f * total || i === P.length - 1) { const t = seg ? (f * total - acc) / seg : 0; const x = P[i - 1].x + (P[i].x - P[i - 1].x) * t; const y = P[i - 1].y + (P[i].y - P[i - 1].y) * t; const tx = P[i].x - P[i - 1].x; const ty = P[i].y - P[i - 1].y; const tl = Math.hypot(tx, ty) || 1; return { x, y, nx: ty / tl, ny: -tx / tl, tx: tx / tl, ty: ty / tl }; } acc += seg; } return { x: P[0].x, y: P[0].y, nx: 0, ny: -1, tx: 1, ty: 0 }; };
    const cross = (f, half) => { const p = at(f); return `M${r1(p.x + p.nx * half)} ${r1(p.y + p.ny * half)}L${r1(p.x - p.nx * half)} ${r1(p.y - p.ny * half)}`; };
    let wr = ''; let dc = '';
    const half = w / 2 + 1.5; const f0 = 14 / total; const f1 = 1 - f0;
    if (kind === 'beam') { for (const base of [f0, f1]) for (const k of [-1, 0, 1]) wr += cross(base + k * (4.8 / total), half); }
    if (kind === 'rib') { for (const base of [f0 * 1.1, f1]) for (const k of [-0.5, 0.5]) dc += cross(base + k * (6 / total), w / 2); }
    if (kind === 'plank') { for (const f of [10 / total, 1 - 10 / total]) { const p = at(f); dc += `M${r1(p.x - 0.5)} ${r1(p.y)}h1`; } }
    if (kind === 'rope') { const n = Math.max(3, Math.floor(total / 6.5)); for (let i = 1; i < n; i++) { const p = at(i / n); const s = w * 0.55; dc += `M${r1(p.x + p.nx * s - p.tx * 2.5)} ${r1(p.y + p.ny * s - p.ty * 2.5)}L${r1(p.x - p.nx * s + p.tx * 2.5)} ${r1(p.y - p.ny * s + p.ty * 2.5)}`; } }
    wraps.setAttribute('d', wr); wrapsK.setAttribute('d', wr);
    deco.setAttribute('d', dc); deco.setAttribute('stroke', kind === 'rope' ? PAL.cedarShade : kind === 'rib' ? PAL.ver : PAL.key);
    deco.setAttribute('stroke-width', kind === 'plank' ? String(r1(5 * Math.max(0.7, K / 106))) : kind === 'rib' ? '3.4' : '1.8');
    // chevrons: inward when squeezed, outward when pulled, above use 0.25
    let cv = '';
    if (!o.noChevrons && pose.use > 0.25 && !pose.slack) {
      const inward = pose.mode === 'squeeze';
      for (const [f, dir] of [[0.2, 1], [0.8, -1]]) { const p = at(f); const s = Math.max(5, w * 0.42); const d1 = (inward ? dir : -dir); cv += `M${r1(p.x - p.tx * s * d1 * 0.6 + p.nx * s)} ${r1(p.y - p.ty * s * d1 * 0.6 + p.ny * s)}L${r1(p.x + p.tx * s * d1 * 0.6)} ${r1(p.y + p.ty * s * d1 * 0.6)}L${r1(p.x - p.tx * s * d1 * 0.6 - p.nx * s)} ${r1(p.y - p.ty * s * d1 * 0.6 - p.ny * s)}`; }
    }
    chev.setAttribute('d', cv); chev.setAttribute('stroke', pose.use > 1 ? PAL.verDeep : PAL.key);
    // a hint is drawn as a bold vermilion dashed outline on a pink wash, so a five-year-old cannot miss it
    body.setAttribute('stroke', o.hint ? PAL.ver : PAL.key); body.setAttribute('stroke-dasharray', o.hint ? '10 7' : ''); if (o.hint) { body.setAttribute('stroke-width', '4.5'); body.setAttribute('fill', PAL.pink); for (const q of [grain, lit, deco, wraps, wrapsK, chev, ghost, ghost2]) q.setAttribute('opacity', '0'); }
    g.style.opacity = o.ghostOnly ? '0.5' : '1';
    state.mid = at(0.5);
    return state.mid;
  }
  return { g, set, get mid() { return state.mid; }, remove() { g.remove(); } };
}

/** A peg: a rice-white disc with a keyline and a vermilion centre; road pegs wear a thin cedar ring. */
export function makePeg(peg, parent) {
  const g = el('g', { class: 'peg' }, parent);
  const glow = el('circle', { r: '0', fill: 'none', stroke: PAL.pink, 'stroke-width': '5', opacity: '0' }, g);
  const ring = el('circle', { r: '12', fill: 'none', stroke: PAL.cedar, 'stroke-width': '2.6', opacity: peg.deck ? '1' : '0' }, g);
  const sel = el('circle', { r: '14', fill: 'none', stroke: PAL.paper, 'stroke-width': '4', opacity: '0' }, g);
  const disc = el('circle', { r: '9', fill: PAL.paper, stroke: PAL.key, 'stroke-width': '3' }, g);
  const dot = el('circle', { r: '3', fill: PAL.ver }, g);
  let swellOn = false; let dimK = 1;
  const sizeDisc = () => disc.setAttribute('r', String((swellOn ? 12 : 9) * dimK));
  return {
    g,
    place(x, y, k = 1) { g.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) scale(${r1(k)})`); },
    swell(on) { swellOn = on; sizeDisc(); },
    select(on) { sel.setAttribute('opacity', on ? '1' : '0'); sel.setAttribute('r', on ? '15.5' : '14'); g.classList.toggle('breath', !!on); },
    glow(on) { glow.setAttribute('opacity', on ? '0.9' : '0'); glow.setAttribute('r', on ? '19' : '0'); },
    hide(on) { g.style.display = on ? 'none' : ''; },
    dim(o, k = 1) { g.style.opacity = String(o); dimK = k; sizeDisc(); },
  };
}
export { el as svgEl };
