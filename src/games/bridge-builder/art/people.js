// People, in print style (docs/DESIGN.md 6.7): flat colour, a carved keyline, mitten hands, flat zori. Feet stand on (0, 0).
// The same rig makes every pose: idle, glad, thinking, walk, carry, wave. Names, hair and pronouns come from src/cast.js.
import { CAST, SKIN } from '../../../cast.js';
import { PAL, r1 } from './palette.js';

const K = PAL.key;
const st = (w = 2.8) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const LOOK = {
  audrey: { robe: PAL.indigo, pat: 'cross', patCol: PAL.cel, sash: PAL.ver, band: true, mallet: true },
  mia: { robe: PAL.cel, pat: 'plain', sash: PAL.ver },
  luke: { robe: PAL.prus, pat: 'stripes', patCol: PAL.pale, sash: PAL.cel },
  mommy: { robe: PAL.celMid, pat: 'plain', sash: PAL.paper, apron: PAL.paper, adult: true },
  olivia: { robe: PAL.pink, pat: 'plain', sash: PAL.indigo, lantern: true },
  bella: { robe: PAL.paperShade, pat: 'plain', sash: '#9a6a4a', apron: '#9a6a4a' },
  hugh: { robe: PAL.straw, pat: 'stripes', patCol: '#B58A4E', sash: PAL.cedarShade, hat: 'reed' },
  tristan: { robe: PAL.indigo, pat: 'dust', patCol: PAL.paper, sash: PAL.paperShade, apron: PAL.paper },
  daddy: { robe: PAL.indigo, pat: 'plain', sash: PAL.ver, hat: 'straw', cuff: PAL.ver, adult: true },
};

const pattern = (id, look) => {
  const c = look.patCol || PAL.paper; const base = look.robe;
  if (look.pat === 'cross') return `<pattern id="pt-${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${base}"/><path d="M7 3v8M3 7h8" stroke="${c}" stroke-width="1.8" opacity=".9"/></pattern>`;
  if (look.pat === 'stripes') return `<pattern id="pt-${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${base}"/><path d="M0 2.5H10" stroke="${c}" stroke-width="2" opacity=".85"/></pattern>`;
  if (look.pat === 'dust') return `<pattern id="pt-${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${base}"/><circle cx="3" cy="4" r="1.2" fill="${c}"/><circle cx="9" cy="9" r="1" fill="${c}"/><circle cx="8" cy="2" r=".8" fill="${c}"/></pattern>`;
  return `<pattern id="pt-${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${base}"/></pattern>`;
};

