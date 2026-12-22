// Mending the note (docs/DESIGN.md 2.5, chapter 5): only when the note was carried as it was. Three word cards, any of them, on a fresh note.
import { sceneFor } from './talk.js';
import { person, sagi } from '../art/people.js';
import { seal } from '../art/seal.js';
import { bindPress } from '../../../press.js';
import { MEND, UI } from '../story.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';

export async function mountMend(G, { done }) {
  const { W, H } = G; const portrait = H > W * 1.05; const built = await sceneFor(G, { id: 'soft-ground', scene: 'mend' }, {});
  const screen = screenEl('mend'); screen.appendChild(built.st.el); const live = liveRegion(screen); screen.appendChild(homeSeal(G));
  const sc = built.lay.K / 100; const gy = built.lay.oy + 6 * sc;
  const ol = built.put('', ''); const sg = built.put('', ''); let lastDraw = 0;
  let step = 0; let i = 0; const picked = new Set();
  const slip = h('div', 'slip banded caption', screen); slip.style.cssText += `;position:absolute;left:${G.inset.left + 24}px;right:${G.inset.right + 140}px;bottom:${G.inset.bottom + 34}px;font-size:26px;padding:22px 22px 12px`;
  const next = seal({ name: 'talk-next', label: UI.next, icon: 'next', tone: 'ver', size: 84, onPress: () => advance() }); next.style.right = `${G.inset.right + 18}px`; next.style.bottom = `${G.inset.bottom + 40}px`; screen.appendChild(next);
  const cards = h('div', 'cards hidden', screen); cards.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);top:${G.inset.top + (portrait ? 110 : 50)}px;width:min(${W - 40}px,620px);display:flex;flex-direction:column;gap:12px`;
  MEND.cards.forEach((t, n) => { const b = h('button', 'slip wordcard', cards, { type: 'button' }); b.dataset.btn = `card:${n + 1}`; b.textContent = t; b.style.cssText += ';min-height:72px;font-size:26px;text-align:left;padding:16px 22px;background-color:var(--cel)'; bindPress(b, () => { if (picked.has(n)) picked.delete(n); else picked.add(n); b.style.backgroundColor = picked.has(n) ? 'var(--paper)' : 'var(--cel)'; b.style.outline = picked.has(n) ? '4px solid var(--ver)' : 'none'; G.sound.cue('chime'); renderNote(); }); });
  const note = h('div', 'slip note-slip', cards); note.style.cssText += ';min-height:88px;font-size:26px;text-align:center;margin-top:8px;padding:16px';
  const renderNote = () => { note.textContent = picked.size ? [...picked].sort().map((n) => MEND.cards[n]).join(' ') : '...'; };
  renderNote();
  const lines = () => (step === 0 ? MEND.intro : MEND.after);
  function show() { const l = lines()[i]; slip.textContent = l.text; live.textContent = l.text; G.speak(l.text, l.who === 'N' || l.who === 'sagi' ? 'narrator' : l.who); }
  function advance() {
    if (step === 0) { if (i + 1 < lines().length) { i++; show(); return; } step = 1; slip.classList.add('hidden'); cards.classList.remove('hidden'); next.setAttribute('aria-label', 'Send the note'); return; }
    if (step === 1) { if (!picked.size) { picked.add(1); renderNote(); } G.sound.cue('stamp'); G.session.choices.mended = true; G.persist(); step = 2; i = 0; cards.classList.add('hidden'); slip.classList.remove('hidden'); show(); return; }
    if (i + 1 < lines().length) { i++; show(); return; }
    done();
  }
  show();
  return { el: screen, name: 'mend', update(dt, t) { built.st.update(dt, t); if (t - lastDraw > 90) { lastDraw = t; ol.setAttribute('transform', `translate(${W * 0.34} ${gy}) scale(${sc * 1.25})`); ol.innerHTML = person('olivia', { name: step === 2 ? 'glad' : 'idle', t: t / 1000 }); sg.setAttribute('transform', `translate(${W * 0.74} ${gy}) scale(${sc * 0.85})`); sg.innerHTML = sagi({ name: 'idle', t: t / 1000, dir: -1 }); } }, destroy() { built.st.destroy(); screen.remove(); }, rebuild() { G.show(() => mountMend(G, { done }), { wipe: false }); }, state: () => ({}), talkInfo: () => ({ index: i, total: lines().length }) };
}
