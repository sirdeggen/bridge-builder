// Story pictures with a caption or a speech slip and a Next seal (docs/DESIGN.md 6.9 S2, S3, S6).
import { pictureStage, taiko, bigWave, sagi, tama, person, D } from '../art/pictures.js';
import { buildStage } from '../art/stage.js';
import { boardLayout } from '../layout.js';
import { paintBridge } from '../art/bridge.js';
import { seal } from '../art/seal.js';
import { PAL } from '../art/palette.js';
import { CHAPTERS, UI } from '../story.js';
import { puzzleFor, toM, meta as pmeta } from '../puzzles.js';
import { cast } from './cast.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';

const NAMES = { N: '', sagi: 'Old Sagi' };

/** Geometry shared by the prologue panels. */
const geoFor = (W, H, o = {}) => { const portrait = H > W * 1.05; const deckY = H * (portrait ? 0.5 : 0.6); const half = (o.half ?? (portrait ? 0.3 : 0.17)) * W; return { deckY, bankL: W / 2 - half, bankR: W / 2 + half, waterY: deckY + H * 0.1, K: W * (portrait ? 0.1 : 0.08), ox: W / 2 - half }; };

async function prologuePanel(n, W, H) {
  const portrait = H > W * 1.05; const g = geoFor(W, H, { half: n === 1 ? (portrait ? 0.38 : 0.26) : n === 5 ? 0.34 : undefined }); const sc = portrait ? W * 0.0019 : H * 0.0016;
  const world = n === 4 ? 3 : 1; const place = n === 1 || n === 4 ? 'river' : 'asa';
  const st = await pictureStage({ world, W, H, geo: g, place, name: `p${n}`, fg: 'bamboo' });
  const live = []; const bridgeH = H * (portrait ? 0.1 : 0.15);
  if (n === 2) { st.put(taiko(g.bankL - 6, g.bankR + 6, g.deckY - 4, bridgeH)); st.put(D.lanternPaper(W / 2, g.deckY - bridgeH - 66, H * 0.05, true)); st.put(`<circle cx="${W / 2}" cy="${g.deckY - bridgeH - 60}" r="${H * 0.1}" fill="${PAL.lantern}" opacity=".28"/>`); }
  if (n === 3) { st.put(bigWave(W * (portrait ? 0.62 : 0.7), g.waterY + 40, portrait ? 0.7 : H / 800 * 0.95)); st.put(taiko(g.bankL - 6, g.bankR + 6, g.deckY - 4, bridgeH)); const mx = W / 2; const by = g.deckY - bridgeH - 6; live.push(st.put(person('luke', { name: 'idle', t: 1, look: -1, dir: -1 }), `translate(${mx - 38 * sc * 1.2} ${by}) scale(${sc * (portrait ? 0.95 : 1.25)})`), st.put(person('olivia', { name: 'idle', t: 2, look: 1, dir: 1 }), `translate(${mx + 38 * sc * 1.2} ${by}) scale(${sc * (portrait ? 0.95 : 1.25)})`)); }
  if (n === 4) { st.put(taiko(g.bankL - 6, g.bankR + 6, g.deckY - 4, bridgeH, { broken: true })); }
  if (n === 5) { st.put(sagi({ name: 'idle', t: 0 }), `translate(${W * 0.62} ${g.deckY + 4}) scale(${sc * 1.5})`); st.put(person('audrey', { name: 'idle', t: 0, dir: -1 }), `translate(${W * 0.4} ${g.deckY + 8}) scale(${sc * 1.5})`); st.put(tama({ name: 'idle', t: 0 }), `translate(${W * 0.31} ${g.deckY + 6}) scale(${sc * 0.9})`); }
  if (n === 1) { st.put(`<g opacity=".9">${D.stoneLantern(g.bankR + W * 0.02, g.deckY, sc * 1.3, true)}</g>`); }
  return { st, g, sc, deckY: g.deckY };
}

export async function sceneFor(G, ctx, beat) {
  const { W, H } = G; const id = ctx.id; const pz = G.puzzleNow(id || 'first-plank');
  const lay = boardLayout(pz, W, H, G.inset, true); const storm = beat?.scene === 'storm';
  const st = await buildStage({ world: pz.chapter || 1, W: lay.pan ? lay.stageW : W, H, pz, lay, place: pmeta(pz.id).place, storm, lit: storm, name: `talk:${pz.id}` });
  const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'live'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.style.pointerEvents = 'none'; st.board.appendChild(svg);
  const put = (markup, tf) => { const g = document.createElementNS(NS, 'g'); if (tf) g.setAttribute('transform', tf); g.innerHTML = markup; svg.appendChild(g); return g; };
  return { st, lay, pz, svg, put };
}

