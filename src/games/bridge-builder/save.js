// The save: one key, a versioned payload, sanitised on load, never throws (docs/DESIGN.md section 8).
import { ORDER, PUZZLES, hydrate, puzzleById, puzzleFor, makeStorm } from './puzzles.js';
import { CODE_KIND, pairKey, whyNot, WHO_LIST, workshopPuzzle } from './rules.js';
import { WORD_ORDER } from './story.js';

export const KEY = 'sparkle-bridge-builder';
export const VERSION = 2;
const STAGES = ['prologue', 'open', 'build', 'rest', 'ending'];
const NOTES = ['carried', 'kind', 'hello'];

export function fresh() {
  return {
    v: VERSION, started: false, at: { stage: 'prologue', chapter: 1, puzzle: null, replay: null, talk: 0 },
    done: [], bridges: {}, draft: null, parked: null, storm: null, choices: { first: null, note: null, mended: false, lantern: null }, words: [], seen: { squeeze: false, poke: false },
    free: { width: 6, creek: 'shallow', who: 'audrey', draft: [], shelf: [], lastDraft: null, next: 1 }, settings: { voice: true, sound: true }, welcome: false,
  };
}

const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const int = (n, lo, hi, d) => (Number.isInteger(n) && n >= lo && n <= hi ? n : d);
const id12 = (s) => typeof s === 'string' && s.length >= 1 && s.length <= 12;

/** Members of one saved structure that are legal on `pz` and fit its pile; the rest are dropped one by one, in order. */
export function cleanMembers(pz, arr) {
  if (!Array.isArray(arr)) return [];
  const out = []; const used = { plank: 0, beam: 0, rope: 0, rib: 0 }; const seen = new Set((pz.fixed || []).map((m) => pairKey(m.a, m.b)));
  for (const m of arr.slice(0, 60)) {
    if (!Array.isArray(m) || m.length !== 3) continue;
    const kind = CODE_KIND[m[0]]; const [, a, b] = m;
    if (!kind || !id12(a) || !id12(b)) continue;
    if (whyNot(pz, kind, a, b) && !(whyNot(pz, kind, a, b) === 'line' && pz.workshop)) continue;
    const key = pairKey(a, b); if (seen.has(key)) continue;
    if (used[kind] + 1 > (pz.pile[kind] || 0)) continue;
    used[kind]++; seen.add(key); out.push([m[0], a, b]);
  }
  return out;
}

/** Longest prefix of `done` that follows the story order. */
const prefix = (list) => { const out = []; if (!Array.isArray(list)) return out; for (const id of list) { if (id === ORDER[out.length]) out.push(id); else if (!ORDER.includes(id) || out.includes(id)) continue; else break; } return out; };

export function chapterOf(id) { return puzzleById(id)?.chapter || 1; }
export function nextPuzzle(done) { return ORDER[done.length] || null; }

/** Where the story stands given only `done` (used to recompute an impossible `at`). */
export function atFromDone(done, started) {
  if (done.length >= ORDER.length) return { stage: 'ending', chapter: 6, puzzle: null, replay: null, talk: 0 };
  const id = nextPuzzle(done);
  if (!started && !done.length) return { stage: 'prologue', chapter: 1, puzzle: null, replay: null, talk: 0 };
  return { stage: 'build', chapter: chapterOf(id), puzzle: id, replay: null, talk: 0 };
}

function cleanFree(raw, memberPz) {
  const base = fresh().free;
  if (!isObj(raw)) return base;
  const out = { ...base };
  out.width = int(raw.width, 4, 8, 6); out.creek = raw.creek === 'gorge' ? 'gorge' : 'shallow';
  out.who = WHO_LIST.includes(raw.who) ? raw.who : 'audrey';
  out.next = int(raw.next, 1, 99999, 1);
  const lattice = (w, creek) => memberPz({ width: w, creek, who: 'audrey' });
  out.draft = cleanMembers(lattice(out.width, out.creek), raw.draft);
  out.shelf = [];
  if (Array.isArray(raw.shelf)) for (const s of raw.shelf.slice(0, 12)) {
    if (!isObj(s) || !id12(s.id)) continue;
    const width = int(s.width, 4, 8, 6); const creek = s.creek === 'gorge' ? 'gorge' : 'shallow';
    out.shelf.push({ id: s.id, width, creek, who: WHO_LIST.includes(s.who) ? s.who : 'audrey', members: cleanMembers(lattice(width, creek), s.members), passed: !!s.passed });
  }
  out.lastDraft = null; // the bridge she was building when she changed the river or took up a kept one, with a full shelf: it can be brought back
  if (isObj(raw.lastDraft)) {
    const d = raw.lastDraft; const width = int(d.width, 4, 8, 6); const creek = d.creek === 'gorge' ? 'gorge' : 'shallow'; const members = cleanMembers(lattice(width, creek), d.members);
    if (members.length) out.lastDraft = { width, creek, who: WHO_LIST.includes(d.who) ? d.who : 'audrey', members };
  }
  return out;
}


