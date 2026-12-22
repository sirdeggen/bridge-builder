// The six worlds as layered print scenes (docs/DESIGN.md 6.3 to 6.5). `build` returns SVG markup for three baked layers:
// a (sky, hills, water body), b (land, rocks, set pieces), fg (the frame in front), plus the facts the live layers need.
import { PAL, rng, r1, clamp, lerp } from './palette.js';
import { mistBand, seigaiha, waveRow } from './wave.js';
import * as D from './dress.js';

const K = PAL.key;
const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');

export const WORLD = {
  1: { name: 'dawn', sky: [[0, '#0F3A5F'], [0.22, '#2D6A9F'], [0.45, '#8DB5D1'], [0.62, '#E9D3C6'], [0.78, '#F2B8A6'], [1, '#F7DCC8']], rock: '#6E8BA3', far: '#7FA3BA', mid: '#4F7FA3', near: '#3F6F7E', sun: { x: 0.22, col: PAL.ver, halo: PAL.pink }, water: [PAL.blue, PAL.prus, PAL.deep], light: 'left', particles: 'petal', fuji: true },
  2: { name: 'morning', sky: [[0, '#5E8FB0'], [0.3, '#9BC1C8'], [0.55, '#CFE2D3'], [0.8, '#F0EBD6'], [1, '#F4EEDC']], rock: '#7D9B93', far: '#A8C6C4', mid: '#7FA9A4', near: '#4F8079', sun: { x: 0.78, col: PAL.paper, halo: PAL.pink, high: true }, water: ['#4E8EB0', '#1F5B84', PAL.deep], light: 'left', particles: 'spray' },
  3: { name: 'afternoon', sky: [[0, '#0F3A5F'], [0.3, '#2D6A9F'], [0.55, '#8DB5D1'], [0.8, '#D8E4DE'], [1, '#F4EEDC']], rock: '#4D6C8C', far: '#6F93B0', mid: '#41668C', near: '#27466E', sun: { x: 0.8, col: PAL.paper, halo: PAL.pale, high: true }, water: [PAL.blue, PAL.prus, PAL.deep], light: 'right', particles: 'none', gully: true },
  4: { name: 'late afternoon', sky: [[0, '#3A6FA0'], [0.25, '#8DB5D1'], [0.5, '#F2B8A6'], [0.75, '#F4EEDC'], [1, '#BFD8CA']], rock: '#A68C8C', far: '#C7A9A6', mid: '#97788A', near: '#6E5A74', sun: { x: 0.8, col: PAL.ver, halo: PAL.pink }, water: [PAL.blue, PAL.prus, PAL.deep], light: 'right', particles: 'leaf', gully: true },
  5: { name: 'dusk', sky: [[0, '#1D2B63'], [0.35, '#1B3D78'], [0.62, '#0F3A5F'], [0.82, '#7F6A8A'], [1, '#F2B8A6']], rock: '#3C5478', far: '#35557F', mid: '#264570', near: '#16305A', moon: { x: 0.7, col: PAL.paper, halo: PAL.pink }, water: ['#1B3D78', PAL.prus, PAL.deep], light: 'above', particles: 'firefly' },
  6: { name: 'night', sky: [[0, '#0A2742'], [0.4, '#1D2B63'], [0.75, '#5A5683'], [1, '#F2B8A6']], rock: '#2E4768', far: '#2B4E78', mid: '#1F3E68', near: '#142C52', moon: { x: 0.24, col: PAL.paper, halo: PAL.pink, small: true }, water: ['#1B3D78', PAL.prus, PAL.deep], light: 'below', particles: 'spark' },
};
export const STORM_SKY = [[0, '#1D2B63'], [0.4, '#0F3A5F'], [0.75, '#2D4A78'], [1, '#6F8AA8']];

const smooth = (pts) => { let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2; const my = (pts[i][1] + pts[i + 1][1]) / 2; d += `Q${r1(pts[i][0])} ${r1(pts[i][1])} ${r1(mx)} ${r1(my)}`; } const l = pts[pts.length - 1]; return `${d}L${r1(l[0])} ${r1(l[1])}`; };
function ridge(W, H, y, amp, col, n, seed, key = true, base = H) {
  const R = rng(seed); const pts = [[-20, y]]; for (let i = 0; i <= n; i++) pts.push([i * W / n, y - R() * amp]); pts.push([W + 20, y - R() * amp]);
  return `<path d="${smooth(pts)}L${W + 20} ${r1(base)}L-20 ${r1(base)}Z" fill="${col}"${key ? ` stroke="${K}" stroke-width="1.6" stroke-opacity=".35"` : ''}/>`;
}

