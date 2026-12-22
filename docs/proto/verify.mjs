// node docs/proto/verify.mjs [--count]   Checks every stored solution passes, every trap fails, piles and rules hold. --count also enumerates alternatives.
import { PUZZLES, TRAINS } from './puzzles.mjs';
import { cross, inPile, legal, candidates } from './truss.mjs';
const doCount = process.argv.includes('--count');
const key = (m) => `${m.kind}:${[m.a, m.b].sort().join('-')}`;
const comb = (arr, k) => { const out = []; const rec = (s, acc) => { if (acc.length === k) { out.push(acc.slice()); return; } for (let i = s; i < arr.length; i++) { acc.push(arr[i]); rec(i + 1, acc); acc.pop(); } }; rec(0, []); return out; };
export const hydrate = (raw) => ({ ...raw, train: TRAINS[raw.train] });

import { storm } from './verify-lib.mjs';
const pairOf = (m) => [m.a, m.b].sort().join('-');
let bad = 0; const say = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) bad++; };
for (const raw of PUZZLES) {
  let pz = hydrate(raw); const tag = raw.id.padEnd(24);
  if (raw.mend) {
    const base = hydrate(PUZZLES.find((q) => q.id === raw.mend)); const st = storm(base, base.solutions[0]);
    pz = { ...pz, fixed: st.fixed, pile: st.pile, solutions: [st.solution], traps: [{ name: 'storm left it', members: [] }] };
  }
  pz.solutions.forEach((ms, i) => {
    const res = cross(pz, ms, {}, 0.25); const legalAll = ms.every((m) => legal(pz, m)); const dup = new Set(ms.map((m) => [m.a, m.b].sort().join('-'))).size === ms.length;
    const lim = pz.sagLimit || 0.12; const band = res.sag <= 0.9 * lim && res.worstUse <= 0.9;
    say(res.ok && inPile(pz, ms) && legalAll && dup && band, `${tag} solution ${i + 1}: ${res.ok ? 'passes' : 'FAILS ' + res.reason} sag ${res.sag?.toFixed(3)}/${(pz.sagLimit || 0.12)} use ${res.worstUse?.toFixed(2)} pile ${inPile(pz, ms)} legal ${legalAll}${band ? '' : ' (OUTSIDE BAND)'}`);
  });
  (pz.traps || []).forEach((t) => { if (!raw.mend && !inPile(pz, t.members)) say(false, `${tag} trap "${t.name}" is outside the pile`); const res = cross(pz, t.members, {}, 0.25); const lim2 = pz.sagLimit || 0.12; const tband = !res.ok && (res.sag >= 1.25 * lim2 || res.worstUse >= 1.25 || res.reason === 'gap'); say(tband, `${tag} trap "${t.name}": ${res.ok ? 'PASSES' : res.reason} sag ${res.sag?.toFixed(2)} use ${res.worstUse?.toFixed(2)}`); });
  if (pz.solutions.length < 2 && !raw.mend && raw.difficulty > 1) console.log(`     note: only ${pz.solutions.length} stored solution`);
}

