// The puzzle board: pegs, pieces, hands-on building, the crossing, the poke, hints (docs/DESIGN.md section 3).
import { cross, assemble, solve, pieceUse, STEP } from '../truss.js';
import { boardLayout } from '../layout.js';
import { tryLay, pileLeft, counts, pairKey, hasMember, sameMember, between, legalTargets, snapPeg, pegIndex } from '../rules.js';
import { exaggeration, poseOf, reasonFor, roadOf, reachableEnd, loadsAt, onRoad, bow as bowOf, tint } from '../verdict.js';
import { nextHint, createLadder, createIdle } from '../hints.js';
import { KINDS, meta as pmeta, fromM } from '../puzzles.js';
import { P, REFUSE, reasonLine, askLine, UI, PIECE_NAME, PIECE_INTRO, WORDS } from '../story.js';
import { buildStage } from '../art/stage.js';
import { makePiece, makePeg, svgEl, thickness } from '../art/pieces.js';
import { person, sagi, tama, ox as oxArt, cartBody, cargo, wheel } from '../art/people.js';
import { seal } from '../art/seal.js';
import { handArt } from '../art/hand.js';
import { icon } from '../art/icons.js';
import { PAL } from '../art/palette.js';
import { ease } from '../../../kit/motion.js';

const h = (tag, cls, parent, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const Z = { rope: 0, beam: 1, rib: 2, plank: 3 };
const WORLD_OF = (pz) => (pz.workshop ? 1 : pz.chapter || 1);

/**
 * mountBoard(G, o): o = { pz, members, storm (night picture), replay, onChange(members), onPass(members), workshop }
 * G supplies: W, H, inset, speak(text, who), live(text), sound, reduced, afterWin, go.
 */
export async function mountBoard(G, o) {
  const { pz } = o; const W = G.W; const H = G.H; const workshop = !!o.workshop;
  const ins2 = o.reserve ? { top: G.inset.top + (o.reserve.top || 0), right: G.inset.right + (o.reserve.right || 0), bottom: G.inset.bottom + (o.reserve.bottom || 0), left: G.inset.left + (o.reserve.left || 0) } : G.inset;
  const lay = boardLayout(pz, W, H, ins2, true); const K = lay.K;
  const stageW = lay.pan ? lay.stageW : W;
  const place = workshop ? 'asa' : pmeta(pz.id).place;
  const stage = await buildStage({ world: WORLD_OF(pz), W: stageW, H, pz, lay, place, storm: !!o.storm, lit: o.storm, name: pz.id });
  const screen = h('div', 'screen board fade'); const pan = h('div', 'pan', screen); pan.style.cssText = `position:absolute;left:0;top:0;width:${stageW}px;height:${H}px`;
  pan.appendChild(stage.el);
  let panX = 0; // a board wider than the screen opens at its left bank, where she builds from
  // two paper arrows at the edges say there is more to see; they fade at the ends
  const edgeArrows = ['left', 'right'].map((side) => { const a = h('div', `edge-arrow ${side}`, screen); a.setAttribute('aria-hidden', 'true'); a.innerHTML = `<svg viewBox="-24 -24 48 48" width="44" height="44"><circle r="20" fill="${PAL.paper}" stroke="${PAL.key}" stroke-width="3"/><path d="M${side === 'left' ? 5 : -5} -10L${side === 'left' ? -6 : 6} 0L${side === 'left' ? 5 : -5} 10" fill="none" stroke="${PAL.ver}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; a.style.display = lay.pan ? '' : 'none'; return a; });
  const applyPan = () => { pan.style.transform = `translateX(${panX}px)`; if (lay.pan) { edgeArrows[0].style.opacity = panX < -4 ? '.85' : '0'; edgeArrows[1].style.opacity = panX > W - stageW + 4 ? '.85' : '0'; } };
  applyPan();
  const svg = svgEl('svg', { class: 'live', width: stageW, height: H, viewBox: `0 0 ${stageW} ${H}` }); stage.board.appendChild(svg);
  const gShadow = svgEl('g', {}, svg); const gChars = svgEl('g', {}, svg); const gPieces = svgEl('g', {}, svg); const gPegs = svgEl('g', {}, svg); const gTrain = svgEl('g', {}, svg); const gFx = svgEl('g', {}, svg);
  const sx = (x) => lay.ox + x * K; const sy = (y) => lay.oy - y * K;
  const pegs = pegIndex(pz); const pegPos = (id) => ({ x: sx(pegs.get(id).x), y: sy(pegs.get(id).y) });
  const train = pz.train; const mt = workshop ? { who: o.who || 'audrey', carries: 'rice', receiver: null } : pmeta(pz.id);
  const kinds = KINDS.filter((k) => (pz.pile[k] || 0) > 0);

  // ---- state ----
  const carry = G.carry && G.carry.id === pz.id ? G.carry : null; G.carry = null; // a turned or resized screen rebuilds the board but keeps Undo and the hint rung
  let members = (o.members || []).map((m) => ({ ...m })); const undo = carry ? carry.undo.map((u) => JSON.parse(JSON.stringify(u))) : []; let selected = kinds.includes('plank') && !workshop ? 'plank' : (kinds[0] || null);
  if (pz.id === 'first-plank') selected = 'plank';
  let armed = null; let armedTimer = 0; let lifted = null; let busy = false; let solved = false; let verdict = null; const spoken = new Set(); let fails = 0; let firstKind = new Set();
  let ghost = null; let glowTimer = 0; let drag = null; let poke = null; let crossing = null; let relax = null; let wiggle = 0; let lookAt = null;
  const ladder = createLadder(); const sayLog = []; if (carry) { ladder.sync(members.map((m) => ({ ...m }))); ladder.restore(carry.rung); fails = carry.fails; }
  const nodeOf = (id) => pegs.get(id);

  // ---- pegs and accessible buttons ----
  const pegView = new Map(); const pegBtns = new Map();
  for (const p of pz.pegs) { const v = makePeg(p, gPegs); v.place(sx(p.x), sy(p.y)); pegView.set(p.id, v); }
  const btnLayer = h('div', 'peg-layer', pan); btnLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  for (const p of pz.pegs) {
    const b = h('button', 'peg-btn', btnLayer, { type: 'button', 'aria-label': `Peg ${p.id}, ${p.deck ? 'on the road' : p.fix ? 'on rock' : 'in the air'}` });
    b.style.left = `${sx(p.x)}px`; b.style.top = `${sy(p.y)}px`; b.tabIndex = 0; b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapPeg(p.id); } }); pegBtns.set(p.id, b);
  }

  // ---- pieces ----
  const pieceViews = new Map(); // key -> { view, m, fixed }
  const keyOf = (m) => `${m.kind}:${pairKey(m.a, m.b)}`;
  const allMembers = () => [...pz.fixed.map((m) => ({ ...m, fixed: true })), ...members];
  function sync() {
    const want = new Map(allMembers().map((m) => [keyOf(m), m]));
    for (const [k, v] of pieceViews) if (!want.has(k)) { v.view.remove(); pieceViews.delete(k); }
    for (const [k, m] of want) if (!pieceViews.has(k)) { const view = makePiece(m.kind, k, gPieces); pieceViews.set(k, { view, m, born: performance.now(), lacq: 0 }); }
    for (const [k, m] of want) pieceViews.get(k).m = m;
    [...pieceViews.values()].sort((u, v) => Z[u.m.kind] - Z[v.m.kind] || (u.m.fixed ? -1 : 0) - (v.m.fixed ? -1 : 0)).forEach((v) => gPieces.appendChild(v.view.g));
    modelCache = null;
  }
  const restPose = (m) => ({ a: pegPos(m.a), b: pegPos(m.b), mid: null, use: 0, mode: 'calm' });
  function drawRest(extra = null) {
    const t = performance.now();
    for (const [, v] of pieceViews) {
      const settle = Math.max(0, 1 - (t - v.born) / 140); const lift = (lifted && keyOf(lifted) === keyOf(v.m)) ? 6 : settle * 3 * (ease.outBack(1 - settle) > 1 ? 1 : 1);
      v.view.set(restPose(v.m), { K, fixed: !!v.m.fixed, lift, lacquer: v.lacq > 0.5 && !extra });
    }
  }
  let modelCache = null;
  function modelFor() {
    if (modelCache) return modelCache; const all = allMembers(); const model = assemble(pz, all);
    let end = pz.end; let road = roadOf(pz, model, all, end); let partial = false;
    if (!road) { end = reachableEnd(pz, all); road = end === pz.start ? null : roadOf(pz, model, all, end); partial = true; }
    modelCache = { all, model, road, partial, k: exaggeration(pz.sagLimit) }; return modelCache;
  }

  // ---- characters ----
  const sceneScale = K / 100; const trav = Math.min(sceneScale, 1.2) * 0.92; // travellers are in proportion to the bridge, not the screen
  const land = (side) => (side === 'L' ? sx(pz.banks[0]) : sx(pz.banks[1]));
  const charLayer = { sagi: svgEl('g', {}, gChars), audrey: svgEl('g', {}, gChars), tama: svgEl('g', {}, gChars), recv: svgEl('g', {}, gChars) };
  const groundY = lay.oy + 5 * sceneScale;
  const fgY = Math.min(lay.tray.y - 6, H - 8);
  // the corner trio stands where no peg is in the way: the first stretch of the bottom edge, from the left, that is clear of pegs
  const trioX = (() => {
    const fgS = Math.max(0.55, Math.min(1.2, Math.min(W, H) / 760)); const w = 236 * fgS; const top = fgY - 200 * fgS;
    const near = pz.pegs.map((p) => ({ x: sx(p.x), y: sy(p.y) })).filter((p) => p.y > top - 14 && p.y < fgY + 14);
    const clear = (x0) => near.every((p) => p.x < x0 - 26 || p.x > x0 + w + 26);
    for (let x0 = 28; x0 + w < Math.min(stageW, W) * 0.62; x0 += 12) if (clear(x0)) return x0 + 56 * fgS;
    for (let x0 = Math.min(stageW, W) - w - 24; x0 > Math.min(stageW, W) * 0.36; x0 -= 12) if (clear(x0)) return x0 + 56 * fgS;
    return Math.max(56, Math.min(land('L') - K * 0.7, W * 0.11));
  })();
  const sagiAt = () => ({ x: trioX, y: fgY });
  let sagiPose = 'idle'; let tamaPose = 'idle'; let recvPose = 'idle'; let audreyPose = 'idle'; let tamaDir = 1; let lastCharDraw = 0;
  const recvAt = () => ({ x: Math.min(W - 40, stageW - 40, land('R') + K * 1.1), y: groundY });
  const setIn = (el, key, fn) => { if (el._k !== key) { el._k = key; el.innerHTML = fn(); } };
  function drawChars(t) {
    // the corner trio is big enough to love and answers what she does: Sagi points, Audrey points or ponders or cheers, Tama pricks her ears
    const fgS = Math.max(0.55, Math.min(1.2, Math.min(W, H) / 760)); const sa = sagiAt(); const s1 = 0.86 * fgS * (lay.portrait ? 0.92 : 1);
    charLayer.sagi.setAttribute('transform', `translate(${sa.x} ${sa.y}) scale(${s1})`); setIn(charLayer.sagi, `s|${sagiPose}|${Math.floor(t / 200)}`, () => sagi({ name: sagiPose, t: t / 1000 }));
    const aa = { x: sa.x + 92 * s1 + 24 * fgS, y: fgY }; charLayer.audrey.setAttribute('transform', `translate(${aa.x} ${aa.y}) scale(${1.02 * fgS})`); setIn(charLayer.audrey, `a|${audreyPose}|${Math.floor(t / 160)}`, () => person('audrey', { name: audreyPose, t: t / 1000, dir: 1 }));
    const ta = { x: aa.x + 60 * fgS, y: fgY }; charLayer.tama.setAttribute('transform', `translate(${ta.x} ${ta.y}) scale(${0.74 * fgS})`); setIn(charLayer.tama, `t|${wiggle > 0 ? 'wiggle' : tamaPose}|${tamaDir}|${Math.floor(t / 200)}`, () => tama({ name: wiggle > 0 ? 'wiggle' : tamaPose, t: t / 1000, dir: tamaDir }));
    if (mt.receiver && mt.receiver !== mt.who) { const ra = recvAt(); charLayer.recv.setAttribute('transform', `translate(${ra.x} ${ra.y}) scale(${trav * 0.95})`); setIn(charLayer.recv, `r|${recvPose}|${Math.floor(t / 200)}`, () => person(mt.receiver, { name: recvPose, t: t / 1000, dir: -1 })); }
  }
  const showAudrey = (pose, ms) => { audreyPose = pose; clearTimeout(audreyTimer); if (ms) audreyTimer = setTimeout(() => { audreyPose = solved ? 'cheer1' : 'idle'; }, ms); };
  let audreyTimer = 0;

  // ---- UI ----
  const bar = h('div', 'topbar', screen);
  const home = seal({ name: 'home', label: UI.home, icon: 'torii', tone: 'indigo', size: 64, cls: 'home-seal', onPress: () => G.home() }); bar.appendChild(home);
  const titleSlip = h('div', 'title-slip slip banded display', bar); titleSlip.textContent = workshop ? 'Workshop' : (pz.title || P[pz.id]?.title || titleOf(pz.id));
  const tray = h('div', 'tray', screen); tray.style.height = `${lay.tray.h - (ins2.bottom - G.inset.bottom)}px`; tray.style.paddingBottom = `${G.inset.bottom}px`;
  const sayBox = h('div', 'say slip banded', tray); const badge = h('span', 'badge', sayBox); badge.innerHTML = `<svg viewBox="-20 -20 40 40" width="34" height="34" aria-hidden="true"><circle r="18" fill="${PAL.cel}" stroke="${PAL.key}" stroke-width="2.4"/><g transform="scale(.5) translate(-34 194)">${sagi({ name: 'idle', t: 0 })}</g></svg>`; const sayText = h('p', '', sayBox);
  const rack = new Map();
  const tryBtn = seal({ name: 'try', label: UI.try, icon: 'lantern', tone: 'ver', size: 84, onPress: () => tryCross() }); tray.appendChild(tryBtn);
  const nextBtn = seal({ name: 'next', label: UI.next, icon: 'arch', tone: 'ver', size: 84, onPress: () => { if (!busy || solved) G.afterWin?.(); } }); nextBtn.classList.add('hidden'); tray.appendChild(nextBtn);
  kinds.forEach((k) => { const b = seal({ name: `rack:${k}`, label: PIECE_NAME[k], icon: k, tone: 'cedar', size: W < 520 ? 64 : 72, onPress: () => select(k), aria: `${PIECE_NAME[k]}` }); b.classList.add('rack-block'); const c = h('span', 'count', b); b.dataset.kind = k; tray.appendChild(b); rack.set(k, { b, c }); });
  const hintBtn = seal({ name: 'hint', label: UI.hint, icon: 'paw', tone: 'indigo', size: 72, onPress: () => hint() }); const undoBtn = seal({ name: 'undo', label: UI.undo, icon: 'undo', tone: 'indigo', size: 72, repeat: true, onPress: () => undoStep() }); const mapBtn = workshop ? seal({ name: 'back', label: UI.back, icon: 'back', tone: 'cel', size: 72, onPress: () => G.leaveWorkshop() }) : seal({ name: 'scroll', label: UI.map, icon: 'scroll', tone: 'indigo', size: 72, onPress: () => G.openMap({ from: o.replay ? 'replay' : 'board' }) });
  if (workshop) hintBtn.classList.add('hidden');
  bar.append(hintBtn, undoBtn, mapBtn);
  const live = h('div', 'sr', screen, { 'aria-live': 'polite', role: 'status' });
  sayBox.addEventListener('pointerdown', (e) => { e.stopPropagation(); const t = sayBox.dataset.line || sayText.textContent; if (t) G.speak(t, 'narrator'); }); sayBox.style.pointerEvents = 'auto'; sayBox.setAttribute('role', 'button'); sayBox.setAttribute('aria-label', 'Hear it again');
  const liftSeal = seal({ name: 'lift', label: UI.lift, icon: 'hand', tone: 'cel', size: 64, onPress: () => liftPiece() }); liftSeal.classList.add('hidden'); pan.appendChild(liftSeal); liftSeal.style.zIndex = '15';
  function titleOf(id) { return id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()); }

  function place_ui() {
    const w = W; const ins = G.inset; const portrait = lay.portrait; const ty = 0;
    const barRight = w - ins.right - 10; const sealGap = 14;
    mapBtn.style.left = `${barRight - 72}px`; undoBtn.style.left = `${barRight - 72 * 2 - sealGap}px`; hintBtn.style.left = `${barRight - 72 * 3 - sealGap * 2}px`;
    for (const b of [mapBtn, undoBtn, hintBtn]) b.style.top = `${ins.top + 6}px`;
    const phone = w < 520;
    const slipLeft = ins.left + 8 + 64 + 14; const slipRight = barRight - 72 * 3 - sealGap * 2 - 14;
    if (phone && workshop) titleSlip.classList.add('hidden');
    else if (phone) { // the name goes on its own single line under the bar, so it never covers the Hint seal
      titleSlip.className = 'title-slip slip chip display'; titleSlip.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);top:${ins.top + 106}px;max-width:${w - 24}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:17px;padding:4px 14px;pointer-events:none`;
    } else { titleSlip.style.left = `${slipLeft}px`; titleSlip.style.maxWidth = `${Math.max(120, slipRight - slipLeft)}px`; titleSlip.style.fontSize = portrait && slipRight - slipLeft < 360 ? '21px' : '26px'; titleSlip.style.overflow = 'hidden'; titleSlip.style.textOverflow = 'ellipsis'; }
    const trayH = (parseFloat(tray.style.height) || lay.tray.h) - ins.bottom; const n = kinds.length;
    if (phone) { // two rows: the pieces and Try, then the line of words
      const sz = 64; const gap = Math.min(18, Math.max(8, (w - ins.left - ins.right - 24 - 96 - n * sz) / Math.max(1, n)));
      kinds.forEach((k, i) => { const b = rack.get(k).b; b.style.left = `${ins.left + 12 + i * (sz + gap)}px`; b.style.top = '8px'; });
      for (const b of [tryBtn, nextBtn]) { b.style.left = `${w - ins.right - 96}px`; b.style.top = '4px'; }
      sayBox.style.left = `${ins.left + 10}px`; sayBox.style.top = `${trayH - 76}px`; sayBox.style.width = `${w - ins.left - ins.right - 20}px`; sayBox.style.height = '68px';
    } else if (!portrait) {
      kinds.forEach((k, i) => { const b = rack.get(k).b; b.style.left = `${ins.left + 28 + i * 100}px`; b.style.top = `${14}px`; });
      const sl = ins.left + 28 + n * 100 + 10; const tr = w - ins.right - 128;
      sayBox.style.left = `${sl}px`; sayBox.style.width = `${Math.max(160, tr - sl - 10)}px`; sayBox.style.top = '12px'; sayBox.style.height = `${trayH - 24}px`;
      for (const b of [tryBtn, nextBtn]) { b.style.left = `${w - ins.right - 118}px`; b.style.top = `${12}px`; }
    } else {
      const total = n * 100 - 28; kinds.forEach((k, i) => { const b = rack.get(k).b; b.style.left = `${(w - total) / 2 + i * 100}px`; b.style.top = '8px'; });
      sayBox.style.left = `${ins.left + 16}px`; sayBox.style.top = `${trayH - 74}px`; sayBox.style.width = `${w - ins.left - ins.right - 32 - 112}px`; sayBox.style.height = '66px';
      for (const b of [tryBtn, nextBtn]) { b.style.left = `${w - ins.right - 110}px`; b.style.top = `${trayH - 118}px`; }
    }
    sayBox.style.fontSize = phone ? '17px' : (portrait || sayBox.clientWidth < 420) ? '21px' : '24px';
  }
  place_ui();

  function say(text, who = 'sagi', { speak = true, hold = 0 } = {}) {
    if (!text) return; sayText.textContent = text; live.textContent = text; sayBox.dataset.line = text; sayLog.push(text);
    if (speak) G.speak(text, who === 'sagi' || who === 'N' ? 'narrator' : who);
    clearTimeout(sayTimer); if (hold) sayTimer = setTimeout(() => setAsk(), hold);
    sagiPose = 'speaking'; setTimeout(() => { if (sagiPose === 'speaking') sagiPose = 'idle'; }, Math.min(4000, 600 + text.length * 55));
  }
  let sayTimer = 0;
  const askText = () => (workshop ? 'Build a bridge. Then press Try.' : askLine(pz.id, pz.pile ? Object.values(pz.pile).reduce((a, b) => a + b, 0) : 0));
  const setAsk = () => { sayText.textContent = askText(); sayBox.dataset.line = askText(); };

  function refreshRack() {
    const left = pileLeft(pz, members);
    for (const k of kinds) { const r = rack.get(k); r.c.textContent = workshop ? '\u221E' : String(left[k]); r.b.classList.toggle('on', selected === k); r.b.classList.toggle('off', !workshop && left[k] === 0 && selected !== k); }
    undoBtn.classList.toggle('off', undo.length === 0);
    hintBtn.classList.toggle('hidden', workshop || solved || !pz.solutions.length);
  }
  function select(k) { selected = k; armed = null; G.sound.cue('peg'); refreshRack(); refreshPegs(); }

  // in the Workshop the lattice is quiet: small pale dots that wake near a finger, a chosen peg or a piece, and none in the empty sky
  let hover = null;
  function dimPegs() {
    if (!workshop) return; const used = new Set(members.flatMap((m) => [m.a, m.b])); const reach = K * 1.7;
    for (const p of pz.pegs) {
      const v = pegView.get(p.id); if (!v) continue; const at = pegPos(p.id); const near = hover && Math.hypot(at.x - hover.x, at.y - hover.y) < reach; const live = armed === p.id || drag?.from === p.id || drag?.snap === p.id || used.has(p.id) || p.deck || p.id === pz.start || p.id === pz.end;
      const sky = p.y > 0.6; const o = live ? 1 : near ? (sky ? 0.9 : 1) : sky ? (armed || drag ? 0.5 : 0) : 0.5;
      v.dim(o, live || near ? 1 : 0.7);
    }
  }
  function refreshPegs() {
    for (const [id, v] of pegView) { v.select(armed === id); v.swell(drag?.snap === id || drag?.from === id); }
    dimPegs();
  }

  function onChange(opts = {}) {
    if (workshop && solved) { solved = false; busy = false; crossing = null; pieceViews.forEach((v) => { v.lacq = 0; }); tryBtn.classList.remove('hidden'); resetPegs(); drawWaiting(); }
    if (verdict) { clearTimeout(sayTimer); setAsk(); }
    sync(); drawRest(); refreshRack(); refreshPegs(); verdict = null; ladder.sync(members.map((m) => ({ ...m }))); clearGhost(); lifted = null; liftSeal.classList.add('hidden');
    o.onChange?.(members.map((m) => ({ ...m })), opts); idle.poke(); if (opts.fresh !== false) crossing = null;
    if (members.length) stopDemo(); updateTeach();
  }

  // ---- placing, lifting, undo ----
  function placeLinks(links, { viaHint = false } = {}) {
    for (const l of links) members.push({ kind: l.kind, a: l.a, b: l.b });
    undo.push({ type: 'place', links: links.map((l) => ({ ...l })) });
    G.sound.cue('clack'); puff(links);
    if (!firstKind.has(links[0].kind)) { firstKind.add(links[0].kind); const line = (P[pz.id]?.first && ((pz.id === 'the-hanging-road' && links[0].kind === 'rope') || (pz.id === 'the-rainbow' && links[0].kind === 'rib'))) ? P[pz.id].first : (PIECE_INTRO[links[0].kind] && !P[pz.id]?.first ? PIECE_INTRO[links[0].kind] : null); if (line) say(line, 'sagi', { hold: 6500 }); }
    onChange();
  }
  function puff(links) {
    for (const l of links) { const a = pegPos(l.a); const b = pegPos(l.b); const x = (a.x + b.x) / 2; const y = (a.y + b.y) / 2; for (let i = 0; i < 3; i++) { const c = svgEl('circle', { cx: x + (i - 1) * 8, cy: y, r: 3, fill: PAL.paperShade, opacity: '.8' }, gFx); fx.push({ el: c, t: 0, dx: (i - 1) * 12, dy: -16 - i * 4, life: 480 }); } }
  }
  const fx = [];
  function liftPiece() {
    if (!lifted) return; const m = lifted; const i = members.findIndex((n) => sameMember(n, m)); if (i < 0) return;
    members.splice(i, 1); undo.push({ type: 'lift', m: { ...m } }); G.sound.cue('lift'); onChange();
  }
  function undoStep() {
    if (crossing) { cancelCrossing(); return; } const u = undo.pop(); if (!u) return;
    if (u.type === 'place') for (const l of u.links) { const i = members.findIndex((n) => sameMember(n, l)); if (i >= 0) members.splice(i, 1); } else members.push({ ...u.m });
    G.sound.cue('lift'); onChange();
  }
  function refuse(why, from, to) {
    G.sound.cue('tock'); const key = `${why}`;
    if (!spoken.has(key)) { spoken.add(key); say(REFUSE[why] || REFUSE.reach, 'sagi', { hold: 5000 }); }
    if (from && to) { const a = pegPos(from); const l = makePiece(drag?.kind || selected || 'plank', 'refuse', gFx); l.set({ a, b: to, use: 0, mode: 'calm' }, { K, ghostOnly: true }); fx.push({ el: l.g, t: 0, life: 220, fade: true }); }
  }

  // ---- tap-tap and drag ----
  function tapPeg(id) {
    G.sound.cue('peg'); idle.poke(); if (!selected && kinds.length) selected = kinds[0];
    if (crossing || busy) return;
    if (armed === id) { armed = null; refreshPegs(); return; }
    if (!armed) { armed = id; refreshPegs(); clearTimeout(armedTimer); armedTimer = setTimeout(() => { armed = null; refreshPegs(); }, 8000); return; }
    const a = armed; armed = null; const r = tryLay(pz, members, selected, a, id);
    if (r.ok) placeLinks(r.links); else refuse(r.why, a, pegPos(id)); refreshPegs();
  }
  const local = (e) => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const nearPeg = (p, accept = null, wide = true) => snapPeg(pz, p.x, p.y, K, (q) => ({ x: sx(q.x), y: sy(q.y) }), accept, wide);
  function pieceAt(p) {
    let best = null; let bd = Math.max(16, K * 0.2);
    for (const [, v] of pieceViews) { if (v.m.fixed) continue; const a = pegPos(v.m.a); const b = pegPos(v.m.b); const d = distSeg(p, a, b); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  function roadHit(p) {
    const mc = modelFor(); if (!mc.road) return null; let best = null; let bd = Math.max(20, K * 0.28);
    const { polyline, cum } = mc.road; const at = (ni) => ({ x: sx(mc.model.nodes[ni].x), y: sy(mc.model.nodes[ni].y) });
    for (let i = 0; i + 1 < polyline.length; i++) { const a = at(polyline[i]); const b = at(polyline[i + 1]); const d = distSeg(p, a, b); if (d < bd) { bd = d; const t = Math.max(0, Math.min(1, projT(p, a, b))); best = cum[i] + (cum[i + 1] - cum[i]) * t; } }
    return best;
  }
  svg.addEventListener('pointerdown', (e) => {
    if (busy && !solved && !workshop) return; if (busy && workshop && !solved) return;
    if ((drag && drag.id !== e.pointerId) || (poke && poke.id !== e.pointerId)) return; // a second finger never takes over a live drag
    e.preventDefault(); G.unlockAudio?.(); idle.poke(); const p = local(e);
    try { svg.setPointerCapture(e.pointerId); } catch { /* mouse */ }
    if (crossing) return;
    if (solved && !workshop) { const s0 = roadHit(p); if (s0 != null) startPoke(s0, e.pointerId); return; }
    stopDemo();
    const peg = nearPeg(p, null, armed !== null);
    if (peg && armed === null) { // a press well off the peg's centre but on a plank is a poke, not the start of a piece
      const q = pegPos(peg); if (Math.hypot(q.x - p.x, q.y - p.y) > Math.max(0.2 * K, 22)) { const s2 = roadHit(p); if (s2 != null) { startPoke(s2, e.pointerId); return; } }
    }
    if (peg) { if (!selected && kinds.length) selected = kinds[0]; drag = { from: peg, kind: selected, x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, sx: p.x, sy: p.y, moved: false, id: e.pointerId, snap: null, piece: null }; refreshPegs(); return; }
    const pv = pieceAt(p);
    if (pv && pv.m.kind === 'plank') { const s1 = roadHit(p); if (s1 != null) { startPoke(s1, e.pointerId); poke.pending = pv; poke.t0 = performance.now(); return; } }
    if (pv) { lifted = pv.m; liftSeal.classList.remove('hidden'); const a = pegPos(pv.m.a); const b = pegPos(pv.m.b); positionLift((a.x + b.x) / 2, (a.y + b.y) / 2); drawRest(); G.sound.cue('lift'); return; }
    if (lifted) { lifted = null; liftSeal.classList.add('hidden'); drawRest(); }
    const s = roadHit(p);
    if (s != null && selected !== null || s != null) { startPoke(s, e.pointerId); return; }
    if (lay.pan) drag = { pan: true, x: e.clientX, id: e.pointerId, panX };
    armed = null; refreshPegs();
  });
  function positionLift(x, y) { const ins = 40; liftSeal.style.left = `${Math.max(8, Math.min(stageW - 72, x - 32))}px`; liftSeal.style.top = `${Math.max(76, y - ins - 70)}px`; }
  svg.addEventListener('pointermove', (e) => {
    if (workshop) { const pp = local(e); if (!hover || Math.hypot(pp.x - hover.x, pp.y - hover.y) > 14) { hover = pp; dimPegs(); } }
    if (poke && poke.id === e.pointerId) { const s = roadHit(local(e)); if (s != null) pokeAt(s); return; }
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.pan) { panX = Math.max(W - stageW, Math.min(0, drag.panX + e.clientX - drag.x)); applyPan(); return; }
    const p = local(e); drag.x = p.x; drag.y = p.y; drag.cx = e.clientX; drag.cy = e.clientY; if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true;
    if (!drag.moved) return;
    moveDragPiece();
  });
  function moveDragPiece() {
    const p = { x: drag.x, y: drag.y };
    if (!drag.piece) { drag.piece = makePiece(drag.kind || 'plank', 'drag', gFx); }
    drag.snap = nearPeg(p, (id) => id !== drag.from && tryLay(pz, members, drag.kind, drag.from, id).ok);
    const a = pegPos(drag.from); const b = drag.snap ? pegPos(drag.snap) : p;
    drag.piece.set({ a, b, use: 0, mode: 'calm' }, { K, ghostOnly: true }); refreshPegs();
  }
  // holding a piece near the edge of a wide board slides the board, so the far pegs can be reached without letting go
  function edgePan(dt) {
    if (!lay.pan || !drag || drag.pan || !drag.moved || drag.cx == null) return; const edge = 72; const x = drag.cx; let v = 0;
    if (x > W - G.inset.right - edge) v = -(x - (W - G.inset.right - edge)) / edge; else if (x < G.inset.left + edge) v = (G.inset.left + edge - x) / edge;
    if (!v) return; const np = Math.max(W - stageW, Math.min(0, panX + Math.max(-1, Math.min(1, v)) * 0.5 * dt)); if (np === panX) return;
    panX = np; applyPan(); const r = svg.getBoundingClientRect(); drag.x = drag.cx - r.left; drag.y = drag.cy - r.top; moveDragPiece();
  }
  const endDrag = (e) => {
    if (poke && poke.id === e.pointerId) { endPoke(); return; }
    if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
    if (d.piece) d.piece.remove();
    if (d.pan) return;
    if (e.type === 'pointercancel') { refreshPegs(); return; }
    if (d.moved) { const to = d.snap || nearPeg({ x: d.x, y: d.y }); if (to && to !== d.from) { const r = tryLay(pz, members, d.kind, d.from, to); if (r.ok) placeLinks(r.links); else refuse(r.why, d.from, pegPos(to)); } else if (!to) { drag = null; G.sound.cue('tock'); } }
    else tapPeg(d.from);
    refreshPegs();
  };
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag); svg.addEventListener('lostpointercapture', (e) => { if (drag && drag.id === e.pointerId && !drag.pan) endDrag({ pointerId: e.pointerId, type: 'pointercancel' }); });
  const distSeg = (p, a, b) => { const t = Math.max(0, Math.min(1, projT(p, a, b))); return Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.y - (a.y + (b.y - a.y) * t)); };
  function projT(p, a, b) { const dx = b.x - a.x; const dy = b.y - a.y; const l2 = dx * dx + dy * dy || 1; return ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2; }

  // ---- the poke ----
  let pokeLast = 0;
  function startPoke(s, id) { poke = { id, s }; relax = null; if (!G.session.seen.poke) { G.session.seen.poke = true; G.persist?.(); } clearTeach(); pokeAt(s, true); }
  function pokeAt(s, force = false) {
    const now = performance.now(); if (!force && now - pokeLast < 33) return; pokeLast = now; poke.s = s;
    const mc = modelFor(); if (!mc.road) return;
    const loads = loadsAt(mc.road, [{ dx: 0, w: train[0].w }], s);
    const res = solve(mc.model, loads); const uses = mc.model.pieces.map((q) => pieceUse(mc.model, res, q));
    poke.snap = { u: Array.from(res.u), uses, s }; renderPose(poke.snap, 1, { travellerAt: s, poking: true });
  }
  function endPoke() {
    const p = poke; poke = null;
    if (p?.pending && performance.now() - p.t0 < 260) { // a quick tap on a plank lifts it; holding pokes
      relax = null; resetPegs(); drawRest(); lifted = p.pending.m; liftSeal.classList.remove('hidden'); const a = pegPos(lifted.a); const c = pegPos(lifted.b); positionLift((a.x + c.x) / 2, (a.y + c.y) / 2); drawRest(); G.sound.cue('lift'); return;
    }
    if (p?.snap) relax = { snap: p.snap, t0: performance.now(), dur: 320 };
  }

  // ---- drawing a station ----
  const travFig = svgEl('g', {}, gTrain); const pokeFig = svgEl('g', {}, gFx);
  function renderPose(snap, mix, { travellerAt = null, poking = false, stopWeak = -1, lacquer = 0, walk = false, t = 0, wavePose = false } = {}) {
    const mc = modelFor(); const { model, all, k } = mc; const u = snap.u.map((v) => v * mix); const uses = snap.uses.map((q) => ({ ...q, use: q.use * mix }));
    const pose = poseOf(pz, model, u, uses, k);
    pose.pieces.forEach((p, i) => {
      const m = all[i]; const view = pieceViews.get(keyOf(m)); if (!view) return;
      const a = { x: sx(p.a.x), y: sy(p.a.y) }; const b = { x: sx(p.b.x), y: sy(p.b.y) }; const mid = p.mid ? { x: sx(p.mid.x), y: sy(p.mid.y) } : null;
      const L = Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y); const bw = bowOf(L, p.use, p.mode) * K * (p.a.x < p.b.x || (p.a.x === p.b.x && p.a.y < p.b.y) ? 1 : -1);
      const over = p.use > 1;
      view.view.set({ a, b, mid, use: p.use, mode: p.mode, slack: p.slack }, { K, bow: bw, fixed: !!m.fixed, lacquer: lacquer > 0 && lacqAt(m, lacquer), tremble: over && !G.reduced });
      view.view.g.classList.toggle('pulse', i === stopWeak);
      if (p.use > 0.7 && !G.reduced) G.sound.cue('creak', i, p.use);
    });
    // pegs follow the pose of road joints
    pose.pieces.length; model.nodes.forEach((nd) => { if (nd.peg) { const v = pegView.get(nd.id); if (v) v.place(sx(nd.x + shownD(u[model.nodes.indexOf(nd) * 3], k)), sy(nd.y + shownD(u[model.nodes.indexOf(nd) * 3 + 1], k))); } });
    if (travellerAt != null && mc.road) drawTrain(mc.road, (ni) => ({ x: model.nodes[ni].x + shownD(u[ni * 3], k), y: model.nodes[ni].y + shownD(u[ni * 3 + 1], k) }), travellerAt, { walk, t, poking, wavePose });
    return pose;
  }
  const shownD = (d, k) => 1.4 * Math.tanh((d * k) / 1.4);
  const lacqAt = (m, prog) => { const a = pegs.get(m.a); const b = pegs.get(m.b); const xs = pz.pegs.map((q) => q.x); const x0 = Math.min(...xs); const x1 = Math.max(...xs); return ((a.x + b.x) / 2 - x0) / (x1 - x0 || 1) <= prog; };
  function resetPegs() { for (const p of pz.pegs) pegView.get(p.id).place(sx(p.x), sy(p.y)); }

  // ---- the train ----
  const WHO_LANTERN = ['luke', 'olivia', 'audrey', 'mia', 'bella'];
  // a figure is rebuilt only when its pose changes (a step of the animation clock) and is moved by its transform alone,
  // so a crossing makes a few short-lived nodes a second, not thousands
  const slots = new Map();
  function putFig(host, i, tf, key, fn) {
    let list = slots.get(host); if (!list) { list = []; slots.set(host, list); }
    let g = list[i]; if (!g) { g = svgEl('g', {}, host); list[i] = g; }
    g.setAttribute('transform', tf); if (g._k !== key) { g._k = key; g.innerHTML = fn(); }
  }
  const trimFigs = (host, n) => { const list = slots.get(host); if (!list) return; while (list.length > n) list.pop().remove(); };
  function drawTrain(road, pos, front, { walk = false, t = 0, poking = false, wavePose = false } = {}) {
    const sc = trav; const dirFlip = 1; const tq = Math.floor(t * 12); let n = 0;
    const spot = (at) => { const q = onRoad(road, pos, at); return { x: sx(q.x), y: sy(q.y) - thickness('plank', K) / 2 + 1, ang: -q.ang * 180 / Math.PI }; };
    const clampAng = (a) => Math.max(-22, Math.min(22, a));
    const who = mt.who; const name = walk ? 'walk' : 'idle';
    const loads = train.slice();
    const tn = trainName();
    if (tn === 'light' || tn === 'basket' || tn === 'cat') {
      const q = spot(front); const pn = wavePose ? 'wave' : (tn === 'basket' ? (walk ? 'walk' : 'carry') : name);
      putFig(travFig, n++, `translate(${q.x} ${q.y}) rotate(${clampAng(q.ang) * 0.5}) scale(${sc})`, `${tn}|${who}|${pn}|${tq}`, () => (tn === 'cat' ? tama({ name: 'idle', t, dir: 1 }) : person(who, { name: pn, t, dir: dirFlip })) + (tn === 'basket' ? `<g transform="translate(0 -56)">${cargo(mt.carries)}</g>` : ''));
    } else if (tn === 'cart' || tn === 'wagon' || tn === 'ox') {
      const span = loads[1].dx * K; const back = spot(front - loads[1].dx); const fr = spot(front);
      const mid = { x: (back.x + fr.x) / 2, y: (back.y + fr.y) / 2 }; const ang = Math.atan2(back.y - fr.y, fr.x - back.x) * 180 / Math.PI * -1;
      const rot = (front * 80) % 360; const cs = sc * (tn === 'ox' ? 1 : 1.05);
      if (tn === 'ox') { const o2 = spot(front - 0.5); putFig(travFig, n++, `translate(${o2.x + K * 0.9} ${o2.y}) rotate(${clampAng(o2.ang) * 0.5}) scale(${sc * 0.82})`, `ox|${walk}|${tq}`, () => oxArt(t, walk)); }
      putFig(travFig, n++, `translate(${mid.x} ${mid.y}) rotate(${clampAng(-ang) * 0.6}) scale(${cs})`, `cart|${tn}|${Math.round(span)}|${Math.round(rot / 9)}`, () => cartBody(span / cs, tn, mt.carries, rot));
      const p = tn === 'ox' ? spot(front + 0.15) : spot(front + 0.35); const pn = wavePose ? 'wave' : walk ? 'walk' : 'idle';
      putFig(travFig, n++, `translate(${p.x + (tn === 'ox' ? K * 0.45 : 0)} ${p.y}) scale(${sc})`, `cp|${who}|${pn}|${tq}`, () => person(who, { name: pn, t }));
    } else if (tn === 'lanterns') {
      const pn = wavePose ? 'wave' : walk ? 'walk' : 'idle';
      loads.slice().reverse().forEach((ld, i) => { const idx = loads.length - 1 - i; const q = spot(front - ld.dx); putFig(travFig, n++, `translate(${q.x} ${q.y}) scale(${sc * 0.9})`, `ln|${idx}|${pn}|${wavePose}|${tq}`, () => person(WHO_LANTERN[idx], { name: pn, t: t + idx * 0.3, lantern: !wavePose })); });
    }
    trimFigs(travFig, n);
    if (poking) pokeFig.innerHTML = '';
  }
  const trainName = () => (pz.workshop ? ({ audrey: 'light', mia: 'light', luke: 'light', mommy: 'basket', daddy: 'ox', lanterns: 'lanterns', cat: 'cat' }[o.who || 'audrey'] || 'light') : ({ 'first-plank': 'light', 'stones-in-the-stream': 'light', 'two-legs': 'basket', 'short-and-sturdy': 'ox', 'the-long-lean': 'ox', 'the-square-that-leans': 'light', 'the-vine-road': 'light', 'the-lantern-supper': 'lanterns' }[pz.id] || (train.length === 2 && train[1].w === 1.4 ? 'wagon' : 'cart')));
  // the train waits at the start of the road
  function drawWaiting(tt = 0) {
    const a = pegPos(pz.start); const sc = trav; const tn = trainName(); const tq = Math.floor(tt * 5); let n = 0;
    const y = a.y - thickness('plank', K) / 2 + 1;
    const fig = (tf, key, fn) => putFig(travFig, n++, tf, `w|${key}|${tq}`, fn);
    if (tn === 'lanterns') { const q = lanternQueue(a, y); ['luke', 'olivia', 'audrey', 'mia', 'bella'].forEach((w, i) => { fig(`translate(${q.x(i)} ${q.y(i)}) scale(${sc * q.s})`, `ln${w}${i}`, () => person(w, { name: 'idle', t: i + tt, lantern: true })); }); }
    else if (tn === 'cat') fig(`translate(${a.x} ${y}) scale(${sc})`, 'cat', () => tama({ name: 'idle', t: 0 }));
    else if (tn === 'light' || tn === 'basket') fig(`translate(${a.x} ${y}) scale(${sc})`, `${tn}${mt.who}${fails >= 2}`, () => person(mt.who, { name: tn === 'basket' ? 'carry' : fails >= 2 ? 'think' : 'idle', t: tt }) + (tn === 'basket' ? `<g transform="translate(0 -56)">${cargo(mt.carries)}</g>` : ''));
    else {
      const span = (train[1]?.dx || 1.2) * K;
      if (tn === 'ox') fig(`translate(${a.x + K * 0.15} ${y}) scale(${sc * 0.82})`, 'ox', () => oxArt(0, false));
      fig(`translate(${Math.max(a.x - span / 2 - K * 0.1, 8 + span / 2 + 22 * sc)} ${y}) scale(${sc})`, `cart${tn}`, () => cartBody(span / sc, tn, mt.carries, 0));
      fig(`translate(${a.x + K * (tn === 'ox' ? 0.7 : 0.35)} ${y}) scale(${sc})`, `drv${mt.who}${fails >= 2}`, () => person(mt.who, { name: fails >= 2 ? 'think' : 'idle', t: tt }));
    }
    trimFigs(travFig, n);
  }
  // the five bearers wait on the near bank in two staggered rows, all of them inside the screen
  function lanternQueue(a, y) {
    const left = G.inset.left + 34; const per = Math.max(24, Math.min(K * 0.62, (a.x - K * 0.35 - left) / 2.5)); const s0 = Math.max(0.9, Math.min(1.05, K / 110));
    return { x: (i) => Math.max(left, a.x - K * 0.35 - Math.floor(i / 2) * per * 1.15 - (i % 2) * per * 0.55), y: (i) => y - (i % 2) * K * 0.16, s: s0 };
  }

  // ---- Try, the crossing ----
  function cancelCrossing() { crossing = null; busy = false; relaxBridge(); G.sound.cue('humOff'); resetPegs(); drawRest(); drawWaiting(); }
  function relaxBridge() { crossing = null; }
  function tryCross() {
    if (busy || crossing) return; G.unlockAudio?.(); idle.poke(); stopDemo(); clearTeach(); clearTimeout(sayTimer); setAsk();
    const mc = modelFor(); const full = !mc.partial && mc.road;
    let res = null;
    if (full) res = cross(pz, members, { keep: true }, STEP);
    const t0 = performance.now(); busy = true; armed = null; lifted = null; liftSeal.classList.add('hidden'); clearGhost(); refreshPegs();
    if (!full || res.reason === 'gap' || res.reason === 'steep' || !res.stations) {
      const reason = res?.reason === 'steep' ? 'steep' : 'gap';
      crossing = { kind: 'gap', reason, t0, road: mc.road, ended: false }; verdict = { ok: false, reason, sag: 0, worstUse: 0 }; return;
    }
    const lim = pz.sagLimit || 0.12; const last = res.total + Math.max(...train.map((t) => t.dx));
    let stopI = res.stations.findIndex((st) => st.drop > lim + 1e-9 || st.uses.some((q) => q.use > 1 + 1e-9));
    const speed = Math.min(1.1, last / 3);
    crossing = { kind: res.ok ? 'pass' : 'stop', res, stations: res.stations, t0, speed, last, total: res.total, stopI, phase: 'walk', pt: 0, k: mc.k, lim };
    verdict = { ok: res.ok, reason: res.reason, sag: res.sag, worstUse: res.worstUse };
    if (G.reduced && !res.ok) crossing.phase = 'jump';
  }
  function stationAt(c, s) { const st = c.stations; const f = Math.max(0, Math.min(st.length - 1, s / STEP)); const i = Math.floor(f); const j = Math.min(st.length - 1, i + 1); const w = f - i; const mixArr = (a, b) => a.map((v, n) => v + (b[n] - v) * w); return { u: mixArr(st[i].u, st[j].u), uses: st[i].uses.map((q, n) => ({ ...q, use: q.use + (st[j].uses[n].use - q.use) * w, N: q.N + (st[j].uses[n].N - q.N) * w })) , i: w > 0.5 ? j : i }; }

  function stepCrossing(dt, t) {
    const c = crossing; if (!c) return; const now = performance.now(); const el = (now - c.t0) / 1000; const mc = modelFor();
    if (c.kind === 'gap') {
      // walk along the road as far as it goes, shrug, walk back
      const total = c.road?.total || 0; const spd = 1.1; const out = Math.min(total, el * spd); const back = Math.max(0, el - total / spd - 1.4) * 1.4;
      const s = el < total / spd + 1.4 ? out : Math.max(0, total - back);
      if (!c.said && el > total / spd + 0.2) { c.said = true; reasonSay(c.reason); }
      if (c.road) { const zero = { u: new Array(mc.model.nodes.length * 3).fill(0), uses: mc.model.pieces.map(() => ({ use: 0, mode: 'calm', N: 0 })) }; renderPose(zero, 0, { travellerAt: s, walk: el < total / spd || el > total / spd + 1.4, t: t / 1000 }); } else { drawWaiting(); }
      if (el > (total / spd + 1.4 + total / 1.4 + 0.6)) { crossing = null; busy = false; fails++; stuck(); resetPegs(); drawRest(); drawWaiting(); }
      return;
    }
    if (c.phase === 'jump') { if (!c.said) { c.said = true; c.jt = now; const st = c.stations; const idx = c.stopI >= 0 ? c.stopI : st.length - 1; c.snap = stationAt(c, st[idx].s); renderPose(c.snap, 1, { travellerAt: Math.max(0, st[idx].s - 0.3), t: t / 1000, stopWeak: weakOf(c.snap) }); reasonSay(reasonFor(pz, { reason: c.res.reason }, poseOf(pz, mc.model, c.snap.u, c.snap.uses, c.k))); } if (now - c.jt > 1400) endStop(); return; }
    if (c.phase === 'walk') {
      const s = Math.min(c.last, el * c.speed); c.s = s;
      if (c.kind === 'stop') { const stopS = c.stations[c.stopI].s; const walkTo = Math.max(0, stopS - 0.3); if (s >= walkTo) { c.phase = 'hold'; c.ht = now; c.walkTo = walkTo; c.snap = stationAt(c, stopS); const pose = poseOf(pz, mc.model, c.snap.u, c.snap.uses, c.k); c.weak = weakOf(c.snap); c.reason = reasonFor(pz, { reason: c.res.reason }, pose); reasonSay(c.reason); return; } }
      const snap = stationAt(c, s); renderPose(snap, 1, { travellerAt: Math.min(s, c.total), walk: s < c.last, t: t / 1000 }); if (!c.stepT || now - c.stepT > 500) { c.stepT = now; G.sound.cue('step'); }
      if (s >= c.last) { if (c.kind === 'pass') { c.phase = 'lacquer'; c.lt = now; G.sound.cue('brush'); } }
      return;
    }
    if (c.phase === 'hold') {
      const hold = (now - c.ht) / 1000; const ease1 = Math.min(1, hold / 0.4);
      const snap = stationAt(c, c.walkTo + (c.stations[c.stopI].s - c.walkTo) * ease1);
      renderPose(snap, 1, { travellerAt: c.walkTo, walk: false, t: t / 1000, stopWeak: c.weak }); G.sound.cue('hum', Math.min(1.2, c.res.worstUse));
      if (hold > 2.4) { c.phase = 'back'; c.bt = now; G.sound.cue('humOff'); pieceViews.forEach((v) => v.view.g.classList.remove('pulse')); }
      return;
    }
    if (c.phase === 'back') {
      const b = (now - c.bt) / 1000; const mix = Math.max(0, 1 - b / 0.5); const s = Math.max(0, c.walkTo - b * 1.6);
      renderPose(c.snap, mix, { travellerAt: s, walk: s > 0, t: t / 1000 });
      if (s <= 0 && mix <= 0) endStop();
      return;
    }
    if (c.phase === 'lacquer') {
      const l = Math.min(1, (now - c.lt) / (G.reduced ? 1 : 2600)); const zero = { u: new Array(mc.model.nodes.length * 3).fill(0), uses: mc.model.pieces.map(() => ({ use: 0, mode: 'calm', N: 0 })) };
      renderPose(zero, 0, { travellerAt: c.total + 0.4, lacquer: l * 1.05, wavePose: true, t: t / 1000 }); recvPose = 'glad';
      if (l >= 1) { c.phase = 'done'; c.dt = now; pieceViews.forEach((v) => { v.lacq = 1; }); onPassed(); }
      return;
    }
    if (c.phase === 'done') { renderPose({ u: new Array(mc.model.nodes.length * 3).fill(0), uses: mc.model.pieces.map(() => ({ use: 0, mode: 'calm', N: 0 })) }, 0, { travellerAt: c.total + 0.4, lacquer: 2, wavePose: true, t: t / 1000 }); }
  }
  const weakOf = (snap) => snap.uses.reduce((w, q, i) => (q.use > (snap.uses[w]?.use ?? -1) ? i : w), 0);
  function endStop() { busy = false; crossing = null; fails++; stuck(); resetPegs(); drawRest(); drawWaiting(); pieceViews.forEach((v) => v.view.g.classList.remove('pulse')); }
  function reasonSay(reason) {
    if (reason === 'squeeze') G.sawSqueeze?.();
    const line = reasonLine(pz.id, reason); const first = !spoken.has(`r:${reason}`); spoken.add(`r:${reason}`); say(line, 'sagi', { speak: first, hold: 9000 });
    lookAt = weakX(); tamaPose = 'alert'; setTimeout(() => { tamaPose = 'idle'; }, 3000); showAudrey('think', 4200);
  }
  const weakX = () => null;
  let stuckTimer = 0; // the reason stays on the slip; the kind line follows it, never replaces it
  function stuck() { clearTimeout(stuckTimer); const line = fails === 3 ? UI.stuck : fails === 6 ? UI.stuck2 : null; if (line) stuckTimer = setTimeout(() => say(line, 'sagi', { hold: 8000 }), 2600); }

  let passed = false;
  function onPassed() {
    solved = true; busy = true; passed = true; showAudrey('cheer1', 0); sagiPose = 'glad'; wiggle = 4200; G.sound.cue('stamp'); setTimeout(() => G.sound.cue('lantern'), 220);
    const lines = [{ t: P[pz.id]?.win || 'The bridge held.', who: 'N' }];
    const first = o.onPass?.(members.map((m) => ({ ...m })), { sag: verdict?.sag }) || {};
    if (workshop) lines[0].t = 'It held. The bridge is lacquered.';
    say(lines[0].t, 'N', { hold: 0 });
    if (first.word && WORDS[first.word]) setTimeout(() => say(WORDS[first.word].text, 'sagi', { hold: 0 }), 3200);
    tryBtn.classList.add('hidden'); if (!workshop) nextBtn.classList.remove('hidden'); hintBtn.classList.add('hidden'); refreshRack();
    stampSeal();
  }
  // the pass stamp sits at the end of the name plaque, on a clear patch, never over the scenery
  function stampAt() { const r = titleSlip.getBoundingClientRect(); const o2 = svg.getBoundingClientRect(); if (!r.width || w2()) return { x: stageW - 70 - G.inset.right, y: lay.barH + 118 }; return { x: r.right - o2.left + 40, y: r.top - o2.top + r.height / 2 }; }
  const w2 = () => titleSlip.classList.contains('hidden') || W < 520;
  function stampSeal() {
    const at = stampAt(); const g = svgEl('g', { transform: `translate(${at.x} ${at.y}) rotate(3) scale(.58)` }, gFx);
    g.innerHTML = `<circle r="44" fill="none" stroke="${PAL.ver}" stroke-width="3" opacity=".35"/><rect x="-30" y="-30" width="60" height="60" fill="${PAL.ver}" stroke="${PAL.key}" stroke-width="2.6"/><path d="M-18 14Q0 -18 18 14" fill="none" stroke="${PAL.paper}" stroke-width="5" stroke-linecap="round"/><path d="M-14 -14h28" stroke="${PAL.paper}" stroke-width="3" opacity=".8"/>`;
    fx.push({ el: g, t: 0, life: 99999999, stamp: true, at });
  }

  // ---- hints ----
  const hintState = { ghostKey: null };
  let hintHand = null; let hintAt = null;
  function clearGhost() { if (hintHand) { hintHand.remove(); hintHand = null; } if (ghost) { ghost.remove(); ghost = null; } clearTimeout(glowTimer); for (const v of pegView.values()) v.glow(false); }
  function hint() {
    if (busy || crossing) return; idle.poke(); const placed = members.map((m) => ({ ...m })); const r = ladder.press(placed);
    const nh = nextHint(pz, placed, (m) => 0); clearGhost();
    if (!nh) { say(P[pz.id]?.look || 'Look at the whole bridge.', 'sagi', { hold: 7000 }); return; }
    const { piece } = nh;
    if (r === 1) { say(P[pz.id]?.look || 'Look here.', 'sagi', { hold: 8000 }); pegView.get(piece.a).glow(true); pegView.get(piece.b).glow(true); glowTimer = setTimeout(() => { for (const v of pegView.values()) v.glow(false); }, 4000); sagiPose = 'pointing'; setTimeout(() => { sagiPose = 'idle'; }, 3000); showAudrey('point', 3200); }
    else if (r === 2 || (r === 3 && nh.lift)) {
      if (nh.lift && r === 3) { say(REFUSE.liftfirst, 'sagi', { hold: 6000 }); lifted = nh.lift; const pv = pieceViews.get(keyOf(nh.lift)); if (pv) { const a = pegPos(nh.lift.a); const b = pegPos(nh.lift.b); liftSeal.classList.remove('hidden'); positionLift((a.x + b.x) / 2, (a.y + b.y) / 2); drawRest(); } return; }
      say(P[pz.id]?.rung2 || 'Like this.', 'sagi', { hold: 8000 }); ghost = makePiece(piece.kind, 'ghost', gFx); ghost.set({ a: pegPos(piece.a), b: pegPos(piece.b), use: 0, mode: 'calm' }, { K, hint: true }); ghost.g.setAttribute('class', 'piece hintghost'); ghost.g.style.opacity = ''; hintHand = svgEl('g', { 'pointer-events': 'none' }, gFx); hintHand.innerHTML = handArt(0); hintAt = pegPos(piece.a);
    } else {
      const lay1 = tryLay(pz, members, piece.kind, piece.a, piece.b); if (lay1.ok) { say('Like this.', 'sagi', { hold: 5000 }); placeLinks(lay1.links, { viaHint: true }); }
    }
    refreshRack();
  }
  const idle = createIdle({ first: pz.id === 'first-plank' || pz.id === 'stones-in-the-stream' ? 8000 : 25000, onWiggle: (n) => { wiggle = 2000; showAudrey('wave', 2400); G.sound.cue('tama'); const nh = !solved && nextHint(pz, members.map((m) => ({ ...m }))); tamaDir = nh ? (pegs.get(nh.piece.a).x > (pz.banks[0] + pz.banks[1]) / 2 ? 1 : -1) : 1; void n; } });
  idle.poke();

  // ---- teaching by showing (docs/DESIGN.md 3.7): the first plank is demonstrated until she touches the board; the poke is shown once ----
  const gDemo = svgEl('g', { 'pointer-events': 'none' }, gFx); let demoOn = pz.id === 'first-plank' && !workshop && !(o.members && o.members.length); let demoPiece = null; const demoT0 = performance.now() + 1600;
  const demoHand = svgEl('g', { opacity: '0' }, gDemo); demoHand.innerHTML = handArt(0);
  function stopDemo() { if (!demoOn) return; demoOn = false; demoPiece?.remove(); demoPiece = null; gDemo.innerHTML = ''; }
  function stepDemo(now) {
    if (!demoOn || now < demoT0) return; const first = pz.solutions[0]?.[0]; if (!first) return;
    const a = pegPos(first.a); const b = pegPos(first.b); if (!demoPiece) demoPiece = makePiece('plank', 'demo', gDemo);
    const T = G.reduced ? 1500 : (now - demoT0) % 6800; const hs = Math.min(0.78, 0.5 + K / 260);
    let x = a.x; let y = a.y; let alpha = 1; let press = 0; let plankTo = null; let plankOp = 0;
    if (G.reduced) { alpha = 1; plankTo = b; plankOp = 0.5; }
    else if (T < 500) alpha = T / 500;
    else if (T < 900) press = (T - 500) / 400;
    else if (T < 2500) { const f = ease.smooth((T - 900) / 1600); x = a.x + (b.x - a.x) * f; y = a.y + (b.y - a.y) * f; press = 1; plankTo = { x, y }; plankOp = 0.6; }
    else if (T < 2900) { x = b.x; y = b.y; press = 1 - (T - 2500) / 400; plankTo = b; plankOp = 0.6; }
    else if (T < 4200) { x = b.x; y = b.y; alpha = Math.max(0, 1 - (T - 2900) / 500); plankTo = b; plankOp = Math.max(0, 0.6 - (T - 3300) / 900); }
    else alpha = 0;
    demoHand.setAttribute('transform', `translate(${x} ${y + 3}) scale(${hs}) rotate(-8)`); demoHand.setAttribute('opacity', String(Math.max(0, alpha)));
    if (plankTo && plankOp > 0) { demoPiece.set({ a, b: plankTo, use: 0, mode: 'calm' }, { K, hint: true }); demoPiece.g.style.opacity = String(plankOp); demoPiece.g.style.display = ''; } else demoPiece.g.style.display = 'none';
    demoHand.firstElementChild?.setAttribute('transform', `translate(0 ${press * 6})`);
  }
  let teach = null;
  function clearTeach() { if (teach) { teach.g.remove(); teach = null; } }
  function updateTeach() {
    const want = pz.id === 'stones-in-the-stream' && !workshop && !G.session.seen.poke && !solved && !crossing && !busy;
    const mc = want ? modelFor() : null;
    if (!want || !mc.road || mc.partial) { clearTeach(); return; }
    if (teach) return;
    const total = mc.road.total; const nodeAt = (ni) => ({ x: mc.model.nodes[ni].x, y: mc.model.nodes[ni].y }); let pick = null;
    for (const f of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) { const q = onRoad(mc.road, nodeAt, total * f); const px = sx(q.x); const py = sy(q.y); if (pz.pegs.every((p) => Math.hypot(sx(p.x) - px, sy(p.y) - py) > 0.4 * K)) { pick = { x: px, y: py }; break; } }
    if (!pick) return;
    const g = svgEl('g', { 'pointer-events': 'none' }, gFx); const ring = svgEl('circle', { r: '24', fill: 'none', stroke: PAL.ver, 'stroke-width': '4', opacity: '.7' }, g); const hand = svgEl('g', {}, g); hand.innerHTML = handArt(0);
    teach = { g, ring, hand, x: pick.x, y: pick.y }; say(UI.poke, 'sagi', { hold: 9000 });
  }
  function stepTeach(now) { if (!teach) return; const p = G.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 420); teach.ring.setAttribute('transform', `translate(${teach.x} ${teach.y})`); teach.ring.setAttribute('r', String(18 + p * 12)); teach.ring.setAttribute('opacity', String(0.8 - p * 0.5)); teach.hand.setAttribute('transform', `translate(${teach.x + 4} ${teach.y + 6 + p * 8}) scale(.62) rotate(-8)`); }

  // ---- the frame loop ----
  let last = performance.now(); let hiddenPaused = false;
  function update(dt, t) {
    stage.update(dt, t); const now = performance.now();
    if (wiggle > 0) wiggle -= dt;
    stepDemo(now); stepTeach(now); edgePan(dt);
    if (hintHand) { const p = G.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 380); hintHand.setAttribute('transform', `translate(${hintAt.x + 3} ${hintAt.y + 4 + p * 7}) scale(.66) rotate(-8)`); }
    if (now - lastCharDraw > 90 || crossing) { lastCharDraw = now; drawChars(t); if (!crossing && !poke && !relax && !solved) drawWaiting(t / 1000); }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.stamp) { const s = Math.max(1, 1.5 - f.t / 500) * 0.58; f.el.setAttribute('transform', `translate(${f.at.x} ${f.at.y}) rotate(3) scale(${s})`); continue; } if (f.dx != null) { const p = Math.min(1, f.t / f.life); f.el.setAttribute('cy', String(parseFloat(f.el.getAttribute('cy') || '0') + f.dy * dt / 1000)); f.el.setAttribute('cx', String(parseFloat(f.el.getAttribute('cx')) + f.dx * dt / 1000)); f.el.setAttribute('opacity', String(0.8 * (1 - p))); f.el.setAttribute('r', String(3 + p * 5)); } if (f.fade) f.el.style.opacity = String(0.5 * (1 - f.t / f.life)); if (f.t >= f.life) { f.el.remove(); fx.splice(i, 1); } }
    if (crossing) stepCrossing(dt, t);
    else if (poke) { /* drawn on pointer events */ }
    else if (relax) { const p = Math.min(1, (now - relax.t0) / relax.dur); const m = 1 - ease.smooth(p); if (p >= 1) { relax = null; resetPegs(); drawRest(); drawWaiting(); } else renderPose(relax.snap, m, { travellerAt: relax.snap.s, t: t / 1000 }); }
    else if (!solved) { if (!G.reduced && pieceViews.size) { /* nail settle */ for (const [, v] of pieceViews) if (now - v.born < 160) { drawRest(); break; } } }
  }
  function visibility(hid) { if (hid) idle.pause(); else idle.resume(); }

  // ---- first paint ----
  sync(); resetPegs(); drawRest(); drawWaiting(); drawChars(0); refreshRack(); refreshPegs(); setAsk(); updateTeach();
  if (o.solved) { solved = true; passed = true; pieceViews.forEach((v) => { v.lacq = 1; }); drawRest(); tryBtn.classList.add('hidden'); nextBtn.classList.remove('hidden'); hintBtn.classList.add('hidden'); sayText.textContent = P[pz.id]?.win || ''; }
  setTimeout(() => { if (!o.quiet) say(askLine(pz.id, Object.values(pz.pile).reduce((a, b) => a + b, 0)), 'sagi'); }, 400);
  G.live(askText());

  const api = {
    el: screen, update, visibility, name: workshop ? 'workshop' : 'board', tryNow: tryCross, hintNow: hint,
    destroy() { clearTimeout(stuckTimer); clearTimeout(audreyTimer); if (drag?.piece) drag.piece.remove(); drag = null; poke = null; idle.stop(); clearTimeout(sayTimer); clearTimeout(glowTimer); clearTimeout(armedTimer); G.sound.cue('humOff'); stage.destroy(); screen.remove(); },
    state() { return { puzzleId: pz.id, members: fromM(members), fixed: fromM(pz.fixed), pile: pileLeft(pz, members), selected, busy: (busy && !solved) || (!!crossing && crossing.phase !== 'done'), verdict, solved, hintRung: ladder.rung }; },
    solution() { return fromM(pz.solutions[0] || []); },
    pegPoint(id) { const p = pegs.get(id); if (!p) return null; const r = svg.getBoundingClientRect(); return { x: r.left + sx(p.x), y: r.top + sy(p.y) }; },
    rackPoint(kind) { const r = rack.get(kind)?.b.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; },
    members: () => members, passedNow: () => passed && solved, setMembers(ms) { members = ms.map((m) => ({ ...m })); onChange({ fresh: true }); },
    pz, lay, say, selectKind: select, solved: () => solved, afterPassed: () => nextBtn,
    showNext(on) { nextBtn.classList.toggle('hidden', !on); tryBtn.classList.toggle('hidden', on); },
    rebuild() { G.carry = { id: pz.id, undo: undo.map((u) => JSON.parse(JSON.stringify(u))), rung: ladder.rung, fails }; if (solved && !workshop) return G.show(() => mountBoard(G, { ...o, members: members.map((m) => ({ ...m })), solved: true, quiet: true }), { wipe: false }); o.onChange?.(members.map((m) => ({ ...m })), {}); if (workshop) G.openWorkshop(); else G.openBoard(pz.id); },
    get replaying() { return !!o.replay; },
  };
  return api;
}
