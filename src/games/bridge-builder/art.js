import { CAST, SKIN } from '../../cast.js';
import { PALETTE } from '../../kit/wood.js';
import { boardSpan } from './logic.js';
import { JOBS, sampleOf } from './jobs.js';
import { showFrame } from './physics.js';

const INK = PALETTE.walnut;
const BIRCH = PALETTE.birch;
const OAK = PALETTE.oak;
const PAPER = PALETTE.paper;
const SAGE = PALETTE.sage;
const CLAY = PALETTE.clay;
const SKY = PALETTE.sky;
const OCHRE = PALETTE.ochre;
const POST = '#B6966F';
const OAK_DEEP = '#A6845C';
const BIRCH_DEEP = '#CDB89A';

const CLOTH = {
  audrey: SAGE,
  mia: CLAY,
  daddy: OAK,
  mommy: SKY,
  luke: BIRCH,
  olivia: OCHRE,
  bella: SAGE,
  hugh: OAK,
  tristan: SKY,
};

const FACE = {
  calm: { beam: OAK, plank: BIRCH, rope: SAGE, post: POST },
  work: { beam: '#C9A36A', plank: '#E0CBA8', rope: '#B7A36A', post: '#C4A06A' },
  strain: { beam: '#C49878', plank: '#D7B39A', rope: CLAY, post: '#C49878' },
};

const EDGE = {
  beam: OAK_DEEP,
  plank: BIRCH_DEEP,
  post: '#9A7752',
  rope: '#7E9074',
};

const GIRTH = { plank: 0.2, beam: 0.14, post: 0.16, rope: 0.05 };
/** Wheel bottom sits this far below the cart's origin, so the origin rides above the plank. */
const WHEEL_DROP = 0.185;

function cartScreenY(physicsY, yOf) {
  return yOf(physicsY) - GIRTH.plank / 2 - WHEEL_DROP;
}

