// Her scroll: an emaki of the river road, one painting per chapter, every bridge drawn as she built it (docs/DESIGN.md 5.1, 6.9 S7, S8, S13).
import { bake } from '../art/bake.js';
import { panelSvg, siteGeometry, SITES } from '../art/panel.js';
import { paintBridge } from '../art/bridge.js';
import { paperLayer } from '../art/stage.js';
import { WORLD } from '../art/scene.js';
import { lanternPaper } from '../art/dress.js';
import { person, sagi, tama } from '../art/people.js';
import { seal } from '../art/seal.js';
import { icon } from '../art/icons.js';
import { PAL } from '../art/palette.js';
import { svgEl } from '../art/pieces.js';
import { assemble, solve, pieceUse } from '../truss.js';
import { exaggeration, poseOf, roadOf, loadsAt, bow as bowOf } from '../verdict.js';
import { ORDER, chapterPuzzles, puzzleFor, toM, meta as pmeta, hydrate, puzzleById } from '../puzzles.js';
import { CHAPTERS, UI, WORDS, WORD_ORDER, REST, CHOICES, LANTERN_AFTER, END, P, MEND } from '../story.js';
import { nextPuzzle, chapterOf } from '../save.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';
import { ease } from '../../../kit/motion.js';

const NS = 'http://www.w3.org/2000/svg';

