// Overlays on the title: the grown-ups' note (docs/DESIGN.md 7.4) and the new-game question (6.9 S12).
import { seal } from '../art/seal.js';
import { PAL } from '../art/palette.js';
import { icon } from '../art/icons.js';
import { VOICE_CREDIT } from '../../../sound.js';
import { GROWNUPS, UI } from '../story.js';
import { h, screenEl } from './ui.js';

const dim = (cls) => { const el = screenEl(`overlay ${cls}`); el.style.cssText += ';background:rgba(11,20,48,.62);z-index:40'; return el; };

export function mountGrownups(G, { onAgain }) {
  const el = dim('grownups'); const s = G.session.settings; const portrait = G.H > G.W;
  const slip = h('div', 'slip banded note', el); slip.style.cssText = `position:absolute;left:50%;top:${G.inset.top + 22}px;transform:translateX(-50%);width:min(${portrait ? 700 : 880}px, ${G.W - 40}px);max-height:${G.H - G.inset.top - G.inset.bottom - 60}px;overflow:hidden;padding:28px 34px 20px;font-size:${portrait ? 21 : 20}px;line-height:1.35`;
  slip.innerHTML = `<h2 class="display" style="margin:0 0 8px;font-size:30px">For grown-ups</h2>
<p><b>What this teaches.</b> ${GROWNUPS.teaches}</p><p><b>One question to talk about.</b> ${GROWNUPS.question}</p><p><b>One thing to do away from the screen.</b> ${GROWNUPS.doThis}</p><p style="font-size:17px"><b>Credits.</b> ${GROWNUPS.credits} ${VOICE_CREDIT}</p>`;
  slip.querySelectorAll('p').forEach((p) => { p.style.margin = '0 0 9px'; });
  const bar = h('div', 'note-bar', el); bar.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 18}px;display:flex;gap:26px;justify-content:center;align-items:flex-start`;
  const wrap = (b) => { const w = h('div', '', bar); w.style.cssText = 'position:relative;width:72px;height:72px'; b.style.position = 'absolute'; w.appendChild(b); return w; };
  let sound; let voice;
  const rebuild = () => {
    sound?.parentNode.remove(); voice?.parentNode.remove(); againW?.remove(); closeW?.remove();
    sound = seal({ name: 'sound', label: 'Sound', icon: s.sound === false ? 'mute' : 'speaker', tone: 'cel', size: 72, onPress: () => { G.setSetting('sound', s.sound === false); rebuild(); } }); wrap(sound);
    voice = seal({ name: 'voice', label: 'Voice', icon: s.voice === false ? 'mute' : 'speaker', tone: 'cel', size: 72, onPress: () => { G.setSetting('voice', s.voice === false); rebuild(); } }); wrap(voice);
    againW = wrap(seal({ name: 'again', label: 'Begin again', icon: 'undo', tone: 'indigo', size: 72, onPress: () => onAgain() }));
    closeW = wrap(seal({ name: 'close', label: 'Close', icon: 'next', tone: 'ver', size: 72, aria: 'Close', onPress: () => G.closeOverlay() }));
  };
  let againW; let closeW; rebuild();
  return { el, name: 'grownups', destroy() { el.remove(); }, update() {} };
}

export function mountConfirm(G, { onYes, onNo }) {
  const el = dim('confirm'); const portrait = G.H > G.W;
  const slip = h('div', 'slip banded', el); slip.style.cssText = `position:absolute;left:50%;top:${portrait ? '22%' : '14%'};transform:translateX(-50%);width:min(620px, ${G.W - 40}px);padding:26px 30px 24px;text-align:center`;
  slip.innerHTML = `<svg viewBox="0 0 300 150" width="300" height="150" aria-hidden="true" style="display:block;margin:0 auto 6px"><g stroke="${PAL.key}" stroke-width="3" stroke-linejoin="round"><path d="M40 110H190L210 130H20Z" fill="${PAL.cedarShade}"/><rect x="40" y="70" width="150" height="42" fill="${PAL.cedar}"/><path d="M70 74H160" stroke="${PAL.cedarShade}"/>
<rect x="60" y="40" width="90" height="26" rx="13" fill="${PAL.paper}"/><path d="M74 53H136" stroke="${PAL.key}" stroke-width="2"/><rect x="66" y="48" width="8" height="10" fill="${PAL.ver}"/></g>
<g transform="translate(246 70)"><rect x="-26" y="-34" width="52" height="64" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3"/><path d="M-26 -14H26M-26 6H26" stroke="${PAL.key}" stroke-width="2"/><rect x="-12" y="-28" width="24" height="10" fill="${PAL.ver}" opacity=".9"/></g></svg><p style="margin:0">${UI.newAsk}</p>`;
  const row = h('div', 'seal-row', el); row.style.cssText = `position:absolute;left:0;right:0;top:${portrait ? '52%' : '62%'};gap:44px`;
  const no = seal({ name: 'keep-story', label: UI.newNo, icon: 'scroll', tone: 'cel', size: 84, onPress: () => { G.speak?.(''); onNo(); } });
  const yes = seal({ name: 'confirm-new', label: UI.newYes, icon: 'undo', tone: 'cel', size: 84, onPress: () => onYes() });
  row.append(no, yes); G.speak(UI.newAsk, 'narrator'); setTimeout(() => no.focus?.(), 50);
  return { el, name: 'confirm', destroy() { el.remove(); }, update() {} };
}
void icon;