/** The sky and everything far away, then (if there is a river) the water body. */
export function layerA(w, spec, g) {
  const { W, H } = spec; const horizon = g.deckY; const R = rng(spec.seed || 7);
  const skyStops = spec.storm ? STORM_SKY : w.sky;
  let o = `<linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${stops(skyStops)}</linearGradient><rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  o += `<g filter="url(#streak)" opacity=".16"><rect width="${W}" height="${r1(horizon * 0.95)}" fill="${PAL.paper}"/></g>`;
  // stepped bokashi: each band has a hard, slightly wavering top edge where the block ended, and a wiped lower edge
  { const dk = skyStops[0][1]; const Rb = rng(spec.seed ? spec.seed + 3 : 13);
    for (let i = 0; i < 3; i++) {
      const y0 = horizon * (0.1 + i * 0.2); const hh = horizon * (0.3 - i * 0.04); const op = (spec.storm ? 0.3 : 0.32) - i * 0.08; let top = `M-10 ${r1(y0)}`; for (let x = 50; x <= W + 60; x += 60) top += `L${r1(x)} ${r1(y0 + (Rb() - 0.5) * 3.2)}`;
      o += `<linearGradient id="bk${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(y0)}" x2="0" y2="${r1(y0 + hh)}"><stop offset="0" stop-color="${dk}" stop-opacity="${r1(op)}"/><stop offset=".5" stop-color="${dk}" stop-opacity="${r1(op * 0.45)}"/><stop offset="1" stop-color="${dk}" stop-opacity="0"/></linearGradient><path d="${top}L${W + 60} ${r1(y0 + hh)}L-10 ${r1(y0 + hh)}Z" fill="url(#bk${i})"/><path d="${top}" fill="none" stroke="${dk}" stroke-opacity="${r1(op + 0.14)}" stroke-width="1.5"/>`;
    } }
  const sr = H * 0.075; const valley = g.noGap ? H : g.waterY != null ? Math.min(g.waterY, horizon + H * 0.09) : H;
  if (!g.noGap && horizon > H * 0.5) { // a low road leaves a big sky: stand a tall, pale range behind it so the picture is never empty
    const up = Math.min(0.32, horizon / H - 0.26); o += `<g opacity=".5">${ridge(W, H, horizon - H * up, H * 0.16, w.far, 7, 61, true, valley)}</g>${mistBand('0', W * 0.05, W * 0.8, horizon - H * up * 0.55, H * 0.03, 2)}<g opacity=".7">${ridge(W, H, horizon - H * up * 0.5, H * 0.12, w.far, 9, 62, true, valley)}</g>`;
  }
  if (w.sun && !spec.storm) {
    const sx = W * w.sun.x; const sy = Math.max(w.sun.high ? horizon - H * 0.3 : horizon - H * 0.1, 104 + sr * 1.15); // never under the top buttons
    o += `<radialGradient id="halo"><stop offset="0" stop-color="${PAL.paper}" stop-opacity=".85"/><stop offset=".5" stop-color="${w.sun.halo}" stop-opacity=".55"/><stop offset="1" stop-color="${w.sun.halo}" stop-opacity="0"/></radialGradient>
<circle cx="${r1(sx)}" cy="${r1(sy)}" r="${r1(sr * 4.4)}" fill="url(#halo)"/><circle cx="${r1(sx + 7)}" cy="${r1(sy + 6)}" r="${r1(sr)}" fill="${PAL.pinkDeep}" opacity=".7"/><circle cx="${r1(sx)}" cy="${r1(sy)}" r="${r1(sr)}" fill="${w.sun.col}"/>`;
    g.sun = { x: sx, y: sy, r: sr };
  }
  if (w.moon) {
    const mx = W * w.moon.x; const mr = H * (w.moon.small ? 0.06 : 0.12); const my = Math.max(horizon - H * (w.moon.small ? 0.36 : 0.3), 104 + mr * 1.1);
    o += `<radialGradient id="halo"><stop offset="0" stop-color="${PAL.paper}" stop-opacity=".5"/><stop offset=".45" stop-color="${PAL.pink}" stop-opacity=".4"/><stop offset="1" stop-color="${PAL.pink}" stop-opacity="0"/></radialGradient>
<circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(mr * 3.2)}" fill="url(#halo)"/><circle cx="${r1(mx + 4)}" cy="${r1(my + 3)}" r="${r1(mr)}" fill="${PAL.pink}" opacity=".6"/><circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(mr)}" fill="${PAL.paper}"/>
<g fill="${PAL.paperShade}" opacity=".42"><ellipse cx="${r1(mx - mr * .34)}" cy="${r1(my - mr * .22)}" rx="${r1(mr * .3)}" ry="${r1(mr * .2)}" transform="rotate(-24 ${r1(mx)} ${r1(my)})"/><ellipse cx="${r1(mx + mr * .3)}" cy="${r1(my + mr * .28)}" rx="${r1(mr * .24)}" ry="${r1(mr * .17)}" transform="rotate(20 ${r1(mx)} ${r1(my)})"/><ellipse cx="${r1(mx + mr * .38)}" cy="${r1(my - mr * .3)}" rx="${r1(mr * .14)}" ry="${r1(mr * .1)}"/></g><path d="M${r1(mx + mr * .7)} ${r1(my - mr * .7)}A${r1(mr)} ${r1(mr)} 0 0 1 ${r1(mx - mr * .7)} ${r1(my + mr * .7)}A${r1(mr * 1.15)} ${r1(mr * 1.15)} 0 0 0 ${r1(mx + mr * .7)} ${r1(my - mr * .7)}Z" fill="${PAL.pinkDeep}" opacity=".12"/>`;
    g.moon = { x: mx, y: my, r: mr };
    for (let i = 0; i < 26; i++) o += `<circle cx="${r1(R() * W)}" cy="${r1(R() * horizon * 0.62)}" r="${r1(0.8 + R() * 1.3)}" fill="${PAL.paper}" opacity="${r1(0.3 + R() * 0.5)}"/>`;
  }
  // ribbons of cloud, flat-bottomed like the old prints
  const cloud = (cx, cy, wd, op) => `<path d="M${r1(cx - wd / 2)} ${r1(cy)}Q${r1(cx - wd * .3)} ${r1(cy - 22)} ${r1(cx - wd * .1)} ${r1(cy - 12)}Q${r1(cx + wd * .1)} ${r1(cy - 30)} ${r1(cx + wd * .25)} ${r1(cy - 10)}Q${r1(cx + wd * .4)} ${r1(cy - 14)} ${r1(cx + wd / 2)} ${r1(cy)}Z" fill="${PAL.paper}" opacity="${op}"/>`;
  for (let i = 0; i < 5; i++) o += cloud(R() * W, horizon * (0.18 + R() * 0.4), W * (0.2 + R() * 0.2), spec.storm ? 0.1 : 0.32);
  // far mountain (Hokusai's), then ridges with mist between
  const peakX = W * (w.sun ? (w.sun.x < 0.5 ? 0.66 : 0.3) : 0.5);
  if (w.fuji) o += `<path d="M${r1(peakX - W * 0.34)} ${r1(horizon + 10)}Q${r1(peakX - W * 0.12)} ${r1(horizon - H * 0.06)} ${r1(peakX - W * 0.035)} ${r1(horizon - H * 0.2)}L${r1(peakX + W * 0.035)} ${r1(horizon - H * 0.2)}Q${r1(peakX + W * 0.14)} ${r1(horizon - H * 0.06)} ${r1(peakX + W * 0.34)} ${r1(horizon + 10)}Z" fill="${PAL.blue}" opacity=".8"/><path d="M${r1(peakX - W * 0.075)} ${r1(horizon - H * 0.16)}L${r1(peakX - W * 0.035)} ${r1(horizon - H * 0.2)}L${r1(peakX + W * 0.035)} ${r1(horizon - H * 0.2)}L${r1(peakX + W * 0.075)} ${r1(horizon - H * 0.16)}L${r1(peakX + W * 0.04)} ${r1(horizon - H * 0.145)}L${r1(peakX + W * 0.01)} ${r1(horizon - H * 0.17)}L${r1(peakX - W * 0.02)} ${r1(horizon - H * 0.14)}Z" fill="${PAL.paper}" opacity=".9"/>`;
  o += ridge(W, H, horizon - H * 0.03, H * 0.1, w.far, 9, 11, true, valley);
  o += mistBand('1', -80, W * 0.7, horizon - H * 0.035, H * 0.03, 3) + mistBand('2', W * 0.35, W + 80, horizon - H * 0.005, H * 0.026, 4);
  o += ridge(W, H, horizon + H * 0.01, H * 0.075, w.mid, 8, 5, true, valley);
  // small pines along the middle ridge
  const R2 = rng(33); let pines = '';
  for (let i = 0; i < 14; i++) { const x = R2() * W; pines += D.pine(x, horizon + H * 0.012 + R2() * 6, 0.28 + R2() * 0.14, w.near); }
  o += `<g opacity=".92">${pines}</g>${mistBand('3', -60, W * 0.5, horizon + H * 0.012, H * 0.022, 8)}`;
  o += ridge(W, H, horizon + H * 0.035, H * 0.05, w.near, 7, 21, true, valley);
  if (g.waterY != null) o += mistBand('7', -80, W + 80, valley - 6, H * 0.045, 17);
  if (g.waterY != null && valley < g.waterY) {
    const top = valley - 4; const nightW = w.name === 'night' || w.name === 'dusk'; const span = g.waterY - top;
    const fs = nightW ? `<stop offset="0" stop-color="#5A5683" stop-opacity=".95"/><stop offset=".3" stop-color="#2F4F86"/><stop offset="1" stop-color="${w.water[0]}"/>` : `<stop offset="0" stop-color="${PAL.paper}" stop-opacity=".9"/><stop offset=".35" stop-color="${PAL.pale}"/><stop offset="1" stop-color="${w.water[0]}"/>`;
    o += `<linearGradient id="far" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(top)}" x2="0" y2="${r1(g.waterY)}">${fs}</linearGradient><rect x="-20" y="${r1(top)}" width="${W + 40}" height="${r1(span + 2)}" fill="url(#far)"/>`;
    // the river seen along its length: foam-claw waves in rows, small and far away at the top, large near the road
    if (span > H * 0.1) for (let i = 0; i < 7; i++) {
      const f = (i + 0.5) / 7; const y = top + span * (0.14 + 0.84 * f); const pitch = (66 + f * 150) * Math.max(0.8, H / 768); const amp = (4 + f * 19) * Math.max(0.8, H / 768); const n = Math.ceil(W / pitch) + 2;
      o += `<g opacity="${r1(0.5 + f * 0.45)}" transform="translate(${r1(-pitch * (0.25 + (i % 3) * 0.3))} 0)">${waveRow(n, y, amp, nightW ? '#27478A' : PAL.blue, pitch, 90 + i)}</g>`;
    }
    for (let i = 0; i < 7; i++) o += `<path d="M${r1(R() * W)} ${r1(top + 8 + R() * (span - 12))}h${r1(40 + R() * 90)}" stroke="${PAL.paper}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
    if (nightW) { // the moon and the lantern string lie broken on the water
      if (w.moon) for (let i = 0; i < 11; i++) { const wd = 70 - i * 3.4; o += `<path d="M${r1(W * w.moon.x - wd / 2)} ${r1(top + 10 + i * span * 0.075)}q${r1(wd / 4)} ${i % 2 ? 5 : -5} ${r1(wd / 2)} 0t${r1(wd / 2)} 0" stroke="${PAL.paper}" stroke-width="${r1(5.4 - i * 0.34)}" fill="none" opacity="${r1(0.66 - i * 0.04)}" stroke-linecap="round"/>`; }
      if (w.name === 'night') for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; const x = W * t; for (let k = 0; k < 3; k++) o += `<path d="M${r1(x - 9 + k * 2)} ${r1(top + 14 + k * 17 + (i % 2) * 8)}q4.5 -4 9 0t9 0" stroke="${PAL.lantern}" stroke-width="${r1(3.4 - k * 0.7)}" fill="none" opacity="${r1(0.65 - k * 0.16)}" stroke-linecap="round"/>`; }
    }
    if (w.name === 'night' && spec.place === 'river') { // Yu on the far shore, every window lit
      const yy = top + 2; o += `<ellipse cx="${r1(W * 0.78)}" cy="${r1(yy - 14)}" rx="${r1(W * 0.3)}" ry="${r1(H * 0.07)}" fill="${PAL.lantern}" opacity=".34" filter="url(#soft)"/><g opacity=".96">${D.villageFar(W * 0.5, W + 10, yy, 21, true)}</g>`;
      for (let i = 0; i < 12; i++) o += `<circle cx="${r1(W * 0.5 + R() * W * 0.5)}" cy="${r1(yy - 18 - R() * 22)}" r="${r1(1.2 + R() * 1.6)}" fill="${PAL.lantern}" opacity=".85"/>`;
    }
  }
  // the gap: a river, or a gully full of cloud
  const gx0 = g.bankL - 40; const gw = g.bankR - g.bankL + 80;
  if (g.noGap) { /* a panel of the scroll cuts its own gaps */ }
  else if (g.waterY != null) {
    const wy = g.waterY;
    o += `<linearGradient id="wat" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(wy)}" x2="0" y2="${H}">${stops([[0, w.water[0]], [0.45, w.water[1]], [1, w.water[2]]])}</linearGradient>
