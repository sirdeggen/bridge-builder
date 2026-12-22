// Bridge Builder: the shell. One scene at a time, a wipe between them, one frame loop, one save (docs/DESIGN.md 6.11, 8, 9).
import './game.css';
import { createVoice } from '../../sound.js';
import { loop } from '../../kit/motion.js';
import { loadSession, saveSession, fresh, nextPuzzle, chapterOf, atFromDone } from './save.js';
import { ORDER, PUZZLES, puzzleFor, makeStorm, toM, fromM, puzzleById, chapterPuzzles, meta as pmeta } from './puzzles.js';
import { createSound } from './sound.js';
import { VOICE_OF, PROLOGUE, P, WORDS, UI, preBeats, REST, FIRST_AFTER, NOTE_AFTER, LANTERN_AFTER, END, CHAPTERS, MEND } from './story.js';
import { installHook } from './test-hook.js';
import { mountBoard } from './view/board.js';
import { mountTitle } from './view/title.js';
import { mountTalk } from './view/talk.js';
import { mountChoice } from './view/choice.js';
import { mountMap } from './view/map.js';
import { mountScroll } from './view/scroll.js';
import { mountWorkshop } from './view/workshop.js';
import { mountMend } from './view/mend.js';
import { mountPause } from './view/pause.js';
import { paperTexture } from './art/stage.js';

const reducedQuery = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