function svg(body, box = '0 0 64 64') {
  return `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
}

function n(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return 0;
  return Math.round(v * 1000) / 1000;
}

function line(points) {
  if (!points?.length) return '';
  let d = '';
  for (let i = 0; i < points.length; i += 1) {
    d += `${i ? 'L' : 'M'}${n(points[i].x)} ${n(points[i].y)}`;
  }
  return d;
}

function polyPath(points) {
  const d = line(points);
  return d ? `${d}Z` : '';
}

export function pieceColor(kind, tint) {
  const row = FACE[tint] || FACE.calm;
  return row[kind] || OAK;
}

function normals(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 1) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    out.push({ x: -ty, y: tx });
  }
  return out;
}

function ribbon(points, half) {
  const norm = normals(points);
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i += 1) {
    left.push({
      x: points[i].x + norm[i].x * half,
      y: points[i].y + norm[i].y * half,
    });
    right.push({
      x: points[i].x - norm[i].x * half,
      y: points[i].y - norm[i].y * half,
    });
  }
  return [...left, ...right.reverse()];
}

function offsetLine(points, amount) {
  const norm = normals(points);
  return points.map((point, i) => ({
    x: point.x + norm[i].x * amount,
    y: point.y + norm[i].y * amount,
  }));
}

function piecePoints(piece, yOf) {
  const raw = piece.points?.length
    ? piece.points
    : [
      { x: piece.x1, y: piece.y1 },
      { x: piece.xm, y: piece.ym },
      { x: piece.x2, y: piece.y2 },
    ];
  return raw.map((point) => ({ x: point.x, y: yOf(point.y) }));
}

function strand(points, amp, phase) {
  let walked = 0;
  const out = [];
  for (let i = 0; i < points.length; i += 1) {
    if (i) walked += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const wave = amp * Math.sin(walked * 16 + phase);
    out.push({
      x: points[i].x + (-ty / len) * wave,
      y: points[i].y + (tx / len) * wave,
    });
  }
  return line(out);
}

/** Paths for one member, in SVG space. Shared by the first draw and later frames. */
export function memberPaths(piece, yOf) {
  const points = piecePoints(piece, yOf);
  const kind = piece.kind;
  if (points.length < 2) return null;
  if (kind === 'rope') {
    return {
      rope: true,
      cord: strand(points, 0.028, 0.4),
      cordB: strand(points, 0.028, 0.4 + Math.PI),
      hit: line(points),
      fill: pieceColor('rope', piece.tint),
    };
  }
  const half = (GIRTH[kind] || 0.13) / 2;
  const face = ribbon(points, half);
  const grainA = line(offsetLine(points, half * 0.22));
  const grainB = line(offsetLine(points, -half * 0.12));
  const shine = line(offsetLine(points, half * 0.55));
  const end = points[0];
  const tail = points[points.length - 1];
  return {
    rope: false,
    shade: polyPath(face),
    face: polyPath(face),
    shine,
    grainA,
    grainB,
    hit: line(points),
    fill: pieceColor(kind, piece.tint),
    edge: EDGE[kind] || OAK_DEEP,
    cap: half,
    x1: end.x,
    y1: end.y,
    x2: tail.x,
    y2: tail.y,
  };
}

function memberMarkup(piece, yOf) {
  const paths = memberPaths(piece, yOf);
  if (!paths) return '';
  const id = esc(piece.id || '');
  if (paths.rope) {
    return `
      <g class="bb-member" data-id="${id}" data-kind="rope">
        <path data-part="cord" d="${paths.cord}" fill="none" stroke="${EDGE.rope}" stroke-width="0.07" stroke-linecap="round"/>
        <path data-part="cordB" d="${paths.cordB}" fill="none" stroke="${paths.fill}" stroke-width="0.045" stroke-linecap="round"/>
        <path class="bb-member-hit" data-id="${id}" data-part="hit" d="${paths.hit}" fill="none" stroke="transparent" stroke-width="0.78" stroke-linecap="round"/>
      </g>`;
  }
  return `
    <g class="bb-member" data-id="${id}" data-kind="${esc(piece.kind)}">
      <path data-part="shade" d="${paths.shade}" fill="${INK}" opacity="0.14" transform="translate(0.012 0.03)"/>
      <path data-part="face" d="${paths.face}" fill="${paths.fill}"/>
      <path data-part="edge" d="${paths.face}" fill="none" stroke="${paths.edge}" stroke-width="0.018" stroke-linejoin="round"/>
      <path data-part="grainA" d="${paths.grainA}" fill="none" stroke="${INK}" stroke-opacity="0.18" stroke-width="0.012" stroke-linecap="round"/>
      <path data-part="grainB" d="${paths.grainB}" fill="none" stroke="${OCHRE}" stroke-opacity="0.28" stroke-width="0.008" stroke-linecap="round"/>
      <path data-part="shine" d="${paths.shine}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.018" stroke-linecap="round"/>
      <circle data-part="capA" cx="${n(paths.x1)}" cy="${n(paths.y1)}" r="${n(paths.cap)}" fill="${paths.fill}" stroke="${paths.edge}" stroke-width="0.015"/>
      <circle data-part="capB" cx="${n(paths.x2)}" cy="${n(paths.y2)}" r="${n(paths.cap)}" fill="${paths.fill}" stroke="${paths.edge}" stroke-width="0.015"/>
      <path class="bb-member-hit" data-id="${id}" data-part="hit" d="${paths.hit}" fill="none" stroke="transparent" stroke-width="0.78" stroke-linecap="round"/>
    </g>`;
}

const ORDER = { rope: 0, post: 1, beam: 2, plank: 3 };

function drawMembers(pieces, yOf) {
  return [...(pieces || [])]
    .sort((a, b) => (ORDER[a.kind] ?? 2) - (ORDER[b.kind] ?? 2))
    .map((piece) => memberMarkup(piece, yOf))
    .join('');
}

export const HOME = svg(`
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 28 V52 H46 V28" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
`);

export const CARDS = svg(`
  <rect x="14" y="18" width="28" height="34" rx="4" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <rect x="24" y="12" width="28" height="34" rx="4" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
  <path d="M30 30 H46" stroke="${SKY}" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 24 L38 30 L42 24" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
`);

export const BOOK = svg(`
  <path d="M12 16 H32 V50 H12 Q8 50 8 46 V20 Q8 16 12 16 Z" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <path d="M32 16 H52 Q56 16 56 20 V46 Q56 50 52 50 H32 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
  <path d="M16 26 H28 M16 34 H26" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M38 28 H50 L44 36 Z" fill="${SAGE}" stroke="${INK}" stroke-width="2"/>
`);

export const UNDO = svg(`
  <path d="M18 34 C22 20 42 16 48 28" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
  <path d="M16 22 L14 36 L28 32" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
`);

export const TRY = svg(`
  <rect x="8" y="28" width="36" height="16" rx="4" fill="${OAK}" stroke="${INK}" stroke-width="3"/>
  <circle cx="16" cy="46" r="6" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <circle cx="36" cy="46" r="6" fill="${BIRCH}" stroke="${INK}" stroke-width="3"/>
  <path d="M46 22 L58 32 L46 42" fill="none" stroke="${SAGE}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
`);

export const NARROWER = svg(`
  <path d="M40 18 L22 32 L40 46" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 32 H52" stroke="${SKY}" stroke-width="6" stroke-linecap="round"/>
`);

export const WIDER = svg(`
  <path d="M24 18 L42 32 L24 46" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12 32 H42" stroke="${SKY}" stroke-width="6" stroke-linecap="round"/>
`);

export function kindSvg(kind) {
  const grain = `<path d="M12 30 H52" stroke="${INK}" stroke-opacity="0.25" stroke-width="1.4" stroke-linecap="round"/>`;
  if (kind === 'plank') {
    return svg(`
      <rect x="8" y="28" width="48" height="14" rx="5" fill="${INK}" opacity="0.12"/>
      <rect x="8" y="24" width="48" height="14" rx="5" fill="${BIRCH}"/>
      <rect x="8" y="24" width="48" height="14" rx="5" fill="none" stroke="${BIRCH_DEEP}" stroke-width="2"/>
      ${grain}
      <rect x="12" y="26" width="16" height="3" rx="1.5" fill="#ffffff" opacity="0.45"/>
    `);
  }
  if (kind === 'rope') {
    return svg(`
      <path d="M10 42 C18 20 28 46 36 26 C42 16 50 30 54 18" fill="none" stroke="${EDGE.rope}" stroke-width="7" stroke-linecap="round"/>
      <path d="M10 42 C18 20 28 46 36 26 C42 16 50 30 54 18" fill="none" stroke="${SAGE}" stroke-width="4" stroke-linecap="round"/>
    `);
  }
  if (kind === 'post') {
    return svg(`
      <rect x="28" y="12" width="14" height="44" rx="5" fill="${INK}" opacity="0.12"/>
      <rect x="24" y="8" width="14" height="46" rx="5" fill="${POST}"/>
      <rect x="24" y="8" width="14" height="46" rx="5" fill="none" stroke="${OAK_DEEP}" stroke-width="2"/>
      <path d="M28 14 V48" stroke="${INK}" stroke-opacity="0.2" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="26" y="12" width="4" height="10" rx="2" fill="#ffffff" opacity="0.35"/>
    `);
  }
  return svg(`
    <g transform="rotate(-28 32 32)">
      <rect x="8" y="28" width="48" height="14" rx="4" fill="${INK}" opacity="0.12"/>
      <rect x="8" y="24" width="48" height="14" rx="4" fill="${OAK}"/>
      <rect x="8" y="24" width="48" height="14" rx="4" fill="none" stroke="${OAK_DEEP}" stroke-width="2"/>
      <path d="M14 30 H50" stroke="${INK}" stroke-opacity="0.22" stroke-width="1.3" stroke-linecap="round"/>
      <rect x="14" y="26" width="14" height="3" rx="1.5" fill="#ffffff" opacity="0.4"/>
    </g>
  `);
}

function hairCap(style, cx, cy, r, color) {
  if (style === 'ponytail') {
    return `
      <path d="M${cx - r * 0.15} ${cy + r * 0.1} C${cx - r * 1.7} ${cy - r * 0.2} ${cx - r * 2.1} ${cy + r * 1.1} ${cx - r * 1.15} ${cy + r * 1.7} C${cx - r * 0.55} ${cy + r * 0.85} ${cx - r * 0.45} ${cy + r * 0.25} ${cx - r * 0.05} ${cy + r * 0.15} Z" fill="${color}"/>
      <path d="M${cx - r} ${cy - r * 0.1} C${cx - r} ${cy - r * 1.35} ${cx + r} ${cy - r * 1.35} ${cx + r} ${cy - r * 0.05} C${cx + r * 0.45} ${cy - r * 0.7} ${cx - r * 0.35} ${cy - r * 0.65} ${cx - r} ${cy - r * 0.1} Z" fill="${color}"/>
      <circle cx="${cx + r * 0.72}" cy="${cy - r * 0.05}" r="${r * 0.22}" fill="${OCHRE}"/>
    `;
  }
  if (style === 'long') {
    return `<path d="M${cx - r} ${cy - r * 0.2} C${cx - r} ${cy - r * 1.4} ${cx + r} ${cy - r * 1.4} ${cx + r} ${cy - r * 0.2} L${cx + r * 0.85} ${cy + r * 1.55} L${cx - r * 0.85} ${cy + r * 1.4} Z" fill="${color}"/>`;
  }
  if (style === 'bun') {
    return `
      <circle cx="${cx}" cy="${cy - r * 1.15}" r="${r * 0.55}" fill="${color}"/>
      <path d="M${cx - r} ${cy} C${cx - r} ${cy - r * 1.2} ${cx + r} ${cy - r * 1.2} ${cx + r} ${cy} Z" fill="${color}"/>
    `;
  }
  if (style === 'swept') {
    return `<path d="M${cx - r} ${cy + 2} C${cx - r} ${cy - r * 1.3} ${cx + r * 0.2} ${cy - r * 1.45} ${cx + r} ${cy - r * 0.2} C${cx + r * 0.4} ${cy - r * 0.7} ${cx - r * 0.2} ${cy - r * 0.4} ${cx - r} ${cy + 2} Z" fill="${color}"/>`;
  }
  return `<path d="M${cx - r * 0.95} ${cy + 1} C${cx - r} ${cy - r * 1.15} ${cx + r} ${cy - r * 1.05} ${cx + r * 0.9} ${cy + 2} Z" fill="${color}"/>`;
}

export function personSvg(id, { wave = false, grown = false } = {}) {
  const cast = CAST[id];
  if (!cast) return '';
  const tall = grown || cast.grownUp;
  const r = tall ? 0.2 : 0.155;
  const cx = 0;
  const head = tall ? -0.64 : -0.5;
  const bodyW = tall ? 0.36 : 0.3;
  const bodyH = tall ? 0.42 : 0.32;
  const bodyY = head + r * 0.72;
  const cloth = CLOTH[id] || (tall ? SAGE : CLAY);
  const arm = wave
    ? `M${n(cx + bodyW * 0.42)} ${n(bodyY + 0.06)} L${n(cx + 0.34)} ${n(bodyY - 0.22)}`
    : `M${n(cx + bodyW * 0.38)} ${n(bodyY + 0.05)} L${n(cx + 0.22)} ${n(bodyY + 0.2)}`;
  return `
    <g class="bb-person${wave ? ' is-waving' : ''}">
      <ellipse cx="0" cy="${n(bodyY + bodyH - 0.02)}" rx="${n(bodyW * 0.7)}" ry="0.045" fill="${INK}" opacity="0.18"/>
      ${hairCap(cast.style, cx, head, r, cast.hair)}
      <rect x="${n(cx - bodyW / 2)}" y="${n(bodyY)}" width="${n(bodyW)}" height="${n(bodyH)}" rx="${n(bodyW / 2)}" fill="${cloth}"/>
      <rect x="${n(cx - bodyW * 0.22)}" y="${n(bodyY + 0.04)}" width="${n(bodyW * 0.28)}" height="0.045" rx="0.02" fill="#ffffff" opacity="0.35"/>
      <circle cx="${cx}" cy="${n(head)}" r="${n(r)}" fill="${SKIN}"/>
      <ellipse cx="${n(cx - r * 0.32)}" cy="${n(head - r * 0.28)}" rx="${n(r * 0.28)}" ry="${n(r * 0.16)}" fill="#ffffff" opacity="0.4"/>
      <circle cx="${n(cx - r * 0.32)}" cy="${n(head + 0.01)}" r="0.028" fill="${INK}"/>
      <circle cx="${n(cx + r * 0.32)}" cy="${n(head + 0.01)}" r="0.028" fill="${INK}"/>
      <circle cx="${n(cx - r * 0.24)}" cy="${n(head - 0.005)}" r="0.01" fill="#ffffff"/>
      <circle cx="${n(cx + r * 0.4)}" cy="${n(head - 0.005)}" r="0.01" fill="#ffffff"/>
      <path d="M${n(cx - r * 0.28)} ${n(head + r * 0.42)} Q${cx} ${n(head + r * 0.72)} ${n(cx + r * 0.28)} ${n(head + r * 0.42)}" fill="none" stroke="${INK}" stroke-width="0.02" stroke-linecap="round"/>
      <ellipse cx="${n(cx - r * 0.55)}" cy="${n(head + r * 0.35)}" rx="0.045" ry="0.025" fill="${CLAY}" opacity="0.45"/>
      <ellipse cx="${n(cx + r * 0.55)}" cy="${n(head + r * 0.35)}" rx="0.045" ry="0.025" fill="${CLAY}" opacity="0.45"/>
      <g class="bb-arm">
        <path d="${arm}" fill="none" stroke="${SKIN}" stroke-width="0.055" stroke-linecap="round"/>
      </g>
    </g>
  `;
}

export function goatSvg() {
  return `
    <g class="bb-goat">
      <ellipse cx="0" cy="0.02" rx="0.26" ry="0.06" fill="${INK}" opacity="0.15"/>
      <ellipse cx="0" cy="-0.22" rx="0.28" ry="0.16" fill="${BIRCH}"/>
      <ellipse cx="0" cy="-0.28" rx="0.12" ry="0.04" fill="#ffffff" opacity="0.35"/>
      <circle cx="0.22" cy="-0.36" r="0.12" fill="${BIRCH}"/>
      <circle cx="0.18" cy="-0.38" r="0.035" fill="#ffffff" opacity="0.4"/>
      <circle cx="0.26" cy="-0.36" r="0.015" fill="${INK}"/>
      <path d="M0.16 -0.46 L0.1 -0.6 M0.28 -0.46 L0.34 -0.6" fill="none" stroke="${INK}" stroke-width="0.035" stroke-linecap="round"/>
      <circle cx="0.02" cy="-0.16" r="0.035" fill="${OCHRE}"/>
      <path d="M-0.16 -0.1 V0.08 M-0.02 -0.08 V0.1 M0.08 -0.08 V0.1" stroke="${INK}" stroke-width="0.035" stroke-linecap="round"/>
    </g>
  `;
}

export function applesSvg() {
  return `
    <g class="bb-apples">
      <circle cx="-0.12" cy="-0.18" r="0.11" fill="${CLAY}"/>
      <circle cx="-0.16" cy="-0.22" r="0.03" fill="#ffffff" opacity="0.4"/>
      <circle cx="0.1" cy="-0.24" r="0.11" fill="${CLAY}"/>
      <circle cx="0.06" cy="-0.28" r="0.03" fill="#ffffff" opacity="0.4"/>
      <circle cx="-0.01" cy="-0.08" r="0.11" fill="${OCHRE}"/>
      <circle cx="-0.05" cy="-0.12" r="0.03" fill="#ffffff" opacity="0.45"/>
      <path d="M-0.01 -0.18 V-0.28" stroke="${SAGE}" stroke-width="0.02" stroke-linecap="round"/>
    </g>
  `;
}

function wheel(cx) {
  return `
    <g class="bb-wheel" transform="translate(${cx} 0.1)">
      <ellipse cx="0" cy="0.06" rx="0.09" ry="0.03" fill="${INK}" opacity="0.18"/>
      <g class="bb-spin">
        <circle r="0.085" fill="${BIRCH}" stroke="${INK}" stroke-width="0.02"/>
        <path d="M0 -0.06 V0.06 M-0.06 0 H0.06" stroke="${INK}" stroke-width="0.015" stroke-linecap="round"/>
        <circle r="0.028" fill="${OAK}"/>
      </g>
    </g>`;
}

export function cartSvg(x, y, traveler, cargo, wave) {
  const goat = traveler === 'goat' || cargo === 'goat';
  const tall = CAST[traveler]?.grownUp;
  const riderScale = tall ? 0.58 : 0.78;
  const people = goat
    ? `<g class="bb-rider" transform="translate(0 -0.16)">${goatSvg()}</g>`
    : (traveler && traveler !== 'goat'
      ? `<g class="bb-rider" transform="translate(0 ${tall ? -0.1 : -0.08}) scale(${riderScale})">${personSvg(traveler, { wave })}</g>`
      : '');
  const fruit = cargo === 'apples' ? `<g transform="translate(0.16 -0.02) scale(0.72)">${applesSvg()}</g>` : '';
  return `
    <g class="bb-cart" transform="translate(${n(x)} ${n(y)})">
      <ellipse cx="0" cy="0.2" rx="0.34" ry="0.06" fill="${INK}" opacity="0.16"/>
      ${wheel(-0.16)}
      ${wheel(0.16)}
      <rect x="-0.3" y="-0.16" width="0.6" height="0.22" rx="0.05" fill="${OAK}"/>
      <rect x="-0.3" y="-0.16" width="0.6" height="0.22" rx="0.05" fill="none" stroke="${OAK_DEEP}" stroke-width="0.02"/>
      <path d="M-0.22 -0.1 H0.22" stroke="${INK}" stroke-opacity="0.25" stroke-width="0.015" stroke-linecap="round"/>
      <rect x="-0.16" y="-0.14" width="0.14" height="0.035" rx="0.015" fill="#ffffff" opacity="0.35"/>
      ${fruit}
      ${people}
    </g>
  `;
}

export function houseSvg(x, y) {
  return `
    <g class="bb-house" transform="translate(${n(x)} ${n(y)})">
      <ellipse cx="0.02" cy="0.12" rx="0.34" ry="0.06" fill="${INK}" opacity="0.16"/>
      <path d="M-0.4 -0.22 L0 -0.62 L0.4 -0.22 Z" fill="${OAK}"/>
      <path d="M-0.18 -0.48 L0 -0.62 L0.08 -0.5 Z" fill="#ffffff" opacity="0.28"/>
      <rect x="-0.28" y="-0.24" width="0.56" height="0.36" rx="0.04" fill="${BIRCH}"/>
      <path d="M-0.2 -0.16 H0.2 M-0.2 -0.06 H0.16" stroke="${INK}" stroke-opacity="0.18" stroke-width="0.015"/>
      <rect x="-0.07" y="-0.04" width="0.14" height="0.16" rx="0.02" fill="${INK}"/>
      <rect x="0.1" y="-0.14" width="0.1" height="0.08" rx="0.015" fill="${SKY}"/>
    </g>
  `;
}

export function cardSvg(id) {
  const water = `<path d="M8 46 C18 34 46 34 56 46 V54 H8 Z" fill="${SKY}"/>
    <path d="M14 48 H50" stroke="${PAPER}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`;
  if (id === 'goat') {
    return svg(`${water}
      <rect x="6" y="40" width="52" height="8" rx="2" fill="${BIRCH}"/>
      <rect x="18" y="34" width="28" height="8" rx="2" fill="${OAK}"/>
      ${miniGoat(32, 30)}`);
  }
  if (id === 'apples') {
    return svg(`${water}
      <rect x="6" y="40" width="52" height="8" rx="2" fill="${BIRCH}"/>
      <circle cx="24" cy="32" r="6" fill="${CLAY}"/>
      <circle cx="36" cy="30" r="6" fill="${CLAY}"/>
      <circle cx="30" cy="38" r="5" fill="${OCHRE}"/>
      <circle cx="22" cy="30" r="1.6" fill="#ffffff" opacity="0.5"/>
    `);
  }
  if (id === 'gully') {
    return svg(`
      <path d="M14 26 V52 H50 V26 C42 46 22 46 14 26 Z" fill="${SKY}"/>
      <rect x="6" y="22" width="52" height="8" rx="2" fill="${BIRCH}"/>
      <rect x="28" y="14" width="8" height="28" rx="2" fill="${POST}"/>
      <rect x="30" y="18" width="2" height="20" fill="#ffffff" opacity="0.25"/>
    `);
  }
  if (id === 'long') {
    return svg(`
      ${water}
      <path d="M6 40 H58" stroke="${BIRCH}" stroke-width="7" stroke-linecap="round"/>
      <path d="M8 40 L22 24 H32 L44 40" fill="none" stroke="${OAK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M22 40 V24 M32 40 V24" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    `);
  }
  if (id === 'boat') {
    return svg(`
      <path d="M6 36 H58" stroke="${OAK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M14 36 L26 22 H40 L52 36" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 50 H44 L40 42 H24 Z" fill="${BIRCH}" stroke="${OAK_DEEP}" stroke-width="2"/>
      <path d="M32 42 V30" stroke="${INK}" stroke-width="2"/>
      <path d="M32 32 L42 38" stroke="${SAGE}" stroke-width="2.4" stroke-linecap="round"/>
    `);
  }
  return svg(`
    <rect x="8" y="10" width="48" height="44" rx="8" fill="${BIRCH}"/>
    <rect x="14" y="16" width="36" height="32" rx="4" fill="${PAPER}"/>
    <circle cx="22" cy="26" r="2.2" fill="${INK}" opacity="0.35"/>
    <circle cx="32" cy="26" r="2.2" fill="${INK}" opacity="0.35"/>
    <circle cx="42" cy="26" r="2.2" fill="${INK}" opacity="0.35"/>
    <circle cx="22" cy="38" r="2.2" fill="${INK}" opacity="0.35"/>
    <circle cx="32" cy="38" r="2.2" fill="${INK}" opacity="0.35"/>
    <circle cx="42" cy="38" r="2.2" fill="${INK}" opacity="0.35"/>
    <rect x="18" y="30" width="18" height="6" rx="2" fill="${OAK}"/>
  `);
}

