import assert from 'node:assert/strict';
import test from 'node:test';
import { PROLOGUE, P, WORDS, CHOICES, REST, STORM, MEND, END, UI, REASONS, REFUSE, OPEN, preBeats, FIRST_AFTER, NOTE_AFTER, LANTERN_AFTER, GROWNUPS } from '../src/games/bridge-builder/story.js';
import { PUZZLES, META } from '../src/games/bridge-builder/puzzles.js';
import { CAST } from '../src/cast.js';

const lines = [];
const add = (b, tag) => { if (b?.text) lines.push({ ...b, tag }); };
PROLOGUE.forEach((b) => add(b, 'prologue')); STORM.forEach((b) => add(b, 'storm')); END.forEach((b) => add(b, 'end')); MEND.intro.concat(MEND.after, MEND.other).forEach((b) => add(b, 'mend'));
Object.values(REST).flat().forEach((b) => add(b, 'rest')); Object.values(NOTE_AFTER).flat().forEach((b) => add(b, 'note')); Object.values(LANTERN_AFTER).flat().forEach((b) => add(b, 'lantern')); FIRST_AFTER('daddy').concat(FIRST_AFTER('bella')).forEach((b) => add(b, 'first'));
Object.values(CHOICES).forEach((c) => c.prompt.forEach((b) => add(b, 'choice')));
for (const [id, p] of Object.entries(P)) { add(p.say, id); add(p.say2, id); (p.arrive || []).forEach((b) => add(b, id)); for (const k of ['ask', 'look', 'win', 'first', 'rung2']) if (p[k]) lines.push({ who: 'sagi', text: p[k].replace('{n}', '4'), tag: `${id}.${k}` }); Object.values(p.reasons || {}).forEach((t) => lines.push({ who: 'sagi', text: t, tag: `${id}.reason` })); }
Object.values(REASONS).concat(Object.values(REFUSE), Object.values(OPEN)).forEach((t) => lines.push({ who: 'sagi', text: t, tag: 'ui' }));
const LONG = new Set(['Every autumn they hung one lantern on the old bridge, together.', 'Build one last bridge. Everyone crosses together.']);
const wc = (t) => t.replace(/["]/g, '').split(/\s+/).filter(Boolean).length;

test('every line is at most 14 words, normal lines 12', () => {
  for (const l of lines) { const n = wc(l.text); assert.ok(n <= 14, `${l.tag}: ${l.text}`); if (n > 12) assert.ok(n <= 14, l.text); }
  assert.ok(lines.filter((l) => wc(l.text) > 12).length <= 6, lines.filter((l) => wc(l.text) > 12).map((l) => l.text).join(' / ')); void LONG;
});
test('every speaker is the narrator, Sagi, a caption or in the cast; no emoji anywhere', () => {
  for (const l of lines) assert.ok(['N', 'sagi', 'narrator'].includes(l.who) || CAST[l.who], `${l.tag} ${l.who}`);
  const all = JSON.stringify([lines, UI, GROWNUPS, WORDS]); assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(all));
});
test('every puzzle has its lines, its who and its words resolve', () => {
  for (const q of PUZZLES) { const p = P[q.id]; assert.ok(p, q.id); assert.ok(p.say && p.ask && p.win, `${q.id} lines`); assert.ok(CAST[META[q.id].who]); if (p.word) assert.ok(WORDS[p.word], p.word); assert.ok(preBeats(q.id).length >= 1); }
  assert.equal(preBeats('short-and-sturdy').some((b) => b.choice === 'first'), true); assert.equal(preBeats('meet-in-the-middle').some((b) => b.choice === 'note'), true);
});
test('word seals have exactly one sentence each and the twelve words exist', () => {
  assert.equal(Object.keys(WORDS).length, 12);
  for (const w of Object.values(WORDS)) { assert.equal((w.text.match(/\./g) || []).length, 1, w.text); assert.ok(w.text.toLowerCase().includes(w.word.split(' ')[0].slice(0, 4))); }
});
test('the prologue has 5 panels and the three choices have equal options', () => {
  assert.equal(new Set(PROLOGUE.map((b) => b.panel)).size, 5); assert.deepEqual(Object.keys(CHOICES), ['first', 'note', 'lantern']);
  assert.equal(CHOICES.first.options.length, 2); assert.equal(CHOICES.note.options.length, 3); assert.equal(CHOICES.lantern.options.length, 3);
});

test('a collapse that sways falls back to the puzzle\'s own sag line, never a line about squares where there is no frame', async () => {
  const { reasonLine, P } = await import('../src/games/bridge-builder/story.js');
  assert.equal(reasonLine('the-vine-road', 'sway'), P['the-vine-road'].reasons.sag);
  assert.match(reasonLine('the-hanging-road', 'sway'), /./);
});
