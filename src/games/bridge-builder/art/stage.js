// A stage: the baked layers stacked with the live ones between them (waves, mist, particles), as DOM.
// Order: sky and water body, sliding waves, mist, land and rocks, [the live board goes here], the frame, particles, paper.
import { PAL, rng } from './palette.js';
import { bake } from './bake.js';
import { buildLayers, WORLD } from './scene.js';
import { waveRow, mistBand } from './wave.js';

const div = (cls, parent, style = {}) => { const d = document.createElement('div'); d.className = cls; Object.assign(d.style, style); if (parent) parent.appendChild(d); return d; };
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

const flatSky = (colour) => (ctx, w, h) => { ctx.fillStyle = colour; ctx.fillRect(0, 0, w, h); };

/** One shared grain-and-mottle overlay per size. */
export function paperLayer(W, H) {
  // washi fibres (short pale and tan hairs) and the odd chip where the block did not take the ink
  const R = rng(W * 7 + H); let fib = ''; const n = Math.round(W * H / 2600);
  for (let i = 0; i < n; i++) { const x = R() * W; const y = R() * H; const l = 7 + R() * 20; const a = R() * 6.28; const dx = Math.cos(a) * l; const dy = Math.sin(a) * l; fib += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q${(dx / 2 + R() * 6 - 3).toFixed(1)} ${(dy / 2 + R() * 6 - 3).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" stroke="${R() > 0.45 ? '#FFF6E2' : '#8A6A46'}" stroke-width="${(0.6 + R() * 0.6).toFixed(1)}" fill="none" opacity="${(0.16 + R() * 0.2).toFixed(2)}" stroke-linecap="round"/>`; }
  for (let i = 0; i < n / 14; i++) { const x = R() * W; const y = R() * H; fib += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(2 + R() * 4).toFixed(1)} ${(R() * 3).toFixed(1)}l${(R() * 3).toFixed(1)} ${(2 + R() * 3).toFixed(1)}l${(-2 - R() * 3).toFixed(1)} 1Z" fill="#F4EEDC" opacity="${(0.35 + R() * 0.3).toFixed(2)}"/>`; }
  return bake('paper', W, H, `<rect width="${W}" height="${H}" filter="url(#paper)" opacity=".85"/><rect width="${W}" height="${H}" filter="url(#mott)" opacity=".5"/>${fib}`);
}

/**
 * Build a stage. spec: { world, W, H, pz, lay, place, storm, fg, lit, seed, particles }.
 * Returns { el, board (the slot for the live layer), update(dt, t), destroy() }.
 */
export async function buildStage(spec) {
  const { W, H } = spec; const el = div('stage', null, { width: `${W}px`, height: `${H}px` });
  const L = buildLayers(spec); const { g, w } = L; const key = `${spec.pz?.id || spec.name}:${spec.geo ? Math.round(spec.geo.deckY) : ''}:${spec.world}:${spec.storm ? 's' : ''}:${spec.place || ''}`;
  const night = w.name === 'night' || w.name === 'dusk' || spec.storm;
  const waveKey = spec.storm ? 'storm' : w.name;
  const jobs = [bake(`a:${key}`, W, H, L.a, { fallback: flatSky(PAL.prus), once: true }), bake(`b:${key}`, W, H, L.b, { fallback: flatSky('rgba(0,0,0,0)'), once: true }), bake(`fg:${key}`, W, H, L.fg, { once: true }), paperLayer(W, H)];
  // wave rows
  const rows = []; const wavesBox = div('waves', null, {});
  const pend = [];
  if (g.waterY != null) {
    const depth = H - g.waterY; const gx0 = g.bankL - 40; const gw = g.bankR - g.bankL + 80; const sc = Math.max(0.75, H / 768);
    const defs = [[0.2, 26, w.water[0], 230, 41, 18], [0.42, 34, w.water[1], 200, 17, 12], [0.74, 44, w.water[2], 260, 61, 9]];
    const room = clamp(depth / (H * 0.36), 0.4, 1);
    defs.forEach(([f, amp, col, pitch, seed, period], i) => {
      if (depth < 36 && i < 2) return; const p = pitch * sc * room ** 0.5; const n = 3; const P = n * p; const a = amp * sc * room; const y = g.waterY + depth * f; const rowH = Math.round(a + 56);
      const wBody = `<g transform="translate(0 ${a + 18})">${waveRow(n, 0, a, col, p, seed)}</g>`;
      pend.push(bake(`wv:${waveKey}:${i}:${Math.round(p)}`, Math.ceil(gw + P), rowH, wBody).then((cv) => rows.push({ cv, y: y - a - 18, P, period, x0: gx0, gw, bob: i })));
    });
    wavesBox.style.cssText = `position:absolute;left:${gx0}px;top:0;width:${gw}px;height:${H}px;overflow:hidden;pointer-events:none`;
  }
  const mistHost = div('mist', null, {});
  const mistBak = bake(`mist:${w.name}`, Math.round(W * 1.5), Math.round(H * 0.5), `<g opacity=".9">${mistBand('a', 0, W * 1.4, H * 0.12, H * 0.03, 2)}${mistBand('b', W * 0.2, W * 1.5, H * 0.3, H * 0.026, 6)}</g>`);
  const [ca, cb, cfg, cpaper] = await Promise.all(jobs); await Promise.all(pend); const cmist = await mistBak;
  [ca].forEach((c) => c.classList.add('layer'));
  el.appendChild(ca);
  for (const r of rows) { r.cv.className = 'wave'; r.cv.style.position = 'absolute'; r.cv.style.left = '0'; r.cv.style.top = `${r.y}px`; wavesBox.appendChild(r.cv); }
  if (g.waterY != null) el.appendChild(wavesBox);
  cmist.style.cssText += `;position:absolute;left:0;top:${Math.round(g.deckY - H * 0.2)}px;opacity:.55;pointer-events:none`; mistHost.appendChild(cmist); mistHost.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none'; el.appendChild(mistHost);
  cb.classList.add('layer'); el.appendChild(cb);
  const board = div('board-slot', el, { position: 'absolute', inset: '0' });
  cfg.classList.add('layer'); el.appendChild(cfg);
  const pc = document.createElement('canvas'); const dpr = 1; pc.width = W * dpr; pc.height = H * dpr; pc.className = 'particles'; el.appendChild(pc);
  cpaper.classList.add('paper'); el.appendChild(cpaper);
  const parts = particleSet(spec.particles ?? (spec.storm ? 'rain' : w.particles), W, H, g, rng(9));
  const ctx = pc.getContext('2d'); let clock = 0;
  function update(dt, t) {
    clock = t;
    if (reduced()) return;
    for (const r of rows) { const v = r.P / (r.period * 1000); const x = -((t * v) % r.P); r.cv.style.transform = `translate(${x.toFixed(1)}px, ${(Math.sin(t / 4000 * Math.PI * 2 + r.bob) * 4).toFixed(1)}px)`; }
    cmist.style.transform = `translateX(${(-60 + Math.sin(t / 60000 * Math.PI * 2) * 60).toFixed(1)}px)`;
    parts.step(ctx, dt, t, W, H);
  }
  parts.step(ctx, 0, 0, W, H);
  return { el, board, g, w, update, destroy() { el.remove(); }, get clock() { return clock; } };
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Falling petals, leaves, rain, fireflies and sparks on one canvas. */
function particleSet(kind, W, H, g, R) {
  const N = { petal: 24, leaf: 16, rain: 200, firefly: 18, spark: 22, spray: 26, none: 0 }[kind] ?? 0; const items = [];
  for (let i = 0; i < N; i++) items.push({ x: R() * W, y: R() * H, ph: R() * 6.28, sz: 0.7 + R() * 0.6, rot: R() * 6.28, v: 0.7 + R() * 0.6 });
  const draw = {
    petal(c, p, t) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + Math.sin(t / 900 + p.ph) * 0.8); c.fillStyle = PAL.pink; c.strokeStyle = PAL.key; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, 6 * p.sz, 3.2 * p.sz, 0, 0, 7); c.fill(); c.stroke(); c.restore(); },
    leaf(c, p, t) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + Math.sin(t / 700 + p.ph) * 1.1); c.fillStyle = p.sz > 1 ? '#E5603D' : PAL.ver; c.strokeStyle = PAL.key; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(8, -2, 0, 8); c.quadraticCurveTo(-8, -2, 0, -7); c.fill(); c.stroke(); c.restore(); },
    rain(c, p) { c.strokeStyle = 'rgba(141,181,209,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 3.7, p.y + 17.6); c.stroke(); },
    firefly(c, p, t) { const a = 0.35 + 0.65 * Math.max(0, Math.sin(t / 1100 + p.ph)); c.fillStyle = `rgba(242,194,91,${a * 0.25})`; c.beginPath(); c.arc(p.x, p.y, 9, 0, 7); c.fill(); c.fillStyle = `rgba(250,226,150,${a})`; c.beginPath(); c.arc(p.x, p.y, 2.6, 0, 7); c.fill(); },
    spark(c, p, t) { const a = 0.3 + 0.6 * Math.max(0, Math.sin(t / 700 + p.ph)); c.fillStyle = `rgba(242,194,91,${a})`; c.beginPath(); c.arc(p.x, p.y, 1.6 + p.sz, 0, 7); c.fill(); },
    spray(c, p, t) { c.fillStyle = `rgba(244,238,220,${0.5 + 0.3 * Math.sin(t / 500 + p.ph)})`; c.beginPath(); c.arc(p.x, p.y, 1.6 * p.sz, 0, 7); c.fill(); },
  }[kind];
  const move = {
    petal(p, d) { p.y += 14 * p.v * d; p.x += Math.sin(p.ph + p.y / 60) * 8 * d; },
    leaf(p, d) { p.y += 20 * p.v * d; p.x += Math.sin(p.ph + p.y / 50) * 12 * d - 4 * d; },
    rain(p, d) { p.y += 700 * d * p.v; p.x -= 150 * d * p.v; },
    firefly(p, d) { p.x += Math.sin(p.ph + p.y / 40) * 12 * d; p.y += Math.cos(p.ph * 2 + p.x / 50) * 8 * d; },
    spark(p, d) { p.y -= 18 * p.v * d; p.x += Math.sin(p.ph + p.y / 40) * 6 * d; },
    spray(p, d) { p.y -= 12 * p.v * d; p.x += Math.sin(p.ph + p.y / 20) * 6 * d; },
  }[kind];
  return {
    step(ctx, dt, t, w, h) {
      ctx.clearRect(0, 0, w, h); if (!draw) return; const d = Math.min(dt, 50) / 1000; const still = reduced();
      for (const p of items) {
        if (!still && d) move(p, d);
        if (p.y > h + 20) { p.y = -20; p.x = R() * w; } if (p.y < -30) { p.y = h + 20; p.x = R() * w; } if (p.x < -20) p.x = w + 10; if (p.x > w + 20) p.x = -10;
        draw(ctx, p, t);
      }
    },
  };
}

/** A small seamless paper texture as a data URL for the CSS slips (made once). */
let texPromise = null;
export function paperTexture() {
  if (!texPromise) texPromise = bake('tex', 192, 192, '<rect width="192" height="192" filter="url(#paper)" opacity=".8"/>').then((c) => { try { return c.toDataURL('image/png'); } catch { return null; } });
  return texPromise;
}
