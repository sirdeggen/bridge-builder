// People, in print style (docs/DESIGN.md 6.7): flat colour, a carved keyline, mitten hands, flat zori. Feet stand on (0, 0).
// The same rig makes every pose: idle, glad, thinking, walk, carry, wave. Names, hair and pronouns come from src/cast.js.
import { CAST, SKIN } from '../../../cast.js';
import { PAL, r1 } from './palette.js';

const K = PAL.key;
const st = (w = 2.8) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const LOOK = {
  audrey: { robe: PAL.indigo, pat: 'kasuri', patCol: PAL.cel, sash: PAL.ver, band: true, mallet: true, coat: true, h: 1 },
  mia: { robe: PAL.celMid, pat: 'asanoha', patCol: PAL.paper, sash: PAL.ver, longSleeve: true, ribbon: PAL.ver, h: 0.96 },
  luke: { robe: PAL.prus, pat: 'stripes', patCol: PAL.pale, sash: PAL.cel, note: true, h: 1.03 },
  mommy: { robe: PAL.celMid, pat: 'plain', sash: PAL.paper, apron: PAL.paper, adult: true, tasuki: true, h: 1.2 },
  olivia: { robe: PAL.pink, pat: 'asanoha', patCol: PAL.ver, sash: PAL.indigo, lantern: true, longSleeve: true, h: 0.98 },
  bella: { robe: PAL.paperShade, pat: 'plain', sash: '#9a6a4a', apron: '#9a6a4a', pot: true, flute: true, h: 1.0 },
  hugh: { robe: PAL.straw, pat: 'stripes', patCol: '#B58A4E', sash: PAL.cedarShade, hat: 'reed', bucket: true, h: 1.04 },
  tristan: { robe: PAL.indigo, pat: 'dust', patCol: PAL.paper, sash: PAL.paperShade, apron: PAL.paper, cloth: true, h: 1.02 },
  daddy: { robe: PAL.indigo, pat: 'seigaiha', patCol: PAL.pale, sash: PAL.ver, hat: 'straw', cuff: PAL.ver, adult: true, h: 1.24 },
};

// Woodblock method: every part has a colour block and a carved line. The colour blocks are printed a hair off the lines
// (misregistration), the silhouette line is heavier than the lines inside it.
const OUT = 3.5; const IN = 1.5;
const reg = { x: 1.6, y: 1.2 };
const part = (d, fill, w = OUT) => ({ f: `<path d="${d}" fill="${fill}"/>`, l: `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` });
const line = (d, w = IN, o = 1, col = K) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;

const pattern = (id, look) => {
  const c = look.patCol || PAL.paper; const base = look.robe; const wrap = (w, body) => `<pattern id="pt-${id}" width="${w}" height="${w}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${w}" fill="${base}"/>${body}</pattern>`;
  if (look.pat === 'kasuri') return wrap(12, `<path d="M6 2v3M6 8v2M2 6h3M8 6h2" stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`);
  if (look.pat === 'asanoha') return wrap(14, `<path d="M7 0V14M0 7H14M0 0L14 14M14 0L0 14" stroke="${c}" stroke-width="1" opacity=".75"/><path d="M7 3L11 7L7 11L3 7Z" fill="none" stroke="${c}" stroke-width="1" opacity=".75"/>`);
  if (look.pat === 'seigaiha') return wrap(14, `<path d="M0 14Q7 4 14 14M-7 14Q0 6 7 14M7 14Q14 6 21 14M0 7Q7 -3 14 7" stroke="${c}" stroke-width="1.2" fill="none" opacity=".7"/>`);
  if (look.pat === 'stripes') return wrap(10, `<path d="M0 3H10" stroke="${c}" stroke-width="2" opacity=".85"/>`);
  if (look.pat === 'dust') return wrap(12, `<circle cx="3" cy="4" r="1.2" fill="${c}"/><circle cx="9" cy="9" r="1" fill="${c}"/><circle cx="8" cy="2" r=".8" fill="${c}"/>`);
  return wrap(4, '');
};

function hairOf(style, col, look) {
  const dark = col; const sheen = (d) => `<path d="${d}" fill="none" stroke="${PAL.paper}" stroke-width="2.4" stroke-linecap="round" opacity=".62"/>`;
  const cap = 'M-19.5 -105Q-22 -136 0 -136Q22 -136 19.5 -105Q18 -117 10 -121Q0 -112 -9 -121Q-17 -117 -19.5 -105Z';
  const parts = [];
  if (style === 'long') {
    parts.push(part('M-20 -108Q-26 -84 -21 -68Q-14 -72 -15 -100Z M20 -108Q26 -84 21 -68Q14 -72 15 -100Z', dark, OUT), part(cap, dark));
    return { back: '', parts, sheen: sheen('M-8 -131Q-14 -122 -17 -112M12 -131Q18 -122 19 -112M-21 -98Q-24 -86 -21 -76') };
  }
  if (style === 'ponytail') {
    return { back: '', parts: [part('M16 -120Q44 -122 46 -92Q47 -72 36 -70Q39 -84 33 -96Q26 -106 18 -110Z', dark, OUT), part(cap, dark)], sheen: sheen('M-9 -131Q-15 -122 -17 -112M38 -108Q44 -96 40 -82'), extra: `<path d="M19 -112l11 4-3 10z" fill="${PAL.ver}" stroke="${K}" stroke-width="1.6"/>` };
  }
  if (style === 'bun') {
    return { back: '', parts: [part('M-8 -137Q-10 -150 0 -150Q10 -150 8 -137Z', dark), part(cap, dark)], sheen: sheen('M-9 -131Q-15 -122 -17 -112M-3 -147Q0 -149 4 -146'), extra: `<path d="M12 -146L26 -156" stroke="${PAL.cedarShade}" stroke-width="2.4" stroke-linecap="round"/><circle cx="27" cy="-157" r="3.4" fill="${PAL.ver}" stroke="${K}" stroke-width="1.4"/>` };
  }
  if (style === 'swept') {
    return { back: '', parts: [part('M-20 -106Q-25 -140 2 -139Q30 -138 21 -108Q18 -120 6 -122Q-6 -122 2 -128Q-12 -122 -20 -106Z', dark)], sheen: sheen('M-6 -133Q2 -135 12 -131') };
  }
  return { back: '', parts: [part(cap, dark), part('M-19 -108Q-22 -113 -20 -118M19 -108Q22 -113 20 -118', 'none', 2)], sheen: sheen('M-8 -131Q-14 -122 -16 -113M6 -134Q14 -130 17 -122') };
}

