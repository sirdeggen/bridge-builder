// The title (docs/DESIGN.md 6.9 S1): a living picture, the name on a torn slip, and large picture buttons.
import { pictureStage, taiko, sagi, tama } from '../art/pictures.js';
import { seal } from '../art/seal.js';
import { banner, trayStrip } from '../art/banner.js';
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
  const draw = (t) => { const sw = Math.sin(t / 1100) * 1.4; bn.setAttribute('transform', `translate(${bannerAt.x} ${bannerAt.y}) rotate(${sw.toFixed(2)})`); sg.setAttribute('transform', `translate(${sagiAt.x} ${sagiAt.y}) scale(${sScale * 1.05})`); sg.innerHTML = sagi({ name: 'idle', t: t / 1000, dir: -1 }); tm.setAttribute('transform', `translate(${tamaAt.x} ${tamaAt.y}) scale(${sScale * 0.62})`); tm.innerHTML = tama({ name: save ? 'idle' : 'sleep', t: t / 1000 }); };

  const ui = h('div', 'ui', screen); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  // the name is a banner hung in the picture, not a box on top of it
  const phone = W < 520; const bw = phone ? Math.min(W * 0.44, 172) : portrait ? 230 : 184; const bh = bw * (phone ? 1.62 : 1.44);
  const bannerAt = { x: phone ? W * 0.42 : portrait ? W * 0.5 : W * 0.575, y: phone ? H * 0.115 : portrait ? H * 0.075 : H * 0.075 };
  const bsvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); bsvg.setAttribute('width', W); bsvg.setAttribute('height', H); bsvg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible'; ui.appendChild(bsvg);
  const bn = document.createElementNS('http://www.w3.org/2000/svg', 'g'); bsvg.appendChild(bn); bn.innerHTML = (banner(bw, bh, { lines: ['Two villages.', 'One river.', 'One lantern.'] }));
  draw(0);
  const nameLabel = h('h1', 'sr', ui); nameLabel.textContent = `Bridge Builder. ${UI.tag}`;
  const live = liveRegion(screen); const hm = homeSeal(G); hm.style.pointerEvents = 'auto'; ui.appendChild(hm);
  const act = (fn) => () => { G.unlockAudio(); fn(); };
  // the buttons sit on a dark lacquer tray (a wrapping 2 by 2 on a phone), cream labels, Continue's place inside it
  const items = [];
  if (!save) items.push({ key: 'begin', seal: { name: 'begin', label: UI.begin, icon: 'arch', tone: 'ver', size: 84, onPress: act(() => G.begin()) } });
  else {
    items.push({ key: 'continue', seal: { name: 'continue', label: UI.continue, icon: 'next', tone: 'ver', size: 84, onPress: act(() => G.continue()) } });
    items.push({ key: 'new', seal: { name: 'new', label: UI.new, icon: 'undo', tone: 'indigo', size: 72, onPress: act(() => askNew()) } });
  }
  items.push({ key: 'scroll', seal: { name: 'scroll', label: UI.scroll, icon: 'scroll', tone: 'indigo', size: 72, onPress: act(() => G.openMap({ from: 'title' })) } });
  items.push({ key: 'workshop', seal: { name: 'workshop', label: UI.workshop, icon: 'brush', tone: 'indigo', size: 72, onPress: act(() => G.openWorkshop({ kind: 'title' })) } });
  const cols = phone ? 2 : items.length; const rows = Math.ceil(items.length / cols); const cellW = phone ? Math.min(150, (W - 60) / 2) : 128; const cellH = 112;
  const whereTxt = save ? G.where() : ''; const subH = whereTxt ? 34 : 0;
  const trayW = cols * cellW + 32; const trayH = rows * cellH + 26 + subH;
  const trayBottom = G.inset.bottom + (portrait ? 70 : phone ? 22 : 30);
  const tray = h('div', 'title-tray', ui); tray.style.cssText = `position:absolute;left:50%;margin-left:${-trayW / 2}px;width:${trayW}px;height:${trayH}px;bottom:${trayBottom}px;pointer-events:none`;
  tray.innerHTML = trayStrip(trayW, trayH);
  items.forEach((it, i) => {
    const cell = h('div', 'opt', tray); const c = i % cols; const r = Math.floor(i / cols);
    cell.style.cssText = `position:absolute;left:${16 + c * cellW}px;top:${14 + r * cellH}px;width:${cellW}px;height:${cellH}px;display:flex;flex-direction:column;align-items:center;pointer-events:auto`;
    const size = it.seal.size; const b = seal({ ...it.seal, aria: it.seal.aria }); b.style.position = 'relative'; b.style.marginTop = `${(84 - size) / 2}px`; cell.appendChild(b);
  });
  if (whereTxt) { const wh = h('div', 'where', tray); wh.textContent = whereTxt; wh.style.cssText = `position:absolute;left:12px;right:12px;bottom:6px;height:${subH}px;display:flex;align-items:center;justify-content:center;font-family:Andika,sans-serif;font-size:${phone ? 16 : 18}px;font-weight:700;color:${PAL.key};white-space:nowrap`; }
  const setSound = (on) => { G.setSetting('sound', on); G.setSetting('voice', on); };
  const mkSound = () => { const on = s.settings.sound !== false; const b = seal({ name: 'sound', aria: on ? 'Sound on. Tap to mute sound and voice.' : 'Sound off. Tap to turn sound and voice on.', icon: on ? 'speaker' : 'mute', tone: 'indigo', size: 64, noLabel: true, onPress: () => { setSound(s.settings.sound === false); b.replaceWith(mkSound()); } }); b.style.right = `${G.inset.right + 10}px`; b.style.top = `${G.inset.top + 8}px`; b.style.pointerEvents = 'auto'; return b; };
  ui.appendChild(mkSound());
  const gu = seal({ name: 'grownups', label: '', aria: "Grown-ups' note", icon: 'lantern', tone: 'indigo', size: 64, noLabel: true, onPress: () => openNote() });
  if (phone) { gu.style.right = `${G.inset.right + 84}px`; gu.style.top = `${G.inset.top + 8}px`; } else { gu.style.right = `${G.inset.right + 10}px`; gu.style.bottom = `${G.inset.bottom + 10}px`; }
  gu.style.pointerEvents = 'auto'; ui.appendChild(gu); longPress(gu, () => openNote());
  // while a question or the note is open the tray and its labels are put away, so nothing shows through the dimmed picture
  const over = async (make) => { tray.style.visibility = 'hidden'; const o = await G.showOverlay(make); const d = o.destroy; o.destroy = () => { tray.style.visibility = ''; d.call(o); }; return o; };
  const note = () => over(() => mountGrownups(G, { onAgain: () => { G.closeOverlay(); askNew(true); } }));
  function openNote() { note(); }
  function askNew(force) { over(() => mountConfirm(G, { onYes: () => { G.closeOverlay(); G.newGame(); }, onNo: () => G.closeOverlay(), force })); }
  if (s.welcome) { // a small speech scroll from Sagi, set beside him so his face stays clear
    s.welcome = false; G.persist(); setTimeout(() => { live.textContent = UI.welcome; G.speak(UI.welcome, 'narrator'); }, 500);
    const w = h('div', 'welcome slip banded', ui); w.textContent = UI.welcome;
    const bx = phone ? 14 : portrait ? W * 0.5 : sagiAt.x - 40; w.style.cssText = `position:absolute;left:${phone ? 14 : bx}px;${phone ? `bottom:${trayBottom + trayH + 14}px;right:14px` : `top:${portrait ? H * 0.32 : H * 0.17}px;width:${Math.min(250, W - bx - 16)}px`};font-size:${phone ? 18 : 21}px;text-align:center;padding:20px 16px 10px`;
    setTimeout(() => w.remove(), 9000);
  }
  G.sound.stopBed();
  return {
    el: screen, name: 'title', update(dt, t) { st.update(dt, t); if (t - lastDraw > 90) { lastDraw = t; draw(t); } }, destroy() { st.destroy(); screen.remove(); },
    rebuild() { G.openTitle(); }, state: () => ({}),
  };
}
