import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { parseSave, fresh, migrate, loadSession, saveSession, KEY, cleanMembers } from '../src/games/bridge-builder/save.js';
import { ORDER, hydrate, puzzleById } from '../src/games/bridge-builder/puzzles.js';
import { workshopPuzzle } from '../src/games/bridge-builder/rules.js';

const good = (extra = {}) => ({ ...fresh(), started: true, ...extra });
test('bad JSON, non-objects and the gate payloads give a fresh game', () => {
  for (const raw of [null, undefined, 5, '', '{"v":99,"x":[1,', '[]', '"x"', 'null', '7']) assert.deepEqual(parseSave(raw), fresh(), String(raw));
  const g = parseSave('{"v":2,"chapter":"zz","done":7,"progress":null}'); assert.equal(g.done.length, 0); assert.equal(g.started, false); assert.equal(g.at.stage, 'prologue');
  assert.equal(parseSave('{"v":99,"x":[1,2]}').done.length, 0);
});
test('a round trip keeps everything and every field is clamped', () => {
  const s = good({ done: ORDER.slice(0, 2), words: ['span', 'span', 'nope'], bridges: { 'first-plank': [['p', 'L', 'S'], ['p', 'S', 'R']] }, choices: { first: 'bella', note: 'kind', mended: true, lantern: 'zzz' }, settings: { voice: false, sound: true }, at: { stage: 'build', chapter: 1, puzzle: 'two-legs', replay: null, talk: 3 } });
  const back = parseSave(JSON.stringify(s)); assert.deepEqual(back.done, ORDER.slice(0, 2)); assert.deepEqual(back.words, ['span']); assert.equal(back.choices.first, 'bella'); assert.equal(back.choices.lantern, null); assert.equal(back.settings.voice, false);
  assert.equal(back.bridges['first-plank'].length, 2); assert.equal(back.at.puzzle, 'two-legs');
  const w = parseSave(JSON.stringify(good({ free: { width: 99, creek: 'x', who: 'nobody', draft: [], shelf: [], next: -4 } }))); assert.equal(w.free.width, 6); assert.equal(w.free.creek, 'shallow'); assert.equal(w.free.who, 'audrey'); assert.equal(w.free.next, 1);
});
test('done keeps only the longest prefix that follows the story', () => {
  assert.deepEqual(parseSave(JSON.stringify(good({ done: ['first-plank', 'two-legs', 'stones-in-the-stream'] }))).done, ['first-plank']);
  assert.deepEqual(parseSave(JSON.stringify(good({ done: ['two-legs'] }))).done, []);
  assert.equal(parseSave(JSON.stringify(good({ done: ['first-plank', 'first-plank'] }))).done.length, 1);
});
test('a draft of another puzzle is dropped, members that do not fit are dropped one by one', () => {
  const s = good({ done: ['first-plank'], at: { stage: 'build', chapter: 1, puzzle: 'stones-in-the-stream', replay: null, talk: 0 }, draft: { puzzle: 'two-legs', members: [['p', 'L', 'A']] } });
  assert.equal(parseSave(JSON.stringify(s)).draft, null);
  const ok = good({ done: ['first-plank'], at: { stage: 'build', chapter: 1, puzzle: 'stones-in-the-stream', replay: null, talk: 0 }, draft: { puzzle: 'stones-in-the-stream', members: [['p', 'L', 'A'], ['p', 'L', 'A'], ['b', 'A', 'sA'], ['b', 'A', 'sB'], ['b', 'B', 'sB'], ['p', 'Q', 'Z'], ['x', 'A', 'B']] } });
  const d = parseSave(JSON.stringify(ok)).draft; assert.deepEqual(d.members, [['p', 'L', 'A'], ['b', 'A', 'sA'], ['b', 'A', 'sB']]);
});
test('a chapter start is kept only if done supports it', () => {
  assert.equal(parseSave(JSON.stringify(good({ at: { stage: 'rest', chapter: 2, puzzle: null, replay: null, talk: 0 } }))).at.stage, 'build');
  assert.equal(parseSave(JSON.stringify(good({ done: ORDER.slice(0, 3), at: { stage: 'rest', chapter: 1, puzzle: null, replay: null, talk: 0 } }))).at.stage, 'rest');
  assert.equal(parseSave(JSON.stringify(good({ at: { stage: 'ending', chapter: 6, puzzle: null, replay: null, talk: 0 } }))).at.stage, 'build');
  assert.equal(parseSave(JSON.stringify(good({ done: ORDER.slice(), at: { stage: 'build', chapter: 6, puzzle: null, replay: null, talk: 0 } }))).at.stage, 'ending');
  assert.equal(parseSave(JSON.stringify(good({ at: { stage: 'build', chapter: 6, puzzle: 'the-lantern-supper', replay: 'first-plank', talk: 99 } }))).at.replay, null);
});
test('the storm snapshot must be legal and consistent', () => {
  const s = good({ done: ORDER.slice(0, 6), at: { stage: 'open', chapter: 3, puzzle: 'the-storm', replay: null, talk: 0 }, storm: { fixed: [['b', 'D1', 'T1']], pile: { plank: 9 }, solution: [['p', 'D1', 'D2'], ['b', 'Q', 'Z']] } });
  const back = parseSave(JSON.stringify(s)); assert.equal(back.storm, null);
  const okStorm = good({ done: ORDER.slice(0, 6), storm: { fixed: [['b', 'D1', 'T1']], pile: {}, solution: [['p', 'D1', 'D2']] } }); assert.deepEqual(parseSave(JSON.stringify(okStorm)).storm.pile, { plank: 1, beam: 0, rope: 0, rib: 0 });
});
test('migration: the old kept bridges become shelf prints, nothing is marked done', () => {
  // the shape the old game wrote (git show ea5e5b8:src/games/bridge-builder/save.js): book entries are { id, jobId, width, traveler, members }
  const legacy = { done: ['goat', 'apples'], drafts: { goat: [{ id: 'm1', kind: 'beam', a: { col: 0, row: 2 }, b: { col: 1, row: 3 } }], free: [{ id: 'm1', kind: 'plank', a: { col: 0, row: 2 }, b: { col: 1, row: 2 } }] }, freeWidth: 5, traveler: 'goat', next: 3,
    book: [{ id: 'bridge-1', jobId: 'gully', width: null, traveler: 'daddy', members: [{ id: 'm1', kind: 'post', a: { col: 1, row: 4 }, b: { col: 1, row: 3 } }, { id: 'm2', kind: 'plank', a: { col: 0, row: 3 }, b: { col: 1, row: 3 } }, { id: 'm3', kind: 'rope', a: { col: 9, row: 9 }, b: { col: 1, row: 3 } }] },
      { id: 'bridge-2', jobId: 'long', width: null, traveler: 'mia', members: [{ id: 'm1', kind: 'beam', a: { col: 0, row: 0 }, b: { col: 1, row: 1 } }] },
      { id: 'bridge-3', jobId: 'free', width: 6, traveler: 'mommy', members: [{ id: 'm1', kind: 'beam', a: { col: 0, row: 2 }, b: { col: 1, row: 3 } }] }] };
  const m = parseSave(JSON.stringify(legacy));
  assert.equal(m.started, false); assert.equal(m.welcome, true); assert.deepEqual(m.done, []); assert.equal(m.free.width, 5); assert.equal(m.free.who, 'audrey');
  assert.equal(m.free.shelf.length, 3);
  assert.deepEqual(m.free.shelf.map((x) => [x.width, x.creek, x.who, x.passed]), [[4, 'shallow', 'daddy', false], [6, 'gorge', 'mia', false], [6, 'shallow', 'mommy', false]]);
  assert.deepEqual(m.free.shelf[0].members.map((x) => x.join(':')).sort(), ['b:1,1:1,0', 'p:0,0:1,0'].sort());
  assert.deepEqual(m.free.shelf[1].members, [['b', '0,0', '1,1']]); assert.deepEqual(m.free.draft, [['p', '0,0', '1,0']]);
  assert.equal(migrate({}).welcome, false); assert.ok(!('drafts' in JSON.parse(JSON.stringify(m))));
});
test('storage that throws on every call leaves the game running', () => {
  const real = globalThis.localStorage; const boom = () => { throw new Error('blocked'); };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: boom, setItem: boom, removeItem: boom } });
  try { const { session } = loadSession(); assert.deepEqual(session, fresh()); saveSession(session); } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: real }); }
  assert.equal(KEY, 'sparkle-bridge-builder');
});
test('only one sparkle- string literal exists in the game folder, and no class or id starts with it', () => {
  const dir = new URL('../src/games/bridge-builder/', import.meta.url).pathname; const hits = [];
  const walk = (p) => { for (const n of readdirSync(p)) { const q = `${p}/${n}`; if (statSync(q).isDirectory()) walk(q); else if (/\.(js|css)$/.test(n)) { for (const m of readFileSync(q, 'utf8').matchAll(/['"`]sparkle-[a-z0-9:-]*/g)) hits.push(`${q} ${m[0]}`); if (n.endsWith('.css')) assert.ok(!/[.#]sparkle-/.test(readFileSync(q, 'utf8'))); } } };
  walk(dir); assert.equal(hits.length, 1, hits.join('\n')); assert.match(hits[0], /save\.js/);
});
test('workshop members are cleaned against the lattice', () => {
  const pz = workshopPuzzle({ width: 4 }); assert.deepEqual(cleanMembers(pz, [['b', '0,1', '1,1'], ['b', '9,9', '1,1'], ['p', '0,1', '1,1']]), [['b', '0,1', '1,1']]);
  void hydrate; void puzzleById;
});

test('"Improve it" after the whole story is done survives a reload, with its draft and the place she came from', () => {
  const id = 'first-plank'; const draft = { puzzle: id, members: [['p', 'L', 'R']] };
  const raw = JSON.stringify(good({ done: ORDER.slice(), at: { stage: 'build', chapter: 1, puzzle: id, replay: id, talk: 0, resume: { stage: 'ending', chapter: 6, puzzle: null, replay: null, talk: 1 } }, draft }));
  const s = parseSave(raw);
  assert.equal(s.at.stage, 'build'); assert.equal(s.at.replay, id); assert.equal(s.at.puzzle, id);
  assert.equal(s.at.resume.stage, 'ending'); assert.equal(s.at.resume.talk, 1);
  assert.equal(s.draft?.puzzle, id);
  const cheat = parseSave(JSON.stringify(good({ done: ORDER.slice(0, 1), at: { stage: 'build', chapter: 1, puzzle: 'two-legs', replay: 'two-legs', talk: 0 } })));
  assert.equal(cheat.at.replay, null, 'a puzzle that is not done cannot be replayed');
});

test('"seen a squeeze" is saved, and an older save that already has the word keeps it', () => {
  assert.equal(parseSave(JSON.stringify(good())).seen.squeeze, false);
  assert.equal(parseSave(JSON.stringify(good({ seen: { squeeze: true } }))).seen.squeeze, true);
  assert.equal(parseSave(JSON.stringify(good({ seen: { squeeze: 'yes' } }))).seen.squeeze, false);
  const old = JSON.parse(JSON.stringify(good({ done: ORDER.slice(0, 4), words: ['span', 'buckle'] }))); delete old.seen;
  assert.equal(parseSave(JSON.stringify(old)).seen.squeeze, true);
});

test('a saved bridge that rests on pegs a puzzle no longer has is dropped whole, not kept without its posts', () => {
  const road = [['p', 'L', 'A'], ['p', 'A', 'B'], ['p', 'B', 'R']];
  const old = parseSave(JSON.stringify(good({ done: ORDER.slice(0, 4), bridges: { 'short-and-sturdy': [...road, ['b', 'm2', 'A'], ['b', 'm3', 'B']], 'first-plank': [['p', 'L', 'S'], ['p', 'S', 'R']] } })));
  assert.equal(old.bridges['short-and-sturdy'], undefined);
  assert.equal(old.bridges['first-plank'].length, 2);
});

test('a story draft parked while she improves an old bridge survives a reload, and is cleaned against its own puzzle', () => {
  const at = { stage: 'build', chapter: 1, puzzle: 'first-plank', replay: 'first-plank', talk: 0, resume: { stage: 'build', chapter: 1, puzzle: 'stones-in-the-stream', replay: null, talk: 0 } };
  const s = good({ done: ['first-plank'], at, draft: { puzzle: 'first-plank', members: [['p', 'L', 'S']] }, parked: { puzzle: 'stones-in-the-stream', members: [['p', 'L', 'A'], ['p', 'L', 'A'], ['b', 'zz', 'qq']] } });
  const back = parseSave(JSON.stringify(s)); assert.deepEqual(back.parked, { puzzle: 'stones-in-the-stream', members: [['p', 'L', 'A']] });
  assert.equal(parseSave(JSON.stringify({ ...s, parked: { puzzle: 'two-legs', members: [['p', 'L', 'A']] } })).parked, null, 'a parked draft of a puzzle that is not next is dropped');
  assert.equal(parseSave(JSON.stringify({ ...s, at: { ...at, replay: null, resume: undefined } })).parked, null, 'and so is one outside Improve');
  assert.equal(fresh().parked, null);
});