export async function mountMap(G, o = {}) {
  const { W, H } = G; const s = G.session; const portrait = H > W * 1.05; const mode = o.mode || 'visit';
  const next = nextPuzzle(s.done);
  const reached = mode === 'ending' ? 6 : mode === 'rest' ? o.chapter : (s.started ? Math.max(1, ...s.done.map(chapterOf), next ? chapterOf(next) : 6) : 1);
  const panels = Array.from({ length: reached }, (_, i) => i + 1);
  const pw = W; const ph = portrait ? Math.round(H * 0.7) : H; const axis = portrait ? 'y' : 'x'; const rod = 26;
  const screen = screenEl(`map ${mode}`); const live = liveRegion(screen);
  const view = h('div', 'viewport', screen); view.style.cssText = 'position:absolute;inset:0;overflow:hidden;background-color:#0A2742;background-image:radial-gradient(ellipse at 50% 40%, rgba(45,106,159,.35), transparent 70%), repeating-linear-gradient(45deg, rgba(141,181,209,.07) 0 2px, transparent 2px 14px), repeating-linear-gradient(-45deg, rgba(141,181,209,.07) 0 2px, transparent 2px 14px)';
  const strip = h('div', 'strip', view); strip.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform';
  const lenOf = () => panels.length * (axis === 'x' ? pw : ph) + rod * 2;
  const origin = (i) => (axis === 'x' ? { x: rod + i * pw, y: 0 } : { x: 0, y: rod + i * ph });
  const stripW = axis === 'x' ? lenOf() : pw; const stripH = axis === 'x' ? ph : lenOf();
  strip.style.width = `${stripW}px`; strip.style.height = `${stripH}px`;
  const roll = (at) => { const r = h('div', 'rod', strip); const vertical = axis === 'x'; r.style.cssText = `position:absolute;${vertical ? `left:${at}px;top:0;width:${rod}px;height:${ph}px` : `top:${at}px;left:0;height:${rod}px;width:${pw}px`};background:linear-gradient(${vertical ? '90deg' : '180deg'}, #2a1d18, #6b4a2b 45%, #2a1d18);border:3px solid ${PAL.key};z-index:3`; const curl = h('div', '', r); curl.style.cssText = `position:absolute;${vertical ? 'top:0;bottom:0;left:6px;width:10px' : 'left:0;right:0;top:6px;height:10px'};background:${PAL.paper};opacity:.9`; };
  roll(0); roll(lenOf() - rod);

  // ---- panels ----
  const sitesByPanel = new Map(); const panelEls = new Map(); const bridgeSvgs = new Map(); const zones = []; const lanterns = []; const actors = [];
  const pzOf = (id) => (id === 'a-truss-for-the-cart' && s.done.includes('the-storm') ? puzzleFor('the-storm', s.storm, s.bridges) : puzzleFor(id, s.storm, s.bridges));
  const doneIn = (c) => chapterPuzzles(c).filter((id) => s.done.includes(id) || (id === 'the-storm' && false));
  const siteIds = (c) => (c === 3 ? ['the-square-that-leans', s.done.includes('the-storm') ? 'a-truss-for-the-cart' : 'a-truss-for-the-cart'] : Object.keys(SITES[c])).filter((id) => s.done.includes(id) || (id === 'a-truss-for-the-cart' && s.done.includes('the-storm')) || (replayShow(id)));
  const replayShow = (id) => (mode === 'visit' && false && id);
  for (const c of panels) {
    const ids = siteIds(c); const sites = siteGeometry(c, pw, ph, (id) => hydrate(puzzleById(id)), ids, mode === 'visit' ? 0 : 0.17, mode === 'rest' ? 0.72 : 1);
    sitesByPanel.set(c, sites);
    const el = h('div', 'panel', strip); const org = origin(c - 1); el.style.cssText = `position:absolute;left:${org.x}px;top:${org.y}px;width:${pw}px;height:${ph}px;overflow:hidden`;
    panelEls.set(c, el);
    const mist = h('div', 'ink', el); void mist;
  }
  const bakePanel = async (c) => {
    const el = panelEls.get(c); const sites = sitesByPanel.get(c); const out = panelSvg(c, pw, ph, sites);
    const [ca, cb] = await Promise.all([bake(`pa:${c}`, pw, ph, out.a, { dpr: 1, once: true }), bake(`pb:${c}`, pw, ph, out.b, { dpr: 1, once: true })]);
    for (const cv of [ca, cb]) { cv.style.position = 'absolute'; cv.style.left = '0'; cv.style.top = '0'; el.appendChild(cv); }
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', pw); svg.setAttribute('height', ph); svg.setAttribute('viewBox', `0 0 ${pw} ${ph}`); svg.style.cssText = 'position:absolute;left:0;top:0'; el.appendChild(svg); bridgeSvgs.set(c, svg);
    for (const st of sites) drawSite(c, st, svg);
    el.dataset.ready = '1'; if (mode === 'rest' && c === o.chapter) addPeople(c, svg);
    if (mode === 'ending' && c === 6) addProcession(svg, sites[0]);
  };
  function drawSite(c, st, svg) {
    const pz = st.pz.id === 'a-truss-for-the-cart' && s.done.includes('the-storm') ? pzOf('the-storm') : st.pz; const id = st.id;
    const bridge = (pz.id === 'the-storm' ? s.bridges['the-storm'] : s.bridges[id]); const members = bridge ? toM(bridge) : (pz.solutions[0] || []);
    const map = (x, y) => ({ x: st.ox + x * st.K, y: st.deckY - y * st.K });
    let bandage = null; if (pz.id === 'the-storm') bandage = new Set(members.map((m) => `${m.kind}:${[m.a, m.b].sort().join('|')}`));
    const g = svgEl('g', {}, svg); const paint = paintBridge(g, pz, members, map, Math.max(40, st.K), { lacquer: true, bandage, fixedWeathered: false });
    const all = [...(pz.fixed || []).map((q) => ({ ...q, fixed: true })), ...members]; const model = assemble(pz, all); const road = roadOf(pz, model, all);
    // a lantern on a post, lit (Olivia's at the note bridge burns low until the note is mended)
    const lx = st.x0 - Math.min(26, st.K * 0.35); const low = id === 'meet-in-the-middle' && s.choices.note === 'carried' && !s.choices.mended;
    const lg = svgEl('g', {}, svg); lg.innerHTML = `<path d="M${lx} ${st.deckY}V${st.deckY - st.K * 0.9}h${st.K * 0.3}" stroke="${PAL.key}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${lx} ${st.deckY}V${st.deckY - st.K * 0.9}h${st.K * 0.3}" stroke="#6b4a2b" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    const lan = svgEl('g', { transform: `translate(${lx + st.K * 0.3} ${st.deckY - st.K * 0.9 + 22})` }, svg); const r = Math.max(11, st.K * 0.19) * (low ? 0.7 : 1);
    lan.innerHTML = `<circle r="${r * 2.6}" fill="${low ? PAL.pale : PAL.lantern}" opacity="${low ? 0.1 : 0.3}"/>${lanternPaper(0, 0, r, true).replace(PAL.lantern, low ? '#E9E2B5' : PAL.lantern)}`;
    lanterns.push({ el: lan, r, low, ph: Math.random() * 6, base: { x: lx + st.K * 0.3, y: st.deckY - st.K * 0.9 + 22 } });
    const z = { id, c, x0: st.x0, x1: st.x1, y0: st.deckY - st.K * 3, y1: st.deckY + st.K * 1.6, st, pz, members, paint, all, model, road, map, k: exaggeration(pz.sagLimit) };
    zones.push(z);
  }
  function addPeople(c, svg) {
    const sites = sitesByPanel.get(c); const st = sites.slice(-1)[0]; if (!st) return; const ids = chapterPuzzles(c);
    const who = [...new Set(ids.flatMap((id) => [pmeta(id).who, pmeta(id).receiver]))].filter((w) => w && w !== 'audrey').slice(0, 2);
    const left = { a: 10, b: sites[0].x0 - 8 }; const right = { a: st.x1 + 8, b: pw - 10 }; const baseSc = Math.max(0.6, Math.min(1.5, ph / 500));
    const place = (spot, grp, y) => {
      const room = spot.b - spot.a; if (room < 60 || !grp.length) return; const per = 58; const sc = Math.min(baseSc, room / (grp.length * per + 14));
      grp.forEach((w, i) => { const g = svgEl('g', {}, svg); const x = spot.a + (i + 0.5) * (room / grp.length); const a = w === 'sagi' ? { kind: 'sagi', s: sc * 0.66 } : w === 'tama' ? { kind: 'tama', s: sc * 0.6 } : { who: w, s: sc }; actors.push({ el: g, x, y: y - 2, ...a }); });
    };
    if (portrait) { place(left, ['audrey', 'sagi'], sites[0].deckY); place(right, who, st.deckY); } else { place(left, ['audrey'], sites[0].deckY); place(right, ['sagi', ...who], st.deckY); }
  }
  function addProcession(svg, st) {
    if (!st) return; const bearers = s.choices.lantern ? ['audrey', 'mia', 'bella', 'hugh', 'mommy', 'daddy', 'tristan'] : ['luke', 'olivia', 'audrey', 'mia', 'bella', 'hugh', 'mommy']; const sc = Math.max(0.5, st.K / 100) * 0.9; const choice = s.choices.lantern;
    bearers.forEach((w, i) => { const g = svgEl('g', {}, svg); actors.push({ el: g, who: w, x: st.ox + (1.2 + i * 0.95) * st.K, y: st.deckY - 8 * sc, s: sc, lantern: true, glad: true }); });
    const cx = st.ox + 4 * st.K; const g = svgEl('g', {}, svg); const top = st.deckY - st.K * 2.3;
    const lx = choice === 'olivia' ? cx + st.K * 0.55 : cx - st.K * 0.55; const rail = (x) => `<path d="M${x} ${st.deckY - 6}L${x + (x < cx ? 10 : -10)} ${top + st.K * 0.5}" stroke="${PAL.key}" stroke-width="8" stroke-linecap="round"/><path d="M${x} ${st.deckY - 6}L${x + (x < cx ? 10 : -10)} ${top + st.K * 0.5}" stroke="#8a6a46" stroke-width="4.4" stroke-linecap="round"/>`;
    let ladder = ''; if (choice === 'luke' || choice === 'olivia') { ladder = rail(lx - 14) + rail(lx + 14); for (let y = top + st.K * 0.7; y < st.deckY - 20; y += st.K * 0.3) ladder += `<path d="M${lx - 14} ${y}H${lx + 14}" stroke="${PAL.key}" stroke-width="4"/>`; }
    g.innerHTML = `${ladder}<path d="M${cx - st.K * 0.5} ${top - st.K * 0.5}H${cx + st.K * 0.5}" stroke="${PAL.key}" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${top}" r="${st.K * 0.9}" fill="${PAL.lantern}" opacity=".28"/>${lanternPaper(cx, top, st.K * 0.34, true)}`;
    if (choice === 'luke') actors.push({ el: svgEl('g', {}, svg), who: 'luke', x: lx, y: top + st.K * 0.5, s: sc * 0.7, glad: true });
    if (choice === 'olivia') actors.push({ el: svgEl('g', {}, svg), who: 'olivia', x: lx, y: top + st.K * 0.5, s: sc * 0.7, glad: true });
    if (choice === 'both') { actors.push({ el: svgEl('g', {}, svg), who: 'luke', x: cx - st.K * 0.42, y: top + st.K * 0.9, s: sc * 0.65, glad: true }); actors.push({ el: svgEl('g', {}, svg), who: 'olivia', x: cx + st.K * 0.42, y: top + st.K * 0.9, s: sc * 0.65, glad: true }); }
  }

  // ---- scroll state ----
  let scroll = 0; let vel = 0; let drag = null; let zoom = null; let anim = null; const maxScroll = () => Math.max(0, lenOf() - (axis === 'x' ? W : H));
  const target = o.chapter ? Math.max(0, Math.min(maxScroll(), rod + (o.chapter - 1) * (axis === 'x' ? pw : ph) - (axis === 'x' ? 0 : (H - ph) / 2))) : (mode === 'ending' ? maxScroll() : Math.max(0, Math.min(maxScroll(), rod + (reached - 1) * (axis === 'x' ? pw : ph) - (axis === 'x' ? 0 : (H - ph) / 2))));
  scroll = target; if (mode === 'visit' && !o.chapter && reached === 1) scroll = Math.min(rod, maxScroll());
  const applyView = () => {
    if (zoom) strip.style.transform = `translate(${zoom.tx}px, ${zoom.ty}px) scale(${zoom.s})`;
    else strip.style.transform = axis === 'x' ? `translate(${-scroll}px, 0)` : `translate(0, ${-scroll}px)`;
  };
  applyView();
  const tweenTo = (to, ms, done) => { anim = { from: scroll, to, t: 0, ms, done }; };
  const settle = () => { const unit = axis === 'x' ? pw : ph; const idx = Math.round((scroll - rod + (axis === 'x' ? 0 : -(H - ph) / 2 * 0)) / unit); const t = Math.max(0, Math.min(maxScroll(), rod + idx * unit - (axis === 'x' ? 0 : (H - ph) / 2))); if (Math.abs(t - scroll) > 1) tweenTo(t, 240); };

  // ---- paper, evening light, the frame ----
  const paper = h('div', 'paper-host', screen); paper.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:6'; paperLayer(W, H).then((cv) => { cv.style.opacity = '.55'; paper.appendChild(cv); });
  if (mode === 'rest' || mode === 'ending') { const ev = h('div', 'evening', screen); ev.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(180deg, rgba(10,39,66,.46), rgba(29,43,99,.12) 45%, rgba(242,184,166,.16))`; }
  const home = homeSeal(G); screen.appendChild(home); home.style.zIndex = '20';
  const ui = h('div', 'mapui', screen); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:12';
  const caption = h('div', 'slip banded caption hidden', ui); caption.style.cssText = `position:absolute;left:${G.inset.left + 24}px;right:${G.inset.right + 24}px;bottom:${G.inset.bottom + (mode === 'visit' ? 176 : 150)}px;font-size:${W < 520 ? 21 : 26}px;padding:${W < 520 ? 18 : 22}px 22px 10px;pointer-events:auto`;
  caption.addEventListener('pointerdown', () => { if (caption.textContent) G.speak(caption.textContent, 'narrator'); });
  const say = (text, who = 'sagi', word = null) => { caption.classList.remove('hidden'); caption.textContent = text; live.textContent = text; G.speak(text, who); if (word && !s.words.includes(word) && (word !== 'compression' || s.seen?.squeeze)) { s.words.push(word); G.persist(); drawWords(); } };

  // chapter rail: one lantern seal per reached chapter
  const rail = h('div', 'rail', ui); rail.style.cssText = portrait ? `position:absolute;right:${G.inset.right + 8}px;top:${G.inset.top + 92}px;display:flex;flex-direction:column;gap:14px` : `position:absolute;left:0;right:0;top:${G.inset.top + 8}px;display:flex;gap:12px;justify-content:center`;
  if (mode === 'visit' && !o.focus) panels.forEach((c) => { const b = seal({ name: `chapter:${c}`, aria: `Chapter ${c}, ${CHAPTERS[c].name}`, icon: 'lantern', tone: 'indigo', size: 64, noLabel: true, onPress: () => { G.sound.cue('chime'); leaveZoom(); tweenTo(Math.max(0, Math.min(maxScroll(), rod + (c - 1) * (axis === 'x' ? pw : ph) - (axis === 'x' ? 0 : (H - ph) / 2))), 520); } }); b.style.position = 'relative'; b.style.pointerEvents = 'auto'; const n = h('span', 'num', b); n.textContent = String(c); n.style.cssText = 'position:absolute;left:0;right:0;bottom:6px;text-align:center;font:700 17px "Shippori Mincho",serif;color:#F4EEDC;-webkit-text-stroke:3px #0B1430;paint-order:stroke fill;pointer-events:none'; rail.appendChild(b); });

  // word seals along the margin
  const words = h('div', 'words', ui); words.style.cssText = `position:absolute;left:${G.inset.left + 10}px;right:${G.inset.right + 10}px;bottom:${G.inset.bottom + 8}px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;pointer-events:none;padding:8px 6px;`;
  function drawWords() {
    words.innerHTML = ''; if (mode !== 'visit' || o.focus) return;
    for (const id of WORD_ORDER.filter((w) => s.words.includes(w))) { const wd = WORDS[id]; const b = seal({ name: `word:${id}`, aria: `${wd.word}. ${wd.text}`, icon: 'arch', tone: 'ver', size: 64, noLabel: true, art: `<text y="9" text-anchor="middle" font-family="Shippori Mincho" font-weight="700" font-size="21" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3" paint-order="stroke">${wd.word.slice(0, 3)}</text>`, onPress: () => { G.sound.cue('chime'); say(wd.text, 'sagi'); } }); b.style.position = 'relative'; b.style.pointerEvents = 'auto'; words.appendChild(b); }
  }
  drawWords();

  // the three equal seals of a resting scene
  function restButtons() {
    const small = W < 520; const L = (full, short) => (small ? short : full);
    const row = h('div', 'seal-row rest-row', ui); row.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 40}px;gap:${portrait ? 26 : 56}px;pointer-events:none`;
    const add = (b) => { b.style.position = 'relative'; b.style.pointerEvents = 'auto'; row.appendChild(b); return b; };
    if (mode === 'rest') {
      add(seal({ name: 'stay', label: L(UI.restStay, 'Look'), aria: UI.restStay, icon: 'stay', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => { G.unlockAudio(); stay(); } }));
      add(seal({ name: 'next-chapter', label: L(UI.restNext, 'Next'), aria: UI.restNext, icon: 'next', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => { G.unlockAudio(); G.nextChapter(); } }));
      add(seal({ name: 'free', label: L(UI.restFree, 'Free'), aria: UI.restFree, icon: 'brush', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => { G.unlockAudio(); G.openWorkshop({ kind: 'rest', chapter: o.chapter }); } }));
    } else if (mode === 'ending') {
      add(seal({ name: 'stay', label: L(UI.restStay, 'Look'), aria: UI.restStay, icon: 'stay', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => stay() }));
      add(seal({ name: 'free', label: L(UI.restFree, 'Free'), aria: UI.restFree, icon: 'brush', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => G.openWorkshop({ kind: 'ending' }) }));
      add(seal({ name: 'end-home', label: UI.endHome, icon: 'torii', tone: 'indigo', iconCol: PAL.ver, size: 84, onPress: () => G.openTitle() }));
    }
    return row;
  }
  let rest = null;
  if (mode === 'rest' || mode === 'ending') rest = restButtons();
  function stay() { if (!rest) return; rest.classList.add('hidden'); caption.classList.add('hidden'); const back = seal({ name: 'back', label: UI.back, icon: 'back', tone: 'cel', size: 72, onPress: () => { back.remove(); rest.classList.remove('hidden'); } }); back.style.cssText += `;right:${G.inset.right + 14}px;bottom:${G.inset.bottom + 44}px;pointer-events:auto`; ui.appendChild(back); }
  // visit mode buttons
  let visitRow = null;
  function leaveZoom() { if (!zoom) return; zoom = null; if (visiting?.walker) { visiting.walker.remove(); visiting.walker = null; } visiting = null; visitRow?.remove(); visitRow = null; applyView(); }
  function openVisit(z) {
    if (zoom) return; const st = z.st; const gw = st.x1 - st.x0; const sc = Math.max(1, Math.min(3.2, (axis === 'x' ? W : W) * 0.8 / gw)); const org = origin(z.c - 1);
    const bx = org.x + (st.x0 + st.x1) / 2; const by = org.y + st.deckY; const tx = W / 2 - sc * bx; const ty = H * (portrait ? 0.42 : 0.5) - sc * by;
    const from = { s: 1, tx: axis === 'x' ? -scroll : 0, ty: axis === 'y' ? -scroll : 0 }; const to = { s: sc, tx, ty }; anim = { zoomFrom: from, zoomTo: to, t: 0, ms: 600, z };
    visitRow = h('div', 'seal-row', ui); visitRow.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 44 + (words.childElementCount ? 84 : 0)}px;gap:40px;pointer-events:none`;
    const imp = seal({ name: 'improve', label: UI.improve, icon: 'brush', tone: 'ver', size: 84, onPress: () => { G.unlockAudio(); G.improve(z.id); } }); const bk = seal({ name: 'back', label: UI.back, icon: 'back', tone: 'cel', size: 84, onPress: () => { if (o.focus) G.openScroll(o.back || {}); else leaveZoom(); } });
    for (const b of [imp, bk]) { b.style.position = 'relative'; b.style.pointerEvents = 'auto'; visitRow.appendChild(b); }
    visiting = z; walkT = 0;
    G.sound.cue('chime');
  }
  let visiting = null; let walkT = -1; let poke0 = null;
  if (mode === 'visit' && o.from === 'board') { /* back to the board with the Home seal and the scroll's own top bar only */ }
  if (o.from && !o.focus) { const bk = seal({ name: 'close', label: UI.back, icon: 'back', tone: 'cel', size: 72, onPress: () => { if (o.from === 'board') G.playStage(); else if (o.from === 'replay') G.leaveReplay(); else if (o.from === 'scroll') G.openScroll(o.back || {}); else G.openTitle(); } }); bk.style.cssText += `;right:${G.inset.right + 14}px;top:${G.inset.top + 8}px;pointer-events:auto`; if (portrait) bk.style.top = `${G.inset.top + 8}px`; ui.appendChild(bk); }
  if (mode === 'ending') { const dn = h('div', 'done-seal', ui); dn.innerHTML = '<svg viewBox="-50 -50 100 100" width="100" height="100" aria-hidden="true"><rect x="-38" y="-38" width="76" height="76" fill="#D9432A" stroke="#0B1430" stroke-width="4" transform="rotate(3)"/><path d="M-26 22Q0 -24 26 22" fill="none" stroke="#F4EEDC" stroke-width="6" stroke-linecap="round" transform="rotate(3)"/><text y="-16" text-anchor="middle" font-family="Shippori Mincho" font-weight="700" font-size="20" fill="#F4EEDC" transform="rotate(3)">done</text></svg>'; dn.style.cssText = `position:absolute;right:${G.inset.right + 18}px;top:${G.inset.top + 18}px;opacity:0;transform:scale(1.5) rotate(3deg);transition:transform 160ms ease-out, opacity 160ms;pointer-events:none`; setTimeout(() => { dn.style.opacity = '.96'; dn.style.transform = 'scale(1) rotate(3deg)'; G.sound.cue('stamp'); }, 1600); }
  if (mode === 'rest' || mode === 'ending') { const lines = mode === 'rest' ? [...(REST[o.chapter] || []), ...(o.chapter === 5 && s.choices.note && s.choices.note !== 'carried' ? MEND.other : [])] : END; if (lines.length) { let i = 0; const run = () => { const l = lines[i]; say(l.text, l.who === 'N' ? 'N' : 'sagi', l.word); i++; if (i < lines.length) setTimeout(run, 3800); }; setTimeout(run, 700); } }

  // ---- the poke (docs/DESIGN.md 3.5) on a bridge she is visiting ----
  let poking = null;
  function pokeAt(z, cx, cy) {
    if (!z.road) return; const org = origin(z.c - 1); const px = (cx - zoom.tx) / zoom.s - org.x; const py = (cy - zoom.ty) / zoom.s - org.y; const { polyline, cum } = z.road; let best = null; let bd = 1e9;
    const at = (ni) => z.map(z.model.nodes[ni].x, z.model.nodes[ni].y);
    for (let i = 0; i + 1 < polyline.length; i++) { const a = at(polyline[i]); const b = at(polyline[i + 1]); const dx = b.x - a.x; const dy = b.y - a.y; const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1))); const d = Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t)); if (d < bd) { bd = d; best = cum[i] + (cum[i + 1] - cum[i]) * t; } }
    if (bd > z.st.K * 1.4) return; const loads = loadsAt(z.road, [{ dx: 0, w: z.pz.train[0].w }], best); const res = solve(z.model, loads); const uses = z.model.pieces.map((q) => pieceUse(z.model, res, q));
    poking = { z, u: Array.from(res.u), uses }; drawPoke(z, 1);
  }
  function drawPoke(z, mix) {
    const u = poking.u.map((v) => v * mix); const uses = poking.uses.map((q) => ({ ...q, use: q.use * mix })); const pose = poseOf(z.pz, z.model, u, uses, z.k);
    pose.pieces.forEach((p, i) => { const it = z.paint.items.find((e) => e.key === `${z.all[i].kind}:${[z.all[i].a, z.all[i].b].sort().join('|')}`); if (!it) return; const A = z.map(p.a.x, p.a.y); const B = z.map(p.b.x, p.b.y); const Mid = p.mid ? z.map(p.mid.x, p.mid.y) : null; const L = Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y); it.view.set({ a: A, b: B, mid: Mid, use: p.use, mode: p.mode, slack: p.slack }, { K: Math.max(40, z.st.K), bow: bowOf(L, p.use, p.mode) * z.st.K, lacquer: mix < 0.05, fixed: false }); });
  }
  function endPokeMap() { const p = poking; poking = null; if (!p) return; const t0 = performance.now(); const z = p.z; const step = () => { const f = 1 - Math.min(1, (performance.now() - t0) / 320); poking = p; drawPoke(z, ease.smooth(f)); poking = null; if (f > 0) requestAnimationFrame(step); }; step(); }
  // ---- input: drag to pan with momentum; tap a bridge to visit it ----
  view.addEventListener('pointerdown', (e) => { if (zoom && visiting && !anim) { const z0 = hitZone(e.clientX, e.clientY, true); if (z0 && z0 === visiting) { poke0 = { id: e.pointerId, z: z0 }; try { view.setPointerCapture(e.pointerId); } catch { /* mouse */ } pokeAt(z0, e.clientX, e.clientY); return; } } drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, scroll, t: performance.now(), moved: false, id: e.pointerId, ox: zoom ? zoom.tx : 0, oy: zoom ? zoom.ty : 0 }; vel = 0; anim = null; try { view.setPointerCapture(e.pointerId); } catch { /* mouse */ } });
  view.addEventListener('pointermove', (e) => {
    if (poke0 && poke0.id === e.pointerId) { pokeAt(poke0.z, e.clientX, e.clientY); return; }
    if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.sx; const dy = e.clientY - drag.sy; if (Math.hypot(dx, dy) > 8) drag.moved = true; if (!drag.moved) return;
    if (zoom) { zoom.tx = drag.ox + dx; zoom.ty = drag.oy + dy; applyView(); return; }
    const d = axis === 'x' ? dx : dy; const prev = scroll; scroll = Math.max(-40, Math.min(maxScroll() + 40, drag.scroll - d)); vel = scroll - prev; applyView();
  });
  const up = (e) => {
    if (poke0 && poke0.id === e.pointerId) { poke0 = null; endPokeMap(); return; }
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
    if (!d.moved && !zoom) { const hit = hitZone(e.clientX, e.clientY); if (hit && mode === 'visit') openVisit(hit); else if (hit && mode !== 'visit') { /* resting: a tap just looks */ } return; }
    if (!zoom) { if (scroll < 0 || scroll > maxScroll()) tweenTo(Math.max(0, Math.min(maxScroll(), scroll)), 240); else { const target2 = Math.max(0, Math.min(maxScroll(), scroll + vel * 8)); tweenTo(target2, 300, settle); } }
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  function hitZone(cx, cy, zoomed = false) {
    if (zoomed && zoom) { for (const z of zones) { const org = origin(z.c - 1); const lx = (cx - zoom.tx) / zoom.s - org.x; const ly = (cy - zoom.ty) / zoom.s - org.y; if (lx >= z.x0 - 10 && lx <= z.x1 + 10 && ly >= z.y0 && ly <= z.y1) return z; } return null; }
    for (const z of zones) { const org = origin(z.c - 1); const lx = cx + (axis === 'x' ? scroll : 0) - org.x; const ly = cy + (axis === 'y' ? scroll : 0) - org.y; if (lx >= z.x0 - 10 && lx <= z.x1 + 10 && ly >= z.y0 && ly <= z.y1) return z; }
    return null;
  }

  // ---- bake: the visible panel first, the rest as time allows ----
  const order = [...panels].sort((a, b) => Math.abs(a - (o.chapter || reached)) - Math.abs(b - (o.chapter || reached)));
  await bakePanel(order[0]); if (order[1]) await bakePanel(order[1]);
  order.slice(2).forEach((c) => setTimeout(() => bakePanel(c), 60 * c));
  if (o.focus) { const z0 = zones.find((q) => q.id === o.focus); if (z0) setTimeout(() => openVisit(z0), 120); }
  G.sound.bed(mode === 'ending' ? 'river' : 'river');

  let clock = 0;
  function update(dt, t) {
    clock = t; const now = performance.now();
    if (anim) {
      anim.t += dt; const p = Math.min(1, anim.t / anim.ms); const e = ease.inOutCubic(p);
      if (anim.zoomTo) { zoom = { s: anim.zoomFrom.s + (anim.zoomTo.s - anim.zoomFrom.s) * e, tx: anim.zoomFrom.tx + (anim.zoomTo.tx - anim.zoomFrom.tx) * e, ty: anim.zoomFrom.ty + (anim.zoomTo.ty - anim.zoomFrom.ty) * e }; applyView(); if (p >= 1) anim = null; }
      else { scroll = anim.from + (anim.to - anim.from) * e; applyView(); if (p >= 1) { const d = anim.done; anim = null; d?.(); } }
    }
    for (const l of lanterns) { const f = 1 + (l.low ? 0.06 : 0.04) * Math.sin(t / (l.low ? 420 : 3000 / 6.28) + l.ph); l.el.setAttribute('transform', `translate(${l.base.x} ${l.base.y}) scale(${f.toFixed(3)})`); }
    if (now - (update.last || 0) > 90) { update.last = now; for (const a of actors) { a.el.setAttribute('transform', `translate(${a.x} ${a.y}) scale(${a.s})`); a.el.innerHTML = a.kind === 'sagi' ? sagi({ name: 'idle', t: t / 1000 }) : a.kind === 'tama' ? tama({ name: 'idle', t: t / 1000 }) : person(a.who, { name: a.glad ? 'glad' : 'idle', t: t / 1000 + a.x * 0.01 }) + (a.lantern ? `<g transform="translate(24 -66)"><path d="M0 -14V-4" stroke="${PAL.key}" stroke-width="2"/><ellipse cy="8" rx="9" ry="11" fill="${PAL.lantern}" stroke="${PAL.key}" stroke-width="2.2"/></g>` : ''); } }
    if (visiting && zoom && !anim) { /* the traveller who first crossed walks once, quietly */ walkT += dt; if (walkT > 0) { const z = visiting; let g = z.walker; if (!g) { g = svgEl('g', {}, bridgeSvgs.get(z.c)); z.walker = g; } const st = z.st; const p = Math.min(1, walkT / 5200); const x = st.x0 + (st.x1 - st.x0) * p; const sc = st.K / 125; g.setAttribute('transform', `translate(${x} ${st.deckY - 3 * sc}) scale(${sc})`); g.innerHTML = person(pmeta(z.id).who, { name: p < 1 ? 'walk' : 'wave', t: t / 1000 }); } }
  }
  return {
    el: screen, name: mode === 'visit' ? 'map' : mode, update, destroy() { screen.remove(); G.sound.stopBed(); }, rebuild() { G.show(() => mountMap(G, o), { wipe: false }); },
    state: () => ({}), talkInfo: () => null,
  };
}
