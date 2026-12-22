// Set dressing, drawn as flat print shapes with a carved keyline. Each returns SVG markup standing on (x, y).
import { PAL, rng, r1 } from './palette.js';

const K = PAL.key;
const sk = (w = 3) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round"`;

export function house(x, y, s = 1, v = 0, lit = false) {
  const wall = lit ? '#E9D8B0' : PAL.paper; const roof = v % 2 ? PAL.prus : PAL.indigo;
  const win = lit ? PAL.lantern : PAL.paperShade;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})">
<ellipse cx="4" cy="2" rx="46" ry="5" fill="${K}" opacity=".18"/>
<rect x="-34" y="-40" width="68" height="40" fill="${wall}" ${sk()}/>
<path d="M-34 -28H34M-12 -40V0M12 -40V0" stroke="${K}" stroke-width="1.6" opacity=".5"/>
<path d="M-50 -37L0 -80L50 -37Q0 -50 -50 -37Z" fill="${roof}" ${sk()}/>
<path d="M-40 -42Q0 -56 40 -42M-30 -50Q0 -61 30 -50" stroke="${PAL.pale}" stroke-width="1.6" fill="none" opacity=".5"/>
<rect x="-9" y="-27" width="18" height="27" fill="${PAL.ver}" ${sk(2.4)}/>
<rect x="-30" y="-33" width="13" height="12" fill="${win}" ${sk(2)}/><rect x="17" y="-33" width="13" height="12" fill="${win}" ${sk(2)}/>
${v % 3 === 0 ? `<path d="M30 -80V-66" stroke="${K}" stroke-width="5"/>` : ''}
</g>`;
}

export function pine(x, y, s = 1, col = PAL.pine) {
  let t = '';
  for (let i = 0; i < 3; i++) t += `<path d="M${-44 + i * 8} ${-6 - i * 34}Q${-14 - i * 3} ${-24 - i * 34} 0 ${-52 - i * 34}Q${14 + i * 3} ${-24 - i * 34} ${44 - i * 8} ${-6 - i * 34}Q0 ${-16 - i * 34} ${-44 + i * 8} ${-6 - i * 34}Z" fill="${col}" ${sk()}/><path d="M${-24 + i * 6} ${-14 - i * 34}Q0 ${-22 - i * 34} ${24 - i * 6} ${-14 - i * 34}" stroke="${PAL.celMid}" stroke-width="2" fill="none" opacity=".55"/>`;
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><rect x="-4" y="-10" width="8" height="34" fill="#6b4a2b" ${sk(2.4)}/>${t}</g>`;
}

export function crookedPine(x, y, s = 1, dir = 1) {
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s * dir} ${s})"><path d="M0 4Q-10 -30 6 -52Q16 -66 40 -70" stroke="#4a3426" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0 4Q-10 -30 6 -52Q16 -66 40 -70" stroke="${K}" stroke-width="1.6" fill="none" opacity=".6"/>
<path d="M34 -62Q52 -86 78 -66Q70 -52 52 -56Q42 -50 34 -62Z" fill="${PAL.pine}" ${sk(2.6)}/><path d="M-6 -46Q-30 -66 -48 -48Q-40 -34 -22 -38Q-10 -32 -6 -46Z" fill="${PAL.pine}" ${sk(2.6)}/><path d="M10 -60Q4 -84 28 -92Q40 -78 26 -68Z" fill="${PAL.pine}" ${sk(2.6)}/></g>`;
}

export function stoneLantern(x, y, s = 1, lit = false) {
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><rect x="-12" y="-14" width="24" height="14" fill="${PAL.stone}" ${sk(2.6)}/><rect x="-7" y="-52" width="14" height="38" fill="${PAL.stone}" ${sk(2.6)}/><rect x="-18" y="-72" width="36" height="20" fill="${PAL.stone}" ${sk(2.6)}/><rect x="-9" y="-66" width="18" height="9" fill="${lit ? PAL.lantern : PAL.paperShade}" ${sk(1.6)}/><path d="M-27 -72L0 -92L27 -72Z" fill="${PAL.stone}" ${sk(2.6)}/><circle cx="0" cy="-94" r="4" fill="${PAL.stone}" ${sk(2)}/></g>`;
}

