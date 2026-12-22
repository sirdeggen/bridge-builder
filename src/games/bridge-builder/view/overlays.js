// Overlays on the title: the grown-ups' note (docs/DESIGN.md 7.4) and the new-game question (6.9 S12).
import { seal } from '../art/seal.js';
import { PAL } from '../art/palette.js';
import { icon } from '../art/icons.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { GROWNUPS, UI } from '../story.js';
import { h, screenEl, liveRegion } from './ui.js';

const dim = (cls) => { const el = screenEl(`overlay ${cls}`); el.style.cssText += ';background:rgba(11,20,48,.62);z-index:40'; return el; };

/** An ema plaque: a wooden board with a peaked top, a rope loop, a paper face and a vermilion hanko in the corner. */
function plaque(parent, { width, top, cls = '' }) {
  const p = h('div', `plaque ${cls}`, parent); p.style.cssText = `position:absolute;left:50%;top:${top};transform:translateX(-50%);width:${width};box-sizing:border-box`;
  const face = h('div', 'plaque-face', p); const hanko = h('span', 'hanko', p); hanko.setAttribute('aria-hidden', 'true'); hanko.innerHTML = `<svg viewBox="-20 -20 40 40" width="44" height="44"><rect x="-17" y="-17" width="34" height="34" fill="${PAL.ver}" stroke="${PAL.key}" stroke-width="2.6"/><g transform="scale(.62)">${icon('arch', 1)}</g></svg>`;
  return { p, face };
}

export function mountGrownups(G, { onAgain }) {
  const el = dim('grownups'); const s = G.session.settings; const portrait = G.H > G.W;
  const phone = G.W < 520; const sz = phone ? 64 : 72; const footer = sz + 48 + G.inset.bottom; // the seals live in a fixed footer; the words sit above it
  const { p, face } = plaque(el, { width: `min(${portrait ? 700 : 860}px, ${G.W - 20}px)`, top: `${G.inset.top + 14}px` });
  p.style.maxHeight = `${G.H - G.inset.top - footer - 18}px`;
  let page = 0;
  const pages = [
    () => `<h2 class="display">For grown-ups</h2><p><b>What this teaches.</b> ${GROWNUPS.teaches}</p><p><b>One question to talk about.</b> ${GROWNUPS.question}</p><p><b>One thing to do away from the screen.</b> ${GROWNUPS.doThis}</p>`,
    () => `<h2 class="display">Credits</h2><p>${GROWNUPS.credits}</p><p>${VOICE_CREDIT}</p><p>Bridge Builder keeps your story on this device only. Nothing is sent anywhere.</p>`,
  ];
  const draw = () => { face.innerHTML = pages[page](); face.style.fontSize = `${phone ? 20 : 22}px`; };
  draw();
  const bar = h('div', 'note-bar', el); bar.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 14}px;height:${sz + 30}px;display:flex;gap:${phone ? 6 : 34}px;justify-content:center;align-items:flex-start`;
  const wrap = (b) => { const w = h('div', '', bar); w.style.cssText = `position:relative;width:${sz}px;height:${sz}px`; b.style.position = 'absolute'; w.appendChild(b); return w; };
  const ws = [];
  const rebuild = () => {
    ws.forEach((w) => w.remove()); ws.length = 0;
    ws.push(wrap(seal({ name: 'sound', label: 'Sound', aria: 'Sound', icon: s.sound === false ? 'mute' : 'speaker', tone: 'cel', size: sz, onPress: () => { G.setSetting('sound', s.sound === false); rebuild(); } })));
    ws.push(wrap(seal({ name: 'voice', label: 'Voice', icon: s.voice === false ? 'mute' : 'speaker', tone: 'cel', size: sz, onPress: () => { G.setSetting('voice', s.voice === false); rebuild(); } })));
    ws.push(wrap(seal({ name: 'page', label: page ? 'Notes' : 'Credits', aria: page ? 'Back to the note' : 'Credits', icon: page ? 'back' : 'scroll', tone: 'cel', size: sz, onPress: () => { page = 1 - page; draw(); rebuild(); } })));
    ws.push(wrap(seal({ name: 'again', label: phone ? 'Again' : 'Begin again', aria: 'Begin again', icon: 'undo', tone: 'indigo', size: sz, onPress: () => onAgain() })));
    ws.push(wrap(seal({ name: 'close', label: 'Close', icon: 'back', tone: 'ver', size: sz, aria: 'Close', onPress: () => G.closeOverlay() })));
  };
  rebuild();
  return { el, name: 'grownups', destroy() { el.remove(); }, update() {} };
}

export function mountConfirm(G, { onYes, onNo }) {
  const el = dim('confirm'); const portrait = G.H > G.W; const phone = G.W < 520;
  const { p, face } = plaque(el, { width: `min(640px, ${G.W - 24}px)`, top: portrait ? '16%' : '8%', cls: 'confirm-plaque' });
  face.style.textAlign = 'center';
  face.innerHTML = `<svg viewBox="0 0 300 150" width="${phone ? 230 : 300}" height="${phone ? 115 : 150}" aria-hidden="true" style="display:block;margin:0 auto 6px"><g stroke="${PAL.key}" stroke-width="3" stroke-linejoin="round"><path d="M40 110H190L210 130H20Z" fill="${PAL.cedarShade}"/><rect x="40" y="70" width="150" height="42" fill="${PAL.cedar}"/><path d="M70 74H160" stroke="${PAL.cedarShade}"/>
<rect x="60" y="40" width="90" height="26" rx="13" fill="${PAL.paper}"/><path d="M74 53H136" stroke="${PAL.key}" stroke-width="2"/><rect x="66" y="48" width="8" height="10" fill="${PAL.ver}"/></g>
<g transform="translate(246 70)"><rect x="-26" y="-34" width="52" height="64" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3"/><path d="M-26 -14H26M-26 6H26" stroke="${PAL.key}" stroke-width="2"/><rect x="-12" y="-28" width="24" height="10" fill="${PAL.ver}" opacity=".9"/></g></svg><p style="margin:0 0 12px;font-size:${phone ? 21 : 24}px">${UI.newAsk}</p>`;
  const row = h('div', 'seal-row', face); row.style.cssText = `position:relative;gap:${phone ? 64 : 80}px;height:126px;margin-top:8px;justify-content:center`;
  const no = seal({ name: 'keep-story', label: UI.newNo, icon: 'scroll', tone: 'cel', size: 84, onPress: () => { G.speak?.(''); onNo(); } });
  const yes = seal({ name: 'confirm-new', label: UI.newYes, icon: 'undo', tone: 'cel', size: 84, onPress: () => onYes() });
  const lr = liveRegion(el); lr.textContent = UI.newAsk; void p;
  row.append(no, yes); G.speak(UI.newAsk, 'narrator'); setTimeout(() => no.focus?.(), 50);
  return { el, name: 'confirm', destroy() { el.remove(); }, update() {} };
}
void icon;
