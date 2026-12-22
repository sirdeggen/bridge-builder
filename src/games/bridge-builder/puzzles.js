// Exact puzzle data (y is up; 1 length = 1 ken). Pegs: [id, x, y, fix, deck]. fix 'pin' = rock, 'roll' = soft ground (holds up, slides sideways), null = a free peg in the air.
// deck = a plank may end here. start/end = where the road begins and ends. grade = steepest plank slope (default 0.5). sagLimit = the dip that still counts as firm (default 0.12 ken).
const pg = (rows) => rows.map(([id, x, y, fix, deck]) => ({ id, x, y, ...(fix ? { fix } : {}), ...(deck ? { deck: true } : {}) }));
const b = (a, c) => ({ kind: 'beam', a, b: c });
const p = (a, c) => ({ kind: 'plank', a, b: c });
const r = (a, c) => ({ kind: 'rope', a, b: c });
const rb = (a, c) => ({ kind: 'rib', a, b: c });
const road = (ids) => ids.slice(1).map((id, i) => p(ids[i], id));
export const TRAINS = {
  light: [{ dx: 0, w: 1 }], // a child on foot
  basket: [{ dx: 0, w: 1.2 }], // a grown-up with a load
  cart: [{ dx: 0, w: 1 }, { dx: 1.2, w: 1 }], // two wheels
  ox: [{ dx: 0, w: 1.5 }, { dx: 1.5, w: 1.5 }], // a loaded ox cart
  wagon: [{ dx: 0, w: 1.4 }, { dx: 1.5, w: 1.4 }], // a slightly lighter farm wagon
  lanterns: [0, 0.9, 1.8, 2.7, 3.6].map((dx) => ({ dx, w: 0.9 })), // five people walking close together
};
const lattice = (n, h = 1) => {
  const rows = [['L', 0, 0, 'pin', 1], ['R', n, 0, 'pin', 1]];
  for (let i = 1; i < n; i++) rows.push([`D${i}`, i, 0, null, 1]);
  for (let i = 1; i < n; i++) rows.push([`T${i}`, i, h]);
  return rows;
};
const deckIds = (n) => ['L', ...Array.from({ length: n - 1 }, (_, i) => `D${i + 1}`), 'R'];
const archY = (x, base, rise) => +(base + rise * (1 - ((x - 3) / 3) ** 2)).toFixed(2);
const archPegs = (foot) => [['L', 0, 0, 'pin', 1], ['R', 6, 0, 'pin', 1], ['F1', 0, -3, foot], ['F2', 6, -3, foot],
  ['D1', 1.5, 0, null, 1], ['D2', 3, 0, null, 1], ['D3', 4.5, 0, null, 1],
  ['A1', 1.5, archY(1.5, -3, 2.4)], ['A2', 3, archY(3, -3, 2.4)], ['A3', 4.5, archY(4.5, -3, 2.4)]];
const cableY = (x) => +(1.6 + 1.4 * ((x - 4) / 3) ** 2).toFixed(2);
const vinePegs = () => { const rows = [['L', 0, 0, 'pin', 1], ['R', 8, 0, 'pin', 1], ['P1', 1, 3, 'pin'], ['P2', 7, 3, 'pin'], ['D1', 1, 0, 'pin', 1], ['D7', 7, 0, 'pin', 1]];
  for (let i = 2; i <= 6; i++) { rows.push([`D${i}`, i, 0, null, 1]); rows.push([`C${i}`, i, cableY(i)]); } return rows; };
const halfA = (e, p1, p2, p3, t1, t2, t3, mid) => [b(p1, t1), b(p2, t1), b(p2, t3), b(p3, t3), b(e, t1), b(mid, t3), b(t1, t2), b(t2, t3)]; // an A-frame truss from a bank to the pier joint
const halfK = (e, p1, p2, p3, t1, t2, t3, mid) => [b(p1, t1), b(p2, t3), b(p3, t1), b(e, t1), b(mid, t3), b(t1, t2), b(t2, t3)]; // a lighter Warren-like truss
const supperPegs = () => { const rows = [['L', 0, 0, 'pin', 1], ['R', 8, 0, 'pin', 1], ['m', 4, -1.2, 'pin']];
  for (let i = 1; i <= 7; i++) rows.push([`D${i}`, i, 0, null, 1]);
  for (const i of [1, 2, 3, 5, 6, 7]) rows.push([`T${i}`, i, 1]); return rows; };