export function maple(x, y, s = 1, seed = 1) {
  const R = rng(seed); let leaves = '';
  const cols = [PAL.ver, '#E5603D', PAL.pinkDeep, PAL.verDeep];
  for (let i = 0; i < 9; i++) { const lx = (R() - 0.5) * 84; const ly = -70 - R() * 54; const r = 17 + R() * 15; leaves += `<ellipse cx="${r1(lx)}" cy="${r1(ly)}" rx="${r1(r * 1.15)}" ry="${r1(r * 0.85)}" fill="${cols[i % 4]}" ${sk(2.4)}/>`; }
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><path d="M-6 4Q-3 -40 -2 -72M2 -50Q22 -64 30 -88" stroke="#4a3426" stroke-width="8" fill="none" stroke-linecap="round"/>${leaves}</g>`;
}

export function bambooStalk(x, top, bottom, w, nodes = 96) {
  let out = `<rect x="${r1(x)}" y="${r1(top)}" width="${w}" height="${r1(bottom - top)}" fill="${PAL.celMid}" ${sk()}/><rect x="${r1(x + w * 0.16)}" y="${r1(top)}" width="${r1(w * 0.22)}" height="${r1(bottom - top)}" fill="${PAL.cel}" opacity=".85"/>`;
  for (let y = bottom - nodes * 0.6; y > top + 24; y -= nodes) out += `<path d="M${r1(x - 3)} ${r1(y)}h${w + 6}" stroke="${K}" stroke-width="3.4"/><path d="M${r1(x)} ${r1(y + 4)}h${w}" stroke="${PAL.cel}" stroke-width="2" opacity=".6"/>`;
  return out;
}
export function bambooLeaf(x, y, r, rot, col = PAL.pine) { return `<path d="M0 0Q${r1(r * .5)} ${r1(-r * .22)} ${r1(r)} 0Q${r1(r * .5)} ${r1(r * .22)} 0 0Z" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)})" fill="${col}" ${sk(2.2)}/>`; }

export function blossomBranch(x0, y0, x1, y1, seed = 9, count = 24) {
  const R = rng(seed); const mx = (x0 + x1) / 2; let out = `<path d="M${r1(x0)} ${r1(y0)}Q${r1(mx)} ${r1(y0 + 10)} ${r1(x1)} ${r1(y1)}" stroke="#3a2a22" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M${r1(x0)} ${r1(y0)}Q${r1(mx)} ${r1(y0 + 10)} ${r1(x1)} ${r1(y1)}" stroke="${K}" stroke-width="1.6" fill="none" opacity=".5"/>`;
  for (let i = 0; i < count; i++) { const t = R(); const x = x0 + (x1 - x0) * t + (R() - 0.5) * 30; const y = y0 + (y1 - y0) * t + (R() - 0.2) * 40; out += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(7 + R() * 5)}" fill="${PAL.pink}" ${sk(1.8)}/><circle cx="${r1(x)}" cy="${r1(y)}" r="2.2" fill="${PAL.ver}"/>`; }
  return out;
}

export function boulder(x, y, w, h, seed, col = PAL.stone) {
  const R = rng(seed); const pts = []; const n = 9;
  for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n); pts.push([x + Math.cos(Math.PI - a) * w / 2 * (0.9 + R() * 0.16), y - Math.sin(a) * h * (0.86 + R() * 0.18)]); }
  const d = `M${r1(x - w / 2)} ${r1(y)}${pts.map(([px, py]) => `L${r1(px)} ${r1(py)}`).join('')}L${r1(x + w / 2)} ${r1(y)}Z`;
  return `<path d="${d}" fill="${col}" ${sk(2.8)}/><path d="M${r1(x - w * .36)} ${r1(y - h * .5)}Q${r1(x - w * .3)} ${r1(y - h * .78)} ${r1(x - w * .08)} ${r1(y - h * .86)}" stroke="${PAL.paper}" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/><path d="M${r1(x + w * .18)} ${r1(y - h * .9)}L${r1(x + w * .26)} ${r1(y - h * .5)}L${r1(x + w * .1)} ${r1(y - h * .1)}" stroke="${K}" stroke-width="1.8" fill="none" opacity=".4"/><path d="M${r1(x - w * .46)} ${r1(y - 2)}h${r1(w * .92)}" stroke="${PAL.deep}" stroke-width="4" opacity=".25"/>`;
}