function miniGoat(x, y) {
  return `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="${BIRCH}" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="${x + 8}" cy="${y - 4}" r="3.6" fill="${BIRCH}" stroke="${INK}" stroke-width="1.4"/>
    <circle cx="${x + 2}" cy="${y + 2}" r="1.4" fill="${OCHRE}"/>`;
}

export function portraitSvg(id) {
  return svg(`<g transform="translate(32 42) scale(30)">${id === 'goat' ? goatSvg() : personSvg(id)}</g>`, '0 0 64 64');
}

/** The picture on the way in: the long creek, cropped to the span. */
export function gateArt() {
  const job = JOBS.find((item) => item.id === 'long') || JOBS[0];
  const svg = sceneSvg(job, showFrame(job, sampleOf(job)), { traveler: 'mia', audrey: true });
  const span = boardSpan(job);
  const deck = (job.rows - 1) - job.deckRow;
  const y = deck - 2.7;
  const h = 4.5;
  return svg.replace(/viewBox="[^"]+"/, `viewBox="${n(span.x)} ${n(y)} ${n(span.w)} ${n(h)}"`);
}

export function bridgePicture(job, members, { traveler, cargo } = {}) {
  const frame = {
    pieces: (members || []).map((member) => ({
      id: member.id,
      kind: member.kind,
      x1: member.a.col,
      y1: member.a.row,
      xm: (member.a.col + member.b.col) / 2,
      ym: (member.a.row + member.b.row) / 2,
      x2: member.b.col,
      y2: member.b.row,
      tint: 'calm',
      points: [
        { x: member.a.col, y: member.a.row },
        { x: (member.a.col + member.b.col) / 2, y: (member.a.row + member.b.row) / 2 },
        { x: member.b.col, y: member.b.row },
      ],
    })),
    pegs: [],
  };
  return sceneSvg(job, frame, {
    traveler: traveler || job.traveler,
    cargo: cargo ?? job.cargo,
    audrey: false,
    ghost: null,
  });
}

