// The Workshop: free play, open from the first minute (docs/DESIGN.md 5.3, 6.9 S9). A river of any width, every material, any traveller, a shelf.
import { mountBoard } from './board.js';
import { workshopPuzzle, WHO_LIST } from '../rules.js';
import { toM, fromM } from '../puzzles.js';
import { paintBridge } from '../art/bridge.js';
import { person, tama } from '../art/people.js';
import { seal } from '../art/seal.js';
import { svgEl } from '../art/pieces.js';
import { PAL } from '../art/palette.js';
import { cleanMembers } from '../save.js';
import { UI } from '../story.js';
import { h } from './ui.js';

const FACE = { lanterns: 'lantern2' };
const faceArt = (who) => {
  if (who === 'lanterns') return null; const clip = `<defs><clipPath id="fc-${who}"><rect x="-27" y="-27" width="54" height="54"/></clipPath></defs>`;
  if (who === 'cat') return `${clip}<g clip-path="url(#fc-${who})"><g transform="translate(0 22) scale(.95)">${tama({ name: 'idle', t: 0 })}</g></g>`;
  return `${clip}<g clip-path="url(#fc-${who})"><g transform="translate(0 56) scale(.64)">${person(who === 'daddy' ? 'daddy' : who, { name: 'idle', t: 0 })}</g></g>`;
};
const SHORT = { audrey: 'Audrey', mia: 'Mia', luke: 'Luke', mommy: 'Mommy', daddy: 'Daddy', lanterns: 'Lanterns', cat: 'Tama' };
const NAME = { audrey: 'Audrey', mia: 'Mia', luke: 'Luke', mommy: 'Mommy', daddy: 'Daddy and the ox', lanterns: 'Five lanterns', cat: 'Tama the cat' };

