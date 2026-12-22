// Heavy texture is drawn once per scene and size into a canvas, never per frame (docs/DESIGN.md 6.3).
// An SVG string is drawn through an <img>; any failure falls back to the caller's flat drawing, so a bad filter never blocks play.
import { svgDoc } from './defs.js';

const cache = new Map();
// 1.5 is plenty for flat print colour and keeps an old iPad well inside its canvas memory
export const dprFor = () => Math.min(1.5, Math.max(1, globalThis.devicePixelRatio || 1));

function makeCanvas(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
  c.style.width = `${w}px`; c.style.height = `${h}px`;
  return c;
}

/** Bake SVG body markup (no <svg> wrapper) of size w by h. `key` caches the canvas. Resolves a canvas, always. */
export function bake(key, w, h, body, { fallback = null, dpr: dprOpt = 0, once = false } = {}) {
  const dpr = dprOpt || dprFor(); const full = `${key}:${w}x${h}@${dpr}`;
  if (!once && cache.has(full)) return cache.get(full).then((src) => clone(src));
  const job = new Promise((resolve) => {
    const canvas = makeCanvas(w, h, dpr);
    const ctx = canvas.getContext('2d');
    const flat = () => { try { fallback?.(ctx, canvas.width, canvas.height); } catch { /* flat colour is optional */ } resolve(canvas); };
    try {
      const blob = new Blob([svgDoc(w, h, body)], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob); const img = new Image();
      img.onload = () => { try { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); } catch { fallback?.(ctx, canvas.width, canvas.height); } URL.revokeObjectURL(url); resolve(canvas); };
      img.onerror = () => { URL.revokeObjectURL(url); flat(); };
      img.src = url;
    } catch { flat(); }
  });
  if (once) return job;
  cache.set(full, job);
  return job.then((src) => clone(src));
}

/** Cached canvases are shared; every user gets its own element showing the same pixels. */
function clone(src) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.style.width = src.style.width; c.style.height = src.style.height;
  c.getContext('2d').drawImage(src, 0, 0); return c;
}
export function clearBakeCache() { cache.clear(); }
