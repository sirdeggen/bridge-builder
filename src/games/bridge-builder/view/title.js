// The title (docs/DESIGN.md 6.9 S1): a living picture, the name on a torn slip, and large picture buttons.
import { pictureStage, taiko, sagi, tama } from '../art/pictures.js';
import { seal } from '../art/seal.js';
import { PAL } from '../art/palette.js';
import { UI } from '../story.js';
import { h, screenEl, longPress, liveRegion, homeSeal } from './ui.js';
import { mountGrownups, mountConfirm } from './overlays.js';

export async function mountTitle(G, { afterReset = false } = {}) {
  const { W, H } = G; const portrait = H > W * 1.05; const s = G.session; const save = s.started;
  const deckY = H * (portrait ? 0.5 : 0.6); const bankL = W * (portrait ? 0.26 : 0.34); const bankR = W * (portrait ? 0.74 : 0.66);
  const geo = { deckY, bankL, bankR, waterY: deckY + H * (portrait ? 0.07 : 0.1), K: W * (portrait ? 0.12 : 0.09), ox: bankL };
  const st = await pictureStage({ world: 1, W, H, geo, place: 'asa', name: 'title', fg: 'bamboo', blossom: 'left' });
  const screen = screenEl('title'); screen.appendChild(st.el);
  const arch = st.put(taiko(bankL - 6, bankR + 6, deckY - 4, H * (portrait ? 0.1 : 0.15), { broken: true }));
  const sg = st.put(''); const tm = st.put('');
  const sScale = (portrait ? W * 0.0013 : H * 0.0012);
  const sagiAt = { x: portrait ? W * 0.76 : W * 0.72, y: portrait ? deckY - 6 : deckY + 2 }; const tamaAt = { x: bankL - W * 0.045, y: deckY - 2 };
  let lastDraw = 0;
  const draw = (t) => { sg.setAttribute('transform', `translate(${sagiAt.x} ${sagiAt.y}) scale(${sScale * 1.05})`); sg.innerHTML = sagi({ name: 'idle', t: t / 1000, dir: -1 }); tm.setAttribute('transform', `translate(${tamaAt.x} ${tamaAt.y}) scale(${sScale * 0.62})`); tm.innerHTML = tama({ name: save ? 'idle' : 'sleep', t: t / 1000 }); };
  draw(0);

  const ui = h('div', 'ui', screen); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  const name = h('div', 'title-name slip display', ui); name.innerHTML = `<span>Bridge Builder</span><em class="tag">${UI.tag}</em>`; name.style.pointerEvents = 'none';
  name.style.cssText += `;width:max-content;left:50%;top:${portrait ? H * (W < 500 ? 0.11 : 0.065) : H * 0.07}px;transform:translateX(-50%);text-align:center;padding:18px 34px 12px;max-width:${W - 40}px`;
  const live = liveRegion(screen); const hm = homeSeal(G); hm.style.pointerEvents = 'auto'; ui.appendChild(hm);
  const act = (fn) => () => { G.unlockAudio(); fn(); };
  const row = h('div', 'title-row', ui); row.style.cssText = `position:absolute;left:0;right:0;bottom:${(portrait ? 96 : 70) + G.inset.bottom}px;display:flex;gap:34px;justify-content:center;align-items:flex-start;pointer-events:none`;
  const mk = (b) => { const w = h('div', 'opt', row); w.style.cssText = 'display:flex;flex-direction:column;align-items:center;pointer-events:auto;position:relative;min-width:104px'; b.style.position = 'relative'; w.appendChild(b); return w; };
  if (!save) {
    mk(seal({ name: 'begin', label: UI.begin, icon: 'arch', tone: 'ver', size: 84, onPress: act(() => G.begin()) }));
  } else {
    mk(seal({ name: 'new', label: UI.new, icon: 'undo', tone: 'indigo', size: 72, onPress: act(() => askNew()) }));
    const wrap = mk(seal({ name: 'continue', label: UI.continue, icon: 'next', tone: 'ver', size: 84, onPress: act(() => G.continue()) }));
    const where = h('div', 'where slip', wrap); where.textContent = G.where(); where.style.cssText = 'margin-top:36px;font-size:19px;padding:6px 16px;white-space:nowrap';
  }
  mk(seal({ name: 'scroll', label: UI.scroll, icon: 'scroll', tone: 'indigo', size: 64, onPress: act(() => G.openMap({ from: 'title' })) }));
  mk(seal({ name: 'workshop', label: UI.workshop, icon: 'brush', tone: 'indigo', size: 64, onPress: act(() => G.openWorkshop({ kind: 'title' })) }));
  const snd = seal({ name: 'sound', label: '', aria: 'Sound', icon: s.settings.sound === false ? 'mute' : 'speaker', tone: 'indigo', size: 64, noLabel: true, onPress: () => { G.setSetting('sound', s.settings.sound === false); snd.remove(); ui.appendChild(rebuildSnd()); } });
  const rebuildSnd = () => { const b = seal({ name: 'sound', aria: 'Sound', icon: s.settings.sound === false ? 'mute' : 'speaker', tone: 'indigo', size: 64, noLabel: true, onPress: () => { G.setSetting('sound', s.settings.sound === false); b.remove(); ui.appendChild(rebuildSnd()); } }); b.style.right = `${G.inset.right + 10}px`; b.style.top = `${G.inset.top + 8}px`; b.style.pointerEvents = 'auto'; return b; };
  snd.remove(); ui.appendChild(rebuildSnd());
  const gu = seal({ name: 'grownups', label: '', aria: "Grown-ups' note", icon: 'lantern', tone: 'indigo', size: 64, noLabel: true, onPress: () => openNote() });
  gu.style.right = `${G.inset.right + 10}px`; gu.style.bottom = `${G.inset.bottom + 10}px`; gu.style.pointerEvents = 'auto'; ui.appendChild(gu); longPress(gu, () => openNote());
  const lb = h('span', 'seal-label', gu); lb.textContent = ''; void lb;
  const note = () => G.showOverlay(() => mountGrownups(G, { onAgain: () => { G.closeOverlay(); askNew(true); } }));
  function openNote() { note(); }
  function askNew(force) { G.showOverlay(() => mountConfirm(G, { onYes: () => { G.closeOverlay(); G.newGame(); }, onNo: () => G.closeOverlay(), force })); }
  if (s.welcome) { s.welcome = false; G.persist(); setTimeout(() => { live.textContent = UI.welcome; G.speak(UI.welcome, 'narrator'); }, 500); const w = h('div', 'welcome slip banded', ui); w.textContent = UI.welcome; w.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);top:${portrait ? H * 0.22 : H * 0.27}px;max-width:${W - 60}px;font-size:22px;text-align:center`; setTimeout(() => w.remove(), 9000); }
  G.sound.stopBed();
  return {
    el: screen, name: 'title', update(dt, t) { st.update(dt, t); if (t - lastDraw > 90) { lastDraw = t; draw(t); } }, destroy() { st.destroy(); screen.remove(); },
    rebuild() { G.openTitle(); }, state: () => ({}),
  };
}