/** One arm: two bones from a shoulder, a hanging sleeve over them and a mitten hand (with a thumb). Angles are from straight down, positive outwards. */
function arm(sx, sgn, a1, a2, look, { hand = 'mitten', u = 22, l = 21 } = {}) {
  const dir = (deg) => { const r = (deg * Math.PI) / 180; return [Math.sin(r) * sgn, Math.cos(r)]; };
  const sy = -77; const d1 = dir(a1); const ex = sx + d1[0] * u; const ey = sy + d1[1] * u; const d2 = dir(a2); const wx = ex + d2[0] * l; const wy = ey + d2[1] * l;
  const sleeveEnd = 0.78; const px = ex + d2[0] * l * sleeveEnd; const py = ey + d2[1] * l * sleeveEnd;
  const wA = look.adult ? 12.5 : 11; const wF = look.longSleeve ? 21 : look.adult ? 17 : 16; const fill = `url(#pt-${look.id})`;
  const mx = (ex + px) / 2; const my = (ey + py) / 2;
  const stroke = (d, w, col, cap = 'round') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  const upper = `M${r1(sx)} ${sy}L${r1(ex)} ${r1(ey)}L${r1(px)} ${r1(py)}`; const flare = `M${r1(mx)} ${r1(my)}L${r1(px)} ${r1(py)}`;
  const art = stroke(upper, wA + OUT, K) + stroke(flare, wF + OUT, K, 'butt') + stroke(upper, wA, fill) + stroke(flare, wF, fill, 'butt')
    + `<path d="M${r1(px + (-d2[1]) * wF / 2)} ${r1(py + d2[0] * wF / 2)}L${r1(px - (-d2[1]) * wF / 2)} ${r1(py - d2[0] * wF / 2)}" stroke="${PAL.paper}" stroke-width="3" stroke-linecap="butt"/>`
    + line(`M${r1(sx)} ${sy}L${r1(ex)} ${r1(ey)}`, 1.2, 0.35);
  const cuff = look.cuff ? `<path d="M${r1(px + (-d2[1]) * wF / 2)} ${r1(py + d2[0] * wF / 2)}L${r1(px - (-d2[1]) * wF / 2)} ${r1(py - d2[0] * wF / 2)}" stroke="${look.cuff}" stroke-width="5" stroke-linecap="butt"/>` : '';
  const ang = Math.atan2(d2[1], d2[0]) * 180 / Math.PI - 90;
  let hd;
  if (hand === 'point') hd = `<g transform="translate(${r1(wx)} ${r1(wy)}) rotate(${r1(ang)})"><path d="M-4 -2Q-5 5 0 6Q5 5 4 -2ZM-1 5L-1 12Q0 14 1 12L1 5" fill="${SKIN}" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  else if (hand === 'chin') hd = `<g transform="translate(${r1(wx)} ${r1(wy)}) rotate(${r1(ang)})"><path d="M-5 0Q-6 7 0 8Q6 7 5 0Q0 -4 -5 0Z" fill="${SKIN}" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  else hd = `<g transform="translate(${r1(wx)} ${r1(wy)}) rotate(${r1(ang)}) scale(1.25)"><path d="M-5.5 -1Q-6.5 7 0 8.4Q6.5 7 5.5 -1Q0 -4 -5.5 -1Z" fill="${SKIN}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M-4 1Q-9.5 2 -7.5 6.5Q-5 7 -3 5" fill="${SKIN}" stroke="${K}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M-2.2 3.6V7.4M0.6 4V8M3.2 3.6V7" stroke="${K}" stroke-width="1.1" stroke-linecap="round" opacity=".75"/></g>`;
  return { art, cuff, hd, wx, wy, ex, ey };
}

/**
 * pose: { name: 'idle'|'glad'|'cheer'|'think'|'walk'|'carry'|'wave'|'point'|'bow'|'sit', t: seconds, look: -1..1 (eyes), dir: 1|-1 }
 * Returns an SVG fragment standing on (0,0); wrap it in a <g transform>. Every person is drawn from the same rig but has a
 * different height, hair, cloth pattern and thing they carry, so no two silhouettes are the same.
 */
