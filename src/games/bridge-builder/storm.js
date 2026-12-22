// The storm rule of docs/DESIGN.md 4.3.
/** The storm: remove the two planks and the two other pieces nearest the middle of the road. Returns { fixed, pile, solution }. */
export function storm(base, members) {
  const peg = new Map(base.pegs.map((q) => [q.id, q])); const xs = base.pegs.filter((q) => q.deck).map((q) => q.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const mid = (m) => { const a = peg.get(m.a), c = peg.get(m.b); return Math.hypot((a.x + c.x) / 2 - cx, (a.y + c.y) / 2); };
  const order = (kinds) => members.filter((m) => kinds(m.kind)).map((m, i) => ({ m, i })).sort((u, v) => mid(u.m) - mid(v.m) || u.i - v.i).slice(0, 2).map((u) => u.m);
  const planks = order((k) => k === 'plank'); const others = order((k) => k !== 'plank'); const gone = new Set([...planks, ...others]);
  const solution = [...planks, ...others]; const pile = { plank: 0, beam: 0, rope: 0, rib: 0 }; solution.forEach((m) => pile[m.kind]++);
  return { fixed: members.filter((m) => !gone.has(m)), pile, solution };
}