function pegMarkup(peg, yOf, job) {
  const cy = yOf(peg.y);
  const nail = peg.anchored && peg.row === job.deckRow;
  if (nail) {
    return `
      <g class="bb-peg" data-col="${peg.col}" data-row="${peg.row}">
        <ellipse data-part="shadow" cx="${n(peg.x)}" cy="${n(cy + 0.08)}" rx="0.12" ry="0.045" fill="${INK}" opacity="0.2"/>
        <circle data-part="head" cx="${n(peg.x)}" cy="${n(cy)}" r="0.11" fill="${OAK}" stroke="${OAK_DEEP}" stroke-width="0.02"/>
        <circle data-part="dot" cx="${n(peg.x - 0.03)}" cy="${n(cy - 0.03)}" r="0.03" fill="#ffffff" opacity="0.4"/>
      </g>`;
  }
  return `
    <g class="bb-peg" data-col="${peg.col}" data-row="${peg.row}">
      <circle data-part="head" cx="${n(peg.x)}" cy="${n(cy)}" r="0.055" fill="${PAPER}" stroke="${INK}" stroke-opacity="0.35" stroke-width="0.016"/>
      <circle data-part="dot" cx="${n(peg.x)}" cy="${n(cy)}" r="0.016" fill="${BIRCH}"/>
    </g>`;
}