export function person(id, pose = {}) {
  const c = CAST[id] || CAST.mia; const look = { id, ...(LOOK[id] || LOOK.mia) }; let name = pose.name || 'idle'; if (name === 'cheer') name = 'glad'; const t = pose.t || 0;
  const s = look.h || 1; const dir = pose.dir || 1; const lookx = (pose.look || 0) * 2.4;
  const sit = name === 'sit'; const bow = name === 'bow';
  const bob = name === 'walk' ? Math.abs(Math.sin(t * 6.3)) * -3 : name === 'glad' ? -Math.abs(Math.sin(t * 7)) * 7 : Math.sin(t * 2.1) * -0.9;
  const swing = name === 'walk' ? Math.sin(t * 6.3) : 0; const sway = name === 'idle' || name === 'think' ? Math.sin(t * 1.3) * 1.2 : 0;
  const rob = `url(#pt-${id})`;
  let aL; let aR; let mouth = 'neutral'; let tilt = 0; let lean = 0;
  const br = Math.sin(t * 2.1) * 2;
  if (name === 'glad') { aL = arm(-16, -1, 150 + Math.sin(t * 7) * 8, 168, look); aR = arm(16, 1, 150 - Math.sin(t * 7) * 8, 168, look); mouth = 'open'; }
  else if (name === 'think') { aL = arm(-16, -1, 6, 4, look); aR = arm(16, 1, 40, 219, look, { u: 21, l: 25 }); tilt = 7; mouth = 'hm'; }
  else if (name === 'wave') { aL = arm(-16, -1, 7, 4, look); aR = arm(16, 1, 118, 160 + Math.sin(t * 12) * 22, look); mouth = 'smile'; }
  else if (name === 'point') { aL = arm(-16, -1, 8, 4, look); aR = arm(16, 1, 84, 92, look, { hand: 'point', u: 22, l: 24 }); mouth = 'smile'; lean = 3; }
  else if (name === 'proud') { aL = arm(-16, -1, 38, -42, look); aR = arm(16, 1, 38, -42, look); mouth = 'smile'; lean = 1; }
  else if (name === 'cheer1') { aL = arm(-16, -1, 6, 4, look); aR = arm(16, 1, 154 - Math.sin(t * 6) * 10, 170, look); mouth = 'open'; }
  else if (name === 'clasp') { aL = arm(-16, -1, 16, -62, look, { u: 20, l: 18 }); aR = arm(16, 1, 16, -62, look, { u: 20, l: 18 }); mouth = 'smile'; }
  else if (name === 'carry') { aL = arm(-16, -1, 42, 228, look, { u: 20, l: 18 }); aR = arm(16, 1, 42, 228, look, { u: 20, l: 18 }); }
  else if (name === 'bow') { aL = arm(-16, -1, 10, 3, look); aR = arm(16, 1, 10, 3, look); lean = 1; tilt = 13; mouth = 'neutral'; }
  else if (name === 'sit') { aL = arm(-16, -1, 26, 40, look); aR = arm(16, 1, 26, 40, look); mouth = 'smile'; }
  else if (name === 'walk') { aL = arm(-16, -1, 8 + swing * 28, 4 + swing * 10, look); aR = arm(16, 1, 8 - swing * 28, 4 - swing * 10, look); mouth = 'smile'; }
  else { aL = arm(-16, -1, 6 + br, 4, look); aR = arm(16, 1, 6 - br, 4, look); mouth = 'smile'; }
  if (pose.lantern) { aR = arm(16, 1, 118, 168 + Math.sin(t * 2.2) * 4, look, { u: 22, l: 20 }); if (name === 'glad') aL = arm(-16, -1, 8, 4, look); mouth = 'smile'; }
  const blink = (t % 4.2) > 4.06; const glad = name === 'glad' || name === 'cheer1'; const thinking = name === 'think';
  const iris = look.adult ? '#3A2C2A' : '#2B3866';
  // open eyes: a white with a keyline, a dark iris, a pupil and a bright spot, under a firm lid line and a brow
  const eye = (x, sgn) => {
    const lx = lookx * 0.55; const cy = -104;
    const up = thinking && sgn > 0 ? -3.4 : glad ? -2.6 : 0; const out = -sgn * 0; void out;
    const brow = `<path d="M${x - 5.2} ${-113.2 + up}Q${x - 0.4} ${-116.4 + up} ${x + 5.2} ${-113.8 + up}" fill="none" stroke="${K}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
    if (blink || (glad && (t * 2) % 1 > 0.84)) return `${line(`M${x - 5} ${cy + 0.6}Q${x} ${cy + 4.2} ${x + 5} ${cy + 0.6}`, 2.4, 1)}${brow}`;
    return `<ellipse cx="${x}" cy="${cy}" rx="4.7" ry="4.9" fill="#FBF7EA" stroke="${K}" stroke-width="1.2"/><circle cx="${r1(x + lx)}" cy="${cy + 0.5}" r="3.4" fill="${iris}"/><circle cx="${r1(x + lx)}" cy="${cy + 0.6}" r="1.7" fill="${K}"/><circle cx="${r1(x + lx + 1.3)}" cy="${cy - 1.1}" r="1.1" fill="#FBF7EA"/>${line(`M${x - 5.2} ${cy - 1.6}Q${x} ${cy - 6.8} ${x + 5.2} ${cy - 1.6}`, 1.7, 0.95)}${brow}`;
  };
  const lips = look.adult || id === 'mia' || id === 'olivia' || id === 'bella' || id === 'audrey' || id === 'mommy' ? PAL.ver : PAL.pinkDeep;
  const mouthSvg = mouth === 'open' ? `<path d="M-5.8 -94Q0 -85.4 5.8 -94Z" fill="#7A1F1A" stroke="${K}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-2.8 -90.4Q0 -88.6 2.8 -90.4Q0 -87.6 -2.8 -90.4Z" fill="${PAL.pinkDeep}"/>`
    : mouth === 'smile' ? `<path d="M-4.8 -93.8Q0 -88.2 4.8 -93.8" fill="none" stroke="${lips}" stroke-width="2.6" stroke-linecap="round"/><path d="M-4.8 -93.8Q0 -88.2 4.8 -93.8" fill="none" stroke="${K}" stroke-width="0.9" stroke-linecap="round" opacity=".55"/>`
    : mouth === 'hm' ? `<path d="M-3.6 -92.4Q0 -94 3.4 -91.6" fill="none" stroke="${K}" stroke-width="1.9" stroke-linecap="round"/>`
    : `<path d="M-3.4 -93.4Q0 -90.8 3.4 -93.4" fill="none" stroke="${lips}" stroke-width="2.2" stroke-linecap="round"/>`;
  const cheeks = `<ellipse cx="-12.6" cy="-96.6" rx="3.8" ry="2.5" fill="${PAL.pinkDeep}" opacity="${look.adult ? 0.4 : 0.62}"/><ellipse cx="12.6" cy="-96.6" rx="3.8" ry="2.5" fill="${PAL.pinkDeep}" opacity="${look.adult ? 0.4 : 0.62}"/>`;
  const face = `${cheeks}${eye(-8.2, -1)}${eye(8.2, 1)}${line('M0 -101.4Q2.4 -98.4 -0.8 -97.4', 1.5, 0.8)}${mouthSvg}`;
  const hairSet = look.hat ? hairOf('short', c.hair, look) : hairOf(c.style, c.hair, look);
  const headFace = part('M-17.5 -106Q-18 -84 0 -84Q18 -84 17.5 -106Q17 -124 0 -124Q-17 -124 -17.5 -106Z', SKIN, OUT - 0.3);
  const neck = part('M-5.5 -86L-5.5 -78H5.5L5.5 -86', SKIN, 2.4);
  // legs: bare shins, white tabi, a flat sandal with its thong; hem covers the knees
  const leg = (x, sw) => { const fx = x + sw * 5; return part(`M${x - 3.4} -14L${fx - 3} -5Q${fx - 6} -1 ${fx - 4} 0H${fx + 6}Q${fx + 7} -3 ${fx + 3} -5L${x + 3.4} -14Z`, PAL.paper, 2.4); };
  const sandal = (x, sw) => { const fx = x + sw * 5; return `<path d="M${fx - 6} 1.4H${fx + 8}" stroke="${K}" stroke-width="3.2" stroke-linecap="round"/><path d="M${fx - 1} -2V-5" stroke="${PAL.ver}" stroke-width="1.6"/>`; };
  const bodyD = 'M-15 -80Q-18.5 -66 -15 -52Q-20 -32 -25 -12Q0 -6 25 -12Q20 -32 15 -52Q18.5 -66 15 -80Q0 -76 -15 -80Z';
  const body = part(bodyD, rob, OUT);
  const coat = look.coat ? `${line('M0 -76V-20', 1.4, 0.7)}<path d="M-25 -12Q0 -6 25 -12" fill="none" stroke="${PAL.ver}" stroke-width="3"/>` : '';
  const collar = `<path d="M-7 -82L0 -66L7 -82Z" fill="${SKIN}"/><path d="M-8 -82L0 -64L8 -82" fill="none" stroke="${PAL.paper}" stroke-width="5.2" stroke-linejoin="round" stroke-linecap="round"/>${line('M-8.6 -82L0 -63.5L8.6 -82', 1.5, 0.9)}${line('M-5 -83L7 -57', 1.6, 0.8)}`;
  const apron = look.apron ? part('M-14 -58L14 -58L19 -14L-19 -14Z', look.apron, 2.6) : null;
  const obi = part('M-17 -58H17V-46H-17Z', look.sash, 2.6);
  const knot = `<path d="M13 -52Q22 -62 24 -52Q22 -42 13 -52ZM13 -52Q20 -44 14 -38M13 -52Q18 -38 22 -40" fill="${look.sash}" stroke="${K}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const tasuki = look.tasuki ? `<path d="M-8 -79Q-18 -72 -23 -64M8 -79Q18 -72 23 -64" stroke="${PAL.ver}" stroke-width="2.6" fill="none"/>` : '';
  const mallet = look.mallet ? `<g transform="translate(17 -48) rotate(-26)"><rect x="-2.6" y="-4" width="5.2" height="27" rx="1.5" fill="#B58A4E" stroke="${K}" stroke-width="2"/><rect x="-9.5" y="-15" width="19" height="13" rx="2" fill="${PAL.cedar}" stroke="${K}" stroke-width="2.4"/><path d="M-9.5 -11H9.5" stroke="${K}" stroke-width="1" opacity=".6"/></g>` : '';
  const note = look.note ? `<g transform="translate(-14 -50) rotate(10)"><rect x="-5" y="-6" width="10" height="13" fill="${PAL.paper}" stroke="${K}" stroke-width="1.8"/><path d="M-3 -2H3M-3 1H3" stroke="${K}" stroke-width="1"/></g>` : '';
  const pot = look.pot && name !== 'wave' ? `<g transform="translate(${r1(aL.wx - 1)} ${r1(aL.wy + 9)})"><path d="M-8 0Q-12 -8 -6 -13H6Q12 -8 8 0Q0 4 -8 0Z" fill="${PAL.celMid}" stroke="${K}" stroke-width="2.2"/><path d="M-6 -13Q0 -17 6 -13" fill="none" stroke="${K}" stroke-width="2"/><path d="M-9 -6H9" stroke="${PAL.paper}" stroke-width="1.6" opacity=".8"/></g>` : '';
  const lit = pose.lantern ? `<g transform="translate(${r1(aR.wx + 1)} ${r1(aR.wy + 1)})"><path d="M0 -2V6" stroke="${K}" stroke-width="2"/><ellipse cy="17" rx="9.5" ry="12" fill="${PAL.lantern}" stroke="${K}" stroke-width="2.4"/><path d="M-8.5 12q8.5 4 17 0M-8.5 22q8.5 4 17 0" stroke="${PAL.ver}" stroke-width="2" fill="none"/><path d="M-4 5h8" stroke="${K}" stroke-width="3"/></g>` : '';
  const lantern = look.lantern && !pose.lantern && name !== 'wave' && name !== 'glad' ? `<g transform="translate(${r1(aR.wx + 1)} ${r1(aR.wy + 4)})"><path d="M0 -3V3" stroke="${K}" stroke-width="2"/><ellipse cy="14" rx="9.5" ry="12" fill="${PAL.lantern}" stroke="${K}" stroke-width="2.4"/><path d="M-8.5 9q8.5 4 17 0M-8.5 19q8.5 4 17 0" stroke="${PAL.ver}" stroke-width="2" fill="none"/><path d="M-4 2h8" stroke="${K}" stroke-width="3"/></g>` : '';
  const flute = look.flute && name !== 'wave' ? `<g transform="translate(${r1(aR.wx)} ${r1(aR.wy + 3)}) rotate(-62)"><path d="M-4 0H30" stroke="${K}" stroke-width="6.6" stroke-linecap="round"/><path d="M-4 0H30" stroke="${PAL.bamboo}" stroke-width="3.4" stroke-linecap="round"/><path d="M10 0h1M16 0h1M22 0h1" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/></g>` : '';
  const bucket = look.bucket && name !== 'wave' ? `<g transform="translate(${r1(aL.wx)} ${r1(aL.wy + 10)})"><path d="M-9 -12Q0 -26 9 -12" fill="none" stroke="${K}" stroke-width="2"/><path d="M-10 -12H10L8 4Q0 7 -8 4Z" fill="${PAL.cedar}" stroke="${K}" stroke-width="2.4"/><path d="M-9 -5H9M-8.5 0H8.5" stroke="${PAL.cedarShade}" stroke-width="1.4"/></g>` : '';
  let hat = '';
  if (look.hat === 'reed') hat = `<path d="M-36 -116Q0 -146 36 -116Q0 -122 -36 -116Z" fill="${PAL.straw}" stroke="${K}" stroke-width="3"/><path d="M-26 -118Q0 -138 26 -118M-16 -123Q0 -135 16 -123" stroke="${PAL.cedarShade}" stroke-width="1.4" fill="none"/><path d="M-17 -118L-20 -102M17 -118L20 -102" stroke="${PAL.ver}" stroke-width="1.6"/>`;
  if (look.hat === 'straw') hat = `<path d="M-40 -116Q0 -128 40 -116Q0 -108 -40 -116Z" fill="${PAL.straw}" stroke="${K}" stroke-width="3"/><path d="M-21 -118Q-19 -141 0 -141Q19 -141 21 -118Z" fill="${PAL.straw}" stroke="${K}" stroke-width="3"/><path d="M-21 -124H21" stroke="${PAL.ver}" stroke-width="4"/><path d="M-30 -117.5Q0 -111.6 30 -117.5" stroke="${PAL.cedarShade}" stroke-width="1.2" fill="none"/>`;
  const band = look.band ? `<path d="M-18.6 -112Q0 -121 18.6 -112" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="butt"/><path d="M-18.6 -112Q0 -121 18.6 -112" fill="none" stroke="${PAL.ver}" stroke-width="5.6" stroke-linecap="butt"/><path d="M17 -113.6l15 -3l-3 12z" fill="${PAL.ver}" stroke="${K}" stroke-width="1.8"/>` : '';
  const cloth = look.cloth ? `<path d="M-18.5 -112Q0 -122 18.5 -112" fill="none" stroke="${K}" stroke-width="9"/><path d="M-18.5 -112Q0 -122 18.5 -112" fill="none" stroke="${PAL.paper}" stroke-width="5.6"/>` : '';
  const ribbon = look.ribbon ? `<path d="M-16 -122l-9 -5l1 11zM-16 -122l9 -6l0 11z" fill="${look.ribbon}" stroke="${K}" stroke-width="1.6"/>` : '';
  const pin = look.pin ? `<path d="M-14 -138L-30 -132" stroke="${PAL.cedarShade}" stroke-width="2.4"/><circle cx="-31" cy="-132" r="3" fill="${PAL.ver}" stroke="${K}" stroke-width="1.4"/>` : '';
  const headRot = tilt;
  const legsF = []; const legsL = []; const pl = (p) => { legsF.push(p.f); legsL.push(p.l); };
  pl(leg(-9, -swing)); pl(leg(9, swing));
  const fills = []; const lines = []; const push = (p) => { fills.push(p.f); lines.push(p.l); };
  push(body); if (apron) push(apron); push(obi);
  const hp = hairSet.parts; const rot = `translate(0 -82) rotate(${r1(headRot)}) scale(1.2) translate(0 82)`; // the head is drawn a fifth larger than the body is built for, so a face reads at board size
  const torso = `<g transform="translate(${reg.x} ${reg.y})">${fills.join('')}${neck.f}<g transform="${rot}">${headFace.f}${hp.map((p) => p.f).join('')}</g></g>`
    + `${lines.join('')}${neck.l}${coat}${collar}${tasuki}${aR.art}${aL.art}${look.cuff ? aR.cuff + aL.cuff : ''}${knot}${note}${aL.hd}${aR.hd}${pot}${flute}${bucket}${mallet}${lantern}${lit}`
    + `<g transform="${rot}">${headFace.l}${hp.map((p) => p.l).join('')}${hairSet.sheen}${hairSet.extra || ''}${face}${band}${cloth}${ribbon}${hat}</g>`;
  const tf = bow ? 'translate(0 9) scale(1 .93)' : sit ? 'translate(0 14)' : '';
  const legs = sit ? `<g transform="translate(${reg.x} ${reg.y})"><path d="M-31 2Q-36 -9 -21 -17H21Q36 -9 31 2Z" fill="url(#pt-${id})"/></g><path d="M-31 2Q-36 -9 -21 -17H21Q36 -9 31 2Z" fill="none" stroke="${K}" stroke-width="${OUT}" stroke-linejoin="round"/><path d="M-20 -8Q0 -3 20 -8" fill="none" stroke="${K}" stroke-width="1.4" opacity=".5"/><path d="M-12 2H-4M6 2H14" stroke="${PAL.paper}" stroke-width="5" stroke-linecap="round"/>` : `<g transform="translate(${reg.x} ${reg.y})">${legsF.join('')}</g>${legsL.join('')}${sandal(-9, -swing)}${sandal(9, swing)}`;
  const seat = '';
  return `<defs>${pattern(id, look)}</defs><g transform="scale(${r1(s * dir)} ${s})"><g transform="translate(${r1(sway)} ${r1(bob)})">`
    + `<ellipse cx="0" cy="0" rx="27" ry="5.5" fill="${K}" opacity=".18" transform="translate(0 ${r1(-bob)})"/><g transform="${seat}">${legs}<g transform="${tf}">${torso}</g></g></g></g>`;
}

/** Old Sagi, the grey heron who makes bridges. states: idle, speaking, pointing, glad, thinking. Faces right; (0,0) is between the feet. */
export function sagi(pose = {}) {
  const t = pose.t || 0; const name = pose.name || 'idle'; const open = name === 'speaking' ? (Math.sin(t * 11) > 0 ? 6 : 2) : 0;
  const bob = Math.sin(t * 1.6) * -1.5; const dir = pose.dir || 1;
  const head = name === 'thinking' ? { x: 22, y: -150, nx: 4 } : name === 'pointing' ? { x: 56, y: -176, nx: 40 } : { x: 18, y: -194 + Math.sin(t * 1.3) * 1.2, nx: 8 };
  const neck = `M14 -128C-12 -138 -12 -158 ${head.nx + 2} ${head.y + 14}`;
  const legs = `<path d="M-6 -62L-8 -32L-10 0" stroke="${K}" stroke-width="7.5" stroke-linecap="round" fill="none"/><path d="M-6 -62L-8 -32L-10 0" stroke="${PAL.cedar}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M10 -62L14 -32L12 0" stroke="${K}" stroke-width="7.5" stroke-linecap="round" fill="none"/><path d="M10 -62L14 -32L12 0" stroke="${PAL.cedar}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M-24 2L-10 0L2 3M0 3L12 0L26 3" stroke="${K}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  const wing = name === 'glad' ? `<path d="M-10 -128Q-58 -138 -64 -88Q-40 -96 -4 -86Z" fill="#6E8CA0" ${st()}/>` : `<path d="M-18 -128Q-40 -120 -30 -84Q-6 -88 8 -104Q2 -122 -18 -128Z" fill="#6E8CA0" ${st()}/><path d="M-26 -108q8 6 16 4M-24 -96q8 6 16 3" stroke="${K}" stroke-width="1.6" fill="none" opacity=".55"/>`;
  return `<g transform="scale(${dir} 1)"><g transform="translate(0 ${r1(bob)})"><ellipse cx="0" cy="2" rx="40" ry="6" fill="${K}" opacity=".2"/>${legs}
<path d="M-40 -88Q-30 -142 8 -142Q42 -138 32 -96Q10 -66 -40 -88Z" fill="#C6D3CC" ${st()}/>${wing}
<path d="M-12 -112Q4 -104 10 -86Q-8 -76 -20 -86Z" fill="${PAL.paperShade}" ${st(2.2)}/><path d="M-10 -100l10 2M-6 -90l12 0" stroke="${PAL.cedarShade}" stroke-width="2"/>
<path d="${neck}" stroke="${K}" stroke-width="12" stroke-linecap="round" fill="none"/><path d="${neck}" stroke="#C6D3CC" stroke-width="7.5" stroke-linecap="round" fill="none"/>
<path d="M12 -132Q40 -124 24 -102" fill="none" stroke="${PAL.paper}" stroke-width="4" opacity=".6"/>
<g transform="translate(${r1(head.x)} ${r1(head.y)})"><path d="M-6 -4Q-26 -12 -34 4Q-22 2 -14 4Q-24 8 -28 16Q-14 10 -8 8Z" fill="${PAL.paper}" ${st(2)}/>
<circle r="13" fill="#C6D3CC" ${st()}/><path d="M-8 -4Q0 -10 12 -4" stroke="${PAL.indigo}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M10 -3L${46} ${r1(-2 + open * -0.3)}L12 ${r1(3 - open * 0.2)}Z" fill="${PAL.cedar}" ${st(2.4)}/><path d="M12 ${r1(5)}L${42} ${r1(8 + open)}L10 8Z" fill="${PAL.cedarShade}" ${st(2.4)}/>
<circle cx="4" cy="-1" r="6.4" fill="#FBF7EA" stroke="${K}" stroke-width="2"/><circle cx="5" cy="-0.5" r="3.6" fill="#E3A52E"/><circle cx="5.4" cy="-0.5" r="2.1" fill="${K}"/><circle cx="6.4" cy="-1.8" r="1.1" fill="#FBF7EA"/><path d="M-2 -6.6Q4 -11 10 -6.6" stroke="${K}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M13 3Q26 6 41 6.4" stroke="${K}" stroke-width="1.6" fill="none" opacity=".6"/><ellipse cx="-1" cy="5.4" rx="3" ry="2" fill="#F2B8A6" opacity=".7"/></g>
<path d="M14 -112L36 -108L33 -80L12 -84Z" fill="${PAL.cedar}" ${st(2.4)}/><path d="M18 -100q5 4 10 0M18 -92q5 4 10 0" stroke="${PAL.cedarShade}" stroke-width="1.6" fill="none"/><path d="M16 -111Q4 -122 -4 -118" stroke="${K}" stroke-width="2" fill="none"/></g></g>`;
}

/** Tama, the white cat. states: sleep, idle, alert, wiggle, paw. Sits as a loaf; (0,0) is under her. */
export function tama(pose = {}) {
  const t = pose.t || 0; const name = pose.name || 'idle'; const sleep = name === 'sleep'; const dir = pose.dir || 1;
  const tail = name === 'wiggle' ? Math.sin(t * 9) * 16 : Math.sin(t * 1.4) * 4; const ear = name === 'alert' || name === 'wiggle' ? -3 : 0;
  const breath = Math.sin(t * 2) * (sleep ? 1.6 : 0.7);
  const eyes = sleep ? `<path d="M-9 -34q3 3 6 0M5 -34q3 3 6 0" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round"/>` : `<ellipse cx="-6" cy="-34" rx="2.4" ry="3.2" fill="${K}"/><ellipse cx="8" cy="-34" rx="2.4" ry="3.2" fill="${K}"/>`;
  return `<g transform="scale(${dir} 1)"><ellipse cx="0" cy="1" rx="30" ry="5" fill="${K}" opacity=".2"/>
<path d="M18 -8Q${r1(46 + tail)} -4 ${r1(40 + tail)} -34" stroke="${K}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M18 -8Q${r1(46 + tail)} -4 ${r1(40 + tail)} -34" stroke="${PAL.paper}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M-26 0Q-30 ${r1(-30 - breath)} -8 ${r1(-32 - breath)}Q22 ${r1(-34 - breath)} 26 -4Q26 2 20 2H-20Q-26 2 -26 0Z" fill="${PAL.paper}" ${st()}/>
<path d="M-12 -2V-14M-4 -2V-12" stroke="${K}" stroke-width="1.8" opacity=".5"/>
<g transform="translate(-6 ${r1(-26 - breath * 0.5)})"><path d="M-17 -12L-15 ${r1(-30 + ear)}L-6 -19ZM17 -12L15 ${r1(-30 + ear)}L6 -19Z" fill="${PAL.paper}" ${st(2.4)}/><path d="M-14 -15L-14 ${r1(-24 + ear)}L-9 -18Z" fill="${PAL.pink}"/>
<ellipse cx="0" cy="-8" rx="20" ry="17" fill="${PAL.paper}" ${st()}/>${eyes.replace(/-34/g, '-10')}<path d="M-3 -4l3 3l3 -3z" fill="${PAL.pinkDeep}" ${st(1.4)}/><path d="M-12 -2l-9 -2M-12 1l-9 2M12 -2l9 -2M12 1l9 2" stroke="${K}" stroke-width="1.2" opacity=".6"/>
<path d="M-14 6Q0 12 14 6" stroke="${PAL.ver}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="0" cy="11" r="3.8" fill="${PAL.lantern}" ${st(1.6)}/></g></g>`;
}

// ---- carts, the ox, and what is carried (feet or wheels on (0, 0)) ----
const CARGO = {
  rice: `<path d="M-10 -2Q-12 -14 0 -16Q12 -14 10 -2Z" fill="${PAL.paper}" ${st(2.2)}/><path d="M-8 -9H8" stroke="${PAL.cedarShade}" stroke-width="1.4"/>`,
  kite: `<path d="M0 -34L12 -20L0 -4L-12 -20Z" fill="${PAL.ver}" ${st(2.2)}/><path d="M0 -34V-4M-12 -20H12" stroke="${K}" stroke-width="1.4"/>`,
  cakes: `<ellipse cy="-8" rx="14" ry="9" fill="${PAL.cedar}" ${st(2.4)}/><circle cx="-5" cy="-12" r="4" fill="${PAL.paper}" ${st(1.6)}/><circle cx="5" cy="-12" r="4" fill="${PAL.paper}" ${st(1.6)}/>`,
  sacks: `<path d="M-22 -4Q-26 -22 -10 -24Q4 -22 2 -4Z" fill="${PAL.straw}" ${st(2.4)}/><path d="M0 -4Q-2 -26 12 -26Q26 -24 22 -4Z" fill="${PAL.paperShade}" ${st(2.4)}/>`,
  flour: `<path d="M-20 -4Q-24 -24 -6 -26Q8 -24 4 -4Z" fill="${PAL.paper}" ${st(2.4)}/><path d="M-4 -4Q-4 -22 10 -24Q24 -22 20 -4Z" fill="${PAL.paper}" ${st(2.4)}/>`,
  teapot: `<path d="M-10 -4Q-14 -18 0 -20Q14 -18 10 -4Z" fill="${PAL.celMid}" ${st(2.4)}/><path d="M10 -14Q20 -16 18 -22" stroke="${K}" stroke-width="3" fill="none"/><path d="M-4 -20Q0 -28 4 -20" stroke="${K}" stroke-width="2.6" fill="none"/>`,
  apples: `<circle cx="-9" cy="-8" r="8" fill="${PAL.ver}" ${st(2.2)}/><circle cx="8" cy="-8" r="8" fill="#E5603D" ${st(2.2)}/><circle cx="0" cy="-17" r="8" fill="${PAL.ver}" ${st(2.2)}/>`,
  lanterns: `<ellipse cx="-8" cy="-12" rx="7" ry="9" fill="${PAL.lantern}" ${st(2)}/><ellipse cx="8" cy="-12" rx="7" ry="9" fill="${PAL.pink}" ${st(2)}/>`,
  cheese: `<ellipse cy="-8" rx="16" ry="9" fill="#E9C97A" ${st(2.4)}/><path d="M-10 -8h20" stroke="${PAL.cedarShade}" stroke-width="1.6"/>`,
  bamboo: `<path d="M-24 -6L24 -26M-22 -12L22 -32M-24 -2L20 -20" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M-24 -6L24 -26M-22 -12L22 -32M-24 -2L20 -20" stroke="${PAL.celMid}" stroke-width="4" stroke-linecap="round"/>`,
  tea: `<path d="M-8 -2L-10 -16H10L8 -2Z" fill="${PAL.paper}" ${st(2.2)}/><path d="M10 -13Q18 -12 10 -6" stroke="${K}" stroke-width="2.4" fill="none"/>`,
  dumplings: `<circle cx="-8" cy="-8" r="8" fill="${PAL.paper}" ${st(2.2)}/><circle cx="8" cy="-8" r="8" fill="${PAL.paper}" ${st(2.2)}/><circle cx="0" cy="-17" r="8" fill="${PAL.paper}" ${st(2.2)}/>`,
};
export const cargo = (name) => CARGO[name] || CARGO.rice;

export function wheel(r = 15, rot = 0) {
  let sp = ''; for (let i = 0; i < 4; i++) sp += `<path d="M${r1(-r)} 0H${r1(r)}" stroke="${K}" stroke-width="2.4" transform="rotate(${r1(i * 45 + rot)})"/>`;
  return `<circle r="${r}" fill="${PAL.cedar}" ${st(3)}/><circle r="${r - 5}" fill="${PAL.cedarShade}" ${st(1.6)}/>${sp}<circle r="3.4" fill="${K}"/>`;
}

/** A cart body between two wheel positions; `span` is the distance between the axles in px. */
export function cartBody(span, kind = 'cart', carries = 'apples', rot = 0) {
  const w = span + 40; const h = kind === 'wagon' ? 26 : 22;
  return `<g><path d="M${r1(-w / 2)} -22L${r1(-w / 2 + 6)} ${-22 - h}H${r1(w / 2 - 6)}L${r1(w / 2)} -22Z" fill="${PAL.cedar}" ${st(3)}/><path d="M${r1(-w / 2 + 8)} -30H${r1(w / 2 - 8)}" stroke="${PAL.cedarShade}" stroke-width="2"/><g transform="translate(0 ${-22 - h + 4})">${cargo(carries)}</g>
<g transform="translate(${r1(-span / 2)} -15)">${wheel(15, rot)}</g><g transform="translate(${r1(span / 2)} -15)">${wheel(15, rot)}</g></g>`;
}

export function ox(t = 0, walking = true) {
  const sw = walking ? Math.sin(t * 5) : 0;
  const leg = (x, s) => `<path d="M${x} -34L${r1(x + s * 5)} -3" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M${x} -34L${r1(x + s * 5)} -3" stroke="#B7A68A" stroke-width="7.5" stroke-linecap="round"/><path d="M${r1(x + s * 5 - 5)} -3H${r1(x + s * 5 + 5)}" stroke="${K}" stroke-width="5"/>`;
  return `<g transform="translate(0 ${r1(Math.abs(sw) * -1.5)})"><ellipse cy="0" rx="48" ry="6" fill="${K}" opacity=".2"/>${leg(-24, sw)}${leg(-12, -sw)}${leg(20, -sw)}${leg(32, sw)}
<path d="M-48 -52Q-50 -82 -10 -84Q40 -88 52 -66Q54 -40 40 -34Q0 -24 -40 -34Q-48 -40 -48 -52Z" fill="#B7A68A" ${st(3)}/>
<path d="M-34 -56Q-6 -64 20 -56M-30 -46Q0 -52 28 -46" stroke="${K}" stroke-width="1.6" fill="none" opacity=".4"/>
<path d="M-48 -62Q-60 -56 -56 -38" stroke="#B7A68A" stroke-width="7" stroke-linecap="round" fill="none"/>
<path d="M44 -74Q62 -86 74 -70Q80 -54 70 -46Q58 -42 48 -48Z" fill="#B7A68A" ${st(3)}/><path d="M52 -80L56 -94L62 -80M64 -80L70 -92L72 -76" fill="${PAL.paper}" ${st(2.4)}/>
<circle cx="64" cy="-64" r="2.8" fill="${K}"/><ellipse cx="74" cy="-52" rx="5" ry="3.4" fill="${PAL.pinkDeep}" ${st(1.6)}/>
<path d="M40 -66Q10 -60 -20 -62M42 -50Q4 -48 -30 -52" stroke="${PAL.straw}" stroke-width="3.4" fill="none"/></g>`;
}
