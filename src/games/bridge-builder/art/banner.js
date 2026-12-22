// The name of the game, lettered into the picture: an indigo noren banner hung from a bamboo pole, with a vermilion
// seal and the title in Shippori Mincho carved in rice white, a pink block printed a hair off it (docs/DESIGN.md 6.9 S1).
import { PAL, r1 } from './palette.js';
import { icon } from './icons.js';

const K = PAL.key;

/** Banner markup with its pole at (0, 0), hanging down to y = h. Width w. `lines` is the tagline, one string per line. */
export function banner(w, h, { title = ['Bridge', 'Builder'], lines = [] } = {}) {
  const hw = w / 2; const top = 10; const fs = Math.min(58, w * 0.25); const tag = Math.max(14, w * 0.082);
  const sealS = Math.min(58, w * 0.26); const ty1 = top + sealS + 18 + fs * 0.82; const ty2 = ty1 + fs * 1.02;
  const wave = (s) => `Q${r1(hw * s + 3)} ${r1(h * 0.33)} ${r1(hw * s)} ${r1(h * 0.55)}Q${r1(hw * s - 3)} ${r1(h * 0.8)} ${r1(hw * s)} ${r1(h - 20)}`;
  const cloth = `M${-hw} ${top}${wave(-1)}L${-hw * 0.5} ${r1(h - 8)}L${-hw * 0.5} ${h - 30}L${-hw * 0.04} ${h - 26}L${hw * 0.04} ${h - 26}L${hw * 0.5} ${h - 30}L${hw * 0.5} ${r1(h - 8)}L${hw} ${r1(h - 20)}Q${r1(hw - 3)} ${r1(h * 0.8)} ${r1(hw)} ${r1(h * 0.55)}Q${r1(hw + 3)} ${r1(h * 0.33)} ${hw} ${top}Z`;
  const tagY = ty2 + fs * 0.62; const tagSvg = lines.map((l, i) => `<text x="0" y="${r1(tagY + i * tag * 1.28)}" text-anchor="middle" font-family="Andika, sans-serif" font-size="${r1(tag)}" fill="${PAL.paper}" opacity=".92">${l}</text>`).join('');
  const word = (t, y) => `<text x="2.6" y="${r1(y + 2.2)}" text-anchor="middle" font-family="Shippori Mincho, serif" font-weight="800" font-size="${r1(fs)}" fill="${PAL.pinkDeep}" opacity=".85">${t}</text><text x="0" y="${r1(y)}" text-anchor="middle" font-family="Shippori Mincho, serif" font-weight="800" font-size="${r1(fs)}" fill="${PAL.paper}" stroke="${K}" stroke-width="1.2" paint-order="stroke">${t}</text>`;
  return `<defs><linearGradient id="nore" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.indigo}"/><stop offset=".6" stop-color="#1B3A78"/><stop offset="1" stop-color="${PAL.prus}"/></linearGradient><clipPath id="norec"><path d="${cloth}"/></clipPath></defs>
<path d="M${-hw - 4} ${top + 2}L${-hw * 0.2} -90M${hw + 4} ${top + 2}L${hw * 0.2} -90" stroke="${K}" stroke-width="2.4" fill="none" opacity=".55"/>
<g transform="translate(3 3)" opacity=".25"><path d="${cloth}" fill="${K}"/></g>
<path d="${cloth}" fill="url(#nore)" stroke="${K}" stroke-width="3.6" stroke-linejoin="round"/>
<g clip-path="url(#norec)"><rect x="${-hw}" y="0" width="${w}" height="${h}" filter="url(#grainF)" opacity=".35"/>
<path d="M${r1(-hw + 9)} ${top}V${h}M${r1(hw - 9)} ${top}V${h}" stroke="${PAL.paper}" stroke-width="1.6" opacity=".5"/>
<path d="M${r1(-hw * 0.5)} ${r1(h - 8)}V${h - 30}M${r1(hw * 0.5)} ${r1(h - 8)}V${h - 30}" stroke="${K}" stroke-width="2.4" opacity=".7"/></g>
<g transform="translate(0 ${r1(top + sealS / 2 + 12)}) rotate(-3)"><rect x="${r1(-sealS / 2 + 3)}" y="${r1(-sealS / 2 + 3)}" width="${sealS}" height="${sealS}" fill="${K}" opacity=".3"/><rect x="${r1(-sealS / 2)}" y="${r1(-sealS / 2)}" width="${sealS}" height="${sealS}" fill="${PAL.ver}" stroke="${K}" stroke-width="3"/><g transform="scale(${r1(sealS / 52)})">${icon('arch', 1.0)}</g></g>
${word(title[0], ty1)}${word(title[1], ty2)}
<path d="M${r1(-hw * 0.4)} ${r1(ty2 + fs * 0.26)}H${r1(hw * 0.4)}" stroke="${PAL.ver}" stroke-width="2.6" stroke-linecap="round"/>${tagSvg}
<rect x="${-hw - 22}" y="-9" width="${w + 44}" height="17" rx="8.5" fill="${PAL.bamboo}" stroke="${K}" stroke-width="3.4"/><path d="M${-hw + 24} -9V8M${hw - 24} -9V8M0 -9V8" stroke="${K}" stroke-width="2.2" opacity=".7"/><path d="M${-hw - 18} -3H${hw + 18}" stroke="${PAL.paper}" stroke-width="2" opacity=".45"/>`;
}

