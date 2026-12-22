// Small DOM helpers shared by the views.
import { seal } from '../art/seal.js';
import { UI } from '../story.js';

export const h = (tag, cls, parent, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
export const screenEl = (cls) => h('div', `screen ${cls}`);
export const homeSeal = (G) => seal({ name: 'home', label: UI.home, icon: 'torii', tone: 'indigo', size: 64, cls: 'home-seal', onPress: () => G.home() });
export const liveRegion = (parent) => h('div', 'sr', parent, { 'aria-live': 'polite', role: 'status' });

/** Apply a click-hold-1s listener (the grown-ups' corner). */
export function longPress(el, fn, ms = 1000) {
  let t = 0; const clear = () => clearTimeout(t);
  el.addEventListener('pointerdown', () => { clear(); t = setTimeout(fn, ms); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, clear);
}