function bankBlock(x, y, w, h, side) {
  const ground = `<path d="M${n(x)} ${n(y)} H${n(x + w)} V${n(y + h)} H${n(x)} Z" fill="#E7D7BC"/>`;
  const lip = `<path d="M${n(x)} ${n(y - 0.06)} H${n(x + w)} V${n(y + 0.08)} H${n(x)} Z" fill="${SAGE}" opacity="0.45"/>`;
  const logs = [];
  const courses = 3;
  for (let i = 0; i < courses; i += 1) {
    const yy = y + 0.1 + i * 0.2;
    const tone = i % 2 ? '#E3D0B0' : BIRCH;
    logs.push(`<rect x="${n(x)}" y="${n(yy)}" width="${n(w)}" height="0.16" rx="0.08" fill="${tone}"/>`);
    logs.push(`<path d="M${n(x + 0.12)} ${n(yy + 0.05)} H${n(x + w - 0.12)}" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.015" stroke-linecap="round"/>`);
    const endX = side === 'left' ? x + w - 0.04 : x + 0.04;
    logs.push(`<ellipse cx="${n(endX)}" cy="${n(yy + 0.08)}" rx="0.045" ry="0.07" fill="${OAK_DEEP}" opacity="0.4"/>`);
  }
  return ground + lip + logs.join('');
}