<rect x="${r1(gx0)}" y="${r1(wy)}" width="${r1(gw)}" height="${r1(H - wy + 4)}" fill="url(#wat)"/>${seigaiha(gx0, wy, gw, H - wy + 4)}
<rect x="${r1(gx0)}" y="${r1(wy)}" width="${r1(gw)}" height="5" fill="${PAL.pale}" opacity=".55"/>`;
    if (w.moon) { let rf = ''; for (let i = 0; i < 9; i++) rf += `<path d="M${r1(W * w.moon.x - 70 + i * 4)} ${r1(wy + 14 + i * 22)}q35 ${i % 2 ? 6 : -6} 70 0" stroke="${PAL.paper}" stroke-width="${r1(5 - i * 0.35)}" fill="none" opacity="${r1(0.62 - i * 0.05)}" stroke-linecap="round"/>`; o += `<g clip-path="url(#gapclip)">${rf}</g>`; }
  } else {
    o += `<linearGradient id="gul" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(g.deckY - H * 0.16)}" x2="0" y2="${H}">${stops([[0, '#C9DCDC00'], [0.16, '#C9DCDCC0'], [0.32, PAL.pale], [0.62, PAL.blue], [1, PAL.prus]])}</linearGradient>
<rect x="-20" y="${r1(g.deckY - H * 0.16)}" width="${W + 40}" height="${r1(H - g.deckY + H * 0.16 + 4)}" fill="url(#gul)"/>`;
    // far crags in the gully, cloud sea at the bottom
    o += ridge(W, H, g.deckY + H * 0.22, H * 0.12, w.mid, 5, 41, false).replace('<path', `<path clip-path="url(#gapclip)" opacity=".5"`);
    { const Rg = rng(77); let crags = ''; for (let i = 0; i < 4; i++) { const cx = gx0 + gw * (0.12 + i * 0.24 + Rg() * 0.08); const ch = H * (0.16 + Rg() * 0.14); const cw = 36 + Rg() * 44; const by = g.deckY + H * 0.4; crags += `<path d="M${r1(cx - cw)} ${r1(by)}L${r1(cx - cw * 0.5)} ${r1(by - ch * 0.7)}L${r1(cx - cw * 0.2)} ${r1(by - ch)}L${r1(cx + cw * 0.15)} ${r1(by - ch * 0.92)}L${r1(cx + cw * 0.5)} ${r1(by - ch * 0.55)}L${r1(cx + cw)} ${r1(by)}Z" fill="${i % 2 ? w.mid : w.far}" stroke="${K}" stroke-width="2" stroke-opacity=".5" opacity=".75"/><path d="M${r1(cx - cw * 0.3)} ${r1(by - ch * 0.8)}l${r1(cw * 0.2)} ${r1(ch * 0.5)}" stroke="${PAL.paper}" stroke-width="3" opacity=".4"/>`; } o += `<g clip-path="url(#gapclip)">${crags}</g>`; }
    o += `<g clip-path="url(#gapclip)">${mistBand('4', gx0 - 60, gx0 + gw + 60, g.deckY + H * 0.16, H * 0.035, 12)}${mistBand('5', gx0 - 60, gx0 + gw + 60, g.deckY + H * 0.3, H * 0.04, 13)}${mistBand('6', gx0 - 60, gx0 + gw + 60, g.deckY + H * 0.46, H * 0.05, 14)}</g>`;
  }
  return `<clipPath id="gapclip"><rect x="${r1(gx0)}" y="0" width="${r1(gw)}" height="${H}"/></clipPath>${o}`;
}

/** The ground profile of a bank: flat near the bridge, rising away like a hillside. */
export function landTop(side, g, W, H, seed = 3) {
  const plateau = g.K * 0.9; const rise = H * (W > H ? 0.1 : 0.07);
  return (x) => {
    const d = side === 'L' ? g.bankL - x : x - g.bankR; if (d <= 0) return g.deckY;
    const t = clamp((d - plateau) / (W * 0.34), 0, 1); const s = t * t * (3 - 2 * t);
    return g.deckY - rise * s - Math.sin(x * 0.012 + seed) * 6 * s - Math.sin(x * 0.031 + seed * 2) * 2.4 * s;
  };
}

function rim(w, side) { // the side of the bank face that catches the light
  if (w.light === 'left') return side === 'R'; if (w.light === 'right') return side === 'L'; return true;
}

function layerB(w, spec, g) {
  const { W, H, pz } = spec; const R = rng(spec.seed || 7); let o = '';
  const bank = (side) => {
    const top = landTop(side, g, W, H, side === 'L' ? 1.3 : 4.1); const edge = side === 'L' ? g.bankL : g.bankR;
    const x0 = side === 'L' ? -30 : g.bankR; const x1 = side === 'L' ? g.bankL : W + 30;
    const pts = []; for (let x = x0; x <= x1; x += 14) pts.push([x, top(x)]); if (pts[pts.length - 1][0] !== x1) pts.push([x1, top(x1)]);
    const dir = side === 'L' ? 1 : -1; const face = [];
    for (let y = g.deckY + 24, i = 0; y < H + 60; y += 38, i++) face.push([edge + dir * (R() * 6 - 4 + (i % 3 === 1 ? 7 : 0)), y]);
    let d;
    if (side === 'L') d = `M-30 ${H + 40}L-30 ${r1(top(-30))}${pts.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}Q${r1(edge + 3)} ${r1(g.deckY + 1)} ${r1(edge + 1)} ${r1(g.deckY + 22)}${face.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}L${r1(edge)} ${H + 40}Z`;
    else d = `M${W + 30} ${H + 40}L${W + 30} ${r1(top(W + 30))}${pts.slice().reverse().map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}Q${r1(edge - 3)} ${r1(g.deckY + 1)} ${r1(edge - 1)} ${r1(g.deckY + 22)}${face.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}L${r1(edge)} ${H + 40}Z`;
    const id = `land${side}`; const lit = rim(w, side);
    let s = `<linearGradient id="lg${side}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(g.deckY - H * 0.1)}" x2="0" y2="${H}"><stop offset="0" stop-color="${w.rock}"/><stop offset=".3" stop-color="${w.rock}"/><stop offset="1" stop-color="${PAL.deep}" stop-opacity=".8"/></linearGradient>`;
    s += `<clipPath id="${id}"><path d="${d}Z"/></clipPath><g filter="url(#carve)"><path d="${d}Z" fill="${w.rock}" stroke="${K}" stroke-width="3"/></g><g clip-path="url(#${id})"><rect x="${r1(x0 - 40)}" y="${r1(g.deckY - H * 0.12)}" width="${W + 120}" height="${H * 1.3}" fill="url(#lg${side})"/>`;
    // strata: courses of cut stone, each block a little lighter or darker, with a carved keyline
    for (let y = g.deckY + 22, row = 0; y < H + 40; row++) {
      const hgt = 40 + R() * 26; let x = x0 - 40 - R() * 60; s += `<rect x="${r1(x0 - 40)}" y="${r1(y)}" width="${W + 120}" height="${r1(hgt)}" fill="${row % 2 ? PAL.paper : PAL.deep}" opacity="${r1(0.04 + R() * 0.05)}"/>`;
      let blocks = '';
      while (x < W + 80) { const bw = 70 + R() * 110; const r = 7 + R() * 5; const j = () => (R() - 0.5) * 5; const bx = x; const by = y + j(); const tone = R();
        blocks += `<path d="M${r1(bx + r)} ${r1(by)}H${r1(bx + bw - r)}Q${r1(bx + bw + j())} ${r1(by + j())} ${r1(bx + bw)} ${r1(by + r)}V${r1(by + hgt - r)}Q${r1(bx + bw)} ${r1(by + hgt + j())} ${r1(bx + bw - r)} ${r1(by + hgt)}H${r1(bx + r)}Q${r1(bx)} ${r1(by + hgt)} ${r1(bx)} ${r1(by + hgt - r)}V${r1(by + r)}Q${r1(bx)} ${r1(by)} ${r1(bx + r)} ${r1(by)}Z" fill="${tone > 0.5 ? PAL.paper : PAL.deep}" fill-opacity="${r1(0.03 + tone * 0.13)}" stroke="${K}" stroke-width="${r1(1.4 + R() * 1.2)}" stroke-opacity="${r1(0.32 + R() * 0.26)}"/>`;
        if (R() > 0.6) blocks += `<path d="M${r1(bx + 10)} ${r1(by + 8)}h${r1(bw * 0.4)}" stroke="${PAL.paper}" stroke-width="2.4" stroke-linecap="round" opacity=".16"/>`;
        x += bw + 2 + R() * 3; }
      s += `<g filter="url(#carve)">${blocks}</g>`; y += hgt + 1; }
    // a warm wash down the lit face, and a thin waterfall on the far bank where the stream is fed from above
    s += `<linearGradient id="wash${side}" gradientUnits="userSpaceOnUse" x1="${r1(edge)}" y1="0" x2="${r1(edge - dir * W * 0.26)}" y2="0"><stop offset="0" stop-color="${PAL.pink}" stop-opacity="${lit ? 0.4 : 0.08}"/><stop offset="1" stop-color="${PAL.pink}" stop-opacity="0"/></linearGradient><rect x="${r1(Math.min(edge, edge - dir * W * 0.26))}" y="${r1(g.deckY)}" width="${r1(W * 0.26)}" height="${r1(H)}" fill="url(#wash${side})"/>`;
    if (side === 'R' && (w.name === 'morning' || w.name === 'late afternoon') && W - g.bankR > 200) {
      const fx = g.bankR + Math.min(150, (W - g.bankR) * 0.42); const f0 = top(fx) + 14; let fs = `<path d="M${r1(fx - 9)} ${r1(f0)}L${r1(fx + 9)} ${r1(f0)}L${r1(fx + 6)} ${H + 10}L${r1(fx - 6)} ${H + 10}Z" fill="${PAL.pale}" stroke="${K}" stroke-width="2.4" opacity=".92"/>`;
      for (let k = 0; k < 5; k++) fs += `<path d="M${r1(fx - 5 + k * 2.6)} ${r1(f0 + 6)}V${r1(H * (0.5 + R() * 0.45))}" stroke="${PAL.paper}" stroke-width="1.6" stroke-dasharray="${r1(10 + R() * 18)} ${r1(8 + R() * 14)}" opacity=".85"/>`;
      s += `<g>${fs}</g>`;
    }
    for (let i = 0; i < 9; i++) s += `<ellipse cx="${r1(Math.abs(edge - dir * R() * W * 0.32))}" cy="${r1(g.deckY + 40 + R() * (H - g.deckY))}" rx="${r1(30 + R() * 60)}" ry="${r1(10 + R() * 20)}" fill="${PAL.deep}" opacity="${r1(0.08 + R() * 0.12)}"/>`;
    // faceted chunks of stone, moss along the strata, thin cracks, roots hanging under the grass
    for (let i = 0; i < 22; i++) { const cx = edge - dir * (R() * W * 0.26); const cy = g.deckY + 26 + R() * (H - g.deckY); const n = 4 + Math.floor(R() * 2); let pd = ''; for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + R() * 0.8; const rr = 22 + R() * 56; pd += `${k ? 'L' : 'M'}${r1(cx + Math.cos(a) * rr * 1.5)} ${r1(cy + Math.sin(a) * rr * 0.7)}`; } s += `<path d="${pd}Z" fill="${R() > 0.5 ? PAL.paper : PAL.deep}" opacity="${r1(0.05 + R() * 0.1)}"/>`; if (i % 3 === 0) s += `<path d="M${r1(cx - 20)} ${r1(cy)}l${r1(14 + R() * 20)} ${r1(R() * 26 - 6)}l${r1(R() * 18)} ${r1(10 + R() * 16)}" stroke="${K}" stroke-width="1.6" fill="none" opacity=".4" stroke-linecap="round"/>`; }
    for (let i = 0; i < 12; i++) { const mx = edge - dir * (R() * W * 0.3); const my = g.deckY + 34 + R() * (H * 0.55); s += `<path d="M${r1(mx - 36)} ${r1(my)}q18 -14 40 -6q18 -4 30 6q-30 6 -70 0Z" fill="${PAL.pine}" opacity="${r1(0.28 + R() * 0.2)}"/>`; }
    for (let i = 0; i < 18; i++) { const rx = edge - dir * (R() * W * 0.3 + 6); const ry = top(rx) + 18; s += `<path d="M${r1(rx)} ${r1(ry)}q${r1(R() * 10 - 5)} ${r1(14 + R() * 20)} ${r1(R() * 12 - 6)} ${r1(26 + R() * 30)}" stroke="${PAL.pine}" stroke-width="${r1(2 + R() * 2)}" fill="none" stroke-linecap="round" opacity=".8"/>`; }
    // rim light that follows the face, and shade on the dark side
    const fd = `M${r1(edge + dir * 0)} ${r1(g.deckY + 22)}${face.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('')}`;
    if (lit) s += `<path d="${fd}" stroke="${PAL.pink}" stroke-width="26" fill="none" opacity=".38"/><path d="${fd}" stroke="${PAL.paper}" stroke-width="9" fill="none" opacity=".4"/>`;
    else s += `<path d="${fd}" stroke="${PAL.deep}" stroke-width="40" fill="none" opacity=".3"/>`;
    s += `<g>${D.woodGrain(Math.min(edge, edge - dir * W * 0.34), g.deckY + 20, W * 0.34 + 20, H - g.deckY + 40, (side === 'L' ? 11 : 23) + (spec.seed || 0), { op: w.name === 'night' || w.name === 'dusk' ? 0.34 : 0.3 })}</g><rect x="${r1(x0 - 40)}" y="${r1(g.deckY - 20)}" width="${W + 120}" height="${H * 1.2}" filter="url(#grainF)" opacity=".5"/></g>`;
    // grass cap along the top of the bank
    const cap = `M${r1(pts[0][0])} ${r1(pts[0][1] - 2)}${pts.map(([x, y]) => `L${r1(x)} ${r1(y - 2)}`).join('')}L${r1(pts[pts.length - 1][0])} ${r1(pts[pts.length - 1][1] + 22)}${pts.slice().reverse().map(([x, y], i) => `L${r1(x)} ${r1(y + 18 + ((i * 7) % 11))}`).join('')}Z`;
    s += `<g filter="url(#carve)"><path d="${cap}" fill="${w.name === 'night' || w.name === 'dusk' ? PAL.celMid : PAL.cel}" stroke="${K}" stroke-width="3"/></g>`;
    let tufts = ''; for (let x = x0; x < x1; x += 26 + R() * 30) tufts += D.tuft(x, top(x) + 8, R);
    s += `<g opacity=".95">${tufts}</g>`;
    return { svg: s, top };
  };
  const L = bank('L'); const Rb = bank('R');
  // set dressing behind the bank faces' tops
  const dressBank = (side, topf) => {
    const edge = side === 'L' ? g.bankL : g.bankR; const dir = side === 'L' ? -1 : 1; const room = side === 'L' ? g.bankL : W - g.bankR; let s = '';
    const at = (d) => edge + dir * d;
    const put = (fn, d, ...a) => { const x = at(d); if (x < 10 || x > W - 10) return; s += fn(x, topf(x) + 4, ...a); };
    const u = g.K; const place = spec.place || 'asa';
    if (place === 'asa') { put(D.house, u * 2.3, 1.15, 0); if (room > u * 3.9) put(D.house, u * 3.9, 0.9, 1); put(D.pine, u * 1.5, 1.1); if (room > u * 5.2) put(D.pine, u * 5.1, 0.85); if (side === 'R') put(D.stoneLantern, u * 1.1, 1.0, spec.lit); put(D.pine, Math.min(room - 30, u * 6.2), 1.4); }
    if (place === 'mill') { if (side === 'L') { put(D.mill, u * 2.9, 1.15); put(D.pine, u * 1.5, 1.0); } else { put(D.house, u * 2.2, 1.05, 2); put(D.pine, u * 1.2, 1.2); put(D.pine, u * 3.8, 0.9); } }
    if (place === 'gully' || place === 'cliffs') { put(D.crookedPine, u * 1.2, 1.25, side === 'L' ? 1 : -1); if (room > u * 3) put(D.crookedPine, u * 3.4, 0.9, side === 'L' ? 1 : -1); if (place === 'cliffs') { put(D.maple, u * 2.2, 1.3, side === 'L' ? 3 : 8); if (room > u * 4.2) put(D.maple, u * 4.4, 1.0, 5); } else { put(D.pine, u * 2.4, 0.9); put(D.stoneLantern, u * 0.9, 0.8); } }
    if (place === 'moon') { put(D.stoneLantern, u * 1.0, 1.1, true); put(D.pine, u * 2.2, 1.2); if (room > u * 3.6) put(D.house, u * 3.6, 0.95, 3, true); put(D.pine, u * 4.6, 0.9); s += D.reeds(at(u * 0.5), topf(at(u * 0.5)) + 8, 6, 60, 4 + (side === 'L' ? 1 : 2)); }
    if (place === 'river') { if (side === 'L') { put(D.house, u * 2.4, 1.1, 0, true); put(D.pine, u * 1.3, 1.0); put(D.stoneLantern, u * 0.9, 0.9, true); } else { s += D.villageFar(g.bankR + u * 0.8, W + 10, topf(g.bankR + u * 1.5) + 6, 21, true); s += D.house(g.bankR + u * 1.6, topf(g.bankR + u * 1.6) + 4, 0.95, 1, true); } }
    return `<g filter="url(#carve)">${s}</g>`;
  };
  // the bank itself first, then houses and trees on it
  o += L.svg + Rb.svg + dressBank('L', L.top) + dressBank('R', Rb.top);
  // rocks, ledges, towers: what the pegs stand on
  if (pz) o += rocks(w, spec, g, R);
  return `<clipPath id="gapclip"><rect x="${r1(g.bankL - 40)}" y="0" width="${r1(g.bankR - g.bankL + 80)}" height="${H}"/></clipPath>${o}`;
}

/** What every rock peg stands on, drawn from the puzzle's story (docs/DESIGN.md 6.5). */
export function rocks(w, spec, g, R) {
  const { pz, H } = spec; let s = ''; const at = (p) => ({ x: g.ox + p.x * g.K, y: g.deckY - p.y * g.K });
  const [b0, b1] = pz.banks; const u = g.K;
  const slab = (cx, y, side) => { const dir = side === 'L' ? 1 : -1; const x = cx; return `<path d="M${r1(x - dir * 10)} ${r1(y)}L${r1(x + dir * u * 0.42)} ${r1(y + 2)}L${r1(x + dir * u * 0.36)} ${r1(y + u * 0.2)}L${r1(x - dir * 10)} ${r1(y + u * 0.3)}Z" fill="${PAL.stone}" stroke="${K}" stroke-width="2.8"/><path d="M${r1(x)} ${r1(y + 3)}H${r1(x + dir * u * 0.38)}" stroke="${PAL.paper}" stroke-width="2.4" opacity=".6"/>`; };
  for (const p of pz.pegs) {
    if (!p.fix || p.id === 'L' || p.id === 'R') continue; const q = at(p);
    if (pz.id === 'the-lantern-supper' && p.id === 'm') {
      const wd = u * 1.15; const sil = `M${r1(q.x - wd / 2)} ${H + 20}L${r1(q.x - wd / 2 + 4)} ${r1(q.y + 30)}Q${r1(q.x - wd / 2)} ${r1(q.y + 8)} ${r1(q.x - wd * .3)} ${r1(q.y + 2)}L${r1(q.x + wd * .3)} ${r1(q.y + 2)}Q${r1(q.x + wd / 2)} ${r1(q.y + 8)} ${r1(q.x + wd / 2 - 4)} ${r1(q.y + 30)}L${r1(q.x + wd / 2)} ${H + 20}Z`;
      s += `<clipPath id="pier"><path d="${sil}"/></clipPath><path d="${sil}" fill="${PAL.stone}" stroke="${K}" stroke-width="3.2"/><g clip-path="url(#pier)">`;
      // courses of cut stone, each block its own tone with a carved keyline, the river-wet foot darker
      for (let y = q.y + 4, row = 0; y < H + 20; row++) {
        const hh = u * 0.27 + R() * 7; let x = q.x - wd / 2 - (row % 2 ? wd * 0.22 : R() * 6);
        while (x < q.x + wd / 2 + 4) { const bw = wd * (0.34 + R() * 0.24); const tone = R(); s += `<path d="M${r1(x + 4)} ${r1(y)}H${r1(x + bw - 4)}Q${r1(x + bw)} ${r1(y)} ${r1(x + bw)} ${r1(y + 4)}V${r1(y + hh - 4)}Q${r1(x + bw)} ${r1(y + hh)} ${r1(x + bw - 4)} ${r1(y + hh)}H${r1(x + 4)}Q${r1(x)} ${r1(y + hh)} ${r1(x)} ${r1(y + hh - 4)}V${r1(y + 4)}Q${r1(x)} ${r1(y)} ${r1(x + 4)} ${r1(y)}Z" fill="${tone > 0.5 ? PAL.paper : PAL.deep}" fill-opacity="${r1(0.04 + tone * 0.16)}" stroke="${K}" stroke-width="${r1(1.8 + R() * 0.9)}"/><path d="M${r1(x + 7)} ${r1(y + 5)}h${r1(bw * 0.4)}" stroke="${PAL.paper}" stroke-width="2.2" stroke-linecap="round" opacity=".28"/>`; if (R() > 0.7) s += `<path d="M${r1(x + 4)} ${r1(y + 1)}q${r1(bw * .25)} -9 ${r1(bw * .5)} -2q${r1(bw * .2)} -6 ${r1(bw * .4)} 3Z" fill="${PAL.pine}" opacity=".7"/>`; x += bw + 1.5; }
        y += hh + 1.5; }
      s += `<rect x="${r1(q.x - wd / 2)}" y="${r1(q.y + (H - q.y) * 0.62)}" width="${r1(wd)}" height="${r1(H)}" fill="${PAL.deep}" opacity=".3"/><rect x="${r1(q.x + wd * .18)}" y="${r1(q.y)}" width="${r1(wd * .4)}" height="${r1(H)}" fill="${PAL.deep}" opacity=".18"/><rect x="${r1(q.x - wd / 2)}" y="${r1(q.y)}" width="${r1(wd * .16)}" height="${r1(H)}" fill="${PAL.pink}" opacity=".22"/></g>`;
      s += `<path d="${sil.replace(/Z$/, '')}" fill="none" stroke="${K}" stroke-width="3.2"/><path d="M${r1(q.x - wd * .45)} ${r1(q.y + 6)}H${r1(q.x + wd * .45)}" stroke="${PAL.paper}" stroke-width="3" opacity=".55"/>`;
      // a shimenawa rope around the pier with paper streamers, and a small lantern hung from it
      const ry = q.y + u * 0.78; s += `<path d="M${r1(q.x - wd / 2 - 2)} ${r1(ry)}Q${r1(q.x)} ${r1(ry + 9)} ${r1(q.x + wd / 2 + 2)} ${r1(ry)}" stroke="${K}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${r1(q.x - wd / 2 - 2)} ${r1(ry)}Q${r1(q.x)} ${r1(ry + 9)} ${r1(q.x + wd / 2 + 2)} ${r1(ry)}" stroke="${PAL.straw}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="7 3"/>`;
      for (const f of [0.22, 0.5, 0.78]) { const sx = q.x - wd / 2 + wd * f; const sy = ry + 4.5 * (1 - Math.abs(f - 0.5) * 2) * 2 + 3; s += `<path d="M${r1(sx)} ${r1(sy)}l-5 8l6 3l-6 8l6 3" fill="${PAL.paper}" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/>`; }
      s += D.lanternPaper(q.x + wd * 0.34, ry + u * 0.34, u * 0.11, true) + `<circle cx="${r1(q.x + wd * 0.34)}" cy="${r1(ry + u * 0.34)}" r="${r1(u * 0.32)}" fill="${PAL.lantern}" opacity=".22"/>`;
      s += `<path d="M${r1(q.x - u * .3)} ${r1(q.y + 4)}l-2 ${r1(-u * .28)}l6 -6l4 ${r1(u * .26)}Z M${r1(q.x + u * .24)} ${r1(q.y + 4)}l4 ${r1(-u * .22)}l5 3l-2 ${r1(u * .2)}Z" fill="#8a6a46" stroke="${K}" stroke-width="2.4"/>`;
    } else if (pz.id === 'the-vine-road' && /^D[17]$/.test(p.id)) {
      const wd = u * 0.95;
      s += `<path d="M${r1(q.x - wd / 2)} ${H + 20}L${r1(q.x - wd / 2 + 6)} ${r1(q.y + 10)}L${r1(q.x + wd / 2 - 6)} ${r1(q.y + 10)}L${r1(q.x + wd / 2)} ${H + 20}Z" fill="${w.rock}" stroke="${K}" stroke-width="3"/>`;
      s += `<path d="M${r1(q.x - wd / 2 + 3)} ${r1(q.y + 10)}H${r1(q.x + wd / 2 - 3)}" stroke="${PAL.pink}" stroke-width="4" opacity=".5"/>`;
      for (let i = 0; i < 6; i++) s += `<path d="M${r1(q.x - wd / 2 + 8)} ${r1(q.y + 40 + i * 34)}h${r1(wd - 16)}" stroke="${K}" stroke-width="1.8" opacity=".4"/>`;
    } else if (/^P\d$/.test(p.id) && pz.id === 'the-vine-road') {
      const base = at(pz.pegs.find((e) => e.id === (p.id === 'P1' ? 'D1' : 'D7')));
      s += D.tower(q.x, q.y, base.y + 4, u * 0.55);
    } else if (/^a[LR]$/.test(p.id)) {
      const base = g.deckY; s += `<path d="M${r1(q.x)} ${r1(base + 6)}V${r1(q.y)}" stroke="${K}" stroke-width="15" stroke-linecap="round"/><path d="M${r1(q.x)} ${r1(base + 6)}V${r1(q.y)}" stroke="#8a6a46" stroke-width="10" stroke-linecap="round"/>`;
      for (let y = q.y + 14; y < base - 10; y += u * 0.7) s += `<rect x="${r1(q.x - 9)}" y="${r1(y)}" width="18" height="8" fill="#5a5f70" stroke="${K}" stroke-width="2"/>`;
      s += `<rect x="${r1(q.x - 13)}" y="${r1(q.y - 6)}" width="26" height="10" fill="#5a5f70" stroke="${K}" stroke-width="2.4"/>`;
    } else if (/^F\d/.test(p.id)) {
      const side = p.x <= b0 + 1e-6 ? 'L' : 'R'; const dir = side === 'L' ? 1 : -1;
      if (p.fix === 'roll') { s += `<path d="M${r1(q.x - dir * 30)} ${r1(q.y + 24)}Q${r1(q.x)} ${r1(q.y - 26)} ${r1(q.x + dir * u * 0.9)} ${r1(q.y + 24)}Z" fill="#7b6e5a" stroke="${K}" stroke-width="3"/>${D.reeds(q.x + dir * u * 0.4, q.y + 14, 7, 54, 70 + (side === 'L' ? 0 : 5))}`; }
      else s += `<path d="M${r1(q.x - dir * 14)} ${r1(q.y - 8)}L${r1(q.x + dir * u * 0.7)} ${r1(q.y - 4)}Q${r1(q.x + dir * u * 0.85)} ${r1(q.y + 16)} ${r1(q.x + dir * u * 0.6)} ${r1(q.y + 30)}L${r1(q.x - dir * 14)} ${r1(q.y + 30)}Z" fill="${PAL.stone}" stroke="${K}" stroke-width="3"/><path d="M${r1(q.x)} ${r1(q.y - 4)}H${r1(q.x + dir * u * 0.6)}" stroke="${PAL.paper}" stroke-width="2.4" opacity=".6"/>`;
    } else if (pz.workshop && (p.x <= b0 + 1e-6 || p.x >= b1 - 1e-6) && p.y > 0) {
      if (p.y === 3) { const top = q.y; s += `<path d="M${r1(q.x)} ${r1(g.deckY + 6)}V${r1(top)}" stroke="${K}" stroke-width="15" stroke-linecap="round"/><path d="M${r1(q.x)} ${r1(g.deckY + 6)}V${r1(top)}" stroke="#8a6a46" stroke-width="10" stroke-linecap="round"/>`; for (let y = top + 14; y < g.deckY - 10; y += u * 0.75) s += `<rect x="${r1(q.x - 9)}" y="${r1(y)}" width="18" height="8" fill="#5a5f70" stroke="${K}" stroke-width="2"/>`; }
    } else if (p.x <= b0 + 1e-6 || p.x >= b1 - 1e-6) {
      s += slab(q.x, q.y, p.x <= b0 + 1e-6 ? 'L' : 'R');
    } else {
      const wd = u * 0.95; const ht = Math.min(u * 0.9, H - q.y + 6);
      s += D.boulder(q.x, q.y + ht * 0.82, wd, ht * 1.02, p.id.length * 7 + Math.round(p.x * 13));
    }
  }
  return `<g>${s}</g>`;
}