// For difficulty 7 and up: no choice of exactly one piece from every free road peg to a rock (or anchor), inside the pile, may pass.
// That is the pattern of the first puzzles; the late puzzles must need more than that.
function assignmentCheck(raw) {
  const pz = hydrate(raw); const peg = new Map(pz.pegs.map((q) => [q.id, q])); const road = pz.solutions[0].filter((m) => m.kind === 'plank');
  const taken = new Set([...road, ...(pz.fixed || [])].map(pairOf)); const free = pz.pegs.filter((q) => q.deck && !q.fix);
  const options = free.map((q) => candidates(pz).filter((m) => m.kind !== 'plank' && !taken.has(pairOf(m)) && (m.a === q.id || m.b === q.id) && (peg.get(m.a).fix || peg.get(m.b).fix) && !(peg.get(m.a).fix && peg.get(m.b).fix)));
  const total = options.reduce((n, o) => n * Math.max(o.length, 0), 1);
  if (options.some((o) => !o.length)) return { tested: 0, passing: 0, note: 'a free road peg has no rock to lean on' };
  if (total > 3e6) return { tested: 0, passing: 0, note: `too many (${total})` };
  let passing = 0, tested = 0; const idx = options.map(() => 0);
  for (let n = 0; n < total; n++) { let k = n; const ms = [...road]; for (let i = 0; i < options.length; i++) { ms.push(options[i][k % options[i].length]); k = Math.floor(k / options[i].length); }
    const uniq = [...new Map(ms.map((m) => [pairOf(m) + m.kind, m])).values()]; if (!inPile(pz, uniq)) continue; tested++; if (cross(pz, uniq, {}, 0.5).ok) passing++; }
  return { tested, passing };
}
for (const raw of PUZZLES) { if (raw.difficulty < 7 || raw.mend) continue; const r = assignmentCheck(raw); say(r.passing === 0, `${raw.id.padEnd(24)} one-piece-per-peg-to-a-rock: ${r.passing} of ${r.tested} pass${r.note ? ' (' + r.note + ')' : ''}`); }
// the storm: damaged bridge must fail, and enumerate other repairs
{
  const base = hydrate(PUZZLES.find((q) => q.id === 'a-truss-for-the-cart'));
  for (const [i, sol] of base.solutions.entries()) { const st = storm(base, sol); const pz = { ...base, fixed: st.fixed, pile: st.pile };
    const broken = cross(pz, [], {}, 0.25); const fixed = cross(pz, st.solution, {}, 0.25);
    say(!broken.ok && fixed.ok, `storm on truss ${i + 1}: damaged ${broken.ok ? 'STANDS' : broken.reason}, mended ${fixed.ok ? 'passes' : 'FAILS'} (removed ${st.solution.map(key).join(' ')})`); }
}
if (doCount) {
  const countRopes = (id, filter, ks, extra = {}) => {
    const raw = PUZZLES.find((q) => q.id === id); const pz = hydrate(raw); const base = pz.solutions[0].filter((m) => m.kind === 'plank');
    const taken = new Set([...base, ...(pz.fixed || [])].map(pairOf)); const cs = candidates(pz).filter((m) => m.kind !== 'plank').filter((m) => !taken.has(pairOf(m))).filter(filter); let n = 0; const found = [];
    for (const k of ks) for (const c of comb(cs, k)) { const ms = [...base, ...c]; if (!inPile(pz, ms)) continue; n++; if (cross(pz, ms, {}, 0.25).ok) found.push(c); }
    console.log(`count ${id}: candidates ${cs.length}, subsets tested ${n}, passing ${found.length} (sizes ${ks.join(',')})`); return found;
  };
  countRopes('stones-in-the-stream', () => true, [0, 1, 2]);
  countRopes('two-legs', () => true, [4]);
  countRopes('short-and-sturdy', () => true, [2]);
  countRopes('the-long-lean', () => true, [4]);
  countRopes('the-hanging-road', () => true, [5]);
  const countSplit = (id, bf, rf, kb, kr) => {
    const raw = PUZZLES.find((q) => q.id === id); const pz = hydrate(raw); const base = pz.solutions[0].filter((m) => m.kind === 'plank'); const taken = new Set([...base, ...(pz.fixed || [])].map(pairOf)); const cs = candidates(pz).filter((m) => !taken.has(pairOf(m)));
    const bs = cs.filter((m) => m.kind === 'beam').filter(bf); const rs = cs.filter((m) => m.kind === 'rope').filter(rf); let n = 0, ok = 0;
    for (const B of comb(bs, kb)) for (const R of comb(rs, kr)) { n++; if (cross(pz, [...base, ...B, ...R], {}, 0.25).ok) ok++; }
    console.log(`count ${id}: beams ${bs.length} choose ${kb}, ropes ${rs.length} choose ${kr}: tested ${n}, passing ${ok}`); };
  const near = (m, ids) => ids.some((v) => m.a === v || m.b === v);
  countSplit('meet-in-the-middle', (m) => near(m, ['lL', 'lR']) , (m) => near(m, ['aL', 'aR']), 3, 3);
}
console.log(bad ? `${bad} PROBLEM(S)` : 'all puzzles verified');
process.exit(bad ? 1 : 0);
