// Whole pictures for the title, the prologue and the quiet scenes: compositions on the same scene engine as the board.
import { PAL, rng, r1 } from './palette.js';
import { buildStage } from './stage.js';
import { sagi, tama, person } from './people.js';
import * as D from './dress.js';

const K = PAL.key;

/** A vermilion taiko arch bridge. `broken`: the right half is only stumps. Coordinates in px, deck level y. */
export function taiko(x0, x1, y, rise, { broken = false, lit = false } = {}) {
  const cx = (x0 + x1) / 2; const arc = (t) => ({ x: x0 + (x1 - x0) * t, y: y - rise * 4 * t * (1 - t) });
  const half = broken ? 0.5 : 1; let deck = `M${r1(x0)} ${r1(y)}`;
  for (let i = 1; i <= 24; i++) { const p = arc((i / 24) * half); deck += `L${r1(p.x)} ${r1(p.y)}`; }
  let s = `<path d="${deck}" fill="none" stroke="${K}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="${deck}" fill="none" stroke="${PAL.ver}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="${deck}" fill="none" stroke="${PAL.pink}" stroke-width="3" stroke-linecap="round" opacity=".7" transform="translate(0 -5)"/>`;
  const posts = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].filter((t) => t <= half + 0.001);
  const rail = posts.map((t) => arc(t)); let rl = rail.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y - rise * 0.2 - 20)}`).join('');
  for (const p of rail) s += `<path d="M${r1(p.x)} ${r1(p.y - 8)}V${r1(p.y - rise * 0.2 - 22)}" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M${r1(p.x)} ${r1(p.y - 8)}V${r1(p.y - rise * 0.2 - 22)}" stroke="${PAL.ver}" stroke-width="4.4" stroke-linecap="round"/>`;
  s += `<path d="${rl}" stroke="${K}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${rl}" stroke="${PAL.ver}" stroke-width="5.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (broken) {
    for (const [dx, h] of [[0.0, 52], [0.06, 30]]) { const px = x1 - (x1 - x0) * 0.08 - dx * (x1 - x0) * 1.2; s += `<path d="M${r1(px - 7)} ${r1(y + 6)}L${r1(px - 6)} ${r1(y - h)}L${r1(px - 1)} ${r1(y - h - 8)}L${r1(px + 3)} ${r1(y - h + 2)}L${r1(px + 7)} ${r1(y - h - 4)}L${r1(px + 7)} ${r1(y + 6)}Z" fill="#8a6a46" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`; }
    const tx = x1 - (x1 - x0) * 0.06; s += `<path d="M${r1(tx)} ${r1(y - 40)}q-10 30 -4 62" stroke="${PAL.straw}" stroke-width="4" fill="none"/><path d="${deck.slice(0, 0)}"/>`;
    const e = arc(half); s += `<path d="M${r1(e.x)} ${r1(e.y)}l16 22l-8 6l10 18" stroke="${K}" stroke-width="3.4" fill="none" stroke-linejoin="round"/>`;
  }
  void cx; void lit; return s;
}

/** The great wave of the prologue: a Hokusai curl with claws, cut out in print colours. */
export function bigWave(x, y, s = 1) {
  const R = rng(4); let claws = '';
  for (let i = 0; i < 9; i++) { const t = i / 8; const px = x + (-170 + t * 150) * s; const py = y + (-210 + Math.sin(t * 2.2) * -52 + t * 60) * s; const a = -1.3 + t * 1.1; const len = (44 + R() * 22) * s; const ex = px + Math.cos(a) * len; const ey = py + Math.sin(a) * len; claws += `<path d="M${r1(px)} ${r1(py)}Q${r1((px + ex) / 2 + 8)} ${r1((py + ey) / 2 - 16)} ${r1(ex)} ${r1(ey)}Q${r1(ex - 8)} ${r1(ey + 22)} ${r1(px + 16)} ${r1(py + 14)}Z" fill="${PAL.paper}" stroke="${K}" stroke-width="2.4"/>`; }
  return `<g filter="url(#carve)"><path d="M${r1(x - 360 * s)} ${r1(y + 120 * s)}C${r1(x - 240 * s)} ${r1(y + 40 * s)} ${r1(x - 220 * s)} ${r1(y - 190 * s)} ${r1(x - 60 * s)} ${r1(y - 240 * s)}C${r1(x + 60 * s)} ${r1(y - 270 * s)} ${r1(x + 150 * s)} ${r1(y - 190 * s)} ${r1(x + 110 * s)} ${r1(y - 110 * s)}C${r1(x + 70 * s)} ${r1(y - 150 * s)} ${r1(x + 10 * s)} ${r1(y - 140 * s)} ${r1(x - 20 * s)} ${r1(y - 90 * s)}C${r1(x + 20 * s)} ${r1(y - 40 * s)} ${r1(x + 160 * s)} ${r1(y + 20 * s)} ${r1(x + 320 * s)} ${r1(y + 120 * s)}Z" fill="${PAL.prus}" stroke="${K}" stroke-width="3.4"/><path d="M${r1(x - 280 * s)} ${r1(y + 70 * s)}C${r1(x - 190 * s)} ${r1(y - 20 * s)} ${r1(x - 170 * s)} ${r1(y - 140 * s)} ${r1(x - 80 * s)} ${r1(y - 190 * s)}" stroke="${PAL.blue}" stroke-width="10" fill="none" opacity=".7"/>${claws}</g>`;
}

/**
 * A picture stage on the shared engine with its own geometry. spec: { world, W, H, geo, place, storm, fg, particles, name }.
 * Returns the stage plus `svg` for live drawing (people, bridges) on top of the land and below the frame.
 */
export async function pictureStage(spec) {
  const st = await buildStage({ ...spec, pz: null, lay: null });
  const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'live'); svg.setAttribute('width', spec.W); svg.setAttribute('height', spec.H); svg.setAttribute('viewBox', `0 0 ${spec.W} ${spec.H}`); svg.style.pointerEvents = 'none';
  st.board.appendChild(svg); st.svg = svg; st.put = (markup, extra = '') => { const g = document.createElementNS(NS, 'g'); if (extra) g.setAttribute('transform', extra); g.innerHTML = markup; svg.appendChild(g); return g; };
  return st;
}
export { sagi, tama, person, D };
