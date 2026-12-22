// Foam-claw waves (the Hokusai hand), mist bands and a seigaiha water body. All return SVG markup for baking.
import { PAL, rng, r1 } from './palette.js';

/**
 * One row of crests, periodic in `n` crests so a baked strip can slide forever: each crest is a rising body, a curl,
 * then 5 or 6 tapered claws of rice white with a keyline, and foam dots under them.
 */
export function waveRow(n, y, amp, col, pitch, seed) {
  const R = rng(seed); let out = ''; let foam = '';
  for (let k = -1; k <= n; k++) {
    // crest k and crest k + n must be the same print so the strip repeats: seed by k mod n
    const kk = ((k % n) + n) % n; const Rk = rng(seed * 131 + kk * 17 + 3);
    const x = k * pitch + pitch * 0.5 + Rk() * pitch * 0.12; const a = amp * (0.82 + Rk() * 0.36);
    out += `<path d="M${r1(x - pitch * .5)} ${r1(y + 20)}C${r1(x - pitch * .2)} ${r1(y + 4)} ${r1(x - pitch * .05)} ${r1(y - a)} ${r1(x + pitch * .08)} ${r1(y - a)}C${r1(x + pitch * .25)} ${r1(y - a)} ${r1(x + pitch * .34)} ${r1(y - a * .5)} ${r1(x + pitch * .3)} ${r1(y - a * .15)}C${r1(x + pitch * .26)} ${r1(y + 2)} ${r1(x + pitch * .1)} ${r1(y + 6)} ${r1(x + pitch * .5)} ${r1(y + 20)}Z" fill="${col}" stroke="${PAL.key}" stroke-width="2"/>`;
    // a lighter inner swell line, the way the block carver cuts a second tone
    out += `<path d="M${r1(x - pitch * .3)} ${r1(y + 14)}C${r1(x - pitch * .12)} ${r1(y - a * .3)} ${r1(x)} ${r1(y - a * .8)} ${r1(x + pitch * .12)} ${r1(y - a * .82)}" fill="none" stroke="${PAL.pale}" stroke-width="1.6" opacity=".45"/>`;
    for (let c = 0; c < 6; c++) {
      const t = 0.1 + c * 0.14; const px = x + pitch * (-0.02 + t * 0.36); const py = y - a * (1 - t * 0.55);
      const len = pitch * (0.07 + Rk() * 0.07) * (0.8 + a / 60); const ang = -1.2 + c * 0.28 + Rk() * 0.2;
      const ex = px + Math.cos(ang) * len; const ey = py + Math.sin(ang) * len;
      out += `<path d="M${r1(px)} ${r1(py)}Q${r1((px + ex) / 2 + 4)} ${r1((py + ey) / 2 - 8)} ${r1(ex)} ${r1(ey)}Q${r1(ex - 3)} ${r1(ey + 9)} ${r1(px + 7)} ${r1(py + 6)}Z" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="1.6"/>`;
    }
    for (let f = 0; f < 16; f++) foam += `<circle cx="${r1(x + pitch * (0.05 + Rk() * 0.38))}" cy="${r1(y - a * 0.1 + Rk() * 28)}" r="${r1(1.2 + Rk() * 2.4)}" fill="${PAL.paper}"/>`;
  }
  void R;
  return `<g filter="url(#carve)">${out}</g>${foam}`;
}

/** Ragged mist polygons (kasuri), faded at both ends by a horizontal mask. */
export function mistBand(id, x0, x1, y, h, seed) {
  const R = rng(seed); const n = 8; let d = `M${r1(x0)} ${r1(y)}`;
  for (let i = 0; i < n; i++) d += `L${r1(x0 + (x1 - x0) * i / (n - 1))} ${r1(y - h * (0.5 + R() * 0.5))}`;
  for (let i = n - 1; i >= 0; i--) d += `L${r1(x0 + (x1 - x0) * i / (n - 1))} ${r1(y + h * (0.5 + R() * 0.5))}`;
  return `<linearGradient id="mf${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity="1"/><stop offset=".82" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="mm${id}"><rect x="${r1(x0)}" y="${r1(y - h * 1.6)}" width="${r1(x1 - x0)}" height="${r1(h * 3.2)}" fill="url(#mf${id})"/></mask>
<g mask="url(#mm${id})"><g filter="url(#soft)"><path d="${d}Z" fill="url(#mist)"/></g></g>`;
}

export function seigaiha(x, y, w, h) { return `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="url(#sei)"/>`; }
