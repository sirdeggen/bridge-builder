import { FINGER } from '../../kit/touch.js';

/** Tap sizes for an iPad, portrait and landscape, including the home-indicator inset. */

export const MIN_TAP = Math.max(84, FINGER);

export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1180, 820, { top: 24, right: 0, bottom: 20, left: 0 }],
  [820, 1180, { top: 47, right: 0, bottom: 34, left: 0 }],
];

/**
 * The creek fills the middle. Portrait keeps the beam pile under it.
 * Landscape keeps the pile in a side rail. Traveler pictures, when she
 * is choosing who rides, take their own row and still leave the pegs
 * a comfortable tap apart.
 */
export function stageBox(width, height, insets = {}, opts = {}) {
  const cols = opts.cols || 8;
  const rows = opts.rows || 4;
  const travelers = opts.travelers ? MIN_TAP : 0;
  const landscape = width > height;
  const pad = 8;
  const gap = 8;
  const top = insets.top || 0;
  const bottom = insets.bottom || 0;
  const left = insets.left || 0;
  const right = insets.right || 0;
  const pile = landscape ? MIN_TAP + 84 : MIN_TAP + 36;
  const innerW = width - left - right - pad * 2 - (landscape ? pile + gap : 0);
  const innerH = height - top - bottom - pad * 2 - MIN_TAP - gap - travelers - (travelers ? gap : 0) - (landscape ? 0 : pile + gap);
  const pegX = innerW / Math.max(cols, 1);
  const pegY = innerH / Math.max(rows + 1.35, 1);
  return {
    peg: Math.min(pegX, pegY),
    pegX,
    pegY,
    bar: MIN_TAP,
    pile,
    tool: MIN_TAP,
    travelers: travelers || MIN_TAP,
    landscape,
    innerW,
    innerH,
  };
}

/** Picture cards: five jobs and free build, or the bridges on her shelf. */
export function cardBox(width, height, insets = {}, count = 6) {
  const landscape = width > height;
  const pad = 8;
  const gap = 12;
  const top = insets.top || 0;
  const bottom = insets.bottom || 0;
  const left = insets.left || 0;
  const right = insets.right || 0;
  const innerW = width - left - right - pad * 2;
  const innerH = height - top - bottom - pad * 2 - MIN_TAP - 8;
  const cols = landscape ? Math.min(count, 6) : Math.min(count, 3);
  const rows = Math.max(1, Math.ceil(count / cols));
  const cardW = (innerW - gap * (cols - 1)) / cols;
  const cardH = (innerH - gap * (rows - 1)) / rows;
  return {
    card: Math.min(cardW, cardH),
    cardW,
    cardH,
    cols,
    rows,
    bar: MIN_TAP,
  };
}