export function parseSave(raw) {
  try {
    if (typeof raw !== 'string') return fresh();
    let o; try { o = JSON.parse(raw); } catch { return fresh(); }
    if (!isObj(o)) return fresh();
    if (typeof o.v !== 'number') return migrate(o);
    return sanitize(o);
  } catch { return fresh(); }
}

function sanitize(o) {
  const s = fresh();
  s.started = o.started === true;
  s.done = prefix(o.done);
  s.free = cleanFree(o.free, workshopPuzzle);
  if (isObj(o.settings)) s.settings = { voice: o.settings.voice !== false, sound: o.settings.sound !== false };
  if (isObj(o.choices)) {
    const c = o.choices;
    s.choices = { first: c.first === 'daddy' || c.first === 'bella' ? c.first : null, note: NOTES.includes(c.note) ? c.note : null, mended: c.mended === true, lantern: ['luke', 'olivia', 'both'].includes(c.lantern) ? c.lantern : null };
  }
  if (Array.isArray(o.words)) s.words = [...new Set(o.words.filter((w) => WORD_ORDER.includes(w)))];
  s.welcome = o.welcome === true;
  s.seen = { squeeze: isObj(o.seen) ? o.seen.squeeze === true : s.words.includes('buckle'), poke: isObj(o.seen) ? o.seen.poke === true : s.done.length > 1 }; // saves from before this field keep the words they have
  // bridges
  if (isObj(o.bridges)) for (const id of s.done) {
    if (id === 'the-storm' || !puzzleById(id)) { if (id === 'the-storm') { /* validated against the storm snapshot below */ } continue; }
    const m = cleanMembers(hydrate(puzzleById(id)), o.bridges[id]); if (m.length && Array.isArray(o.bridges[id]) && m.length === o.bridges[id].length) s.bridges[id] = m; // a bridge on pegs that no longer exist is dropped; the scroll draws the stored answer instead
  }
  // storm snapshot
  if (isObj(o.storm)) {
    const base = hydrate(puzzleById('a-truss-for-the-cart'));
    const fixed = cleanMembers(base, o.storm.fixed); const sol = cleanMembers({ ...base, pile: { plank: 9, beam: 9, rope: 9, rib: 9 } }, o.storm.solution);
    const pile = { plank: 0, beam: 0, rope: 0, rib: 0 }; for (const m of sol) pile[CODE_KIND[m[0]]]++;
    if (sol.length && fixed.length && sol.length === (Array.isArray(o.storm.solution) ? o.storm.solution.length : -1)) s.storm = { fixed, pile, solution: sol };
  }
  if (s.done.includes('the-storm') && s.storm === null) { /* the mended bridge stays on the scroll from bridges; the snapshot is recomputed on demand */ }
  if (isObj(o.bridges) && s.done.includes('the-storm')) {
    const pz = puzzleFor('the-storm', s.storm, s.bridges); const m = cleanMembers(pz, o.bridges['the-storm']); if (m.length) s.bridges['the-storm'] = m;
  }
  // where she is
  const at = isObj(o.at) ? o.at : {};
  const rp = typeof at.replay === 'string' && s.done.includes(at.replay) && at.stage === 'build' ? at.replay : null; // "Improve it" survives a reload, even after the story is done
  let stage = STAGES.includes(at.stage) ? at.stage : (s.started ? 'build' : 'prologue');
  const next = nextPuzzle(s.done);
  let chapter = int(at.chapter, 1, 6, next ? chapterOf(next) : 6);
  let talk = int(at.talk, 0, 60, 0);
  let puzzle = next;
  const finished = (ch) => PUZZLES.filter((q) => q.chapter === ch).every((q) => s.done.includes(q.id));
  if (rp) { stage = 'build'; chapter = chapterOf(rp); talk = 0; puzzle = rp; } else {
    if (stage === 'prologue' && s.started && s.done.length) stage = 'build';
    if (stage === 'rest') { if (!finished(chapter) || chapter >= 6) { stage = next ? 'build' : 'ending'; chapter = next ? chapterOf(next) : 6; talk = 0; } }
    if (stage === 'ending' && s.done.length < ORDER.length) { stage = 'build'; chapter = chapterOf(next); talk = 0; }
    if (stage === 'open' || stage === 'build') {
      if (!next) { stage = 'ending'; chapter = 6; talk = 0; puzzle = null; } else {
        if (chapter !== chapterOf(next)) { chapter = chapterOf(next); if (stage === 'open') talk = 0; }
      }
    }
    if (stage === 'prologue') { puzzle = null; chapter = 1; }
    if (stage === 'rest' || stage === 'ending') puzzle = null;
  }
  const replay = rp;
  s.at = { stage, chapter, puzzle: replay ? replay : puzzle, replay, talk };
  if (replay && isObj(at.resume) && STAGES.includes(at.resume.stage) && at.resume.stage !== 'prologue') {
    const r = at.resume; s.at.resume = { stage: r.stage, chapter: int(r.chapter, 1, 6, chapter), puzzle: typeof r.puzzle === 'string' && puzzleById(r.puzzle) ? r.puzzle : null, replay: null, talk: int(r.talk, 0, 60, 0) };
  }
  // draft
  if (isObj(o.draft) && typeof o.draft.puzzle === 'string') {
    const open = replay || (stage === 'build' ? next : null);
    if (o.draft.puzzle === open) {
      const pz = puzzleFor(open, s.storm, s.bridges);
      if (pz) s.draft = { puzzle: open, members: cleanMembers(pz, o.draft.members) };
    }
  }
  // the story draft set aside while she improves an old bridge (kept, so a reload inside Improve does not lose it)
  if (replay && isObj(o.parked) && typeof o.parked.puzzle === 'string' && o.parked.puzzle !== replay && o.parked.puzzle === next) {
    const pz = puzzleFor(next, s.storm, s.bridges); const m = pz ? cleanMembers(pz, o.parked.members) : [];
    if (m.length) s.parked = { puzzle: next, members: m };
  }
  return s;
}