function stillMarkup(job, yOf, span) {
  const deck = yOf(job.deckRow);
  const [bankL, bankR] = job.banks;
  const bottom = span.y + span.h;
  const waterTop = deck + 0.38;
  const waterW = Math.max(0.4, bankR - bankL - 0.7);
  const mid = (bankL + bankR) / 2;
  const boat = job.boat
    ? `<g class="bb-boat">
        <ellipse cx="${n(mid)}" cy="${n(yOf(-0.15))}" rx="0.7" ry="0.08" fill="${INK}" opacity="0.12"/>
        <path d="M${n(mid - 0.72)} ${n(yOf(-0.55))}
          C${n(mid - 0.5)} ${n(yOf(-0.2))} ${n(mid + 0.5)} ${n(yOf(-0.2))} ${n(mid + 0.72)} ${n(yOf(-0.55))}
          L${n(mid + 0.42)} ${n(yOf(-0.22))} H${n(mid - 0.42)} Z" fill="${BIRCH}" stroke="${OAK_DEEP}" stroke-width="0.03"/>
        <path d="M${n(mid)} ${n(yOf(-0.22))} V${n(yOf(0.05))}" stroke="${INK}" stroke-width="0.03"/>
        <path d="M${n(mid)} ${n(yOf(-0.02))} L${n(mid + 0.36)} ${n(yOf(-0.16))}" stroke="${SAGE}" stroke-width="0.035" stroke-linecap="round"/>
      </g>`
    : '';
  return `
    <g class="bb-still">
      <rect x="${n(span.x)}" y="${n(span.y)}" width="${n(span.w)}" height="${n(span.h)}" fill="${PAPER}"/>
      <circle cx="${n(job.cols - 0.2)}" cy="${n(span.y + 0.42)}" r="0.36" fill="${OCHRE}" opacity="0.85"/>
      <ellipse cx="${n(job.cols * 0.42)}" cy="${n(span.y + 0.55)}" rx="${n(Math.min(2.2, job.cols * 0.32))}" ry="0.42" fill="${SAGE}" opacity="0.4"/>
      <ellipse cx="${n(job.cols * 0.78)}" cy="${n(span.y + 0.7)}" rx="${n(Math.min(1.4, job.cols * 0.2))}" ry="0.28" fill="${SAGE}" opacity="0.28"/>
      ${bankBlock(span.x, deck - 0.02, bankL + 0.42 - span.x, bottom - (deck - 0.02), 'left')}
      ${bankBlock(bankR - 0.08, deck - 0.02, span.x + span.w - (bankR - 0.08), bottom - (deck - 0.02), 'right')}
      <path d="M${n(bankL + 0.15)} ${n(deck - 0.05)}
        Q${n(mid)} ${n(deck + 0.15)} ${n(bankR - 0.15)} ${n(deck - 0.05)}
        V${n(bottom)} H${n(bankL + 0.15)} Z" fill="${SKY}"/>
      <path d="M${n(bankL + 0.35)} ${n(waterTop)}
        Q${n(mid)} ${n(waterTop + 0.18)} ${n(bankR - 0.35)} ${n(waterTop)}"
        fill="none" stroke="${PAPER}" stroke-width="0.06" stroke-linecap="round" opacity="0.75"/>
      <path d="M${n(bankL + 0.55)} ${n(waterTop + 0.45)} H${n(bankR - 0.55)}" stroke="${PAPER}" stroke-width="0.035" stroke-linecap="round" opacity="0.45"/>
      <ellipse cx="${n(mid)}" cy="${n(deck + 0.55)}" rx="${n(waterW * 0.42)}" ry="0.08" fill="${INK}" opacity="0.08"/>
      ${boat}
    </g>`;
}

