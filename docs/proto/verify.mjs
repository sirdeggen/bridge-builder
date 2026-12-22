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
  (pz.traps || []).forEach((t) => { const res = cross(pz, t.members, {}, 0.25); const lim2 = pz.sagLimit || 0.12; const tband = !res.ok && (res.sag >= 1.25 * lim2 || res.worstUse >= 1.25 || res.reason === 'gap'); say(tband, `${tag} trap "${t.name}": ${res.ok ? 'PASSES' : res.reason} sag ${res.sag?.toFixed(2)} use ${res.worstUse?.toFixed(2)}`); });
  if (pz.solutions.length < 2 && !raw.mend && raw.difficulty > 1) console.log(`     note: only ${pz.solutions.length} stored solution`);
}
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
  const pier = (m) => near(m, ['m']);
  countSplit('the-lantern-supper', pier, (m) => near(m, ['aL', 'aR']), 3, 4);
  countSplit('the-lantern-supper', (m) => near(m, ['m', 'lL', 'lR']), (m) => near(m, ['aL', 'aR']), 4, 3);
}
console.log(bad ? `${bad} PROBLEM(S)` : 'all puzzles verified');
process.exit(bad ? 1 : 0);
