// One chapter of her scroll painted as a whole picture: the chapter's sky and hills, stepped land with a gap for every
// bridge she has built there, water or gully in each gap (docs/DESIGN.md 5.1).
import { PAL, rng, r1 } from './palette.js';
import { layerA, rocks, WORLD } from './scene.js';
import * as D from './dress.js';
import { seigaiha } from './wave.js';
import { waveRow, mistBand } from './wave.js';

const K = PAL.key;

/** Where each bridge sits in its panel: centre x, baseline y, width, as fractions (the table of 5.1). */
export const SITES = {
  1: { 'first-plank': [0.18, 0.66, 0.16], 'stones-in-the-stream': [0.45, 0.6, 0.2], 'two-legs': [0.78, 0.54, 0.3] },
  2: { 'short-and-sturdy': [0.3, 0.62, 0.22], 'the-long-lean': [0.72, 0.58, 0.28] },
  3: { 'the-square-that-leans': [0.2, 0.64, 0.2], 'a-truss-for-the-cart': [0.62, 0.58, 0.36] },
  4: { 'the-hanging-road': [0.14, 0.55, 0.22], 'ropes-cannot-push': [0.38, 0.64, 0.22], 'meet-in-the-middle': [0.62, 0.5, 0.22], 'the-vine-road': [0.86, 0.58, 0.24] },
  5: { 'the-rainbow': [0.3, 0.6, 0.36], 'soft-ground': [0.74, 0.56, 0.36] },
  6: { 'the-lantern-supper': [0.5, 0.6, 0.8] },
};
const PLACE = { 1: 'asa', 2: 'mill', 3: 'gully', 4: 'cliffs', 5: 'moon', 6: 'river' };

/** Resolve the sites of a chapter to pixels for a panel of W by H. `pzOf(id)` gives the runtime puzzle. */
export function siteGeometry(chapter, W, H, pzOf, ids = null, lift = 0, squeeze = 1) {
  const out = [];
  for (const [id, [cx, by, wf]] of Object.entries(SITES[chapter])) {
    if (ids && !ids.includes(id)) continue;
    const pz = pzOf(id); const span = Math.max(1, pz.banks[1] - pz.banks[0]); const gw = wf * squeeze * W; const Kp = gw / span;
    const cxs = 0.5 + (cx - 0.5) * squeeze; const x0 = cxs * W - gw / 2; const deckY = (by - lift) * H;
    out.push({ id, pz, K: Kp, ox: x0 - pz.banks[0] * Kp, x0, x1: x0 + gw, deckY, waterY: pz.water == null ? null : deckY - pz.water * Kp, cx: cxs * W });
  }
  return out.sort((a, b) => a.cx - b.cx);
}

