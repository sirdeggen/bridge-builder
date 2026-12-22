// Draws the app icon (docs/DESIGN.md 6.12) with a small supersampling vector rasteriser: no dependencies.
// node scripts/make-icons.mjs  ->  public/icons/icon-192.png, icon-512.png, icon-maskable-512.png, public/apple-touch-icon.png
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const C = { prus: [15, 58, 95], indigo: [29, 43, 99], deep: [10, 39, 66], key: [11, 20, 48], paper: [244, 238, 220], ver: [217, 67, 42], pink: [242, 184, 166], blue: [45, 106, 159], pale: [141, 181, 209] };

const bez = (p0, p1, p2, p3, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; });
const quad = (p0, p1, p2, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; });
const circle = (cx, cy, r, n = 64) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * r, cy + Math.sin((i / n) * 6.2832) * r]);

function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i]; const [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
function segDist(px, py, a, b) { const dx = b[0] - a[0]; const dy = b[1] - a[1]; const l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)); return Math.hypot(px - (a[0] + dx * t), py - (a[1] + dy * t)); }
const inStroke = (pts, w, x, y) => { for (let i = 0; i + 1 < pts.length; i++) if (segDist(x, y, pts[i], pts[i + 1]) <= w / 2) return true; return false; };
const bounds = (pts, pad) => ({ x0: Math.min(...pts.map((p) => p[0])) - pad, y0: Math.min(...pts.map((p) => p[1])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad, y1: Math.max(...pts.map((p) => p[1])) + pad });

/** Render the 512 unit icon at `size` pixels; `inset` shrinks the picture inside the canvas (maskable safe zone). */
function render(size, inset = 0) {
  const S = 3; const N = size * S; const k = (size * (1 - inset * 2)) / 512 * S; const off = size * inset * S;
  const px = new Float32Array(N * N * 4);
  const bg = (x, y) => { const t = y / N; return [C.indigo[0] + (C.prus[0] - C.indigo[0]) * t, C.indigo[1] + (C.prus[1] - C.indigo[1]) * t, C.indigo[2] + (C.prus[2] - C.indigo[2]) * t]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = bg(x, y); const i = (y * N + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; }
  const put = (b, test, col, a = 1) => { const x0 = Math.max(0, Math.floor(b.x0 * k + off)); const x1 = Math.min(N - 1, Math.ceil(b.x1 * k + off)); const y0 = Math.max(0, Math.floor(b.y0 * k + off)); const y1 = Math.min(N - 1, Math.ceil(b.y1 * k + off)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (test((x - off + 0.5) / k, (y - off + 0.5) / k)) { const i = (y * N + x) * 4; px[i] = px[i] * (1 - a) + col[0] * a; px[i + 1] = px[i + 1] * (1 - a) + col[1] * a; px[i + 2] = px[i + 2] * (1 - a) + col[2] * a; } } };
  const fill = (poly, col, a = 1) => put(bounds(poly, 2), (x, y) => inPoly(poly, x, y), col, a);
  const stroke = (pts, w, col, a = 1) => put(bounds(pts, w), (x, y) => inStroke(pts, w, x, y), col, a);
  // paper-grain feel: faint horizontal bokashi streaks in the sky
  for (let i = 0; i < 18; i++) stroke([[0, 20 + i * 14], [512, 22 + i * 14 + (i % 3) * 3]], 3, C.pale, 0.05);
  // sun, halo, misregistration ghost
  fill(circle(360, 150, 104), C.pink, 0.22); fill(circle(368, 158, 62), C.pink, 0.8); fill(circle(360, 150, 62), C.ver);
  // far hills
  fill([[0, 330], ...quad([0, 330], [120, 250], [250, 330]), ...quad([250, 330], [370, 270], [512, 340]), [512, 512], [0, 512]], C.blue, 0.65);
  // three foam-claw waves across the bottom third
  const wave = (x, y, s, col) => {
    const body = [...bez([x - 110 * s, y + 40 * s], [x - 70 * s, y + 20 * s], [x - 50 * s, y - 80 * s], [x - 5 * s, y - 80 * s]), ...bez([x - 5 * s, y - 80 * s], [x + 40 * s, y - 80 * s], [x + 62 * s, y - 40 * s], [x + 50 * s, y - 8 * s]), ...bez([x + 50 * s, y - 8 * s], [x + 36 * s, y + 8 * s], [x + 40 * s, y + 30 * s], [x + 110 * s, y + 40 * s])];
    fill(body, col); stroke([...body, body[0]], 5 * s, C.key);
    for (let i = 0; i < 4; i++) { const t = 0.1 + i * 0.2; const bx = x - 10 * s + t * 60 * s; const by = y - 74 * s + t * 40 * s; const claw = quad([bx, by], [bx + 26 * s, by - 6 * s - i * 4 * s], [bx + 36 * s + i * 4 * s, by + 14 * s]); const poly = [...claw, ...claw.slice().reverse().map(([cx, cy]) => [cx - 5 * s, cy + 9 * s])]; fill(poly, C.paper); stroke([...poly, poly[0]], 3.4 * s, C.key); }
  };
  fill([[0, 420], ...quad([0, 420], [128, 380], [256, 420]), ...quad([256, 420], [384, 460], [512, 410]), [512, 512], [0, 512]], C.deep);
  wave(110, 456, 0.9, C.paper); wave(272, 476, 1.0, C.paper); wave(430, 452, 0.85, C.paper);
  // the vermilion taiko arch bridge: an arc from (70, 330) to (442, 330) with rise 120, thickness 26, two railing posts
  const arc = quad([70, 330], [256, 90], [442, 330], 48); stroke(arc, 26 + 12, C.key); stroke(arc, 26, C.ver);
  stroke(arc.map(([x, y]) => [x, y - 4]), 5, C.pink, 0.7);
  for (const t of [0.28, 0.5, 0.72]) { const i = Math.round(t * 48); const [x, y] = arc[i]; stroke([[x, y - 8], [x, y - 40]], 14, C.key); stroke([[x, y - 8], [x, y - 40]], 8, C.ver); }
  const rail = [0.2, 0.28, 0.5, 0.72, 0.8].map((t) => { const [x, y] = arc[Math.round(t * 48)]; return [x, y - 40]; }); stroke(rail, 12, C.key); stroke(rail, 6, C.ver);
  stroke([[40, 332], [472, 332]], 10, C.key, 0.0);
  // a small vermilion seal square at the bottom right, with a white arch
  const sx = 420; const sy = 420; const sq = [[sx - 26, sy - 22], [sx + 20, sy - 26], [sx + 26, sy + 20], [sx - 20, sy + 26]]; fill(sq, C.ver); stroke([...sq, sq[0]], 6, C.key);
  stroke(quad([sx - 15, sy + 14], [sx, sy - 18], [sx + 15, sy + 14]), 5, C.paper);
  // downsample
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let r = 0; let g = 0; let b = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = ((y * S + j) * N + (x * S + i)) * 4; r += px[q]; g += px[q + 1]; b += px[q + 2]; } const o = (y * size + x) * 4; out[o] = r / (S * S); out[o + 1] = g / (S * S); out[o + 2] = b / (S * S); out[o + 3] = 255; }
  return { size, data: out };
}

const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function png({ size, data }) {
  const chunk = (type, body) => { const t = Buffer.from(type); const len = Buffer.alloc(4); len.writeUInt32BE(body.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, body]))); return Buffer.concat([len, t, body, crc]); };
  const raw = Buffer.alloc((size * 4 + 1) * size); for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; Buffer.from(data.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const jobs = [['public/icons/icon-512.png', 512, 0], ['public/icons/icon-192.png', 192, 0], ['public/icons/icon-maskable-512.png', 512, 0.1], ['public/apple-touch-icon.png', 180, 0]];
for (const [file, size, inset] of jobs) { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), png(render(size, inset))); console.log('wrote', file); }
