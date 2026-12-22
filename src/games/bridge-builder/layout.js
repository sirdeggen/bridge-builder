// The fit rule, pan mode and board <-> screen transforms (docs/DESIGN.md 3.8).
export const MIN_K = 64;
export const BAR = 72;

/** Is the screen taller than wide? */
export const isPortrait = (w, h) => h > w * 1.05;

/** Safe-area insets in px, read from CSS custom properties set by game.css (env() in the root). */
export function insets(root) {
  const cs = root ? getComputedStyle(root) : null; const n = (v) => parseFloat(v) || 0;
  return cs ? { top: n(cs.getPropertyValue('--sat')), right: n(cs.getPropertyValue('--sar')), bottom: n(cs.getPropertyValue('--sab')), left: n(cs.getPropertyValue('--sal')) } : { top: 0, right: 0, bottom: 0, left: 0 };
}

/**
 * Layout of the board scene for a viewport. Returns the board rectangle, the tray, pixels per ken, the screen position
 * of ken (0,0) as (ox, oy) and whether the board is wider than the screen (pan mode).
 */
export function boardLayout(pz, W, H, inset = { top: 0, right: 0, bottom: 0, left: 0 }, tray = true) {
  const portrait = isPortrait(W, H);
  const barH = BAR + inset.top;
  const trayH = tray ? (portrait ? 190 : 128) + inset.bottom : 0;
  const bottom = H - trayH;
  const bx = inset.left + 8; const bw = W - inset.left - inset.right - 16;
  const by = barH + 6; const bh = Math.max(120, bottom - by - 6);
  const xs = pz.pegs.map((p) => p.x); const ys = pz.pegs.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs); const spanY = Math.max(...ys) - Math.min(...ys);
  let K = Math.min(bw / (spanX + 1.2), bh / (spanY + 1.0));
  K = Math.min(K, portrait ? 150 : 130);
  let pan = false;
  if (K < MIN_K) { K = MIN_K; pan = true; }
  const midX = (Math.max(...xs) + Math.min(...xs)) / 2; const midY = (Math.max(...ys) + Math.min(...ys)) / 2;
  // the road sits low in the free space so the sky shows above (the bridge at about 56 percent of the height in landscape)
  const wantY = portrait ? by + bh * 0.52 : by + bh * 0.5;
  let oy = wantY + midY * K;
  const lowest = oy - Math.min(...ys) * K; const highest = oy - Math.max(...ys) * K;
  const room = (by + bh) - (lowest + K * 0.5);
  if (room < 0) oy += room; // keep the lowest peg on screen
  if (highest < by + K * 0.5) oy += (by + K * 0.5) - highest;
  const ox = bx + bw / 2 - midX * K;
  return { W, H, portrait, K, ox, oy, pan, board: { x: bx, y: by, w: bw, h: bh }, tray: { y: H - trayH, h: trayH }, barH, midX };
}

/** A peg or point in ken to screen pixels (y is up in ken, down on screen). */
export const toScreen = (lay, x, y, panX = 0) => ({ x: lay.ox + x * lay.K + panX, y: lay.oy - y * lay.K });
export const toKen = (lay, sx, sy, panX = 0) => ({ x: (sx - lay.ox - panX) / lay.K, y: (lay.oy - sy) / lay.K });
