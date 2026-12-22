// Mending the note (docs/DESIGN.md 2.5, chapter 5): only when the note was carried as it was. Three word cards, any of them, on a fresh note.
import { sceneFor } from './talk.js';
import { person, sagi } from '../art/people.js';
import { seal, setSealDisabled } from '../art/seal.js';
import { paintBridge } from '../art/bridge.js';
import { toM } from '../puzzles.js';
import { bindPress } from '../../../press.js';
import { PAL } from '../art/palette.js';
import { MEND, UI } from '../story.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';

export async function mountMend(G, { done }) {
  const { W, H } = G; const portrait = H > W * 1.05; const built = await sceneFor(G, { id: 'soft-ground', scene: 'mend' }, {});
  const screen = screenEl('mend'); screen.appendChild(built.st.el); const live = liveRegion(screen); screen.appendChild(homeSeal(G));
  const lay = built.lay; const Kp = lay.K; const sc = Kp / 100; const gy = lay.oy + 6 * sc; const pz = built.pz;
  // her bow bridge, lacquered, so nobody stands in the air; Olivia on the near bank, Sagi on the far one
  const members = toM(G.session.bridges['soft-ground'] || []); if (members.length) paintBridge(built.svg, pz, members, (x, y) => ({ x: lay.ox + x * Kp, y: lay.oy - y * Kp }), Kp, { lacquer: true, fixedWeathered: false });
  const olX = Math.max(60, lay.ox + pz.banks[0] * Kp - Kp * 0.55); const sgX = Math.min(W - 70, lay.ox + pz.banks[1] * Kp + Kp * 0.6); const figS = Math.min(sc * 1.15, H * 0.0017);
  const ol = built.put('', ''); const sg = built.put('', ''); let lastDraw = 0;
  let step = 0; let i = 0; const picked = new Set();
  const slip = h('div', 'slip banded caption', screen); slip.style.cssText += `;position:absolute;left:${G.inset.left + 24}px;right:${G.inset.right + 140}px;bottom:${G.inset.bottom + 34}px;font-size:26px;padding:22px 22px 12px`;
  const next = seal({ name: 'talk-next', label: UI.next, icon: 'next', tone: 'ver', size: 84, onPress: () => advance() }); next.style.right = `${G.inset.right + 18}px`; next.style.bottom = `${G.inset.bottom + 40}px`; screen.appendChild(next);
  // while she chooses the words the button says Send, with a folded note on it; it is the same button for the story and the play script
  const send = seal({ name: 'talk-next', label: 'Send', aria: 'Send the note', icon: 'note', tone: 'ver', size: 84, onPress: () => advance() }); send.style.right = next.style.right; send.style.bottom = next.style.bottom; send.classList.add('hidden'); screen.appendChild(send);
  const cards = h('div', 'cards hidden', screen); const cw = Math.min(280, (W - G.inset.left - G.inset.right - 150 - 24) / 3); const row3 = !portrait && W > 760;
  cards.style.cssText = row3 ? `position:absolute;left:${G.inset.left + 20}px;right:${G.inset.right + 130}px;bottom:${G.inset.bottom + 28}px;display:flex;flex-direction:row;gap:12px;flex-wrap:wrap;align-items:stretch` : `position:absolute;left:${G.inset.left + 14}px;right:${G.inset.right + 14}px;bottom:${G.inset.bottom + 138}px;display:flex;flex-direction:column;gap:8px`;
  MEND.cards.forEach((t, n) => { const b = h('button', 'slip wordcard', cards, { type: 'button', 'aria-pressed': 'false' }); b.dataset.btn = `card:${n + 1}`; b.textContent = t; const tick = h('span', 'tick', b); tick.innerHTML = `<svg viewBox="-16 -16 32 32" width="34" height="34" aria-hidden="true"><rect x="-13" y="-13" width="26" height="26" fill="${PAL.ver}" stroke="${PAL.key}" stroke-width="2.4"/><path d="M-7 0L-2 6L8 -6" fill="none" stroke="${PAL.paper}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; tick.style.cssText = 'position:absolute;right:8px;top:8px;display:none'; b.style.position = 'relative'; b.style.cssText += `;min-height:72px;font-size:${row3 ? 23 : 21}px;text-align:center;padding:14px 16px;background-color:var(--cel);${row3 ? `flex:1 1 ${cw}px;` : ''}`; bindPress(b, () => { if (picked.has(n)) picked.delete(n); else picked.add(n); b.style.backgroundColor = picked.has(n) ? 'var(--paper)' : 'var(--cel)'; b.style.outline = picked.has(n) ? '4px solid var(--ver)' : 'none'; b.setAttribute('aria-pressed', picked.has(n) ? 'true' : 'false'); tick.style.display = picked.has(n) ? 'block' : 'none'; G.sound.cue('chime'); renderNote(); }); });
  const note = h('div', 'slip note-slip', cards); note.style.cssText += `;min-height:56px;font-size:23px;text-align:center;padding:12px 16px;${row3 ? 'flex:1 1 100%;order:-1' : ''}`;
  const renderNote = () => { note.textContent = picked.size ? [...picked].sort().map((n) => MEND.cards[n]).join(' ') : 'Choose the words. Any of them will do.'; if (typeof send !== 'undefined') setSealDisabled(send, !picked.size); };
  renderNote();
  const lines = () => (step === 0 ? MEND.intro : MEND.after);
  function show() { const l = lines()[i]; slip.textContent = l.text; live.textContent = l.text; G.speak(l.text, l.who === 'N' || l.who === 'sagi' ? 'narrator' : l.who); }
  function advance() {
    if (step === 0) { if (i + 1 < lines().length) { i++; show(); return; } step = 1; slip.classList.add('hidden'); cards.classList.remove('hidden'); next.classList.add('hidden'); send.classList.remove('hidden'); renderNote(); return; }
    if (step === 1) { if (!picked.size) return; G.sound.cue('stamp'); G.session.choices.mended = true; G.persist(); step = 2; i = 0; cards.classList.add('hidden'); send.classList.add('hidden'); next.classList.remove('hidden'); slip.classList.remove('hidden'); show(); return; }
    if (i + 1 < lines().length) { i++; show(); return; }
    done();
  }
  show();
  return { el: screen, name: 'mend', update(dt, t) { built.st.update(dt, t); if (t - lastDraw > 90) { lastDraw = t; ol.setAttribute('transform', `translate(${olX} ${gy}) scale(${figS})`); ol.innerHTML = person('olivia', { name: step === 2 ? 'glad' : 'idle', t: t / 1000 }); sg.setAttribute('transform', `translate(${sgX} ${gy}) scale(${figS * 0.66})`); sg.innerHTML = sagi({ name: 'idle', t: t / 1000, dir: -1 }); } }, destroy() { built.st.destroy(); screen.remove(); }, rebuild() { G.show(() => mountMend(G, { done }), { wipe: false }); }, state: () => ({}), talkInfo: () => ({ index: i, total: lines().length }) };
}