export async function mountWorkshop(G) {
  const s = G.session; const f = s.free; const { W, H } = G; const portrait = H > W * 1.05;
  const pz = workshopPuzzle({ width: f.width, creek: f.creek, who: f.who });
  const members = toM(cleanMembers(pz, f.draft));
  const reserve = portrait ? { top: 70, bottom: 170 } : { left: 96, right: 96, bottom: 70 };
  let replaceMode = false; let passedKey = '';
  const keyOf = (ms) => fromM(ms).map((m) => m.join(':')).sort().join(',');
  const b = await mountBoard(G, {
    pz, members, workshop: true, who: f.who, reserve, quiet: true,
    onChange: (ms) => { f.draft = fromM(ms); G.persist(); drawShelf(); },
    onPass: (ms) => { passedKey = keyOf(ms); G.sound.cue('lantern'); return {}; },
  });
  const ui = h('div', 'ws-ui', b.el); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:14';
  const mk = (o) => { const e = seal(o); e.style.pointerEvents = 'auto'; return e; };
  const restart = () => { G.persist(); G.openWorkshop(); };
  // a new river keeps the pieces that still fit; if some would be dropped the whole bridge is put on the shelf first
  function change(patch) {
    const ms = fromM(b.members()); const kept = cleanMembers(workshopPuzzle({ width: patch.width ?? f.width, creek: patch.creek ?? f.creek, who: f.who }), ms);
    if (kept.length < ms.length) rescue();
    Object.assign(f, patch); f.draft = kept;
  }
  // nothing she built is thrown away: before the river changes or a kept print replaces the draft, an unkept bridge goes on the shelf (or is held for Bring back)
  const sameOnShelf = (ms) => f.shelf.some((it) => it.width === f.width && it.creek === f.creek && keyOf(toM(it.members)) === keyOf(ms));
  function rescue() {
    const ms = b.members(); if (!ms.length || sameOnShelf(ms)) return;
    if (f.shelf.length < 12) { f.shelf.push(newItem()); G.wsNote = 'Your bridge is on the shelf.'; } else { f.lastDraft = { width: f.width, creek: f.creek, who: f.who, members: fromM(ms) }; G.wsNote = 'Your bridge is put aside. Tap Bring back.'; }
  }
  // width and creek
  const col = h('div', 'ws-controls', ui); col.style.cssText = portrait ? `position:absolute;left:${G.inset.left + 8}px;right:${G.inset.right + 8}px;top:${G.inset.top + (W < 520 ? 124 : 96)}px;display:flex;gap:${W < 520 ? 10 : 18}px;align-items:flex-start;justify-content:center` : `position:absolute;left:${G.inset.left + 18}px;top:${G.inset.top + 118}px;display:flex;flex-direction:column;gap:30px;align-items:center;width:72px`; col.classList.add('ws-small-labels');
  const wrap = (el) => { const w = h('div', '', col); w.style.cssText = 'position:relative;width:64px;height:64px;pointer-events:none'; el.style.position = 'absolute'; el.style.left = '0'; el.style.top = '0'; w.appendChild(el); return w; };
  wrap(mk({ name: 'narrower', label: UI.narrower, icon: 'minus', tone: 'cel', size: 64, onPress: () => { if (f.width > 4) { change({ width: f.width - 1 }); restart(); } } }));
  const stones = h('div', 'stones', col); stones.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;width:64px;justify-content:center;margin:-8px 0;pointer-events:none'; stones.setAttribute('aria-label', `${f.width} ken wide`);
  for (let i = 0; i < f.width; i++) { const st = h('span', '', stones); st.style.cssText = `width:12px;height:10px;border-radius:5px 5px 2px 2px;background:${PAL.stone};border:2px solid ${PAL.key}`; }
  wrap(mk({ name: 'wider', label: UI.wider, icon: 'plus', tone: 'cel', size: 64, onPress: () => { if (f.width < 8) { change({ width: f.width + 1 }); restart(); } } }));
  const cb = wrap(mk({ name: 'shallow', label: UI.shallow, icon: 'rib', tone: f.creek === 'shallow' ? 'ver' : 'cel', size: 64, onPress: () => { change({ creek: 'shallow' }); restart(); } }));
  wrap(mk({ name: 'gorge', label: UI.gorge, icon: 'arch', tone: f.creek === 'gorge' ? 'ver' : 'cel', size: 64, onPress: () => { change({ creek: 'gorge' }); restart(); } })); void cb;
  // the travellers
  const tr = h('div', 'ws-trav', ui); tr.style.cssText = portrait ? `position:absolute;left:${G.inset.left + 8}px;right:${G.inset.right + 8}px;bottom:${190 + G.inset.bottom + 12 + 74}px;display:flex;gap:${W < 520 ? 8 : 10}px;justify-content:center;flex-wrap:wrap` : `position:absolute;right:${G.inset.right + 8}px;top:${G.inset.top + 126}px;display:flex;flex-direction:column;gap:10px;align-items:center;width:72px`;
  for (const who of WHO_LIST) { const e = mk({ name: `who:${who}`, aria: NAME[who], label: f.who === who ? SHORT[who] : '', icon: FACE[who] || 'arch', art: faceArt(who) || undefined, tone: f.who === who ? 'ver' : 'cel', size: 64, noLabel: f.who !== who, onPress: () => { f.who = who; restart(); } }); e.style.position = 'relative'; tr.appendChild(e); }
  // keep, and the shelf
  const keep = mk({ name: 'keep', label: UI.keep, icon: 'scroll', tone: 'indigo', size: 72, onPress: () => keepIt() });
  const barRight = W - G.inset.right - 10; keep.style.left = `${barRight - 72 * 3 - 14 * 2}px`; keep.style.top = `${G.inset.top + 6}px`; ui.appendChild(keep);
  const shelf = h('div', 'shelf', ui); const sw = 58; shelf.style.cssText = portrait ? `position:absolute;left:${G.inset.left + 8}px;right:${G.inset.right + 8}px;bottom:${190 + G.inset.bottom + 14}px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap;pointer-events:none` : `position:absolute;left:${G.inset.left + 100}px;right:${G.inset.right + 100}px;bottom:${128 + G.inset.bottom + 8}px;display:flex;gap:6px;justify-content:center;pointer-events:none`;
  function print(item, i) {
    const btn = h('button', 'print', shelf, { type: 'button', 'aria-label': `Kept bridge ${i + 1}${item.passed ? ', it held' : ''}` }); btn.dataset.btn = `print:${i + 1}`;
    btn.style.cssText = `position:relative;width:${sw}px;height:64px;background:${PAL.paper};border:2.6px solid ${PAL.key};pointer-events:auto;padding:0;box-shadow:2px 2px 0 rgba(11,20,48,.35)`;
    const vb = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); const sc9 = (sw - 8) / (item.width + 1.2); vb.setAttribute('viewBox', `${-0.6 * sc9} ${-2.9 * sc9} ${(item.width + 1.2) * sc9} ${5.2 * sc9}`); vb.setAttribute('width', sw - 6); vb.setAttribute('height', 56); vb.style.cssText = 'display:block;margin:0 auto'; btn.appendChild(vb);
    const ipz = workshopPuzzle({ width: item.width, creek: item.creek, who: 'audrey' });
    paintBridge(svgEl('g', {}, vb), ipz, toM(cleanMembers(ipz, item.members)), (x, y) => ({ x: x * sc9, y: -y * sc9 }), 8, { lacquer: !!item.passed, thin: 0.2 });
    svgEl('path', { d: `M${-0.6 * sc9} 0H${(item.width + 0.6) * sc9}`, stroke: PAL.cedarShade, 'stroke-width': 1.4 }, vb); svgEl('path', { d: `M${-0.6 * sc9} ${0.5 * sc9}H${(item.width + 0.6) * sc9}`, stroke: PAL.pale, 'stroke-width': 1.4, opacity: 0.6 }, vb);
    if (item.passed) { const m = h('span', '', btn); m.style.cssText = `position:absolute;right:2px;bottom:2px;width:14px;height:14px;background:${PAL.ver};border:1.6px solid ${PAL.key}`; }
    btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (replaceMode) { replaceMode = false; const ni = newItem(); ni.id = item.id; f.shelf[i] = ni; G.persist(); restart(); return; } rescue(); f.width = item.width; f.creek = item.creek; f.who = item.who || f.who; f.draft = item.members.slice(); restart(); });
  }
  function newItem() { const ms = b.members(); return { id: `k${f.next++}`, width: f.width, creek: f.creek, who: f.who, members: fromM(ms), passed: !!passedKey && passedKey === keyOf(ms) }; }
  function drawShelf() { shelf.innerHTML = ''; f.shelf.forEach((it, i) => print(it, i)); }
  function keepIt() {
    if (!b.members().length) { b.say('Build a bridge first, then keep it.', 'sagi', { hold: 4000 }); return; }
    if (f.shelf.length >= 12) { replaceMode = true; b.say('The shelf is full. Tap a print to take it down.', 'sagi', { hold: 8000 }); return; }
    f.shelf.push(newItem()); G.persist(); G.sound.cue('stamp'); drawShelf(); b.say('Kept on the shelf.', 'sagi', { hold: 3000 });
  }
  if (f.lastDraft) { // Bring back: the bridge put aside because the shelf was full
    const bb = mk({ name: 'bring-back', label: 'Bring back', icon: 'undo', tone: 'cel', size: 64, onPress: () => { const d = f.lastDraft; f.lastDraft = null; f.width = d.width; f.creek = d.creek; f.who = d.who; f.draft = d.members.slice(); restart(); } });
    bb.style.left = `${W / 2 - 32}px`; bb.style.top = `${G.inset.top + (W < 520 ? 124 : 8)}px`; ui.appendChild(bb);
  }
  if (G.wsNote) { const note = G.wsNote; G.wsNote = null; setTimeout(() => b.say(note, 'sagi', { hold: 6000, speak: false }), 300); }
  drawShelf(); G.sound.bed('river');
  return { ...b, name: 'workshop', rebuild() { G.show(() => mountWorkshop(G), { wipe: false }); }, destroy() { b.destroy(); G.sound.stopBed(); }, state: () => ({ ...b.state(), puzzleId: 'workshop' }) };
}