export function reeds(x, y, n, h, seed) {
  const R = rng(seed); let out = '';
  for (let i = 0; i < n; i++) { const bx = x + (R() - 0.5) * 50; const hh = h * (0.6 + R() * 0.6); const dx = (R() - 0.5) * 26; out += `<path d="M${r1(bx)} ${r1(y)}Q${r1(bx + dx * 0.3)} ${r1(y - hh / 2)} ${r1(bx + dx)} ${r1(y - hh)}" stroke="${PAL.pine}" stroke-width="${r1(2.6 + R() * 2)}" fill="none" stroke-linecap="round"/>`; if (i % 3 === 0) out += `<ellipse cx="${r1(bx + dx)}" cy="${r1(y - hh)}" rx="3" ry="9" fill="#7a5a38" ${sk(1.4)}/>`; }
  return out;
}

export function tuft(x, y, R) { return `<path d="M${r1(x)} ${r1(y)}l-3-12M${r1(x + 4)} ${r1(y)}l1-14M${r1(x + 8)} ${r1(y)}l4-11" stroke="${PAL.pine}" stroke-width="2.4" stroke-linecap="round"/>`; }

export function mill(x, y, s = 1) {
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})"><ellipse cx="0" cy="2" rx="86" ry="6" fill="${K}" opacity=".18"/>
<rect x="-70" y="-74" width="100" height="74" fill="${PAL.paper}" ${sk()}/><path d="M-70 -48H30M-40 -74V0M-10 -74V0" stroke="${K}" stroke-width="1.8" opacity=".5"/>
<path d="M-86 -70L-20 -126L46 -70Q-20 -84 -86 -70Z" fill="${PAL.indigo}" ${sk()}/><path d="M-70 -78Q-20 -94 30 -78" stroke="${PAL.pale}" stroke-width="2" fill="none" opacity=".5"/>
<rect x="-30" y="-40" width="26" height="40" fill="${PAL.ver}" ${sk(2.6)}/><rect x="-62" y="-62" width="18" height="16" fill="${PAL.paperShade}" ${sk(2)}/>
<rect x="30" y="-40" width="26" height="40" fill="#8a6a46" ${sk(2.6)}/></g>`;
}
export function wheel(r) {
  let sp = '';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sp += `<path d="M0 0L${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}" stroke="${K}" stroke-width="8"/><path d="M0 0L${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}" stroke="${PAL.cedar}" stroke-width="4.5"/><rect x="${r1(Math.cos(a) * r - 9)}" y="${r1(Math.sin(a) * r - 5)}" width="18" height="10" fill="${PAL.cedar}" ${sk(2.2)} transform="rotate(${r1(a * 180 / Math.PI)} ${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)})"/>`; }
  return `<circle r="${r}" fill="none" stroke="${K}" stroke-width="9"/><circle r="${r}" fill="none" stroke="${PAL.cedarShade}" stroke-width="5"/>${sp}<circle r="10" fill="${PAL.cedar}" ${sk(2.6)}/>`;
}

export function tower(x, yTop, yBase, w = 46) {
  const mid = (yTop + yBase) / 2;
  return `<g><path d="M${r1(x - w / 2)} ${r1(yBase)}L${r1(x - w / 3)} ${r1(yTop)}M${r1(x + w / 2)} ${r1(yBase)}L${r1(x + w / 3)} ${r1(yTop)}" stroke="${K}" stroke-width="13" stroke-linecap="round"/><path d="M${r1(x - w / 2)} ${r1(yBase)}L${r1(x - w / 3)} ${r1(yTop)}M${r1(x + w / 2)} ${r1(yBase)}L${r1(x + w / 3)} ${r1(yTop)}" stroke="#8a6a46" stroke-width="8" stroke-linecap="round"/>