let mounts = 0;
export async function mountTalk(G, { beats, ctx, done, onIndex }) {
  const uid = ++mounts;
  const { W, H } = G; const portrait = H > W * 1.05; const screen = screenEl('talk'); const live = liveRegion(screen);
  let index = Math.min(ctx.index || 0, beats.length - 1); let current = null; let busy = false; let lastDraw = 0; let tNow = 0;
  const sceneKey = (b) => (ctx.scene === 'prologue' ? `p${(b.panel || 'p1').slice(1)}` : b.scene === 'storm' ? 'storm' : b.opener ? `open${b.opener}` : 'puzzle');
  const ui = h('div', 'talk-ui', screen); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  const home = homeSeal(G); ui.appendChild(home); home.style.pointerEvents = 'auto';
  const next = seal({ name: 'talk-next', label: UI.next, icon: 'next', tone: 'ver', size: 84, onPress: () => advance() }); next.style.right = `${G.inset.right + 18}px`; next.style.bottom = `${G.inset.bottom + 40}px`; next.style.pointerEvents = 'auto'; ui.appendChild(next);
  if (ctx.scene === 'prologue') { const skip = seal({ name: 'skip', label: UI.skip, icon: 'skip', tone: 'indigo', size: 64, onPress: () => finish() }); skip.style.right = `${G.inset.right + 14}px`; skip.style.top = `${G.inset.top + 10}px`; skip.style.pointerEvents = 'auto'; ui.appendChild(skip); }
  const slipEl = h('div', 'talk-slip slip banded', ui); slipEl.style.pointerEvents = 'auto'; slipEl.setAttribute('role', 'button'); slipEl.tabIndex = 0;
  slipEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (current) G.speak(current.text, current.who); });
  const opener = h('div', 'opener hidden', ui); let openerTimer = 0;

  function placeSlip(b) {
    const caption = b.who === 'N' || !b.who; const speaker = b.who;
    slipEl.className = `talk-slip slip banded ${caption ? 'caption' : 'speech'}`; slipEl.style.fontSize = `${portrait ? 25 : 27}px`;
    const bottomRoom = G.inset.bottom + 30;
    const phone = W < 520;
    if (caption) { slipEl.style.left = `${G.inset.left + (phone ? 12 : 24)}px`; slipEl.style.width = phone ? `${W - G.inset.left - G.inset.right - 24}px` : `${W - G.inset.left - G.inset.right - 48 - 110}px`; slipEl.style.bottom = `${bottomRoom + (phone ? 104 : 4)}px`; slipEl.style.top = 'auto'; slipEl.style.transform = 'none'; }
    else {
      const sx = ctx.scene === 'prologue' && b.panel === 'p3' ? (speaker === 'luke' ? W * 0.36 : W * 0.64) : (speaker === 'sagi' ? W * 0.72 : W * 0.3);
      slipEl.style.width = `${Math.min(portrait ? 400 : 440, W * 0.46)}px`; slipEl.style.left = `${Math.max(14, Math.min(W - 14 - Math.min(440, W * 0.46), sx - Math.min(220, W * 0.23)))}px`; slipEl.style.top = 'auto'; slipEl.style.bottom = `${bottomRoom + (portrait ? H * 0.31 : H * 0.27) + 0}px`; slipEl.style.transform = 'none';
    }
  }

  async function show(i, first = false) {
    busy = true; const b = beats[i]; const key = sceneKey(b);
    if (!current || current.key !== key) {
      const keep = current; let built;
      if (ctx.scene === 'prologue') built = await prologuePanel(Number(key.slice(1)), W, H);
      else built = await sceneFor(G, ctx, b);
      screen.insertBefore((built.st).el, ui); keep?.st.destroy(); current = { key, ...built };
      if (!built.svg) built.svg = built.st.svg; if (!built.put) built.put = built.st.put;
      stageChars(b);
    }
    current.text = b.text; current.who = b.who; placeSlip(b); slipEl.innerHTML = `${NAMES[b.who] ? `<b class="who">${NAMES[b.who]}</b> ` : (cast(b.who)?.name && b.who !== 'N' ? `<b class="who">${cast(b.who).name}</b> ` : '')}${b.text}`;
    ui.querySelectorAll('.bubble').forEach((n) => n.remove());
    if (ctx.scene === 'prologue' && key === 'p3') for (const [who, x] of [['luke', portrait ? 0.3 : 0.28], ['olivia', portrait ? 0.7 : 0.72]]) { const bb = h('div', 'bubble slip', ui); bb.textContent = 'I hung it first!'; bb.style.cssText += `;position:absolute;left:${W * x}px;top:${(portrait ? H * 0.1 : H * 0.045) + (who === 'olivia' ? 20 : 0)}px;transform:translateX(-50%);font-size:${portrait ? 20 : 22}px;padding:8px 14px;white-space:nowrap;z-index:7`; }
    const isOpener = !!b.opener; opener.classList.toggle('hidden', !isOpener);
    if (isOpener) { const c = CHAPTERS[b.opener]; opener.innerHTML = `<div class="open-seal">${b.opener}</div><div class="open-txt"><div class="open-name display">${c.name}</div><div class="open-place">${c.place}</div></div>`; opener.classList.remove('away'); clearTimeout(openerTimer); openerTimer = setTimeout(() => opener.classList.add('away'), 3600); G.sound.cue('breath', b.opener % 2); }
    live.textContent = b.text; G.speak(b.text, b.who);
    const upcoming = beats.slice(i + 1, i + 3).map((x) => x.text).filter(Boolean); if (upcoming.length) G.prepare(upcoming);
    if (b.word) G.session.words.includes(b.word) || (G.session.words.push(b.word), G.persist());
    onIndex?.(i); busy = false; void first;
  }
  function stageChars(b) {
    const c = current; if (ctx.scene === 'prologue') { c.chars = []; return; } const pz = c.pz; const lay = c.lay; const K = lay.K; const sc = K / 100; const y = lay.oy + 6 * sc;
    c.actors = [];
    const sa = { x: Math.max(50, lay.ox - K * 0.6), y }; const speakerX = Math.min(W - 60, lay.ox + (pz.banks[1] * K) * 0.0 + K * 0.2);
    void speakerX;
    const sg = c.put('', ''); const edge = Math.max(70, W * 0.12); const lx = Math.max(edge, lay.ox + pz.banks[0] * K - K * 0.5); const rx = Math.min(W - edge, lay.ox + pz.banks[1] * K + K * 0.7); c.bank = { lx, rx };
    c.actors.push({ el: sg, kind: 'sagi', x: rx, y, s: 0.8 * sc * 1.25 });
    if (b.scene === 'storm') {
      const snap = G.stormSnapshot(); const dpz = { ...pz, fixed: toM(snap.fixed) }; const map = (x, yy) => ({ x: lay.ox + x * K, y: lay.oy - yy * K }); paintBridge(c.svg, dpz, [], map, K, { fixedWeathered: true });
      c.actors.push({ el: c.put('', ''), kind: 'person', who: 'daddy', x: lx, y, s: 1.1 * sc * 1.25 }); c.actors.push({ el: c.put('', ''), kind: 'person', who: 'audrey', x: rx - K * 0.9, y, s: sc * 1.2 });
    } else if (ctx.scene === 'after') {
      const members = toM(G.session.bridges[ctx.id] || []); const map = (x, yy) => ({ x: lay.ox + x * K, y: lay.oy - yy * K }); const own = pz.fixed ? { ...pz } : pz; paintBridge(c.svg, own, ctx.id === 'the-storm' ? members : members, map, K, { lacquer: true });
      const sp = b.who && b.who !== 'N' && b.who !== 'sagi' ? b.who : pmeta(ctx.id).who; c.actors.push({ el: c.put('', ''), kind: 'person', who: sp, x: rx - K * 1.05, y, s: Math.min(sc * 1.25, H * 0.0017), glad: true });
    } else {
      const sp = b.who && b.who !== 'N' && b.who !== 'sagi' ? b.who : pmeta(ctx.id || 'first-plank').who; c.actors.push({ el: c.put('', ''), kind: 'person', who: sp, x: lx, y, s: sc * 1.3 });
      c.actors.push({ el: c.put('', ''), kind: 'tama', x: rx + K * 0.3, y, s: sc * 0.8 });
    }
  }
  function drawActors(t) { const c = current; if (!c?.actors) return; const speaker = beats[index]?.who; for (const a of c.actors) { a.el.setAttribute('transform', `translate(${a.x} ${a.y}) scale(${a.s})`); if (a.kind === 'sagi') a.el.innerHTML = sagi({ name: speaker === 'sagi' ? 'speaking' : 'idle', t: t / 1000, dir: -1 }); else if (a.kind === 'tama') a.el.innerHTML = tama({ name: 'idle', t: t / 1000, dir: -1 }); else a.el.innerHTML = person(a.who, { name: poseFor(a, speaker, beats[index]?.text || ''), t: t / 1000, dir: 1 }); } }
  /** What a person does while a line is said: the speaker bows to thank, points to show, ponders a question, otherwise waves; the glad stay glad. */
  function poseFor(a, speaker, text) {
    const mix = [...text].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
    if (a.glad) return ['glad', 'cheer1', 'proud'][(mix + a.who.length) % 3]; if (speaker !== a.who) return ['idle', 'clasp'][(mix >> 3) % 2];
    if (/thank|sorry/i.test(text)) return 'bow'; if (/\?\s*$/.test(text)) return 'think'; if (/\b(look|there|see|over here|this way|here)\b/i.test(text)) return 'point'; return ['wave', 'proud', 'cheer1', 'clasp'][mix % 4];
  }
  function advance() { if (busy || G.transition) return; if (index + 1 >= beats.length) return finish(); index++; show(index); }
  function finish() { if (busy) return; G.speak?.(''); done(); }
  await show(index, true);
  return {
    el: screen, name: 'talk', talkInfo: () => ({ index, total: beats.length, id: uid }), update(dt, t) { tNow = t; current?.st.update(dt, t); if (t - lastDraw > 90) { lastDraw = t; drawActors(t); } }, destroy() { clearTimeout(openerTimer); current?.st.destroy(); screen.remove(); },
    rebuild() { G.show(() => mountTalk(G, { beats, ctx: { ...ctx, index }, done, onIndex }), { wipe: false }); }, state: () => ({}),
  };
}