function hair(c, style, col) {
  const cap = `M-26 -92Q-27 -124 0 -124Q27 -124 26 -92Q16 -108 0 -106Q-16 -108 -26 -92Z`;
  const base = `<path d="${cap}" fill="${col}" ${st()}/>`;
  const strands = (d) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`;
  if (style === 'long') return `<path d="M-27 -90Q-30 -66 -24 -58Q-18 -64 -19 -90Z M27 -90Q30 -66 24 -58Q18 -64 19 -90Z" fill="${col}" ${st()}/>${base}${strands('M-8 -118Q-14 -108 -17 -98M6 -119Q12 -108 15 -98')}`;
  if (style === 'ponytail') return `<path d="M20 -108Q46 -112 44 -80Q42 -66 34 -72Q38 -88 28 -96Z" fill="${col}" ${st()}/><path d="M22 -106l8 4-3 8z" fill="${PAL.ver}" ${st(1.8)}/>${base}${strands('M-8 -118Q-14 -108 -17 -98M8 -119Q12 -109 14 -99')}`;
  if (style === 'bun') return `<circle cx="0" cy="-130" r="11" fill="${col}" ${st()}/>${base}${strands('M-6 -119Q-12 -110 -16 -100M8 -118Q12 -110 16 -100')}`;
  if (style === 'swept') return `<path d="M-26 -92Q-30 -126 4 -126Q34 -124 26 -94Q22 -106 6 -104Q-8 -106 -2 -112Q-14 -104 -26 -92Z" fill="${col}" ${st()}/>${strands('M-12 -118Q-4 -114 6 -116M2 -122Q10 -118 16 -112')}`;
  return `${base}<path d="M-26 -92Q-29 -100 -26 -104M26 -92Q29 -100 26 -104" fill="none" ${st(2.2)}/>${strands('M-8 -118Q-12 -110 -14 -102M8 -118Q12 -110 14 -102')}`;
}

function arm(x, ang, robe, look, hand = true, len = 30) {
  const a = (ang * Math.PI) / 180; const ex = x + Math.sin(a) * len * (x < 0 ? -1 : 1) * -1; const ey = -64 + Math.cos(a) * len;
  const dx = ex - x; const dy = ey + 64; const L = Math.hypot(dx, dy) || 1; const nx = (-dy / L) * 7; const ny = (dx / L) * 7;
  const sleeve = `<path d="M${r1(x - nx * 0.8)} ${r1(-64 - ny * 0.8)}L${r1(ex - nx * 1.15)} ${r1(ey - ny * 1.15)}L${r1(ex + nx * 1.15)} ${r1(ey + ny * 1.15)}L${r1(x + nx * 0.8)} ${r1(-64 + ny * 0.8)}Z" fill="url(#pt-${look.id})" ${st()}/>`;
  const cuff = look.cuff ? `<path d="M${r1(ex - nx * 1.15)} ${r1(ey - ny * 1.15)}L${r1(ex + nx * 1.15)} ${r1(ey + ny * 1.15)}" stroke="${look.cuff}" stroke-width="6" stroke-linecap="butt"/>` : '';
  const h = hand ? `<circle cx="${r1(ex + dx / L * 4)}" cy="${r1(ey + dy / L * 4)}" r="6.4" fill="${SKIN}" ${st(2.4)}/><path d="M${r1(ex + dx / L * 6)} ${r1(ey + dy / L * 6 - 3)}q3 -2 5 1" stroke="${K}" stroke-width="1.6" fill="none"/>` : '';
  return { svg: `${sleeve}${cuff}${h}`, ex, ey };
}

/**
 * pose: { name: 'idle'|'glad'|'think'|'walk'|'carry'|'wave', t: seconds, look: -1..1 (eyes), dir: 1|-1 }
 * Returns an SVG fragment standing on (0,0); wrap it in a <g transform>.
 */
export function person(id, pose = {}) {
  const c = CAST[id] || CAST.mia; const look = { id, ...(LOOK[id] || LOOK.mia) }; const name = pose.name || 'idle'; const t = pose.t || 0;
  const s = look.adult ? 1.22 : 1; const bob = name === 'walk' ? Math.abs(Math.sin(t * 6.3)) * -3 : name === 'glad' ? -Math.abs(Math.sin(t * 7)) * 6 : Math.sin(t * 2.1) * -1;
  const swing = name === 'walk' ? Math.sin(t * 6.3) : 0; const dir = pose.dir || 1;
  const lookx = (pose.look || 0) * 3.5;
  let armL; let armR; let mouth = `<path d="M-5 -78q5 4 10 0" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`; let tilt = 0;
  const rob = look.robe;
  if (name === 'glad') { armL = arm(-17, 158 + Math.sin(t * 7) * 6, rob, look); armR = arm(17, 158 - Math.sin(t * 7) * 6, rob, look); mouth = `<path d="M-6 -80Q0 -70 6 -80Z" fill="${PAL.ver}" ${st(2)}/>`; }
  else if (name === 'think') { armL = arm(-17, 8, rob, look); armR = arm(17, 150, rob, look, true, 24); tilt = 8; mouth = `<path d="M-4 -76h8" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`; }
  else if (name === 'wave') { armL = arm(-17, 8, rob, look); armR = arm(17, 128 + Math.sin(t * 12.5) * 25, rob, look); mouth = `<path d="M-6 -80Q0 -71 6 -80Z" fill="${PAL.ver}" ${st(2)}/>`; }
  else if (name === 'carry') { armL = arm(-17, 62, rob, look, true, 28); armR = arm(17, 62, rob, look, true, 28); }
  else if (name === 'walk') { armL = arm(-17, 8 + swing * 24, rob, look); armR = arm(17, 8 - swing * 24, rob, look); }
  else { armL = arm(-17, 8 + Math.sin(t * 2.1) * 2, rob, look); armR = arm(17, 8 - Math.sin(t * 2.1) * 2, rob, look); }
  const blink = (t % 4) > 3.88;
  const eye = (x) => (blink ? `<path d="M${x - 3} -90h6" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>` : `<ellipse cx="${r1(x + lookx)}" cy="-90" rx="2.6" ry="3.1" fill="${K}"/>`);
  const leg = (x, sw) => `<path d="M${x} -18L${r1(x + sw * 5)} -6" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M${x} -18L${r1(x + sw * 5)} -6" stroke="${SKIN}" stroke-width="5" stroke-linecap="round"/><ellipse cx="${r1(x + sw * 5 + 1)}" cy="-3" rx="9" ry="4" fill="${PAL.cedarShade}" ${st(2)}/>`;
  const hairSvg = look.hat ? '' : hair(c, c.style, c.hair);
  let hat = '';
  if (look.hat === 'reed') hat = `<path d="M-38 -104Q0 -138 38 -104Q0 -112 -38 -104Z" fill="${PAL.straw}" ${st()}/><path d="M-26 -106Q0 -128 26 -106" stroke="${PAL.cedarShade}" stroke-width="1.6" fill="none"/>`;
  if (look.hat === 'straw') hat = `<path d="M-40 -104Q0 -120 40 -104Q0 -98 -40 -104Z" fill="${PAL.straw}" ${st()}/><path d="M-22 -105Q-20 -128 0 -128Q20 -128 22 -105Z" fill="${PAL.straw}" ${st()}/><path d="M-22 -111H22" stroke="${PAL.ver}" stroke-width="4"/>`;
  const front = look.hat ? `<path d="M-26 -92Q-27 -100 -22 -104Q-10 -98 0 -99Q10 -98 22 -104Q27 -100 26 -92" fill="${c.hair}" ${st(2.2)}/>` : '';
  const band = look.band ? `<path d="M-25 -100Q0 -110 25 -100" stroke="${K}" stroke-width="10" fill="none"/><path d="M-25 -100Q0 -110 25 -100" stroke="${PAL.ver}" stroke-width="6.4" fill="none"/><path d="M24 -102l12 -3l-3 10z" fill="${PAL.ver}" ${st(1.8)}/>` : '';
  const apron = look.apron ? `<path d="M-15 -60L15 -60L19 -16L-19 -16Z" fill="${look.apron}" ${st(2.4)}/>${look.id === 'bella' ? '' : `<path d="M-15 -52h30" stroke="${K}" stroke-width="1.4" opacity=".4"/>`}` : '';
  const tasuki = look.id === 'mommy' ? `<path d="M-14 -66L12 -44M14 -66L-12 -44" stroke="${PAL.ver}" stroke-width="3.4"/>` : '';
  const mallet = look.mallet ? `<g transform="translate(15 -46) rotate(-24)"><rect x="-2.5" y="-4" width="5" height="26" fill="#B58A4E" ${st(2)}/><rect x="-9" y="-14" width="18" height="12" rx="2" fill="${PAL.cedar}" ${st(2.2)}/></g>` : '';
  const cord = look.mallet ? `<path d="M-19 -44Q-10 -30 0 -40" stroke="${PAL.straw}" stroke-width="2.6" fill="none"/>` : '';
  const lantern = look.lantern && name !== 'wave' ? `<g transform="translate(${r1(armR.ex + 5)} ${r1(armR.ey + 6)})"><path d="M0 -12V-2" stroke="${K}" stroke-width="2"/><ellipse cy="10" rx="9" ry="11" fill="${PAL.lantern}" ${st(2.2)}/><path d="M-8 6q8 3 16 0M-8 14q8 3 16 0" stroke="${PAL.ver}" stroke-width="2" fill="none"/></g>` : '';
  return `<defs>${pattern(id, look)}</defs><g transform="scale(${r1(s * dir)} ${s})"><g transform="translate(0 ${r1(bob)})">
<ellipse cx="0" cy="0" rx="26" ry="5.5" fill="${K}" opacity=".2" transform="translate(0 ${r1(-bob)})"/>
${leg(-9, swing)}${leg(9, -swing)}
<path d="M-17 -66Q-23 -40 -25 -14Q0 -8 25 -14Q23 -40 17 -66Q0 -60 -17 -66Z" fill="url(#pt-${id})" ${st()}/>
${apron}${tasuki}
<path d="M-10 -68L0 -52L10 -68" fill="${PAL.paper}" stroke="${K}" stroke-width="2.2" stroke-linejoin="round"/>
<rect x="-20" y="-46" width="40" height="11" fill="${look.sash}" ${st(2.4)}/>${cord}${mallet}
${armL.svg}${armR.svg}${lantern}
<g transform="rotate(${tilt} 0 -70)"><rect x="-6" y="-72" width="12" height="9" fill="${SKIN}" ${st(2)}/>
<circle cx="0" cy="-92" r="25" fill="${SKIN}" ${st()}/>${hairSvg}${front}${hat}${band}
${eye(-9)}${eye(9)}<ellipse cx="-16" cy="-83" rx="4.4" ry="3" fill="${PAL.pinkDeep}" opacity=".5"/><ellipse cx="16" cy="-83" rx="4.4" ry="3" fill="${PAL.pinkDeep}" opacity=".5"/>
${mouth}</g></g></g>`;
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
<circle cx="4" cy="-1" r="2.6" fill="${K}"/><circle cx="4" cy="-1" r="9" fill="none" stroke="${K}" stroke-width="2"/><circle cx="14" cy="-1" r="0" fill="none"/><path d="M13 -1H-6" stroke="${K}" stroke-width="1.6"/></g>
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
