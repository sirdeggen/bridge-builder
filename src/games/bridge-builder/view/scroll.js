// Her scroll: a washi river map from Asa to Yu, unrolled between two wooden rollers. The river wanders across the road
// and every bridge she has built stands on its crossing, small, in vermilion lacquer, exactly as she built it
// (docs/DESIGN.md 5.1). Tap a bridge to go and look at it closely.
import { bake } from '../art/bake.js';
import { paintBridge } from '../art/bridge.js';
import { svgEl } from '../art/pieces.js';
import { PAL, rng, r1 } from '../art/palette.js';
import * as D from '../art/dress.js';
import { lanternPaper } from '../art/dress.js';
import { seal } from '../art/seal.js';
import { person, tama } from '../art/people.js';
import { ORDER, puzzleFor, toM, hydrate, puzzleById } from '../puzzles.js';
import { CHAPTERS, UI, WORDS, WORD_ORDER } from '../story.js';
import { chapterOf } from '../save.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';

const K = PAL.key; const NS = 'http://www.w3.org/2000/svg';
/** The crossings on the road, in order. The storm mends the cart truss, so it shares that crossing. */
export const SITE_IDS = ORDER.filter((id) => id !== 'the-storm');
const PLACE_LABEL = { 1: 'The Brook', 2: 'The Mill Stream', 3: 'The Gully', 4: 'The Cliffs', 5: 'Moon Crossing', 6: 'The Great River' };

/** How many crossings in each row of the serpentine road. Middle rows are odd so the river can follow the road round every bend. */
export function rowCounts(rows, n = SITE_IDS.length) {
  const fixed = { 1: [n], 2: [Math.ceil(n / 2), Math.floor(n / 2)], 3: [5, 5, 4], 4: [4, 5, 3, 2], 5: [3, 3, 3, 3, 2], 6: [3, 3, 3, 3, 1, 1] }[rows];
  return fixed && fixed.reduce((a, b) => a + b, 0) === n ? fixed : [n];
}

/**
 * The geometry of the map for a paper PW by PH: the rows of the road, where each crossing is, and the river that
 * wanders across the road from one plateau to the other at every crossing.
 */
export function mapGeometry(PW, PH, phone) {
  const per = phone ? 118 : PW > PH ? 146 : 128; const rows = Math.max(3, Math.min(5, Math.ceil(SITE_IDS.length / Math.max(2, Math.floor((PW - 90) / per)))));
  const counts = rowCounts(rows); const R = counts.length; const top = phone ? 22 : 30; const rowH = (PH - top - 16) / R;
  const A = rowH * (phone ? 0.27 : 0.235); const wR = rowH * (phone ? 0.24 : 0.22); const r = Math.max(22, Math.min(rowH / 2, 70)); const pad = r + A + wR * 1.1 + (phone ? 4 : 10); const xL = pad; const xR = PW - pad;
  const ys = counts.map((_, i) => top + rowH * (i + 0.5)); const sites = []; const rowsInfo = [];
  let k = 0;
  counts.forEach((n, i) => {
    const dir = i % 2 === 0 ? 1 : -1; const d = (xR - xL) / n;
    for (let j = 0; j < n; j++) { const u = j + 0.5; const x = dir === 1 ? xL + u * d : xR - u * d; sites.push({ id: SITE_IDS[k], k, row: i, x, y: ys[i], dir, u }); k++; }
    rowsInfo.push({ i, n, dir, d, y: ys[i], start: 1 });
  });
  // row 0 leaves on the outside (above): its end sign is -1, so its start sign is -1 * (-1)^n
  rowsInfo[0].start = -((-1) ** counts[0]);
  const sign = (row, x) => { const u = row.dir === 1 ? (x - xL) / row.d : (xR - x) / row.d; return row.start * -Math.tanh(3.4 * Math.sin(Math.PI * (u - 0.5))); };
  // the river and the road, as polylines
  const road = []; const river = [];
  rowsInfo.forEach((row, i) => {
    const xs = []; for (let t = 0; t <= 1.0001; t += 1 / Math.max(40, Math.round((xR - xL) / 4))) xs.push(row.dir === 1 ? xL + (xR - xL) * t : xR - (xR - xL) * t);
    for (const x of xs) { road.push([x, row.y]); river.push([x, row.y + A * sign(row, x)]); }
    if (i + 1 < rowsInfo.length) { // the bend: road on the radius r, river on the outside
      const xe = row.dir === 1 ? xR : xL; const cy = (row.y + rowsInfo[i + 1].y) / 2; const rr = (rowsInfo[i + 1].y - row.y) / 2;
      for (let a = 0; a <= Math.PI + 0.001; a += Math.PI / 24) { const px = xe + row.dir * Math.sin(a) * rr; const py = cy - Math.cos(a) * rr; road.push([px, py]); const ro = rr + A; river.push([xe + row.dir * Math.sin(a) * ro, cy - Math.cos(a) * ro]); }
    }
  });
  return { rows: rowsInfo, sites, road, river, A, wR, rowH, xL, xR, pad, r, R, sign };
}