export function mount(root, api) {
  const host = document.createElement('div'); host.className = 'bb'; root.appendChild(host);
  const { session, had } = loadSession();
  const G = { root: host, api, session, had, W: 0, H: 0, inset: { top: 0, right: 0, bottom: 0, left: 0 }, cur: null, transition: false, sitting: { chapters: 0, paused: false }, afterWin: null, reduced: reducedQuery() };
  const voice = createVoice({ audio: api.audio, game: 'bridge-builder' });
  G.sound = createSound(api.audio, session.settings);
  G.voice = voice;
  const measure = () => {
    G.W = host.clientWidth || window.innerWidth; G.H = host.clientHeight || window.innerHeight; G.reduced = reducedQuery();
    const cs = getComputedStyle(host); const n = (v) => parseFloat(cs.getPropertyValue(v)) || 0; G.inset = { top: n('--sat'), right: n('--sar'), bottom: n('--sab'), left: n('--sal') };
  };
  measure();
  paperTexture().then((url) => { if (url) host.style.setProperty('--paper-tex', `url(${url})`); });

  // ---- save, speech, the aria-live line ----
  G.persist = () => saveSession(G.session); G.hasSave = had;
  G.speak = (text, who = 'narrator') => { if (G.session.settings.voice === false || !text) return; try { voice.cancel(); voice.speak(text, { who: VOICE_OF(who) }); } catch { /* speech is optional */ } };
  G.live = (text) => { const l = host.querySelector('[aria-live]'); if (l) l.textContent = text; };
  G.unlockAudio = () => { try { api.audio?.unlockFromGesture?.(); } catch { /* audio is optional */ } };
  G.home = () => { G.persist(); voice.cancel(); try { api.onHome?.(); } catch { /* leaving */ } };
  G.setSetting = (k, v) => { G.session.settings[k] = v; G.persist(); if (k === 'sound' && !v) G.sound.stopBed(); if (k === 'voice' && !v) voice.cancel(); };
  G.prepare = (texts) => { try { voice.prepare(texts.filter(Boolean)); } catch { /* optional */ } };

  // ---- frame loop, paused while the page is hidden ----
  let stopLoop = null; let clock = 0;
  const frame = (dt) => { clock += dt; G.cur?.update?.(dt, clock); G.overlay?.update?.(dt, clock); };
  const startLoop = () => { if (!stopLoop) stopLoop = loop(frame); };
  const haltLoop = () => { stopLoop?.(); stopLoop = null; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { haltLoop(); G.cur?.visibility?.(true); voice.cancel(); } else { startLoop(); G.cur?.visibility?.(false); } });

  // ---- the block-print wipe ----
  const wipeEl = document.createElement('div'); wipeEl.className = 'wipe hidden'; host.appendChild(wipeEl);
  function wipeShape(W, H, portrait) {
    const R = (() => { let s = 3; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const span = portrait ? H : W; const len = span * 1.5; let d = '';
    if (!portrait) { d = `M${len} 0V${H}`; for (let y = H; y >= 0; y -= 34) d += `L${(80 + R() * 34).toFixed(1)} ${y}`; d += 'Z'; return `<svg width="${len}" height="${H}" viewBox="0 0 ${len} ${H}"><defs><linearGradient id="inkw" x1="0" x2="1"><stop offset="0" stop-color="#F4EEDC"/><stop offset=".88" stop-color="#F4EEDC"/><stop offset="1" stop-color="#0B1430"/></linearGradient></defs><path d="${d}" fill="url(#inkw)" stroke="#0B1430" stroke-width="3"/></svg>`; }
    d = `M0 ${len}H${W}`; for (let x = W; x >= 0; x -= 34) d += `L${x} ${(80 + R() * 34).toFixed(1)}`; d += 'Z'; return `<svg width="${W}" height="${len}" viewBox="0 0 ${W} ${len}"><defs><linearGradient id="inkw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4EEDC"/><stop offset=".88" stop-color="#F4EEDC"/><stop offset="1" stop-color="#0B1430"/></linearGradient></defs><path d="${d}" fill="url(#inkw)" stroke="#0B1430" stroke-width="3"/></svg>`;
  }
  async function wipe(inOut) {
    if (G.reduced) { wipeEl.classList.remove('hidden'); wipeEl.style.background = '#F4EEDC'; await anim(wipeEl, [{ opacity: inOut === 'in' ? 0 : 1 }, { opacity: inOut === 'in' ? 1 : 0 }], 130); if (inOut === 'out') wipeEl.classList.add('hidden'); return; }
    const portrait = G.H > G.W; const len = (portrait ? G.H : G.W) * 1.5;
    if (inOut === 'in') { wipeEl.innerHTML = wipeShape(G.W, G.H, portrait); wipeEl.classList.remove('hidden'); wipeEl.style.background = 'none'; G.sound.cue('page'); }
    const el = wipeEl.firstElementChild; if (!el) return; el.style.position = 'absolute'; el.style.left = '0'; el.style.top = '0';
    const from = inOut === 'in' ? (portrait ? `translateY(${-len}px)` : `translateX(${-len}px)`) : 'translate(0,0)'; const to = inOut === 'in' ? 'translate(0,0)' : (portrait ? `translateY(${G.H}px)` : `translateX(${G.W}px)`);
    await anim(el, [{ transform: from }, { transform: to }], inOut === 'in' ? 360 : 320, 'ease-in-out');
    if (inOut === 'out') wipeEl.classList.add('hidden');
  }
  function anim(el, kf, ms, easing = 'linear') { return new Promise((res) => { try { const a = el.animate(kf, { duration: ms, easing, fill: 'forwards' }); a.onfinish = () => res(); a.oncancel = () => res(); setTimeout(res, ms + 200); } catch { res(); } }); }

  // ---- showing a screen ----
  G.show = async (make, { wipe: doWipe = true } = {}) => {
    G.transition = true; const old = G.cur; const overlay = G.overlay; G.overlay = null;
    try {
      if (doWipe && old) await wipe('in');
      measure(); const next = await make();
      old?.destroy?.(); overlay?.destroy?.(); host.querySelectorAll('.screen.stale').forEach((n) => n.remove());
      G.cur = next; host.insertBefore(next.el, wipeEl); next.el.classList.add('fade');
      if (doWipe && old) await wipe('out');
    } catch (e) { console.error(e); } finally { G.transition = false; }
    startLoop(); return G.cur;
  };
  G.showOverlay = async (make) => { G.overlay?.destroy?.(); const o = await make(); G.overlay = o; host.insertBefore(o.el, wipeEl); return o; };
  G.closeOverlay = () => { G.overlay?.destroy?.(); G.overlay = null; };

  // ---- the story's flow ----
  const S = () => G.session;
  const at = () => S().at;
  function setAt(patch) { Object.assign(S().at, patch); G.persist(); }
  const firstUndone = () => nextPuzzle(S().done);
  const chapterDone = (n) => chapterPuzzles(n).every((id) => S().done.includes(id));

  G.puzzleNow = (id) => puzzleFor(id, S().storm, S().bridges);
  G.stormSnapshot = () => { if (!S().storm) { S().storm = makeStorm(S().bridges['a-truss-for-the-cart']); G.persist(); } return S().storm; };

  G.playStage = async () => {
    const s = at();
    if (s.stage === 'prologue') return G.runTalk(PROLOGUE.map((b) => ({ ...b })), { scene: 'prologue', index: s.talk, stage: 'prologue' }, () => { setAt({ stage: 'open', chapter: 1, puzzle: 'first-plank', talk: 0 }); G.playStage(); });
    if (s.stage === 'open') {
      const id = firstUndone(); if (!id) { setAt({ stage: 'ending', chapter: 6, puzzle: null, talk: 0 }); return G.playStage(); }
      return G.runBeats(id, preBeats(id), s.talk, () => { setAt({ stage: 'build', chapter: chapterOf(id), puzzle: id, replay: null, talk: 0 }); G.playStage(); });
    }
    if (s.stage === 'build') return G.openBoard(s.replay || firstUndone());
    if (s.stage === 'rest') return G.openRest(s.chapter);
    if (s.stage === 'ending') return G.openEnding();
    return G.openTitle();
  };

  /** Run a list of beats (talk lines, chapter openers and choices) for puzzle `id`; `done` runs when the last is passed. */
  G.runBeats = (id, beats, index, done, scene = 'puzzle') => {
    const run = (i) => {
      if (i >= beats.length) return done();
      if (beats[i].choice) return G.openChoice(beats[i].choice, { id, done: () => { setAt({ talk: i + 1 }); run(i + 1); } });
      let j = i; while (j < beats.length && !beats[j].choice) j++;
      const segment = beats.slice(i, j);
      return G.show(() => mountTalk(G, { beats: segment, ctx: { scene, id, index: 0, stage: 'open', chapter: chapterOf(id) }, done: () => run(j), onIndex: (k) => { S().at.talk = i + k; G.persist(); } }));
    };
    return run(index || 0);
  };
  G.runTalk = (beats, ctx, done) => G.show(() => mountTalk(G, { beats, ctx, done, onIndex: (i) => { if (ctx.stage === 'prologue' || ctx.stage === 'open') { S().at.talk = i; G.persist(); } } }));
  G.openChoice = (which, o) => G.show(() => mountChoice(G, { which, ...o }));
  G.openTitle = (opts = {}) => G.show(() => mountTitle(G, opts));
  G.openScroll = (o = {}) => G.show(() => mountScroll(G, o));
  G.openMap = (o = {}) => ((o.mode || 'visit') === 'visit' && !o.focus ? G.openScroll(o) : G.show(() => mountMap(G, { mode: 'visit', ...o })));
  G.openWorkshop = (from) => { if (from) G.workshopFrom = from; else if (!G.workshopFrom) G.workshopFrom = { kind: 'title' }; return G.show(() => mountWorkshop(G)); };
  G.leaveWorkshop = () => { const f = G.workshopFrom || { kind: 'title' }; G.workshopFrom = null; G.sound.stopBed(); if (f.kind === 'rest') return G.openRest(f.chapter); if (f.kind === 'ending') return G.openEnding(); return G.openTitle(); };
  G.openPause = () => G.show(() => mountPause(G));
  G.openRest = (chapter) => {
    const n = chapter;
    if (n === 5 && S().choices.note === 'carried' && !S().choices.mended) return G.show(() => mountMend(G, { done: () => G.openRest(5) }));
    return G.show(() => mountMap(G, { mode: 'rest', chapter: n }));
  };
  G.openEnding = () => {
    const c = S().choices;
    if (!c.lantern) return G.openChoice('lantern', { id: 'the-lantern-supper', done: () => { setAt({ stage: 'ending', chapter: 6, puzzle: null, talk: 0 }); G.openEnding(); } });
    if (at().talk === 0) {
      const beats = LANTERN_AFTER[c.lantern].map((b) => ({ ...b, scene: 'after' }));
      return G.show(() => mountTalk(G, { beats, ctx: { scene: 'after', id: 'the-lantern-supper', stage: 'after', chapter: 6 }, done: () => { setAt({ talk: 1 }); G.openEnding(); }, onIndex: () => {} }));
    }
    return G.show(() => mountMap(G, { mode: 'ending' }));
  };

  // ---- the board ----
  G.openBoard = async (id, { storm = false } = {}) => {
    const rep = at().replay; const pz = G.puzzleNow(id); if (!pz) return G.openTitle();
    const key = id === 'the-storm' ? G.stormSnapshot() : null; void key;
    const draft = S().draft && S().draft.puzzle === id ? toM(S().draft.members) : [];
    G.sound.bed(id === 'the-storm' ? 'rain' : 'river');
    G.prepare([...(P[id]?.reasons ? Object.values(P[id].reasons) : []), P[id]?.look, P[id]?.win]);
    return G.show(() => mountBoard(G, {
      pz, members: draft, storm: id === 'the-storm', replay: rep,
      onChange: (members) => { S().draft = { puzzle: id, members: fromM(members) }; setAt({ stage: 'build', puzzle: id }); },
      onPass: (members) => G.passed(id, members),
    }));
  };
  /** She has watched a post bow. Only now may 'buckle' (and 'compression') be named: the experience comes before the word. */
  G.sawSqueeze = () => { const s = S(); if (s.seen.squeeze) return; s.seen.squeeze = true; G.grantSqueezeWords(); G.persist(); };
  G.grantSqueezeWords = () => { const s = S(); if (!s.seen.squeeze) return; if (s.done.includes('short-and-sturdy') && !s.words.includes('buckle')) s.words.push('buckle'); if (s.done.includes('the-long-lean') && !s.words.includes('compression')) s.words.push('compression'); };
  G.passed = (id, members) => {
    const s = S(); const wasDone = s.done.includes(id); const out = {};
    s.bridges[id] = fromM(members); if (!wasDone || !G.resume) s.draft = null;
    if (!wasDone) {
      s.done.push(id); const w = P[id]?.word; if (w && !s.words.includes(w) && (w !== 'buckle' || s.seen.squeeze)) { s.words.push(w); out.word = w; }
      if (id === 'a-truss-for-the-cart') s.storm = null;
      G.grantSqueezeWords(); afterPassPosition(id); G.resume = null;
    } else { restoreAt(); }
    G.persist(); return out;
  };
  function restoreAt() { const back = G.resume || S().at.resume; S().at = back ? { ...back, replay: null } : { ...atFromDone(S().done, true) }; G.resume = null; S().draft = G.parked || null; G.parked = null; }
  G.leaveReplay = () => { if (S().at.replay) { restoreAt(); G.persist(); } return G.playStage(); }; // a pass already put her back; leaving afterwards must not move her again
  function afterPassPosition(id) {
    const next = firstUndone(); const ch = chapterOf(id);
    if (!next) setAt({ stage: 'ending', chapter: 6, puzzle: null, replay: null, talk: 0 });
    else if (chapterOf(next) !== ch) setAt({ stage: 'rest', chapter: ch, puzzle: null, replay: null, talk: 0 });
    else setAt({ stage: 'open', chapter: ch, puzzle: next, replay: null, talk: 0 });
  }
  G.afterBeats = (id) => {
    const b = []; const p = P[id]; const s = S();
    if (id === 'short-and-sturdy' && s.choices.first) b.push(...FIRST_AFTER(s.choices.first));
    if (p?.arrive) b.push(...p.arrive.map((x) => ({ ...x })));
    if (id === 'meet-in-the-middle' && s.choices.note) b.push(...NOTE_AFTER[s.choices.note].map((x) => ({ ...x })));
    return b;
  };
  G.afterWin = () => {
    const id = G.cur?.pz?.id; if (!id || id === 'workshop') return;
    const s = S(); G.sound.stopBed();
    const beats = G.afterBeats(id).map((b) => ({ ...b, scene: 'after' }));
    const go = () => { if (G.cur?.replaying) return G.openMap({ from: 'replay' }); G.playStage(); };
    if (at().stage === 'build' || at().replay) { /* a replayed or improved bridge */ }
    if (!beats.length) return go();
    G.show(() => mountTalk(G, { beats, ctx: { scene: 'after', id, stage: 'after', chapter: chapterOf(id) }, done: go, onIndex: () => {} }));
    void s;
  };
  G.improve = (id) => { G.resume = { ...at() }; delete G.resume.resume; G.parked = S().draft && S().draft.puzzle !== id ? S().draft : null; setAt({ stage: 'build', replay: id, puzzle: id, chapter: chapterOf(id), resume: { ...G.resume } }); S().draft = { puzzle: id, members: S().bridges[id] || [] }; G.persist(); return G.openBoard(id); };
  G.nextChapter = () => {
    const n = at().chapter; const next = firstUndone();
    G.sitting.chapters++;
    if (!next) { setAt({ stage: 'ending', chapter: 6, puzzle: null, talk: 0 }); return G.playStage(); }
    setAt({ stage: 'open', chapter: chapterOf(next), puzzle: next, replay: null, talk: 0 });
    if (G.sitting.chapters >= 3 && !G.sitting.paused) { G.sitting.paused = true; return G.openPause(); }
    return G.playStage(); void n;
  };

  // ---- the title and its choices ----
  G.begin = () => { const s = S(); s.started = true; s.at = { stage: 'prologue', chapter: 1, puzzle: null, replay: null, talk: 0 }; s.welcome = false; G.persist(); G.hasSave = true; return G.playStage(); };
  G.continue = () => { G.hasSave = true; return G.playStage(); };
  G.newGame = () => {
    const keep = { free: S().free, settings: S().settings }; const f = fresh(); Object.assign(S(), f, keep); G.persist(); G.sound.stopBed(); return G.openTitle({ afterReset: true });
  };
  G.where = () => {
    const s = S().at; const ch = CHAPTERS[s.chapter]; const id = s.stage === 'build' || s.stage === 'open' ? firstUndone() : null;
    if (!S().started) return ''; if (s.stage === 'ending') return 'The Great River'; if (s.stage === 'prologue') return 'The beginning';
    const n = id ? chapterPuzzles(s.chapter).indexOf(id) + 1 : 0; return `${ch.name}${n ? `, bridge ${n}` : ''}`;
  };

  // ---- window changes: rebuild the scene in place ----
  let rt = 0; let lastW = G.W; let lastH = G.H;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); if (Math.abs(G.W - lastW) < 2 && Math.abs(G.H - lastH) < 2) return; lastW = G.W; lastH = G.H; G.cur?.rebuild?.(); }, 220); });

  installHook(G);
  // ---- first screen ----
  const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
  (async () => {
    try { await document.fonts?.ready; } catch { /* fonts are a nicety */ }
    if (import.meta.env.DEV) window.__bb = G;
    if (dev?.get('puzzle')) { const id = dev.get('puzzle'); G.session.started = true; G.session.done = ORDER.slice(0, ORDER.indexOf(id)); if (dev.get('solve')) { const p0 = G.puzzleNow(id); G.session.draft = { puzzle: id, members: fromM(p0.solutions[Number(dev.get('solve')) - 1 || 0]) }; if (dev.get('solve') === 'half') G.session.draft.members = G.session.draft.members.slice(0, 3); } return G.openBoard(id); }
    if (dev?.get('scene') === 'workshop') return G.openWorkshop();
    return G.openTitle();
  })();
  return { destroy() { haltLoop(); G.cur?.destroy?.(); host.remove(); } };
}
