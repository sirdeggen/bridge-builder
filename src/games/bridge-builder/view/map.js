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
import { ORDER, chapterPuzzles, puzzleFor, toM, meta as pmeta, hydrate, puzzleById } from '../puzzles.js';
import { CHAPTERS, UI, WORDS, WORD_ORDER, REST, CHOICES, LANTERN_AFTER, END, P } from '../story.js';
import { nextPuzzle, chapterOf } from '../save.js';
import { h, screenEl, homeSeal, liveRegion } from './ui.js';
import { ease } from '../../../kit/motion.js';

const NS = 'http://www.w3.org/2000/svg';

export async function mountMap(G, o = {}) {
  const { W, H } = G; const s = G.session; const portrait = H > W * 1.05; const mode = o.mode || 'visit';
  const next = nextPuzzle(s.done);
  const reached = mode === 'ending' ? 6 : mode === 'rest' ? o.chapter : (s.started ? Math.max(1, ...s.done.map(chapterOf), next ? chapterOf(next) : 6) : 1);
  const panels = Array.from({ length: reached }, (_, i) => i + 1);
  const pw = W; const ph = portrait ? Math.round(H * 0.62) : H; const axis = portrait ? 'y' : 'x'; const rod = 26;
  const screen = screenEl(`map ${mode}`); const live = liveRegion(screen);
  const view = h('div', 'viewport', screen); view.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#0A2742';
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
    const ids = siteIds(c); const sites = siteGeometry(c, pw, ph, (id) => hydrate(puzzleById(id)), ids);
    sitesByPanel.set(c, sites);
    const el = h('div', 'panel', strip); const org = origin(c - 1); el.style.cssText = `position:absolute;left:${org.x}px;top:${org.y}px;width:${pw}px;height:${ph}px;overflow:hidden`;
    panelEls.set(c, el);
    const mist = h('div', 'ink', el); void mist;
  }
  const bakePanel = async (c) => {
    const el = panelEls.get(c); const sites = sitesByPanel.get(c); const out = panelSvg(c, pw, ph, sites);
    const [ca, cb] = await Promise.all([bake(`pa:${c}:${sites.map((e) => e.id).join(',')}`, pw, ph, out.a, { dpr: 1 }), bake(`pb:${c}:${sites.map((e) => e.id).join(',')}`, pw, ph, out.b, { dpr: 1 })]);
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
    const g = svgEl('g', {}, svg); paintBridge(g, pz, members, map, Math.max(40, st.K), { lacquer: true, bandage });
    // a lantern on a post, lit (Olivia's at the note bridge burns low until the note is mended)
    const lx = st.x0 - Math.min(26, st.K * 0.35); const low = id === 'meet-in-the-middle' && s.choices.note === 'carried' && !s.choices.mended;
    const lg = svgEl('g', {}, svg); lg.innerHTML = `<path d="M${lx} ${st.deckY}V${st.deckY - st.K * 0.9}h${st.K * 0.3}" stroke="${PAL.key}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${lx} ${st.deckY}V${st.deckY - st.K * 0.9}h${st.K * 0.3}" stroke="#6b4a2b" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    const lan = svgEl('g', { transform: `translate(${lx + st.K * 0.3} ${st.deckY - st.K * 0.9 + 22})` }, svg); const r = Math.max(11, st.K * 0.19) * (low ? 0.7 : 1);
    lan.innerHTML = `<circle r="${r * 2.6}" fill="${low ? PAL.pale : PAL.lantern}" opacity="${low ? 0.1 : 0.3}"/>${lanternPaper(0, 0, r, true).replace(PAL.lantern, low ? '#E9E2B5' : PAL.lantern)}`;
    lanterns.push({ el: lan, r, low, ph: Math.random() * 6, base: { x: lx + st.K * 0.3, y: st.deckY - st.K * 0.9 + 22 } });
    const z = { id, c, x0: st.x0, x1: st.x1, y0: st.deckY - st.K * 3, y1: st.deckY + st.K * 1.6, st, pz, members };
    zones.push(z);
  }
  function addPeople(c, svg) {
    const st = sitesByPanel.get(c).slice(-1)[0]; if (!st) return; const ids = chapterPuzzles(c); const who = [...new Set(ids.flatMap((id) => [pmeta(id).who, pmeta(id).receiver]))].filter((w) => w && w !== 'audrey').slice(0, 3);
    const sc = Math.max(0.5, Math.min(1.2, ph / 700)); const x0 = st.x1 + 40;
    who.forEach((w, i) => { const g = svgEl('g', {}, svg); actors.push({ el: g, who: w, x: Math.min(pw - 50, x0 + i * 70 * sc), y: st.deckY - 2, s: sc * 0.95 }); });
    const ga = svgEl('g', {}, svg); actors.push({ el: ga, who: 'audrey', x: st.x0 - 60 * sc, y: st.deckY - 2, s: sc * 0.95 }); const gs = svgEl('g', {}, svg); actors.push({ el: gs, kind: 'sagi', x: st.x0 - 150 * sc, y: st.deckY - 2, s: sc * 0.6 });
  }
  function addProcession(svg, st) {
    if (!st) return; const bearers = ['luke', 'olivia', 'audrey', 'mia', 'bella', 'hugh', 'mommy']; const sc = Math.max(0.5, st.K / 100) * 0.9; const choice = s.choices.lantern;
    bearers.forEach((w, i) => { const g = svgEl('g', {}, svg); actors.push({ el: g, who: w, x: st.ox + (1.2 + i * 0.95) * st.K, y: st.deckY - 8 * sc, s: sc, lantern: true, glad: true }); });
    const cx = st.ox + 4 * st.K; const g = svgEl('g', {}, svg); const top = st.deckY - st.K * 2.3;
    g.innerHTML = `<circle cx="${cx}" cy="${top}" r="${st.K * 0.9}" fill="${PAL.lantern}" opacity=".28"/>${lanternPaper(cx, top, st.K * 0.34, true)}`;
    if (choice === 'luke') actors.push({ el: svgEl('g', {}, svg), who: 'luke', x: cx - st.K * 0.5, y: top + st.K * 0.8, s: sc * 0.8, glad: true });
    if (choice === 'olivia') actors.push({ el: svgEl('g', {}, svg), who: 'olivia', x: cx + st.K * 0.5, y: top + st.K * 0.8, s: sc * 0.8, glad: true });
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
  const caption = h('div', 'slip banded caption hidden', ui); caption.style.cssText = `position:absolute;left:${G.inset.left + 24}px;right:${G.inset.right + 24}px;bottom:${G.inset.bottom + 176}px;font-size:26px;padding:22px 22px 12px;pointer-events:auto`;
  const say = (text, who = 'sagi', word = null) => { caption.classList.remove('hidden'); caption.textContent = text; live.textContent = text; G.speak(text, who); if (word && !s.words.includes(word)) { s.words.push(word); G.persist(); drawWords(); } };

  // chapter rail: one lantern seal per reached chapter
  const rail = h('div', 'rail', ui); rail.style.cssText = portrait ? `position:absolute;right:${G.inset.right + 8}px;top:${G.inset.top + 92}px;display:flex;flex-direction:column;gap:14px` : `position:absolute;left:0;right:0;top:${G.inset.top + 8}px;display:flex;gap:12px;justify-content:center`;
  if (mode === 'visit') panels.forEach((c) => { const b = seal({ name: `chapter:${c}`, aria: `Chapter ${c}, ${CHAPTERS[c].name}`, icon: 'lantern', tone: 'indigo', size: 64, noLabel: true, onPress: () => { G.sound.cue('chime'); leaveZoom(); tweenTo(Math.max(0, Math.min(maxScroll(), rod + (c - 1) * (axis === 'x' ? pw : ph) - (axis === 'x' ? 0 : (H - ph) / 2))), 520); } }); b.style.position = 'relative'; b.style.pointerEvents = 'auto'; const n = h('span', 'num', b); n.textContent = String(c); n.style.cssText = 'position:absolute;left:0;right:0;bottom:6px;text-align:center;font:700 17px "Shippori Mincho",serif;color:#F4EEDC;-webkit-text-stroke:3px #0B1430;paint-order:stroke fill;pointer-events:none'; rail.appendChild(b); });

  // word seals along the margin
  const words = h('div', 'words', ui); words.style.cssText = `position:absolute;left:${G.inset.left + 10}px;right:${G.inset.right + 10}px;bottom:${G.inset.bottom + 8}px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;pointer-events:none;padding:8px 6px;`;
  function drawWords() {
    words.innerHTML = ''; if (mode !== 'visit') return;
    for (const id of WORD_ORDER.filter((w) => s.words.includes(w))) { const wd = WORDS[id]; const b = seal({ name: `word:${id}`, aria: `${wd.word}. ${wd.text}`, icon: 'arch', tone: 'ver', size: 64, noLabel: true, art: `<text y="9" text-anchor="middle" font-family="Shippori Mincho" font-weight="700" font-size="25" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3" paint-order="stroke">${wd.word.slice(0, 2)}</text>`, onPress: () => { G.sound.cue('chime'); say(wd.text, 'sagi'); } }); b.style.position = 'relative'; b.style.pointerEvents = 'auto'; words.appendChild(b); }
  }
  drawWords();

  // the three equal seals of a resting scene
  function restButtons() {
    const row = h('div', 'seal-row rest-row', ui); row.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 40}px;gap:${portrait ? 26 : 56}px;pointer-events:none`;
    const add = (b) => { b.style.position = 'relative'; b.style.pointerEvents = 'auto'; row.appendChild(b); return b; };
    if (mode === 'rest') {
      add(seal({ name: 'stay', label: UI.restStay, icon: 'stay', tone: 'cel', size: 84, onPress: () => { G.unlockAudio(); stay(); } }));
      add(seal({ name: 'next-chapter', label: UI.restNext, icon: 'next', tone: 'ver', size: 84, onPress: () => { G.unlockAudio(); G.nextChapter(); } }));
      add(seal({ name: 'free', label: UI.restFree, icon: 'brush', tone: 'cel', size: 84, onPress: () => { G.unlockAudio(); G.openWorkshop(); } }));
    } else if (mode === 'ending') {
      add(seal({ name: 'stay', label: UI.restStay, icon: 'stay', tone: 'cel', size: 84, onPress: () => stay() }));
      add(seal({ name: 'free', label: UI.restFree, icon: 'brush', tone: 'cel', size: 84, onPress: () => G.openWorkshop() }));
      add(seal({ name: 'end-home', label: UI.endHome, icon: 'torii', tone: 'cel', size: 84, onPress: () => G.openTitle() }));
    }
    return row;
  }
  let rest = null;
  if (mode === 'rest' || mode === 'ending') rest = restButtons();
  function stay() { if (!rest) return; rest.classList.add('hidden'); caption.classList.add('hidden'); const back = seal({ name: 'back', label: UI.back, icon: 'next', tone: 'cel', size: 72, onPress: () => { back.remove(); rest.classList.remove('hidden'); } }); back.style.cssText += `;right:${G.inset.right + 14}px;bottom:${G.inset.bottom + 44}px;pointer-events:auto`; ui.appendChild(back); }
  // visit mode buttons
  let visitRow = null;
  function leaveZoom() { if (!zoom) return; zoom = null; visitRow?.remove(); visitRow = null; applyView(); }
  function openVisit(z) {
    if (zoom) return; const st = z.st; const gw = st.x1 - st.x0; const sc = Math.max(1, Math.min(3.2, (axis === 'x' ? W : W) * 0.8 / gw)); const org = origin(z.c - 1);
    const bx = org.x + (st.x0 + st.x1) / 2; const by = org.y + st.deckY; const tx = W / 2 - sc * bx; const ty = H * (portrait ? 0.42 : 0.5) - sc * by;
    const from = { s: 1, tx: axis === 'x' ? -scroll : 0, ty: axis === 'y' ? -scroll : 0 }; const to = { s: sc, tx, ty }; anim = { zoomFrom: from, zoomTo: to, t: 0, ms: 600, z };
    visitRow = h('div', 'seal-row', ui); visitRow.style.cssText = `position:absolute;left:0;right:0;bottom:${G.inset.bottom + 44 + (words.childElementCount ? 84 : 0)}px;gap:40px;pointer-events:none`;
    const imp = seal({ name: 'improve', label: UI.improve, icon: 'brush', tone: 'ver', size: 84, onPress: () => { G.unlockAudio(); G.improve(z.id); } }); const bk = seal({ name: 'back', label: UI.back, icon: 'next', tone: 'cel', size: 84, onPress: () => { leaveZoom(); } });
    for (const b of [imp, bk]) { b.style.position = 'relative'; b.style.pointerEvents = 'auto'; visitRow.appendChild(b); }
    visiting = z; walkT = 0;
    G.sound.cue('chime');
  }
  let visiting = null; let walkT = -1;
  if (mode === 'visit' && o.from === 'board') { /* back to the board with the Home seal and the scroll's own top bar only */ }
  if (o.from) { const bk = seal({ name: 'close', label: UI.back, icon: 'next', tone: 'cel', size: 72, onPress: () => { if (o.from === 'board') G.playStage(); else if (o.from === 'replay') G.playStage(); else G.openTitle(); } }); bk.style.cssText += `;right:${G.inset.right + 14}px;top:${G.inset.top + 8}px;pointer-events:auto`; if (portrait) bk.style.top = `${G.inset.top + 8}px`; ui.appendChild(bk); }
  if (mode === 'rest' || mode === 'ending') { const lines = mode === 'rest' ? REST[o.chapter] || [] : END; if (lines.length) { let i = 0; const run = () => { const l = lines[i]; say(l.text, l.who === 'N' ? 'N' : 'sagi', l.word); i++; if (i < lines.length) setTimeout(run, 3800); }; setTimeout(run, 700); } }

  // ---- input: drag to pan with momentum; tap a bridge to visit it ----
  view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, scroll, t: performance.now(), moved: false, id: e.pointerId, ox: zoom ? zoom.tx : 0, oy: zoom ? zoom.ty : 0 }; vel = 0; anim = null; try { view.setPointerCapture(e.pointerId); } catch { /* mouse */ } });
  view.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.sx; const dy = e.clientY - drag.sy; if (Math.hypot(dx, dy) > 8) drag.moved = true; if (!drag.moved) return;
    if (zoom) { zoom.tx = drag.ox + dx; zoom.ty = drag.oy + dy; applyView(); return; }
    const d = axis === 'x' ? dx : dy; const prev = scroll; scroll = Math.max(-40, Math.min(maxScroll() + 40, drag.scroll - d)); vel = scroll - prev; applyView();
  });
  const up = (e) => {
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
    if (!d.moved && !zoom) { const hit = hitZone(e.clientX, e.clientY); if (hit && mode === 'visit') openVisit(hit); else if (hit && mode !== 'visit') { /* resting: a tap just looks */ } return; }
    if (!zoom) { if (scroll < 0 || scroll > maxScroll()) tweenTo(Math.max(0, Math.min(maxScroll(), scroll)), 240); else { const target2 = Math.max(0, Math.min(maxScroll(), scroll + vel * 8)); tweenTo(target2, 300, settle); } }
  };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  function hitZone(cx, cy) {
    for (const z of zones) { const org = origin(z.c - 1); const lx = cx + (axis === 'x' ? scroll : 0) - org.x; const ly = cy + (axis === 'y' ? scroll : 0) - org.y; if (lx >= z.x0 - 10 && lx <= z.x1 + 10 && ly >= z.y0 && ly <= z.y1) return z; }
    return null;
  }

  // ---- bake: the visible panel first, the rest as time allows ----
  const order = [...panels].sort((a, b) => Math.abs(a - (o.chapter || reached)) - Math.abs(b - (o.chapter || reached)));
  await bakePanel(order[0]); if (order[1]) await bakePanel(order[1]);
  order.slice(2).forEach((c) => setTimeout(() => bakePanel(c), 60 * c));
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
    if (now - (update.last || 0) > 90) { update.last = now; for (const a of actors) { a.el.setAttribute('transform', `translate(${a.x} ${a.y}) scale(${a.s})`); a.el.innerHTML = a.kind === 'sagi' ? sagi({ name: 'idle', t: t / 1000 }) : person(a.who, { name: a.glad ? 'glad' : 'idle', t: t / 1000 + a.x * 0.01 }) + (a.lantern ? `<g transform="translate(24 -66)"><path d="M0 -14V-4" stroke="${PAL.key}" stroke-width="2"/><ellipse cy="8" rx="9" ry="11" fill="${PAL.lantern}" stroke="${PAL.key}" stroke-width="2.2"/></g>` : ''); } }
    if (visiting && zoom && !anim) { /* the traveller who first crossed walks once, quietly */ walkT += dt; if (walkT > 0) { const z = visiting; let g = z.walker; if (!g) { g = svgEl('g', {}, bridgeSvgs.get(z.c)); z.walker = g; } const st = z.st; const p = Math.min(1, walkT / 5200); const x = st.x0 + (st.x1 - st.x0) * p; const sc = Math.max(0.5, st.K / 100) * 0.9; g.setAttribute('transform', `translate(${x} ${st.deckY - 6 * sc}) scale(${sc})`); g.innerHTML = person(pmeta(z.id).who, { name: p < 1 ? 'walk' : 'wave', t: t / 1000 }); } }
  }
  return {
    el: screen, name: 'map', update, destroy() { screen.remove(); G.sound.stopBed(); }, rebuild() { G.show(() => mountMap(G, o), { wipe: false }); },
    state: () => ({}), talkInfo: () => null,
  };
}