/** Bake the two static layers of a panel. `sites` from siteGeometry (the bridges built so far; a panel can also be empty). */
export function panelSvg(chapter, W, H, sites) {
  const w = WORLD[chapter]; const R = rng(40 + chapter); const mean = sites.length ? sites.reduce((s, e) => s + e.deckY, 0) / sites.length : H * 0.6;
  const g = { deckY: mean, bankL: -9999, bankR: -9998, waterY: null, K: 80, noGap: true };
  const a = layerA(w, { W, H, seed: 5 + chapter }, g);
  let o = '';
  // water and gully bodies in the gaps first, land over them
  for (const s of sites) {
    if (s.waterY != null && s.waterY - s.deckY > 40) {
      // the river seen along its length between the banks: foam-claw waves in rows, small and far at the top, large and near below
      const nt = w.name === 'night' || w.name === 'dusk'; const id = Math.round(s.x0); const gw = s.x1 - s.x0 + 40; const span = s.waterY - s.deckY - 6; const sc = Math.max(0.8, H / 768);
      o += `<linearGradient id="hz${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(s.deckY)}" x2="0" y2="${r1(s.waterY)}">${nt ? `<stop offset="0" stop-color="#5A5683"/><stop offset=".3" stop-color="#2F4F86"/><stop offset="1" stop-color="${w.water[0]}"/>` : `<stop offset="0" stop-color="${PAL.pale}" stop-opacity=".75"/><stop offset=".5" stop-color="${PAL.cel}" stop-opacity=".7"/><stop offset="1" stop-color="${w.water[0]}"/>`}</linearGradient>
<clipPath id="hc${id}"><rect x="${r1(s.x0 - 20)}" y="${r1(s.deckY + 6)}" width="${r1(gw)}" height="${r1(span)}"/></clipPath><rect x="${r1(s.x0 - 20)}" y="${r1(s.deckY + 6)}" width="${r1(gw)}" height="${r1(span)}" fill="url(#hz${id})"/><g clip-path="url(#hc${id})">`;
      const rowsN = Math.max(4, Math.min(8, Math.round(span / 46)));
      for (let i = 0; i < rowsN; i++) { const f = (i + 0.5) / rowsN; const y = s.deckY + 6 + span * (0.12 + 0.86 * f); const pitch = (58 + f * 120) * sc; const amp = (4 + f * 16) * sc; const n = Math.ceil(gw / pitch) + 2; o += `<g opacity="${r1(0.5 + f * 0.45)}" transform="translate(${r1(s.x0 - 20 - pitch * (0.2 + (i % 3) * 0.3))} 0)">${waveRow(n, y, amp, nt ? '#27478A' : PAL.blue, pitch, 70 + i + chapter)}</g>`; }
      o += `</g>${mistBand(`h${id}`, s.x0 - 30, s.x1 + 30, s.deckY + span * 0.18, H * 0.026, 6)}`;
    }
    if (s.waterY != null) o += `<linearGradient id="pw${s.id.length}${Math.round(s.x0)}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(s.waterY)}" x2="0" y2="${H}"><stop offset="0" stop-color="${w.water[0]}"/><stop offset=".5" stop-color="${w.water[1]}"/><stop offset="1" stop-color="${w.water[2]}"/></linearGradient><rect x="${r1(s.x0 - 20)}" y="${r1(s.waterY)}" width="${r1(s.x1 - s.x0 + 40)}" height="${r1(H - s.waterY + 4)}" fill="url(#pw${s.id.length}${Math.round(s.x0)})"/>${seigaiha(s.x0 - 20, s.waterY, s.x1 - s.x0 + 40, H - s.waterY + 4)}<rect x="${r1(s.x0 - 20)}" y="${r1(s.waterY)}" width="${r1(s.x1 - s.x0 + 40)}" height="4" fill="${PAL.pale}" opacity=".55"/><g clip-path="url(#pc${Math.round(s.x0)})">${waveRow(2, 0, 16, w.water[1], Math.max(110, (s.x1 - s.x0) * 0.55), 9).replace(/^/, `<g transform="translate(${r1(s.x0 - 10)} ${r1(s.waterY + (H - s.waterY) * 0.45)})">`) }</g></g>`.replace('</g></g>', '</g></g>');
    else o += `<linearGradient id="pg${Math.round(s.x0)}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(s.deckY - 40)}" x2="0" y2="${H}"><stop offset="0" stop-color="#C9DCDC" stop-opacity="0"/><stop offset=".22" stop-color="${PAL.pale}" stop-opacity=".75"/><stop offset=".5" stop-color="${PAL.pale}"/><stop offset="1" stop-color="${PAL.prus}"/></linearGradient><rect x="${r1(s.x0 - 20)}" y="${r1(s.deckY - 40)}" width="${r1(s.x1 - s.x0 + 40)}" height="${r1(H - s.deckY + 44)}" fill="url(#pg${Math.round(s.x0)})"/>${mistBand(`p${Math.round(s.x0)}`, s.x0 - 40, s.x1 + 40, s.deckY + (H - s.deckY) * 0.5, H * 0.04, 3)}`;
    if (w.name === 'night' || w.name === 'dusk') { const top0 = s.waterY != null ? s.waterY : s.deckY + 26; let rf = `<ellipse cx="${r1((s.x0 + s.x1) / 2)}" cy="${r1(top0 + (H - top0) * 0.3)}" rx="${r1((s.x1 - s.x0) * 0.46)}" ry="${r1((H - top0) * 0.34)}" fill="${PAL.lantern}" opacity=".13" filter="url(#soft)"/>`; const Rr = rng(s.x0 | 0); const n = Math.max(6, Math.round((s.x1 - s.x0) / 38)); for (let i = 0; i < n; i++) { const x = s.x0 + 14 + (s.x1 - s.x0 - 28) * (i + Rr() * 0.6) / n; const y0 = top0 + 10 + Rr() * 30; rf += `<path d="M${r1(x)} ${r1(y0)}q${r1(Rr() * 6 - 3)} 9 0 ${r1(14 + Rr() * 18)}" stroke="${PAL.lantern}" stroke-width="${r1(2.4 + Rr() * 1.6)}" stroke-linecap="round" fill="none" opacity="${r1(0.35 + Rr() * 0.35)}"/>`; } o += rf; }
  }
  // land: one polygon per stretch between gaps, with ragged faces
  const stretches = []; let prev = null;
  sites.forEach((s, i) => { stretches.push({ xa: prev ? prev.x1 : -30, xb: s.x0, ya: prev ? prev.deckY : s.deckY, yb: s.deckY, faceA: prev, faceB: s }); prev = s; });
  if (sites.length) stretches.push({ xa: prev.x1, xb: W + 30, ya: prev.deckY, yb: prev.deckY, faceA: prev, faceB: null }); else stretches.push({ xa: -30, xb: W + 30, ya: H * 0.6, yb: H * 0.6, faceA: null, faceB: null });
  let land = ''; let dress = ''; let lit = '';
  stretches.forEach((t, i) => {
    const top = (x) => { const u = Math.max(0, Math.min(1, (x - t.xa) / Math.max(1, t.xb - t.xa))); const sm = u < 0.18 ? 0 : u > 0.82 ? 1 : (u - 0.18) / 0.64; const e = sm * sm * (3 - 2 * sm); return t.ya + (t.yb - t.ya) * e - Math.sin(x * 0.02 + i) * 3; };
    const pts = []; for (let x = t.xa; x <= t.xb; x += 14) pts.push([x, top(x)]); pts.push([t.xb, top(t.xb)]);
    const faceR = []; const faceL = [];
    if (t.faceB) for (let y = t.yb + 20, k = 0; y < H + 50; y += 36, k++) faceR.push([t.xb + (k % 3 === 1 ? 6 : -3) * (R() > 0.5 ? 1 : 0.4), y]);
    if (t.faceA) for (let y = t.ya + 20, k = 0; y < H + 50; y += 36, k++) faceL.push([t.xa + (k % 3 === 1 ? -6 : 3), y]);
    const d = `M${r1(t.xa)} ${H + 40}${t.faceA ? `L${r1(t.xa)} ${r1(t.ya + 18)}${faceL.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('').replace(/^L[^L]*/, '')}` : ''}${t.faceA ? '' : `L${r1(t.xa)} ${r1(pts[0][1])}`}${pts.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}${t.faceB ? `L${r1(t.xb)} ${r1(t.yb + 18)}${faceR.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}` : `L${r1(t.xb)} ${H + 40}`}L${r1(t.xb)} ${H + 40}Z`;
    // simpler and safer: top polyline, then straight sides with ragged faces drawn as separate strokes
    const body = `M${r1(t.xa)} ${H + 40}L${r1(t.xa)} ${r1(top(t.xa))}${pts.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}L${r1(t.xb)} ${H + 40}Z`; void d;
    const id = `ps${i}`;
    land += `<clipPath id="${id}"><path d="${body}"/></clipPath><g filter="url(#carve)"><path d="${body}" fill="${w.rock}" stroke="${K}" stroke-width="3"/></g><g clip-path="url(#${id})"><rect x="${r1(t.xa)}" y="${r1(Math.min(t.ya, t.yb) - 20)}" width="${r1(t.xb - t.xa)}" height="${H}" fill="${PAL.deep}" opacity=".22"/>`;
    for (let y = Math.min(t.ya, t.yb) + 30; y < H; y += 26 + R() * 18) land += `<path d="M${r1(t.xa - 10)} ${r1(y)}q${r1((t.xb - t.xa) * 0.25)} ${r1(R() * 10 - 5)} ${r1((t.xb - t.xa) * 0.5)} ${r1(R() * 8 - 4)}t${r1((t.xb - t.xa) * 0.5 + 20)} ${r1(R() * 8 - 4)}" stroke="${K}" stroke-width="${r1(1.4 + R() * 1.4)}" fill="none" opacity=".4"/>`;
    for (let k = 0; k < 8; k++) land += `<path d="M${r1(t.xa + R() * (t.xb - t.xa))} ${r1(Math.min(t.ya, t.yb) + 40 + R() * (H - t.ya))}l${r1(20 + R() * 40)} ${r1(R() * 14 - 7)}l${r1(R() * 24)} ${r1(8 + R() * 14)}Z" fill="${R() > 0.5 ? PAL.paper : PAL.deep}" opacity="${r1(0.05 + R() * 0.09)}"/>`;
    if (t.faceB) land += `<rect x="${r1(t.xb - 22)}" y="0" width="22" height="${H}" fill="${PAL.deep}" opacity=".28"/>`; if (t.faceA) land += `<rect x="${r1(t.xa)}" y="0" width="26" height="${H}" fill="${PAL.pink}" opacity=".32"/>`;
    land += `${D.woodGrain(t.xa, Math.min(t.ya, t.yb) + 14, t.xb - t.xa, H, 31 + i * 7 + chapter, { op: 0.3 })}<rect x="${r1(t.xa)}" y="${r1(Math.min(t.ya, t.yb) - 10)}" width="${r1(t.xb - t.xa)}" height="${H}" filter="url(#grainF)" opacity=".3"/></g>`;
    const capD = `M${r1(pts[0][0])} ${r1(pts[0][1] - 2)}${pts.map(([x, y]) => `L${r1(x)} ${r1(y - 2)}`).join('')}${pts.slice().reverse().map(([x, y], k) => `L${r1(x)} ${r1(y + 16 + ((k * 7) % 9))}`).join('')}Z`;
    land += `<g filter="url(#carve)"><path d="${capD}" fill="${PAL.cel}" stroke="${K}" stroke-width="3"/></g>`;
    // dressing on the stretch
    const span = t.xb - t.xa; const place = PLACE[chapter]; const at = (u) => t.xa + span * u;
    const put = (fn, u, ...args) => { const x = at(u); dress += fn(x, top(x) + 3, ...args); };
    const base = Math.max(0.5, Math.min(1.2, H / 768));
    if (span > 120) {
      if (place === 'asa') { put(D.house, 0.5, 0.95 * base, i % 3); if (span > 260) put(D.pine, 0.78, 0.9 * base); put(D.pine, 0.2, 0.8 * base); }
      if (place === 'mill') { if (i === 0 && span > 200) put(D.mill, 0.5, 0.9 * base); else put(D.house, 0.5, 0.9 * base, 2); put(D.pine, 0.82, 0.85 * base); }
      if (place === 'gully') { put(D.crookedPine, 0.45, 0.9 * base, i % 2 ? -1 : 1); put(D.stoneLantern, 0.2, 0.7 * base); }
      if (place === 'cliffs') { put(D.maple, 0.5, 0.95 * base, 3 + i); put(D.crookedPine, 0.22, 0.7 * base, 1); }
      if (place === 'moon') { put(D.stoneLantern, 0.3, 0.9 * base, true); put(D.pine, 0.7, 0.9 * base); dress += D.reeds(at(0.5), top(at(0.5)) + 6, 5, 40, 3 + i); }
      if (place === 'river') { if (i === 0) { put(D.house, 0.4, 0.95 * base, 0, true); put(D.pine, 0.75, 0.9 * base); } else dress += D.villageFar(t.xa + 14, W - 10, top(at(0.4)) + 4, 21, true); }
    }
    for (let x = t.xa; x < t.xb; x += 30 + R() * 30) lit += D.tuft(x, top(x) + 6, R);
  });
  o += land + `<g filter="url(#carve)">${dress}</g>${lit}`;
  // rocks and stones for each site's pegs
  for (const s of sites) o += rocks(w, { pz: s.pz, H }, { ...s, deckY: s.deckY, bankL: s.x0, bankR: s.x1 }, rng(9));
  const clips = sites.map((s) => `<clipPath id="pc${Math.round(s.x0)}"><rect x="${r1(s.x0 - 10)}" y="0" width="${r1(s.x1 - s.x0 + 20)}" height="${H}"/></clipPath>`).join('');
  return { a, b: clips + o, g };
}