/** The frame in front of everything: dark bank, bamboo, a branch. Kept at the edges so the board stays clear. */
function layerFg(w, spec, g) {
  const { W, H } = spec; const R = rng(55); let o = '';
  const band = (side) => { const x0 = side === 'L' ? 0 : W; const dir = side === 'L' ? 1 : -1; const wd = Math.min(W * 0.2, g.K * 1.1); return `<path d="M${x0} ${H}L${x0} ${r1(H - 150)}Q${r1(x0 + dir * wd * .4)} ${r1(H - 180)} ${r1(x0 + dir * wd * .7)} ${r1(H - 150)}Q${r1(x0 + dir * wd * 1.1)} ${r1(H - 128)} ${r1(x0 + dir * wd * 1.3)} ${r1(H - 100)}L${r1(x0 + dir * wd * 1.3)} ${H}Z" fill="${PAL.deep}" stroke="${K}" stroke-width="3"/>`; };
  o += `<g filter="url(#carve)">${band('L')}${band('R')}</g>`;
  const side = (n) => (n === 'L' ? 0 : W);
  const edgeStalk = (x, h, wd) => D.bambooStalk(x, H - h, H, wd);
  if (spec.fg === 'bamboo' || !spec.fg) {
    o += `<g filter="url(#carve)">${edgeStalk(W * 0.012 + 8, H * 0.52, 22)}${edgeStalk(W * 0.012 + 50, H * 0.42, 15)}${edgeStalk(W - 34, H * 0.6, 22)}</g>`;
    for (let i = 0; i < 8; i++) o += D.bambooLeaf(40, H - H * 0.42 + i * 20, 60 + R() * 38, -40 - R() * 60) + D.bambooLeaf(W - 22, H - H * 0.46 + i * 22, 60 + R() * 38, 200 + R() * 60);
    if (w.name === 'dawn') o += `<g filter="url(#carve)">${spec.blossom === 'left' ? D.blossomBranch(-14, H * 0.2, W * 0.3, H * 0.3, 9, 24) : D.blossomBranch(W + 14, H * 0.2, W * 0.68, H * 0.3, 9, 26)}</g>`;
  }
  if (spec.fg === 'maple') {
    o += `<path d="M${W + 14} ${H * 0.18}Q${W * 0.86} ${H * 0.2} ${W * 0.74} ${H * 0.28}T${W * 0.64} ${H * 0.36}" stroke="#3a2a22" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 26; i++) { const t = R(); const x = W - 20 - t * W * 0.34 + (R() - 0.5) * 36; const y = H * 0.19 + t * H * 0.17 + R() * 34; o += `<path d="M0 0Q8-14 18 0Q8 4 0 0Z" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(R() * 360)}) scale(${r1(1 + R())})" fill="${i % 3 ? PAL.ver : '#E5603D'}" stroke="${K}" stroke-width="1.8"/>`; }
    o += `<g filter="url(#carve)">${edgeStalk(W * 0.01 + 10, H * 0.4, 18)}</g>`;
  }
  if (spec.fg === 'reeds') { o += D.reeds(40, H + 4, 14, H * 0.24, 3) + D.reeds(W - 50, H + 4, 14, H * 0.28, 8) + D.reeds(110, H + 4, 6, H * 0.14, 5); }
  if (spec.fg === 'pine') {
    o += `<path d="M-14 ${H * 0.1}Q${W * 0.1} ${H * 0.12} ${W * 0.2} ${H * 0.24}" stroke="#2c2230" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    for (const [x, y, s] of [[0.06, 0.12, 1], [0.13, 0.17, 0.9], [0.19, 0.23, 0.8]]) o += `<path d="M${r1(W * x - 60)} ${r1(H * y + 10)}Q${r1(W * x)} ${r1(H * y - 30)} ${r1(W * x + 70)} ${r1(H * y + 14)}Q${r1(W * x)} ${r1(H * y + 8)} ${r1(W * x - 60)} ${r1(H * y + 10)}Z" fill="${PAL.pine}" stroke="${K}" stroke-width="2.6" transform="scale(${s})" transform-origin="${r1(W * x)} ${r1(H * y)}"/>`;
    o += `<g filter="url(#carve)">${edgeStalk(W - 40, H * 0.38, 16)}</g>`;
  }
  if (spec.fg === 'lanterns') {
    let str = `<path d="M-10 ${H * 0.1}Q${W * 0.5} ${H * 0.2} ${W + 10} ${H * 0.09}" stroke="${K}" stroke-width="3" fill="none"/>`;
    for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8; const x = W * t; const y = lerp(H * 0.1, H * 0.09, t) + Math.sin(t * Math.PI) * H * 0.077; const safe = (x < 90 || x > W - 250) ? Math.max(0, 128 - (y + 28)) : 0; str += D.lanternPaper(x, y + 28 + safe, 16 + (i % 2) * 2, true); } // lanterns stay clear of the corner buttons and their words
    o += str; o += `<g filter="url(#carve)">${edgeStalk(W * 0.01 + 10, H * 0.45, 20)}${edgeStalk(W - 34, H * 0.5, 20)}</g>` + D.reeds(100, H + 4, 8, H * 0.13, 3);
  }
  return o;
}

export function sceneGeometry(lay, pz, W, H) {
  const [b0, b1] = pz.banks; const bankL = lay.ox + b0 * lay.K; const bankR = lay.ox + b1 * lay.K;
  const waterY = pz.water == null ? null : lay.oy - pz.water * lay.K;
  return { deckY: lay.oy, bankL, bankR, waterY, K: lay.K, ox: lay.ox, floorY: lay.oy - pz.floor * lay.K };
}

/** All three baked layers and the numbers the live layers need. `spec` = { world, W, H, pz, lay, place, storm, fg, lit, seed }. */
export function buildLayers(spec) {
  const w = WORLD[spec.world] || WORLD[1]; const g = spec.geo ? { ...spec.geo } : sceneGeometry(spec.lay, spec.pz, spec.W, spec.H);
  const a = layerA(w, spec, g); const b = layerB(w, spec, g); const fg = layerFg(w, { ...spec, fg: spec.fg || fgFor(spec.world) }, g);
  return { a, b, fg, g, w };
}
export const fgFor = (world) => ({ 1: 'bamboo', 2: 'reeds', 3: 'pine', 4: 'maple', 5: 'reeds', 6: 'lanterns' }[world] || 'bamboo');
