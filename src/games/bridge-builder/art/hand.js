// A carved pointing hand for the teaching moments (docs/DESIGN.md 3.7): fingertip at (0,0), pointing up, rice white with a keyline and a vermilion cuff.
import { PAL } from './palette.js';

/** SVG markup of the hand. `press` (0..1) sinks the finger a little as if it were touching the paper. */
export function handArt(press = 0) {
  const k = PAL.key; const sink = press * 6;
  return `<g transform="translate(0 ${sink})" stroke="${k}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M-6 8Q-6 0 0 0Q6 0 6 8V26H11Q16 26 16 31V33Q21 33 21 38V40Q26 40 26 45V60Q26 72 12 74H-8Q-22 72 -22 58V38Q-22 32 -16 32H-6Z" fill="${PAL.paper}"/>
<path d="M-22 44Q-32 40 -33 48Q-33 56 -20 58" fill="${PAL.paper}"/>
<path d="M-6 26H-6M6 26V34M16 33V40M21 40V47" fill="none" stroke-width="2" opacity=".55"/>
<path d="M-22 70H26V84H-22Z" fill="${PAL.ver}"/><path d="M-12 76H16" stroke="${PAL.paper}" stroke-width="2.4" opacity=".7"/>
<path d="M-1 6V20" stroke="${PAL.pink}" stroke-width="3" opacity=".9"/></g>`;
}