// ---- migration from the old payload (8.3) ----
// the old jobs: the row of the deck, whether the creek bed was there, and the span between the banks
const OLD_JOB_DECK = { goat: 2, apples: 2, gully: 3, long: 0, boat: 0, free: 2 };
const OLD_BED = { goat: true, apples: true, gully: true, long: false, boat: false, free: true };
const OLD_SPAN = { goat: 3, apples: 5, gully: 4, long: 6, boat: 5 };
function convertMembers(list, deckRow, W) {
  const out = []; const seen = new Set();
  if (!Array.isArray(list)) return out;
  for (const m of list.slice(0, 80)) {
    if (!isObj(m) || !isObj(m.a) || !isObj(m.b)) continue;
    const kind = { beam: 'b', plank: 'p', rope: 'r', post: 'b' }[m.kind]; if (!kind) continue;
    const pt = (q) => [Number(q.col), Number(q.row) - deckRow];
    const [ax, ay] = pt(m.a); const [bx, by] = pt(m.b);
    if (![ax, ay, bx, by].every(Number.isFinite)) continue;
    if ([ax, bx].some((x) => x < 0 || x > W) || [ay, by].some((y) => y < -2 || y > 3)) continue;
    const a = `${ax},${ay}`; const b = `${bx},${by}`; if (a === b) continue;
    const key = pairKey(a, b); if (seen.has(key)) continue; seen.add(key);
    out.push([kind, a, b]);
  }
  return out;
}

export function migrate(old) {
  const s = fresh();
  try {
    const width = int(Number(old.freeWidth), 4, 8, 6);
    s.free.width = width;
    const who = old.traveler === 'goat' ? 'audrey' : old.traveler; s.free.who = ['audrey', 'mommy', 'daddy', 'mia', 'luke'].includes(who) ? who : 'audrey';
    if (isObj(old.drafts)) s.free.draft = cleanMembers(workshopPuzzle({ width, creek: 'shallow', who: 'audrey' }), convertMembers(old.drafts.free, 2, width));
    const book = Array.isArray(old.book) ? old.book.slice(0, 6) : [];
    let n = 1;
    for (const b of book) {
      if (!isObj(b)) continue;
      const job = typeof b.jobId === 'string' ? b.jobId : 'free';
      const deckRow = OLD_JOB_DECK[job] ?? 2;
      const w = job === 'free' ? int(Math.round(Number(b.width)), 4, 8, width) : Math.max(4, Math.min(8, OLD_SPAN[job] ?? width));
      const members = convertMembers(b.members, deckRow, w);
      if (!members.length) continue;
      const who = WHO_LIST.includes(b.traveler) ? b.traveler : 'audrey';
      s.free.shelf.push({ id: `k${n++}`, width: w, creek: OLD_BED[job] === false ? 'gorge' : 'shallow', who, members, passed: false });
    }
    s.free.next = n;
  } catch { /* an odd old save becomes a fresh one */ }
  s.started = false; s.welcome = s.free.shelf.length > 0;
  return s;
}

// ---- storage (every call guarded; the game plays without it) ----
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function loadSession() {
  try { const st = store(); const raw = st ? st.getItem(KEY) : null; if (raw == null) return { session: fresh(), had: false }; const s = parseSave(raw); return { session: s, had: s.started || s.done.length > 0 || s.free.shelf.length > 0 }; } catch { return { session: fresh(), had: false }; }
}
export function saveSession(session) { try { const st = store(); if (st) st.setItem(KEY, JSON.stringify(session)); } catch { /* storage may be blocked */ } }
export { makeStorm };