<path d="M${r1(x - w / 2.4)} ${r1(mid + 30)}L${r1(x + w / 2.4)} ${r1(mid - 20)}M${r1(x + w / 2.4)} ${r1(mid + 30)}L${r1(x - w / 2.4)} ${r1(mid - 20)}" stroke="#6b4a2b" stroke-width="5"/>
<rect x="${r1(x - w / 1.8)}" y="${r1(yTop - 8)}" width="${r1(w * 1.1)}" height="14" fill="#6b4a2b" ${sk(2.6)}/><path d="M${r1(x - w * .8)} ${r1(yTop - 6)}L${r1(x)} ${r1(yTop - 34)}L${r1(x + w * .8)} ${r1(yTop - 6)}Z" fill="${PAL.indigo}" ${sk(2.6)}/></g>`;
}

export function villageFar(x0, x1, y, seed, lit = true) {
  const R = rng(seed); let out = '';
  for (let x = x0; x < x1; x += 26 + R() * 24) { const s = 0.34 + R() * 0.22; out += house(x, y, s, Math.floor(R() * 4), lit); }
  return out;
}

export function lanternPaper(x, y, r, lit = true) {
  return `<g transform="translate(${r1(x)} ${r1(y)})"><path d="M0 ${r1(-r * 1.6)}V${r1(-r * 1.0)}" stroke="${K}" stroke-width="2"/><ellipse rx="${r1(r * .8)}" ry="${r1(r)}" fill="${lit ? PAL.lantern : PAL.paperShade}" ${sk(2.4)}/><path d="M${r1(-r * .75)} ${r1(-r * .4)}Q0 ${r1(-r * .2)} ${r1(r * .75)} ${r1(-r * .4)}M${r1(-r * .75)} ${r1(r * .4)}Q0 ${r1(r * .6)} ${r1(r * .75)} ${r1(r * .4)}" stroke="${PAL.ver}" stroke-width="2.4" fill="none"/><rect x="${r1(-r * .3)}" y="${r1(-r * 1.15)}" width="${r1(r * .6)}" height="${r1(r * .2)}" fill="${PAL.ver}" ${sk(1.4)}/><rect x="${r1(-r * .3)}" y="${r1(r * .95)}" width="${r1(r * .6)}" height="${r1(r * .2)}" fill="${PAL.ver}" ${sk(1.4)}/></g>`;
}

/**
 * Long wavy grain strokes, the way a woodblock prints its own wood: dark and light lines of uneven weight that run across
 * a face, with a few rings where a knot was. Meant to be drawn inside a clip.
 */
export function woodGrain(x, y, w, h, seed, { col = PAL.key, light = PAL.paper, op = 0.3 } = {}) {
  const R = rng(seed); let s = '';
  for (let yy = y; yy < y + h; yy += 6 + R() * 9) {
    const amp = 1.5 + R() * 5.5; const k = 3 + Math.floor(R() * 3); const seg = w / k; let d = `M${r1(x)} ${r1(yy)}`;
    for (let i = 0; i < k; i++) d += `Q${r1(x + seg * (i + 0.5))} ${r1(yy + (R() - 0.5) * amp * 2)} ${r1(x + seg * (i + 1))} ${r1(yy + (R() - 0.5) * amp)}`;
    const dark = R() > 0.35;
    s += `<path d="${d}" fill="none" stroke="${dark ? col : light}" stroke-width="${r1(0.8 + R() * 2.6)}" opacity="${r1(op * (dark ? 0.5 + R() * 0.7 : 0.35 + R() * 0.45))}" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < Math.max(2, Math.round(w * h / 70000)); i++) {
    const cx = x + R() * w; const cy = y + R() * h; const rx = 10 + R() * 22;
    for (let r = 1; r <= 3; r++) s += `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx * r * 0.55)}" ry="${r1(rx * r * 0.2)}" fill="none" stroke="${col}" stroke-width="1.2" opacity="${r1(op * 0.7)}"/>`;
  }
  return s;
}