function pegsOf(job, frame, yOf) {
  const have = new Map();
  for (const peg of frame?.pegs || []) {
    if (peg.col == null || peg.row == null) continue;
    have.set(`${peg.col},${peg.row}`, peg);
  }
  const list = [];
  for (let row = 0; row < job.rows; row += 1) {
    for (let col = 0; col < job.cols; col += 1) {
      const found = have.get(`${col},${row}`);
      const anchored = col <= job.banks[0] || col >= job.banks[1] || (job.bed && row === 0);
      const overBoat = job.boat && job.channel?.includes(col) && row < job.deckRow;
      if (overBoat && !found) continue;
      list.push(found || { col, row, x: col, y: row, anchored });
    }
  }
  return list.map((peg) => pegMarkup({
    ...peg,
    anchored: peg.anchored || (peg.col <= job.banks[0] || peg.col >= job.banks[1] || (job.bed && peg.row === 0)),
  }, yOf, job)).join('');
}

function ghostMarkup(ghost, yOf) {
  if (!ghost) return '<path class="bb-ghost" d="" fill="none"/>';
  const y1 = yOf(ghost.a.row);
  const y2 = yOf(ghost.b.row);
  return `<path class="bb-ghost" d="M${n(ghost.a.col)} ${n(y1)} L${n(ghost.b.col)} ${n(y2)}" fill="none" stroke="${OAK}" stroke-width="0.12" stroke-linecap="round" stroke-dasharray="0.14 0.1" opacity="0.8"/>`;
}