/** The plank the buttons sit on: pale cedar with long grain, a rope along the edge and a vermilion hanko in the corner. Size w by h. */
export function trayStrip(w, h) {
  let grain = ''; for (let y = 14; y < h - 10; y += 7 + ((y * 7) % 6)) { const a = 1.2 + ((y * 13) % 5); grain += `<path d="M10 ${y}Q${w * 0.3} ${y + a} ${w * 0.55} ${y - a * 0.6}T${w - 10} ${y + a * 0.5}" fill="none" stroke="${y % 3 ? PAL.cedarShade : PAL.paper}" stroke-width="${y % 3 ? 1.3 : 1.8}" opacity="${y % 3 ? 0.5 : 0.35}" stroke-linecap="round"/>`; }
  let knots = ''; for (const [kx, ky] of [[0.18, 0.6], [0.7, 0.3]]) for (let r = 1; r <= 3; r++) knots += `<ellipse cx="${w * kx}" cy="${h * ky}" rx="${9 * r}" ry="${3.2 * r}" fill="none" stroke="${PAL.cedarShade}" stroke-width="1.2" opacity=".5"/>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="position:absolute;left:0;top:0;overflow:visible"><defs><linearGradient id="trayg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBCB92"/><stop offset="1" stop-color="#C79B5C"/></linearGradient></defs>
<rect x="5" y="7" width="${w - 6}" height="${h - 6}" rx="8" fill="${PAL.key}" opacity=".4"/><rect x="2" y="2" width="${w - 6}" height="${h - 6}" rx="8" fill="url(#trayg)" stroke="${PAL.key}" stroke-width="3.6"/>${grain}${knots}
<rect x="9" y="9" width="${w - 20}" height="${h - 20}" rx="5" fill="none" stroke="${PAL.key}" stroke-width="2.4" opacity=".55"/><rect x="9" y="9" width="${w - 20}" height="${h - 20}" rx="5" fill="none" stroke="${PAL.straw}" stroke-width="5" stroke-dasharray="7 3" opacity=".9"/>
<g transform="translate(${w - 26} 22) rotate(6)"><rect x="-16" y="-16" width="32" height="32" fill="${PAL.ver}" stroke="${PAL.key}" stroke-width="2.6"/><path d="M-10 8Q0 -10 10 8" fill="none" stroke="${PAL.paper}" stroke-width="3.4" stroke-linecap="round"/></g></svg>`;
}