// terrain: banks = x where land ends on each side; water = surface y (null = dry gully); floor = lowest y that is drawn.
export const PUZZLES = [
  { id: 'first-plank', chapter: 1, difficulty: 1, train: 'light', banks: [0, 2], water: -0.9, floor: -2,
    pegs: pg([['L', 0, 0, 'pin', 1], ['S', 1, 0, 'pin', 1], ['R', 2, 0, 'pin', 1]]),
    start: 'L', end: 'R', pile: { plank: 2, beam: 0, rope: 0, rib: 0 },
    solutions: [[p('L', 'S'), p('S', 'R')]], traps: [] },
  { id: 'stones-in-the-stream', chapter: 1, difficulty: 2, train: 'light', banks: [0, 3], water: -0.8, floor: -2,
    pegs: pg([['L', 0, 0, 'pin', 1], ['A', 1, 0, null, 1], ['B', 2, 0, null, 1], ['R', 3, 0, 'pin', 1], ['sA', 1, -1, 'pin'], ['sB', 2, -1, 'pin']]),
    start: 'L', end: 'R', pile: { plank: 3, beam: 2, rope: 0, rib: 0 },
    solutions: [[...road(['L', 'A', 'B', 'R']), b('A', 'sA'), b('B', 'sB')], [...road(['L', 'A', 'B', 'R']), b('A', 'sB'), b('B', 'sA')]],
    traps: [{ name: 'one post only', members: [...road(['L', 'A', 'B', 'R']), b('A', 'sA')] }] },
  { id: 'two-legs', chapter: 1, difficulty: 3, train: 'basket', banks: [0, 5], water: -0.9, floor: -2.4,
    pegs: pg([['L', 0, 0, 'pin', 1], ['A', 1, 0, null, 1], ['B', 2, 0, null, 1], ['C', 3, 0, null, 1], ['D', 4, 0, null, 1], ['R', 5, 0, 'pin', 1], ['s1', 1.5, -1.2, 'pin'], ['s2', 3.5, -1.2, 'pin']]),
    start: 'L', end: 'R', pile: { plank: 5, beam: 4, rope: 0, rib: 0 },
    solutions: [[...road(['L', 'A', 'B', 'C', 'D', 'R']), b('s1', 'A'), b('s1', 'B'), b('s2', 'C'), b('s2', 'D')],
      [...road(['L', 'A', 'B', 'C', 'D', 'R']), b('s1', 'A'), b('s2', 'B'), b('s1', 'C'), b('s2', 'D')]],
    traps: [{ name: 'posts under A and D only', members: [...road(['L', 'A', 'B', 'C', 'D', 'R']), b('s1', 'A'), b('s2', 'D')] }] },
  { id: 'short-and-sturdy', chapter: 2, difficulty: 3, train: 'ox', banks: [0, 3], water: -2.4, floor: -3.4,
    pegs: pg([['L', 0, 0, 'pin', 1], ['A', 1, 0, null, 1], ['B', 2, 0, null, 1], ['R', 3, 0, 'pin', 1], ['tA', 1, -3, 'pin'], ['tB', 2, -3, 'pin'], ['m', 1.5, -1.4, 'pin'], ['m2', 0.5, -1.4, 'pin'], ['m3', 2.5, -1.4, 'pin']]),
    start: 'L', end: 'R', pile: { plank: 3, beam: 2, rope: 0, rib: 0 },
    solutions: [[...road(['L', 'A', 'B', 'R']), b('m', 'A'), b('m', 'B')], [...road(['L', 'A', 'B', 'R']), b('m2', 'A'), b('m3', 'B')]],
    traps: [{ name: 'tall posts from the stream bed', members: [...road(['L', 'A', 'B', 'R']), b('tA', 'A'), b('tB', 'B')] }] },
  { id: 'the-long-lean', chapter: 2, difficulty: 4, train: 'ox', banks: [0, 4], water: -2.6, floor: -3.4,
    pegs: pg([['L', 0, 0, 'pin', 1], ['A', 1, 0, null, 1], ['B', 2, 0, null, 1], ['C', 3, 0, null, 1], ['R', 4, 0, 'pin', 1], ['lL', 0, -1.6, 'pin'], ['lR', 4, -1.6, 'pin'], ['kL', 0, -0.8, 'pin'], ['kR', 4, -0.8, 'pin']]),
    start: 'L', end: 'R', pile: { plank: 4, beam: 4, rope: 0, rib: 0 },
    solutions: [[...road(['L', 'A', 'B', 'C', 'R']), b('lL', 'A'), b('lL', 'B'), b('lR', 'C'), b('lR', 'B')], [...road(['L', 'A', 'B', 'C', 'R']), b('kL', 'A'), b('kL', 'B'), b('kR', 'C'), b('kR', 'B')]],
    traps: [{ name: 'only the near pegs', members: [...road(['L', 'A', 'B', 'C', 'R']), b('lL', 'A'), b('lR', 'C')] }] },
  { id: 'the-square-that-leans', chapter: 3, difficulty: 4, train: 'light', banks: [0, 3.6], water: null, floor: -3,
    pegs: pg([['L', 0, 0, 'pin', 1], ['D1', 1.2, 0, null, 1], ['D2', 2.4, 0, null, 1], ['R', 3.6, 0, 'pin', 1], ['T1', 1.2, 1.2], ['T2', 2.4, 1.2]]),
    fixed: [b('D1', 'T1'), b('D2', 'T2'), b('T1', 'T2')],
    start: 'L', end: 'R', pile: { plank: 3, beam: 4, rope: 0, rib: 0 },
    solutions: [[...road(['L', 'D1', 'D2', 'R']), b('L', 'T1'), b('T2', 'R'), b('D1', 'T2')], [...road(['L', 'D1', 'D2', 'R']), b('L', 'T1'), b('T2', 'R'), b('D2', 'T1')]],
    traps: [{ name: 'no braces', members: road(['L', 'D1', 'D2', 'R']) }] },
  { id: 'a-truss-for-the-cart', chapter: 3, difficulty: 5, train: 'cart', banks: [0, 4], water: null, floor: -3,
    pegs: pg(lattice(4)),
    start: 'L', end: 'R', pile: { plank: 4, beam: 8, rope: 0, rib: 0 },
    solutions: [
      [...road(deckIds(4)), b('D1', 'T1'), b('D2', 'T1'), b('D2', 'T3'), b('D3', 'T3'), b('L', 'T1'), b('R', 'T3'), b('T1', 'T2'), b('T2', 'T3')],
      [...road(deckIds(4)), b('D1', 'T1'), b('D1', 'T3'), b('D2', 'T1'), b('D2', 'T3'), b('D3', 'T1'), b('D3', 'T3'), b('L', 'T1'), b('R', 'T3')],
      [...road(deckIds(4)), b('D1', 'T1'), b('D2', 'T3'), b('D3', 'T1'), b('L', 'T1'), b('R', 'T3'), b('T1', 'T2'), b('T2', 'T3')]],
    traps: [{ name: 'a ladder of squares', members: [...road(deckIds(4)), b('L', 'T1'), b('T3', 'R'), b('T1', 'T2'), b('T2', 'T3'), b('D1', 'T1'), b('D2', 'T2'), b('D3', 'T3')] }] },
  { id: 'the-storm', chapter: 3, difficulty: 5, train: 'cart', banks: [0, 4], water: null, floor: -3, mend: 'a-truss-for-the-cart',
    // The bridge she built before, with the storm's damage. Canned damage is built from the first stored solution of a-truss-for-the-cart: see section 4.
    pegs: pg(lattice(4)), start: 'L', end: 'R', pile: { plank: 4, beam: 8, rope: 0, rib: 0 }, solutions: [], traps: [] },
  { id: 'the-hanging-road', chapter: 4, difficulty: 5, train: 'cart', banks: [0, 6], water: null, floor: -3,
    pegs: pg([['L', 0, 0, 'pin', 1], ['R', 6, 0, 'pin', 1], ['aL', 0, 3, 'pin'], ['aR', 6, 3, 'pin'], ['D1', 1, 0, null, 1], ['D2', 2, 0, null, 1], ['D3', 3, 0, null, 1], ['D4', 4, 0, null, 1], ['D5', 5, 0, null, 1]]),
    start: 'L', end: 'R', pile: { plank: 6, beam: 0, rope: 5, rib: 0 },
    solutions: [[...road(deckIds(6)), r('aL', 'D1'), r('aL', 'D2'), r('aL', 'D3'), r('aR', 'D4'), r('aR', 'D5')], [...road(deckIds(6)), r('aL', 'D1'), r('aL', 'D2'), r('aR', 'D3'), r('aR', 'D4'), r('aR', 'D5')]],
    traps: [{ name: 'every rope from the left cliff', members: [...road(deckIds(6)), r('aL', 'D1'), r('aL', 'D2'), r('aL', 'D3'), r('aL', 'D4'), r('aL', 'D5')] }] },
  { id: 'ropes-cannot-push', chapter: 4, difficulty: 6, train: 'cart', banks: [0, 5], water: null, floor: -3,
    pegs: pg(lattice(5)),
    fixed: [b('L', 'T1'), b('T4', 'R'), b('T1', 'T2'), b('T2', 'T3'), b('T3', 'T4'), b('D1', 'T1'), b('D2', 'T2'), b('D3', 'T3'), b('D4', 'T4')],
    start: 'L', end: 'R', pile: { plank: 5, beam: 0, rope: 5, rib: 0 },
    solutions: [[...road(deckIds(5)), r('D2', 'T1'), r('D2', 'T3'), r('D3', 'T2'), r('D3', 'T4')], [...road(deckIds(5)), r('D1', 'T2'), r('D2', 'T1'), r('D2', 'T3'), r('D3', 'T2'), r('D3', 'T4')]],
    traps: [{ name: 'every rope leaning the same way', members: [...road(deckIds(5)), r('D1', 'T2'), r('D2', 'T3'), r('D3', 'T4')] }] },
  { id: 'meet-in-the-middle', chapter: 4, difficulty: 6, train: 'wagon', banks: [0, 6], water: null, floor: -3.5,
    pegs: pg([['L', 0, 0, 'pin', 1], ['R', 6, 0, 'pin', 1], ['lL', 0, -1.5, 'pin'], ['lR', 6, -1.5, 'pin'], ['aL', 0, 2.5, 'pin'], ['aR', 6, 2.5, 'pin'],
      ['D1', 1, 0, null, 1], ['D2', 2, 0, null, 1], ['M', 3, 0, null, 1], ['E2', 4, 0, null, 1], ['E1', 5, 0, null, 1]]),
    start: 'L', end: 'R', pile: { plank: 6, beam: 3, rope: 3, rib: 0 },
    solutions: [[...road(['L', 'D1', 'D2', 'M', 'E2', 'E1', 'R']), b('lL', 'D1'), b('lL', 'D2'), b('lR', 'E1'), r('aL', 'D2'), r('aR', 'E2'), r('aL', 'M')],
      [...road(['L', 'D1', 'D2', 'M', 'E2', 'E1', 'R']), b('lL', 'D1'), b('lR', 'E1'), b('lR', 'E2'), r('aL', 'D2'), r('aR', 'E2'), r('aR', 'M')]],
    traps: [{ name: 'three struts and no ropes', members: [...road(['L', 'D1', 'D2', 'M', 'E2', 'E1', 'R']), b('lL', 'D1'), b('lL', 'D2'), b('lR', 'E1')] }] },
  { id: 'the-vine-road', chapter: 4, difficulty: 7, train: 'light', sagLimit: 0.5, reach: { rope: 3.4 }, banks: [0, 8], water: null, floor: -3.5,
    pegs: pg(vinePegs()),
    start: 'L', end: 'R', pile: { plank: 8, beam: 0, rope: 11, rib: 0 },
    solutions: [[...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), r('P1', 'C2'), r('C2', 'C3'), r('C3', 'C4'), r('C4', 'C5'), r('C5', 'C6'), r('C6', 'P2'), r('C2', 'D2'), r('C3', 'D3'), r('C4', 'D4'), r('C5', 'D5'), r('C6', 'D6')]],
    traps: [{ name: 'hangers under every second cable peg', members: [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), r('P1', 'C2'), r('C2', 'C3'), r('C3', 'C4'), r('C4', 'C5'), r('C5', 'C6'), r('C6', 'P2'), r('C2', 'D2'), r('C4', 'D4'), r('C6', 'D6')] }] },
  { id: 'the-rainbow', chapter: 5, difficulty: 7, train: 'cart', sagLimit: 0.2, banks: [0, 6], water: -2.7, floor: -3.4,
    pegs: pg(archPegs('pin')),
    start: 'L', end: 'R', pile: { plank: 4, beam: 3, rope: 0, rib: 4 },
    solutions: [[...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A2', 'D2'), b('A3', 'D3')],
      [...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A1', 'D2'), b('A3', 'D3')],
      [...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A3', 'D2'), b('A3', 'D3')]],
    traps: [{ name: 'a bow with only two posts', members: [...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A3', 'D3')] }] },
  { id: 'soft-ground', chapter: 5, difficulty: 8, train: 'cart', sagLimit: 0.2, banks: [0, 6], water: -2.7, floor: -3.4,
    pegs: pg([...archPegs('roll'), ['T', 3, -3]]),
    start: 'L', end: 'R', pile: { plank: 4, beam: 3, rope: 2, rib: 4 },
    solutions: [[...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A2', 'D2'), b('A3', 'D3'), r('F1', 'T'), r('T', 'F2')]],
    traps: [{ name: 'the bow with no tie', members: [...road(['L', 'D1', 'D2', 'D3', 'R']), rb('F1', 'A1'), rb('A1', 'A2'), rb('A2', 'A3'), rb('A3', 'F2'), b('A1', 'D1'), b('A2', 'D2'), b('A3', 'D3')] }] },
  { id: 'the-lantern-supper', chapter: 6, difficulty: 10, train: 'lanterns', sagLimit: 0.2, banks: [0, 8], water: -2.4, floor: -3.4,
    pegs: pg(supperPegs()),
    start: 'L', end: 'R', pile: { plank: 8, beam: 18, rope: 0, rib: 0 },
    solutions: [
      [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), b('m', 'D4'), ...halfA('L', 'D1', 'D2', 'D3', 'T1', 'T2', 'T3', 'D4'), ...halfA('R', 'D7', 'D6', 'D5', 'T7', 'T6', 'T5', 'D4')],
      [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), b('m', 'D4'), ...halfK('L', 'D1', 'D2', 'D3', 'T1', 'T2', 'T3', 'D4'), ...halfK('R', 'D7', 'D6', 'D5', 'T7', 'T6', 'T5', 'D4')],
      [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), b('m', 'D4'), ...halfA('L', 'D1', 'D2', 'D3', 'T1', 'T2', 'T3', 'D4'), ...halfK('R', 'D7', 'D6', 'D5', 'T7', 'T6', 'T5', 'D4')]],
    traps: [{ name: 'a pier and nothing else', members: [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), b('m', 'D4')] },
      { name: 'two half trusses and no pier', members: [...road(['L', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'R']), ...halfA('L', 'D1', 'D2', 'D3', 'T1', 'T2', 'T3', 'D4'), ...halfA('R', 'D7', 'D6', 'D5', 'T7', 'T6', 'T5', 'D4')] }] },
];

// ---- story fields (docs/DESIGN.md 2.5b). `who` is a cast id (or a crowd), `carries` picks the little picture. ----
export const META = {
  'first-plank': { who: 'mia', carries: 'rice', from: 'asa', receiver: 'hugh', place: 'asa' },
  'stones-in-the-stream': { who: 'luke', carries: 'kite', from: 'asa', receiver: 'hugh', place: 'asa' },
  'two-legs': { who: 'mommy', carries: 'cakes', from: 'asa', receiver: 'bella', place: 'asa' },
  'short-and-sturdy': { who: 'daddy', carries: 'sacks', from: 'reed', receiver: 'tristan', place: 'mill' },
  'the-long-lean': { who: 'tristan', carries: 'flour', from: 'mill', receiver: 'bella', place: 'mill' },
  'the-square-that-leans': { who: 'bella', carries: 'teapot', from: 'reed', receiver: 'olivia', place: 'gully' },
  'a-truss-for-the-cart': { who: 'daddy', carries: 'apples', from: 'orchard', receiver: 'daddy', place: 'gully' },
  'the-storm': { who: 'daddy', carries: 'apples', from: 'orchard', receiver: 'daddy', place: 'gully' },
  'the-hanging-road': { who: 'mommy', carries: 'lanterns', from: 'orchard', receiver: 'olivia', place: 'cliffs' },
  'ropes-cannot-push': { who: 'tristan', carries: 'cheese', from: 'orchard', receiver: 'tristan', place: 'cliffs' },
  'meet-in-the-middle': { who: 'daddy', carries: 'bamboo', from: 'orchard', receiver: 'olivia', place: 'cliffs' },
  'the-vine-road': { who: 'mia', carries: 'tea', from: 'orchard', receiver: 'bella', place: 'cliffs' },
  'the-rainbow': { who: 'mia', carries: 'dumplings', from: 'moon', receiver: 'bella', place: 'moon' },
  'soft-ground': { who: 'hugh', carries: 'dumplings', from: 'moon', receiver: 'olivia', place: 'moon' },
  'the-lantern-supper': { who: 'luke', carries: 'lanterns', from: 'asa', receiver: 'olivia', place: 'river' },
};

export const ORDER = PUZZLES.map((q) => q.id);
export const KINDS = ['plank', 'beam', 'rope', 'rib'];
const EMPTY_PILE = { plank: 0, beam: 0, rope: 0, rib: 0 };

/** A puzzle ready for the solver: the train table resolved, a full pile, fixed pieces. */
export function hydrate(raw, extra = {}) {
  return { ...raw, train: TRAINS[raw.train], pile: { ...EMPTY_PILE, ...raw.pile }, fixed: raw.fixed || [], solutions: raw.solutions || [], traps: raw.traps || [], ...extra };
}
export const puzzleById = (id) => PUZZLES.find((q) => q.id === id) || null;
export const chapterPuzzles = (chapter) => PUZZLES.filter((q) => q.chapter === chapter).map((q) => q.id);
export const meta = (id) => META[id] || META['first-plank'];

import { storm as stormRule } from './storm.js';
const toM = (a) => a.map(([c, x, y]) => ({ kind: { p: 'plank', b: 'beam', r: 'rope', i: 'rib' }[c], a: x, b: y }));
export const fromM = (ms) => ms.map((m) => [{ plank: 'p', beam: 'b', rope: 'r', rib: 'i' }[m.kind], m.a, m.b]);
export { toM };

/** The storm snapshot (docs/DESIGN.md 4.3) from the bridge she built, or the stored first solution when none is saved. */
export function makeStorm(bridgeArr) {
  const base = hydrate(puzzleById('a-truss-for-the-cart'));
  const built = Array.isArray(bridgeArr) && bridgeArr.length ? toM(bridgeArr) : base.solutions[0];
  const st = stormRule(base, built);
  return { fixed: fromM(st.fixed), pile: st.pile, solution: fromM(st.solution) };
}

/** The runtime puzzle for an id, given the saved storm snapshot (the storm is built from her own bridge). */
export function puzzleFor(id, stormSnap = null, bridges = {}) {
  const raw = puzzleById(id); if (!raw) return null;
  if (!raw.mend) return hydrate(raw);
  const snap = stormSnap || makeStorm(bridges[raw.mend]);
  return hydrate(raw, { fixed: toM(snap.fixed), pile: { plank: 0, beam: 0, rope: 0, rib: 0, ...snap.pile }, solutions: [toM(snap.solution)], traps: [] });
}