export async function mountScroll(G, o = {}) {
  const { W, H } = G; const s = G.session; const phone = W < 520; const vertical = W >= H * 0.95; // rollers left and right on a landscape screen
  const ins = G.inset; const screen = screenEl('scroll'); const live = liveRegion(screen);
  const mount = h('div', 'mount', screen); mount.style.cssText = `position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%, #25397a 0, #172255 55%, #0c1236 100%)`;
  const brocade = h('div', 'brocade', mount); brocade.style.cssText = `position:absolute;inset:0;opacity:.5;background:url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='44' height='22'><g fill='none' stroke='#8DB5D1' stroke-width='1.2' opacity='.35'><path d='M0 22a22 22 0 0 1 44 0'/><path d='M6 22a16 16 0 0 1 32 0'/><path d='M12 22a10 10 0 0 1 20 0'/></g></svg>`)}")`;
  const wordsRows = phone ? 3 : 2; const wordsH = wordsRows * 42 + 14;
  const rod = phone ? 18 : 26; const fin = phone ? 8 : 12;
  let box;
  if (vertical) { const x0 = ins.left + 92; const x1 = W - ins.right - 92; const y0 = ins.top + 22; const y1 = H - ins.bottom - wordsH - 24; box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  else { const x0 = ins.left + (phone ? 12 : 24); const x1 = W - ins.right - (phone ? 12 : 24); const y0 = ins.top + (phone ? 96 : 104); const y1 = H - ins.bottom - wordsH - 24; box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  // the roller ends sit outside the paper
  const PW = Math.round(vertical ? box.w - rod * 2 : box.w); const PH = Math.round(vertical ? box.h : box.h - rod * 2);
  const paperX = vertical ? box.x + rod : box.x; const paperY = vertical ? box.y : box.y + rod;
  const geo = mapGeometry(PW, PH, phone);
  const done = s.done; const built = SITE_IDS.filter((id) => done.includes(id) || (id === 'a-truss-for-the-cart' && done.includes('the-storm')));
  const progress = built.length ? Math.max(...built.map((id) => SITE_IDS.indexOf(id))) + 1 : 0;

  // ---- the paper: washi, mist, hills, the river, the road, villages, trees (baked once) ----
  const R = rng(77); let base = '';
  const paperId = 'sc-wash';
  base += `<linearGradient id="${paperId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8EEDD"/><stop offset=".12" stop-color="#F1EAD2"/><stop offset=".86" stop-color="#EFE3C4"/><stop offset="1" stop-color="#EBC9B4"/></linearGradient>`;
  base += `<rect width="${PW}" height="${PH}" fill="url(#${paperId})"/><rect width="${PW}" height="${PH}" filter="url(#mott)" opacity=".55"/><rect width="${PW}" height="${PH}" filter="url(#paper)" opacity=".7"/>`;
  // distant hills and a far Fuji, one band behind every row of the road
  const hills = (y, amp, col, op, seed) => { const Rn = rng(seed); let d = `M0 ${y + amp}`; for (let x = 0; x <= PW + 40; x += 40) d += `L${x} ${r1(y - Rn() * amp)}`; return `<path d="${d}V${y + amp * 3}H0Z" fill="${col}" opacity="${op}" stroke="${K}" stroke-width="1.6" stroke-opacity=".35" stroke-linejoin="round"/>`; };
  geo.rows.forEach((row, i) => { base += hills(row.y - geo.rowH * 0.48, 14, PAL.pale, 0.16, 11 + i); base += `<rect x="0" y="${r1(row.y - geo.rowH * 0.36)}" width="${PW}" height="${r1(geo.rowH * 0.22)}" fill="${i % 2 ? PAL.pink : PAL.cel}" opacity=".16"/>`; });
  base += `<path d="M${PW * 0.7} ${geo.rows[0].y - geo.rowH * 0.18}L${PW * 0.78} ${geo.rows[0].y - geo.rowH * 0.5}L${PW * 0.86} ${geo.rows[0].y - geo.rowH * 0.18}Z" fill="${PAL.pale}" opacity=".5" stroke="${K}" stroke-width="2" stroke-opacity=".45"/><path d="M${PW * 0.755} ${geo.rows[0].y - geo.rowH * 0.42}L${PW * 0.78} ${geo.rows[0].y - geo.rowH * 0.5}L${PW * 0.805} ${geo.rows[0].y - geo.rowH * 0.42}Q${PW * 0.78} ${geo.rows[0].y - geo.rowH * 0.37} ${PW * 0.755} ${geo.rows[0].y - geo.rowH * 0.42}Z" fill="${PAL.paper}" opacity=".9"/>`;
  const wR = geo.wR; const pl = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join(''); const roadD = pl(geo.road); void wR;
  // the river: a ribbon that swells into a pool at every crossing; keyline, pale edge, blue, deep core
  const crossings = geo.sites.map((q) => ({ x: q.x, y: q.y, big: q.id === 'the-lantern-supper' }));
  const wAt = (x, y) => { let m = 0; for (const c of crossings) { const dd = Math.hypot(x - c.x, (y - c.y) * 0.5); const sig = geo.rows[0].d * (c.big ? 0.3 : 0.2); m = Math.max(m, (c.big ? 1.5 : 1) * Math.exp(-((dd / sig) ** 2))); } return geo.wR * (1 + 0.8 * m); };
  const ribbon = (f) => { const pts = geo.river; const L = []; const Rr = []; pts.forEach(([x, y], i) => { const [x0, y0] = pts[Math.max(0, i - 1)]; const [x1, y1] = pts[Math.min(pts.length - 1, i + 1)]; const tx = x1 - x0; const ty = y1 - y0; const tl = Math.hypot(tx, ty) || 1; const w = wAt(x, y) * f / 2; L.push([x - ty / tl * w, y + tx / tl * w]); Rr.push([x + ty / tl * w, y - tx / tl * w]); }); return `${pl(L)}${pl(Rr.reverse()).replace('M', 'L')}Z`; };
  const rw = (f, col, extra = '') => `<path d="${ribbon(f)}" fill="${col}" ${extra}/>`;
  base += `<g filter="url(#carve)"><path d="${ribbon(1.0)}" fill="${PAL.pale}" stroke="${K}" stroke-width="3.4" stroke-linejoin="round"/>${rw(0.74, PAL.blue)}${rw(0.4, PAL.prus, 'opacity=".92"')}</g>`;
  base += `<path d="${ribbon(0.7)}" fill="url(#sei)" opacity=".9"/>`;
  // foam claws along the river
  for (let i = 6; i < geo.river.length - 6; i += 14) { const [x, y] = geo.river[i]; const [x2, y2] = geo.river[i + 3]; const ang = Math.atan2(y2 - y, x2 - x); const nx = -Math.sin(ang); const ny = Math.cos(ang); const side = R() > 0.5 ? 1 : -1; const cx = x + nx * side * wR * 0.3; const cy = y + ny * side * wR * 0.3; base += `<path d="M${r1(cx)} ${r1(cy)}q${r1(Math.cos(ang) * 5 + nx * side * 3)} ${r1(Math.sin(ang) * 5 + ny * side * 3)} ${r1(Math.cos(ang) * 9)} ${r1(Math.sin(ang) * 9)}" stroke="${PAL.paper}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>`; }
  // the road: solid as far as she has come, a faint dash beyond
  const crossAt = (k) => geo.sites[k]; const prog = progress ? crossAt(progress - 1) : null;
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let cut = 0; if (prog) { let best = 1e9; geo.road.forEach((p, i) => { const dd = dist(p, [prog.x + prog.dir * 18, prog.y]); if (dd < best) { best = dd; cut = i; } }); }
  const walked = pl(geo.road.slice(0, Math.max(0, cut) + 1)); const ahead = pl(geo.road.slice(Math.max(0, cut)));
  base += `<path d="${roadD}" fill="none" stroke="${K}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".18"/>`;
  base += `<path d="${ahead}" fill="none" stroke="${PAL.cedarShade}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9" opacity=".65"/>`;
  if (prog || true) base += `<path d="${walked}" fill="none" stroke="${K}" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${walked}" fill="none" stroke="${PAL.cedarLight}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/><path d="${walked}" fill="none" stroke="${PAL.ver}" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 9" opacity=".85"/>`;
  // scenery on the side of the road the river is not on
  let dress = ''; const scale = Math.max(0.34, Math.min(0.62, geo.rowH / 330));
  const place = (fn, x, y, ...a) => { dress += fn(x, y, ...a); };
  geo.rows.forEach((row, i) => {
    for (let j = 0; j < row.n; j++) {
      const ux = j; const xa = row.dir === 1 ? geo.xL + (ux + 0.5) * row.d : geo.xR - (ux + 0.5) * row.d; const xb = row.dir === 1 ? xa + row.d : xa - row.d; const xm = (xa + xb) / 2;
      if (j === row.n - 1) continue; // the last crossing of a row meets the bend
      const sg = geo.sign(row, xm); const free = -sg; // the river is on side sg; trees go on the other
      const y = row.y + free * (geo.rowH * 0.14) + (free > 0 ? geo.rowH * 0.2 : 0.0); const idx = (i * 7 + j * 3) % 5;
      if (idx === 0) place(D.pine, xm, y + 18 * scale, scale * 0.9); else if (idx === 1) place(D.house, xm, y + 16 * scale, scale * 0.95, (i + j) % 4, true); else if (idx === 2) place(D.maple, xm, y + 14 * scale, scale * 0.8, 3 + i + j); else if (idx === 3) place(D.stoneLantern, xm, y + 14 * scale, scale * 0.9, true); else place(D.crookedPine, xm, y + 16 * scale, scale * 0.8, (i + j) % 2 ? -1 : 1);
    }
  });
  // two villages
  const first = geo.rows[0]; const lastRow = geo.rows[geo.R - 1]; const asaX = Math.max(30, geo.xL - geo.pad * 0.55); const yuX = lastRow.dir === 1 ? Math.min(PW - 30, geo.xR + geo.pad * 0.55) : Math.max(30, geo.xL - geo.pad * 0.55);
  const village = (x, y, lit) => { let v = ''; v += D.house(x - 18 * scale * 2, y + 10 * scale, scale * 1.15, 1, lit); v += D.house(x + 14 * scale * 2, y + 14 * scale, scale * 1.0, 2, lit); v += D.pine(x + 2, y - 6 * scale, scale * 0.8); return v; };
  dress += village(asaX, first.y - 4, true) + village(yuX, lastRow.y - 4, true);
  base += `<g filter="url(#carve)">${dress}</g>`;
  // the border: a thin double rule, like an emaki
  base += `<rect x="7" y="7" width="${PW - 14}" height="${PH - 14}" fill="none" stroke="${K}" stroke-width="1.6" opacity=".45"/><rect x="11" y="11" width="${PW - 22}" height="${PH - 22}" fill="none" stroke="${PAL.celMid}" stroke-width="1.2" opacity=".6"/>`;

  // ---- on screen: rollers, paper, bridges, labels ----
  const frame = h('div', 'scroll-frame', screen); frame.style.cssText = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
  const paper = h('div', 'paper', frame); paper.style.cssText = `position:absolute;left:${paperX - box.x}px;top:${paperY - box.y}px;width:${PW}px;height:${PH}px;overflow:hidden;box-shadow:0 0 0 3px ${K}, 6px 8px 0 rgba(6,10,30,.35)`;
  const cv = await bake('scroll-base', PW, PH, base, { once: true, dpr: Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)) }); cv.style.cssText += ';position:absolute;left:0;top:0'; paper.appendChild(cv);
  const roller = (x, y, w, hh, vert) => {
    const e = h('div', 'roller', frame); e.style.cssText = `position:absolute;left:${x - box.x}px;top:${y - box.y}px;width:${w}px;height:${hh}px;border:3px solid ${K};border-radius:${rod / 2}px;background:${vert ? 'linear-gradient(90deg,#4a321f,#9a6a3c 38%,#d6a066 55%,#7a5230 80%,#3b2616)' : 'linear-gradient(180deg,#4a321f,#9a6a3c 38%,#d6a066 55%,#7a5230 80%,#3b2616)'};box-sizing:border-box`;
    const grain = h('div', '', e); grain.style.cssText = `position:absolute;inset:0;border-radius:inherit;opacity:.35;background:repeating-linear-gradient(${vert ? 180 : 90}deg,transparent 0 5px,rgba(30,16,8,.55) 5px 6px)`;
    const cap = (cx, cy) => { const c = h('div', '', frame); c.style.cssText = `position:absolute;left:${cx - box.x - fin}px;top:${cy - box.y - fin}px;width:${fin * 2}px;height:${fin * 2}px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f0c98c,#9a6a3c 60%,#3b2616);border:3px solid ${K};box-sizing:border-box`; };
    if (vert) { cap(x + w / 2, y - 3); cap(x + w / 2, y + hh + 3); } else { cap(x - 3, y + hh / 2); cap(x + w + 3, y + hh / 2); }
  };
  if (vertical) { roller(box.x, box.y - fin, rod, box.h + fin * 2, true); roller(box.x + box.w - rod, box.y - fin, rod, box.h + fin * 2, true); } else { roller(box.x - fin, box.y, box.w + fin * 2, rod, false); roller(box.x - fin, box.y + box.h - rod, box.w + fin * 2, rod, false); }
  // the cord and its tassel hang from the right roller
  if (vertical) { const cord = h('div', 'cord', frame); const cx = vertical ? box.x + box.w - rod / 2 - box.x : box.w * 0.82; const cy = vertical ? box.h - 4 : box.h - rod / 2;
  cord.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:3px;height:${phone ? 14 : 30}px;background:${PAL.ver};border:1.5px solid ${K};box-sizing:content-box`;
  const tass = h('div', 'tassel', cord); tass.style.cssText = `position:absolute;left:-6px;top:${phone ? 12 : 28}px;width:12px;height:${phone ? 12 : 20}px;background:${PAL.ver};border:2px solid ${K};border-radius:3px 3px 6px 6px`; }
  const ov = document.createElementNS(NS, 'svg'); ov.setAttribute('width', PW); ov.setAttribute('height', PH); ov.setAttribute('viewBox', `0 0 ${PW} ${PH}`); ov.style.cssText = 'position:absolute;left:0;top:0'; paper.appendChild(ov);

  // the bridges she has built, drawn on their crossings
  const zones = []; const lanterns = []; const lowLantern = (id) => id === 'meet-in-the-middle' && s.choices.note === 'carried' && !s.choices.mended;
  for (const site of geo.sites) {
    const id = site.id; if (!built.includes(id)) continue;
    const shown = id === 'a-truss-for-the-cart' && done.includes('the-storm') ? 'the-storm' : id; const pz = puzzleFor(shown, s.storm, s.bridges); if (!pz) continue;
    const saved = s.bridges[shown]; const members = saved ? toM(saved) : (pz.solutions[0] || []);
    const span = Math.max(1, pz.banks[1] - pz.banks[0]); const big = id === 'the-lantern-supper'; const gapPx = geo.wR * (big ? 2.25 : 1.8) + 14; const Kp = gapPx / span;
    const midK = (pz.banks[0] + pz.banks[1]) / 2; const map = (x, y) => ({ x: site.x + (x - midK) * Kp, y: site.y - y * Kp });
    // stones under the posts, so the bridge stands on something
    const rocks = svgEl('g', {}, ov); const stones = pz.pegs.filter((q) => q.fix && q.y < -0.4 && q.y > -3.6 && q.x > pz.banks[0] + 0.3 && q.x < pz.banks[1] - 0.3 && !(pz.fixed || []).some((m) => m.a === q.id || m.b === q.id)).slice(0, 6);
    rocks.innerHTML = stones.map((q) => { const c = map(q.x, q.y); const rw = Math.max(7, Kp * 0.5); return `<path d="M${r1(c.x - rw)} ${r1(c.y + rw * 0.8)}Q${r1(c.x - rw * 0.9)} ${r1(c.y - rw * 0.4)} ${r1(c.x)} ${r1(c.y - rw * 0.5)}Q${r1(c.x + rw * 0.9)} ${r1(c.y - rw * 0.4)} ${r1(c.x + rw)} ${r1(c.y + rw * 0.8)}Z" fill="${PAL.stone}" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>`; }).join('');
    const g = svgEl('g', {}, ov);
    const bankW = 8;
    let bandage = null; if (shown === 'the-storm') bandage = new Set(members.map((m) => `${m.kind}:${[m.a, m.b].sort().join('|')}`));
    paintBridge(g, pz, members, map, 60, { lacquer: true, fixedWeathered: false, bandage, thin: phone ? 0.46 : 0.58 });
    const low = lowLantern(id); const lx = site.x - gapPx / 2 - bankW - 4; const lr = Math.max(7, geo.rowH * 0.045) * (low ? 0.72 : 1);
    const lg = svgEl('g', {}, ov); lg.innerHTML = `<path d="M${r1(lx)} ${r1(site.y)}V${r1(site.y - lr * 3.2)}h${r1(lr * 1.6)}" stroke="${K}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${r1(lx)} ${r1(site.y)}V${r1(site.y - lr * 3.2)}h${r1(lr * 1.6)}" stroke="#6b4a2b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const lan = svgEl('g', {}, ov); const lax = lx + lr * 1.6; const lay = site.y - lr * 3.2 + lr * 1.5; lan.innerHTML = `<circle r="${r1(lr * 2.4)}" fill="${low ? PAL.pale : PAL.lantern}" opacity="${low ? 0.12 : 0.34}"/>${lanternPaper(0, 0, lr, true).replace(PAL.lantern, low ? '#E9E2B5' : PAL.lantern)}`; lanterns.push({ el: lan, x: lax, y: lay, ph: R() * 6, low });
    zones.push({ id, site, r: Math.max(34, gapPx * 0.7 + 16) });
  }
  // place names on small paper tags
  const tags = h('div', 'tags', paper); tags.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  const tag = (txt, x, y, num) => { const t = h('div', 'name-tag', tags); t.style.cssText = `position:absolute;left:${r1(x)}px;top:${r1(y)}px;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;padding:2px 10px 2px 3px;background:${PAL.paper};border:2px solid ${K};font-family:'Shippori Mincho',serif;font-weight:700;font-size:${phone ? 12.5 : 15}px;color:${K};white-space:nowrap;box-shadow:2px 3px 0 rgba(11,20,48,.25)`; if (num) { const n = h('span', '', t); n.textContent = String(num); n.style.cssText = `display:inline-block;min-width:${phone ? 17 : 20}px;height:${phone ? 17 : 20}px;line-height:${phone ? 17 : 20}px;text-align:center;background:${PAL.ver};color:${PAL.paper};border:1.6px solid ${K};font-size:${phone ? 11 : 13}px`; } if (!(phone && num)) { const tx = h('span', '', t); tx.textContent = txt; } else t.style.padding = '2px'; };
  tag('Asa', asaX, first.y - geo.rowH * 0.36, 0); tag('Yu', yuX, lastRow.y - geo.rowH * 0.36, 0);
  const seen = new Set(); for (const site of geo.sites) { const c = chapterOf(site.id); if (seen.has(c) || !built.some((b) => chapterOf(b) === c)) continue; seen.add(c); const row = geo.rows[site.row]; tag(PLACE_LABEL[c], site.x, row.y + (geo.sign(row, site.x - site.dir * row.d * 0.5) > 0 ? -1 : 1) * geo.rowH * 0.34, c); }
  tags.querySelectorAll('.name-tag').forEach((t) => { const n = t.querySelector('span'); if (n && n.textContent === '0') n.remove(); });

  // ---- the controls ----
  screen.appendChild(homeSeal(G));
  const back = seal({ name: 'close', label: UI.back, icon: 'back', tone: 'cel', size: 64, onPress: () => { if (o.from === 'board') G.playStage(); else if (o.from === 'replay') G.leaveReplay(); else if (o.from === 'pause') G.openPause(); else G.openTitle(); } });
  back.style.cssText += `;right:${ins.right + 10}px;top:${ins.top + 8}px`; screen.appendChild(back);
  const caption = h('div', 'slip banded caption hidden', screen); caption.style.cssText = `position:absolute;left:${ins.left + 18}px;right:${ins.right + 18}px;bottom:${ins.bottom + wordsH + 34}px;font-size:${phone ? 19 : 24}px;padding:18px 20px 8px;z-index:9;pointer-events:auto;text-align:center`;
  const say = (text) => { caption.classList.remove('hidden'); caption.textContent = text; live.textContent = text; G.speak(text, 'sagi'); clearTimeout(say.t); say.t = setTimeout(() => caption.classList.add('hidden'), 7000); };
  const words = h('div', 'words', screen); words.style.cssText = `position:absolute;left:${ins.left + 10}px;right:${ins.right + 10}px;bottom:${ins.bottom + 10}px;min-height:${wordsH - 10}px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-content:center`;
  const heard = WORD_ORDER.filter((w) => s.words.includes(w));
  if (!heard.length) { const none = h('div', 'slip', words); none.textContent = UI.words; none.style.cssText += `;font-size:${phone ? 17 : 20}px;opacity:.9;padding:6px 16px`; }
  for (const id of heard) { const wd = WORDS[id]; const b = h('button', 'word-tag', words, { type: 'button', 'aria-label': `${wd.word}. ${wd.text}` }); b.dataset.btn = `word:${id}`; b.textContent = wd.word; b.style.cssText = `min-height:${phone ? 40 : 44}px;min-width:64px;padding:0 ${phone ? 12 : 16}px;border:2.6px solid ${K};background:${PAL.paper};color:${K};font-family:'Shippori Mincho',serif;font-weight:700;font-size:${phone ? 17 : 21}px;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);cursor:pointer;position:relative`; const dot = h('i', '', b); dot.style.cssText = `position:absolute;left:5px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:${PAL.ver}`; b.style.paddingLeft = `${phone ? 20 : 24}px`; b.addEventListener('click', () => { G.sound.cue('chime'); say(wd.text); }); }
  // tap a bridge to go and look at it closely
  const hit = (cx, cy) => { const q = paper.getBoundingClientRect(); const x = cx - q.left; const y = cy - q.top; let best = null; let bd = 1e9; for (const z of zones) { const d = Math.hypot(x - z.site.x, y - (z.site.y - 8)); if (d < z.r && d < bd) { bd = d; best = z; } } return best; };
  let down = null; paper.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  paper.addEventListener('pointerup', (e) => { if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12; down = null; if (moved) return; const z = hit(e.clientX, e.clientY); if (z) { G.unlockAudio(); G.sound.cue('chime'); G.openMap({ mode: 'visit', chapter: chapterOf(z.id), focus: z.id, from: 'scroll', back: o }); } });
  for (const z of zones) { const b = h('button', 'site-hit', frame, { type: 'button', 'aria-label': `${PLACE_LABEL[chapterOf(z.id)]}, look at this bridge` }); b.dataset.btn = `bridge:${z.id}`; const d = z.r * 2; b.style.cssText = `position:absolute;left:${paperX - box.x + z.site.x - d / 2}px;top:${paperY - box.y + z.site.y - 8 - d / 2}px;width:${d}px;height:${d}px;opacity:0;border:0;background:none;border-radius:50%;cursor:pointer`; b.addEventListener('click', (e) => { if (e.detail === 0) G.openMap({ mode: 'visit', chapter: chapterOf(z.id), focus: z.id, from: 'scroll', back: o }); }); }
  if (!built.length) { const slip = h('div', 'slip banded', screen); slip.textContent = 'Every bridge you build will be drawn here.'; slip.style.cssText += `;position:absolute;left:50%;transform:translateX(-50%);top:${box.y + box.h / 2 - 30}px;width:min(${W - 80}px,460px);text-align:center;font-size:${phone ? 19 : 23}px;z-index:7;padding:20px 20px 10px`; }
  // a hand-drawn Audrey waits where the road has got to
  const you = svgEl('g', {}, ov); const mark = prog || null; let youAt = mark ? { x: mark.x + mark.dir * (geo.wR * 0.9 + 22), y: mark.y } : { x: asaX, y: first.y }; const youSc = Math.max(0.22, geo.rowH / 560);
  let last = 0;
  G.sound.bed('river');
  return {
    el: screen, name: 'scroll', talkInfo: () => null, state: () => ({}),
    update(dt, t) { for (const l of lanterns) { const f = 1 + (l.low ? 0.06 : 0.04) * Math.sin(t / (l.low ? 420 : 480) + l.ph); l.el.setAttribute('transform', `translate(${l.x} ${l.y}) scale(${f.toFixed(3)})`); } if (t - last > 120) { last = t; you.setAttribute('transform', `translate(${youAt.x} ${youAt.y + 3}) scale(${youSc})`); you.innerHTML = person('audrey', { name: 'idle', t: t / 1000 }); } },
    destroy() { clearTimeout(say.t); screen.remove(); G.sound.stopBed(); }, rebuild() { G.show(() => mountScroll(G, o), { wipe: false }); },
  };
}
void tama; void hydrate; void puzzleById;