export function sceneSvg(job, frame, { traveler, cargo, audrey = true, ghost = null, wave = false } = {}) {
  const yOf = (row) => (job.rows - 1) - row;
  const span = boardSpan(job);
  const deck = yOf(job.deckRow);
  const [bankL, bankR] = job.banks;
  const pieces = frame?.pieces || [];
  const cart = frame?.cart;
  const riding = traveler === 'audrey' && (wave || cart?.wave);
  const showAudrey = audrey && !riding;
  return `
    <svg class="bb-board" viewBox="${span.x} ${span.y} ${span.w} ${span.h}" aria-hidden="true">
      ${stillMarkup(job, yOf, span)}
      <g class="bb-structure">
        ${pegsOf(job, frame, yOf)}
        ${drawMembers(pieces, yOf)}
      </g>
      ${ghostMarkup(ghost, yOf)}
      ${houseSvg(bankR + 0.95, deck + 0.02)}
      ${showAudrey ? `<g class="bb-audrey" transform="translate(${n(bankL - 0.72)} ${n(deck)})">${personSvg('audrey')}</g>` : ''}
      ${cart ? cartSvg(cart.x, cartScreenY(cart.y, yOf), traveler, cargo, Boolean(wave || cart.wave)) : ''}
    </svg>
  `;
}

function setAttr(el, name, value) {
  if (!el) return;
  if (typeof el.setAttribute === 'function') el.setAttribute(name, value);
}

/** Move the beams, pegs, and cart without building a new picture. */
export function syncBoard(board, frame, job, roll = 0) {
  if (!board || !job || !frame) return;
  const yOf = (row) => (job.rows - 1) - row;
  const groups = board.querySelectorAll?.('.bb-member') || [];
  const byId = new Map();
  for (const group of groups) {
    const id = group.dataset?.id || group.getAttribute?.('data-id');
    if (id) byId.set(id, group);
  }
  for (const piece of frame.pieces || []) {
    const group = byId.get(piece.id);
    if (!group) continue;
    const paths = memberPaths(piece, yOf);
    if (!paths) continue;
    const part = (name) => group.querySelector?.(`[data-part="${name}"]`);
    if (paths.rope) {
      setAttr(part('cord'), 'd', paths.cord);
      setAttr(part('cordB'), 'd', paths.cordB);
      setAttr(part('cordB'), 'stroke', paths.fill);
      setAttr(part('hit'), 'd', paths.hit);
    } else {
      setAttr(part('shade'), 'd', paths.face);
      setAttr(part('face'), 'd', paths.face);
      setAttr(part('face'), 'fill', paths.fill);
      setAttr(part('edge'), 'd', paths.face);
      setAttr(part('grainA'), 'd', paths.grainA);
      setAttr(part('grainB'), 'd', paths.grainB);
      setAttr(part('shine'), 'd', paths.shine);
      setAttr(part('hit'), 'd', paths.hit);
      setAttr(part('capA'), 'cx', n(paths.x1));
      setAttr(part('capA'), 'cy', n(paths.y1));
      setAttr(part('capA'), 'fill', paths.fill);
      setAttr(part('capB'), 'cx', n(paths.x2));
      setAttr(part('capB'), 'cy', n(paths.y2));
      setAttr(part('capB'), 'fill', paths.fill);
    }
  }
  const pegs = board.querySelectorAll?.('.bb-peg') || [];
  const pegAt = new Map();
  for (const peg of frame.pegs || []) {
    if (peg.col == null) continue;
    pegAt.set(`${peg.col},${peg.row}`, peg);
  }
  for (const pegEl of pegs) {
    const key = `${pegEl.dataset?.col},${pegEl.dataset?.row}`;
    const peg = pegAt.get(key);
    if (!peg) continue;
    const cy = yOf(peg.y);
    const head = pegEl.querySelector?.('[data-part="head"]');
    const dot = pegEl.querySelector?.('[data-part="dot"]');
    const shadow = pegEl.querySelector?.('[data-part="shadow"]');
    setAttr(head, 'cx', n(peg.x));
    setAttr(head, 'cy', n(cy));
    if (dot) {
      const anchored = peg.anchored || head?.getAttribute?.('fill') === OAK;
      setAttr(dot, 'cx', n(peg.x - (anchored ? 0.03 : 0)));
      setAttr(dot, 'cy', n(cy - (anchored ? 0.03 : 0)));
    }
    if (shadow) {
      setAttr(shadow, 'cx', n(peg.x));
      setAttr(shadow, 'cy', n(cy + 0.08));
    }
  }
  const cart = frame.cart;
  const cartEl = board.querySelector?.('.bb-cart');
  if (cart && cartEl) {
    const heading = cart.heading < 0 ? -1 : 1;
    setAttr(cartEl, 'transform', `translate(${n(cart.x)} ${n(cartScreenY(cart.y, yOf))}) scale(${heading} 1)`);
    const spins = cartEl.querySelectorAll?.('.bb-spin') || [];
    for (const spin of spins) setAttr(spin, 'transform', `rotate(${n(roll)})`);
  }
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export { JOBS, esc };
