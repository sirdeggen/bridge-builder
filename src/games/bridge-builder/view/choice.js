// The three choices (docs/DESIGN.md 2.4, 6.9 S5): equal celadon cards over the darkened scene. Any choice can be mended.
import { person } from '../art/people.js';
import { icon } from '../art/icons.js';
import { PAL } from '../art/palette.js';
import { CHOICES } from '../story.js';
import { chapterOf } from '../save.js';
import { sceneFor } from './talk.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';
import { bindPress } from '../../../press.js';

const cardArt = (o) => {
  if (o.who) return `<svg viewBox="-40 -150 80 160" width="96" height="120" aria-hidden="true">${person(o.who, { name: 'idle', t: 0 })}${o.icon === 'lantern' ? `<g transform="translate(26 -50)"><ellipse rx="10" ry="12" fill="${PAL.lantern}" stroke="${PAL.key}" stroke-width="2.4"/></g>` : ''}</svg>`;
  return `<svg viewBox="-24 -24 48 48" width="96" height="96" aria-hidden="true" style="margin:12px 0"><g transform="scale(1.15)">${icon(o.icon, 1)}</g></svg>`.replace(PAL.paper, PAL.key).replace(new RegExp(PAL.pink, 'g'), PAL.paper);
};

export async function mountChoice(G, { which, done, id }) {
  const def = CHOICES[which]; const { W, H } = G; const portrait = H > W * 1.05;
  const ch = id ? chapterOf(id) : G.session.at.chapter; const pid = id || (which === 'lantern' ? 'the-lantern-supper' : 'first-plank');
  const built = await sceneFor(G, { id: pid, scene: 'choice' }, {}); void ch;
  const screen = screenEl('choice'); screen.appendChild(built.st.el); const live = liveRegion(screen);
  const dim = h('div', 'dim', screen); dim.style.cssText = 'position:absolute;inset:0;background:rgba(11,20,48,.38);pointer-events:none';
  const home = homeSeal(G); screen.appendChild(home);
  const prompt = h('div', 'slip banded choice-prompt', screen); prompt.textContent = def.prompt.map((p) => p.text).join(' '); prompt.style.cssText += `;position:absolute;left:50%;top:${G.inset.top + (portrait ? 88 : 24)}px;transform:translateX(-50%);width:min(${portrait ? 600 : 760}px,${W - 150}px);font-size:26px;text-align:center;z-index:5`;
  const row = h('div', 'cards', screen); const n = def.options.length; const cw = 140; const ch2 = 176;
  row.style.cssText = `position:absolute;left:0;right:0;${portrait ? `top:${H * 0.28}px;flex-wrap:wrap;` : `top:${H * 0.32}px;`}display:flex;gap:26px;justify-content:center;padding:0 20px`;
  const picked = { done: false };
  def.options.forEach((o, i) => {
    const b = h('button', 'card', row, { type: 'button', 'aria-label': o.label }); b.dataset.btn = `choice:${i + 1}`; b.dataset.choice = o.id;
    b.style.cssText = `width:${cw}px;height:${ch2}px;position:relative;background:var(--cel);border:3px solid var(--key);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:10px 6px 8px;clip-path:polygon(12px 0,calc(100% - 14px) 0,100% 10px,100% calc(100% - 12px),calc(100% - 12px) 100%,10px 100%,0 calc(100% - 10px),0 14px);background-image:var(--paper-tex,none);background-blend-mode:multiply;box-shadow:4px 4px 0 rgba(11,20,48,.4)`;
    b.innerHTML = `${cardArt(o)}<span class="display" style="font-size:22px;line-height:1.1;color:var(--key);text-align:center">${o.label}</span>`;
    bindPress(b, () => {
      if (picked.done) return; picked.done = true; G.unlockAudio(); G.sound.cue('stamp'); G.session.choices[which] = o.id; G.persist(); done(o.id);
    });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') b.click(); });
  });
  live.textContent = prompt.textContent; G.speak(def.prompt.map((p) => p.text).join(' '), def.prompt[0].who === 'luke' ? 'luke' : 'narrator'); void n;
  return { el: screen, name: 'choice', update(dt, t) { built.st.update(dt, t); }, destroy() { built.st.destroy(); screen.remove(); }, rebuild() { G.show(() => mountChoice(G, { which, done, id }), { wipe: false }); }, state: () => ({}) };
}
