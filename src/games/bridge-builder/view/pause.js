// The soft pause after about three chapters in one sitting, offered once (docs/DESIGN.md 2.7, 6.9 S10): tea on the bank at dusk.
import { pictureStage, sagi, tama, person } from '../art/pictures.js';
import { seal } from '../art/seal.js';
import { PAL } from '../art/palette.js';
import { lanternPaper } from '../art/dress.js';
import { UI } from '../story.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';

export async function mountPause(G) {
  const { W, H } = G; const portrait = H > W * 1.05; const deckY = H * (portrait ? 0.56 : 0.64);
  const geo = { deckY, bankL: W * 0.5, bankR: W * 0.7, waterY: deckY + H * 0.12, K: W * 0.09, ox: W * 0.5 };
  const st = await pictureStage({ world: 5, W, H, geo, place: 'moon', name: 'pause', fg: 'reeds' });
  const screen = screenEl('pause'); screen.appendChild(st.el); const live = liveRegion(screen);
  const sc = portrait ? W * 0.0021 : H * 0.0017; const gx = W * (portrait ? 0.3 : 0.25);
  // a tea mat on the bank, flat on the grass: paper with a vermilion border and a woven stripe, and a small brazier beside the teapot
  st.put(`<path d="M-175 6L-150 -8H150L175 6L160 22H-160Z" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3" stroke-linejoin="round"/><path d="M-150 -2H150M-158 6H158" stroke="${PAL.ver}" stroke-width="3"/><path d="M-120 12H120" stroke="${PAL.celMid}" stroke-width="3" stroke-dasharray="14 8"/><g transform="translate(-40 -4)"><path d="M-14 0L-10 -14H10L14 0Z" fill="#3a3a48" stroke="${PAL.key}" stroke-width="2.6"/><path d="M-6 -18q4 -8 0 -14M4 -18q4 -8 0 -14" stroke="${PAL.paper}" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/></g>`, `translate(${gx} ${deckY}) scale(${sc * 1.1})`);
  st.put(`<path d="M-16 -4Q-26 -30 0 -34Q26 -30 16 -4Z" fill="${PAL.celMid}" stroke="${PAL.key}" stroke-width="3"/><path d="M16 -22Q36 -26 30 -38" stroke="${PAL.key}" stroke-width="4" fill="none"/><path d="M-4 -34Q0 -44 4 -34" stroke="${PAL.key}" stroke-width="3" fill="none"/><path d="M-60 -2h30M-60 -2" stroke="${PAL.key}" stroke-width="0"/>`, `translate(${gx + 10 * sc} ${deckY + 8 * sc}) scale(${sc * 1.1})`);
  for (const dx of [-90, 80]) st.put(`<path d="M-12 -4Q-14 -16 0 -16Q14 -16 12 -4Z" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="2.6"/>`, `translate(${gx + dx * sc * 1.1} ${deckY + 10 * sc}) scale(${sc * 1.2})`);
  const actors = [{ g: st.put(''), k: 'sagi', x: gx - 130 * sc, s: sc * 1.15 }, { g: st.put(''), k: 'audrey', x: gx + 110 * sc, s: sc * 1.15 }, { g: st.put(''), k: 'tama', x: gx + 70 * sc, s: sc * 0.7 }];
  for (const x of [0.8, 0.93]) st.put(`<circle r="${H * 0.1}" fill="${PAL.lantern}" opacity=".24"/>${lanternPaper(0, 0, H * 0.04, true)}`, `translate(${W * x} ${deckY - H * (0.12 + (x - 0.8) * 0.1)})`);
  screen.appendChild(homeSeal(G));
  const slip = h('div', 'slip banded caption', screen); slip.textContent = UI.pause; slip.style.cssText += `;position:absolute;left:50%;transform:translateX(-50%);top:${G.inset.top + (portrait ? 110 : 40)}px;font-size:28px;width:min(${W - 60}px,640px);text-align:center;padding:24px 24px 14px`;
  const row = h('div', 'seal-row', screen); row.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 46}px;gap:${portrait ? 28 : 56}px`;
  row.append(seal({ name: 'stay', label: W < 520 ? 'Look' : UI.pauseStay, aria: UI.pauseStay, icon: 'stay', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => G.openMap({ from: 'pause' }) }), seal({ name: 'keep-going', label: W < 520 ? 'On' : UI.pauseOn, aria: UI.pauseOn, icon: 'next', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => G.playStage() }), seal({ name: 'pause-home', label: UI.pauseHome, icon: 'torii', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => G.home() }));
  live.textContent = UI.pause; G.speak(UI.pause, 'narrator'); G.sound.cue('breath', 1);
  let last = 0;
  return { el: screen, name: 'pause', update(dt, t) { st.update(dt, t); if (t - last > 90) { last = t; for (const a of actors) { a.g.setAttribute('transform', `translate(${a.x} ${deckY + 12 * sc}) scale(${a.s})`); a.g.innerHTML = a.k === 'sagi' ? sagi({ name: 'idle', t: t / 1000 }) : a.k === 'tama' ? tama({ name: 'sleep', t: t / 1000 }) : person('audrey', { name: 'sit', t: t / 1000, dir: -1 }); } } }, destroy() { st.destroy(); screen.remove(); }, rebuild() { G.show(() => mountPause(G), { wipe: false }); }, state: () => ({}) };
}
