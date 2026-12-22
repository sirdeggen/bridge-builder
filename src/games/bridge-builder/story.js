// Every line of the story (docs/DESIGN.md section 2). Speaker ids: 'N' is the storyteller's caption (voice: narrator),
// 'sagi' is Old Sagi speaking in the picture (voice: narrator), anything else is a cast id from src/cast.js.
import { ORDER, PUZZLES } from './puzzles.js';

export const VOICE_OF = (who) => (who === 'N' || who === 'sagi' ? 'narrator' : who);

export const UI = {
  tag: 'Two villages. One river. One lantern.',
  begin: 'Begin', continue: 'Continue', new: 'New game', scroll: 'My scroll', workshop: 'Workshop',
  newAsk: 'Start a new story? The scroll is put away. Your workshop stays.', newYes: 'Start again', newNo: 'Keep my story',
  hint: 'Hint', try: 'Try', undo: 'Undo', home: 'Home', map: 'Scroll', next: 'Next', skip: 'Skip',
  pause: 'Let us rest. The bridges will wait.', pauseStay: 'Stay and look', pauseOn: 'Keep going', pauseHome: 'Home',
  restStay: 'Stay and look', restNext: 'Next chapter', restFree: 'Free play', endHome: 'Home',
  stuck: 'Take your time. Bridges are made slowly.', stuck2: "Even Old Sagi's first bridge fell in the water.",
  welcome: 'Welcome back. Your old bridges are in the Workshop.',
  improve: 'Improve it', back: 'Back', keep: 'Keep', lift: 'Lift',
  poke: 'Press the road. Feel it bend.', words: 'Words I know', narrower: 'Narrower', wider: 'Wider', shallow: 'Shallow', gorge: 'Gorge',
};

export const REFUSE = {
  reach: 'That reaches too far.', pegs: 'Planks go on the road pegs.', grade: 'That plank is too steep to walk.',
  pair: 'A piece is already there.', pile: 'No more of those. Lift one first.', liftfirst: 'Lift one first.',
};

export const REASONS = {
  gap: 'The road does not reach the other side yet.', steep: 'That plank is too steep to walk.',
  slide: 'The feet slid apart. What could hold them together?', sway: 'The whole frame is leaning. Where is a square?',
  squeeze: 'Long and thin bows. Short and sturdy holds.', pull: 'This one is pulled hard. Share the pull with another.',
  slack: 'That rope hangs loose. Ropes only pull.', sag: 'It dips here. What could hold it up?',
};

export const PIECE_NAME = { plank: 'Plank', beam: 'Beam', rope: 'Rope', rib: 'Bow' };
export const PIECE_INTRO = { rib: 'This bamboo bow bends and springs back.' };

export const WORDS = {
  lacquer: { word: 'lacquer', text: 'Lacquer is a shiny paint that keeps wood safe.' },
  span: { word: 'span', text: 'A span is how far a bridge reaches.' },
  buckle: { word: 'buckle', text: 'To buckle is to bow out under a squeeze.' },
  compression: { word: 'compression', text: 'Compression is a piece being squeezed.' },
  triangle: { word: 'triangle', text: 'A triangle cannot change its shape.' },
  truss: { word: 'truss', text: 'A truss is a bridge made of triangles.' },
  tension: { word: 'tension', text: 'Tension is a piece being pulled.' },
  cantilever: { word: 'cantilever', text: 'A cantilever is a beam held at one end.' },
  suspension: { word: 'suspension', text: 'A suspension bridge hangs from a cable.' },
  arch: { word: 'arch', text: 'An arch is a curve that holds by pushing.' },
  thrust: { word: 'thrust', text: 'Thrust is the sideways push of an arch.' },
  pier: { word: 'pier', text: 'A pier is a rock or tower that holds a bridge up.' },
};
export const WORD_ORDER = Object.keys(WORDS);

export const CHAPTERS = [
  null,
  { n: 1, name: 'The Brook', place: 'Asa to Reed Hamlet', idea: 'span and support', world: 1 },
  { n: 2, name: 'The Mill Stream', place: 'Reed Hamlet to the Mill', idea: 'compression', world: 2 },
  { n: 3, name: 'The Gully', place: 'the Mill to the Orchard', idea: 'triangles and mending', world: 3 },
  { n: 4, name: 'The Cliffs', place: 'the Orchard to the high road', idea: 'tension and suspension', world: 4 },
  { n: 5, name: 'Moon Crossing', place: 'the high road, at dusk', idea: 'the arch', world: 5 },
  { n: 6, name: 'The Great River', place: 'the river, then Yu', idea: 'a pier and everything together', world: 6 },
];

export const OPEN = {
  1: 'The first crossing was a small brook below Asa.', 2: 'Below the hamlet, a mill stream runs deep and quick.',
  3: 'Past the mill, a deep gully. No stones to stand on.', 4: 'Beyond the orchard the cliffs begin, and the maple leaves turn red.',
  5: 'At dusk the road came to a gorge. The moon rose over it.', 6: 'At last, the great river. Yu shines on the far bank.',
};
export const REST = {
  1: [{ who: 'sagi', text: 'One brook mended. The scroll remembers it.' }, { who: 'sagi', text: 'That is the span: how far a bridge reaches.', word: 'span' }],
  2: [{ who: 'sagi', text: 'A beam that holds things up is squeezed. That is compression.', word: 'compression' }],
  3: [{ who: 'sagi', text: 'You came back. That is what bridge makers do.' }],
  4: [{ who: 'sagi', text: 'Ropes only pull. Beams can push. A bridge can use both.' }],
  5: [{ who: 'sagi', text: 'You mended more than a bridge.' }],
};

export const PROLOGUE = [
  { panel: 'p1', who: 'N', text: 'Two villages live on either side of a river.' },
  { panel: 'p2', who: 'N', text: 'Every autumn they hung one lantern on the old bridge, together.' },
  { panel: 'p3', who: 'N', text: 'Then Luke and Olivia each said, "I hung it first!"' },
  { panel: 'p3', who: 'N', text: 'Then the spring flood took the bridge.' },
  { panel: 'p4', who: 'N', text: 'Nobody wanted to go first and mend it.' },
  { panel: 'p5', who: 'sagi', text: 'I am Old Sagi. I make bridges. You hold the mallet.' },
  { panel: 'p5', who: 'audrey', text: 'I will try.' },
  { panel: 'p5', who: 'sagi', text: 'A bridge is made one plank at a time.' },
  { panel: 'p5', who: 'N', text: 'Audrey picked up her mallet. Tama picked up the lunch.' },
];

export const STORM = [
  { who: 'N', text: 'That night, rain came down hard on the gully.' }, { who: 'N', text: 'In the morning, the road was hurt.' },
  { who: 'sagi', text: 'Bridges get hurt. Good makers mend them.' }, { who: 'audrey', text: 'I will mend it.' },
];

export const CHOICES = {
  first: { id: 'first', prompt: [{ who: 'sagi', text: 'Two friends wait to cross.' }, { who: 'sagi', text: 'Wave one on first.' }],
    options: [{ id: 'daddy', label: 'Daddy and the ox', who: 'daddy', icon: 'ox' }, { id: 'bella', label: 'Bella and her flute', who: 'bella', icon: 'flute' }] },
  note: { id: 'note', prompt: [{ who: 'luke', text: 'Take this to Olivia. It says I hung the lantern first.' }],
    options: [{ id: 'carried', label: 'Carry it as it is', icon: 'note' }, { id: 'kind', label: 'Ask for a kind line', icon: 'brush' }, { id: 'hello', label: 'Say hello instead', icon: 'wave' }] },
  lantern: { id: 'lantern', prompt: [{ who: 'sagi', text: 'Whose lantern goes first?' }, { who: 'sagi', text: 'There is no wrong lantern.' }],
    options: [{ id: 'luke', label: "Luke's lantern", who: 'luke', icon: 'lantern' }, { id: 'olivia', label: "Olivia's lantern", who: 'olivia', icon: 'lantern' }, { id: 'both', label: 'Both, together', icon: 'lantern2' }] },
};
export const FIRST_AFTER = (first) => (first === 'bella'
  ? [{ who: 'daddy', text: 'I can wait.' }, { who: 'bella', text: 'Thank you for waiting.' }]
  : [{ who: 'bella', text: 'I can wait.' }, { who: 'daddy', text: 'Thank you for waiting.' }]);
export const NOTE_AFTER = {
  carried: [{ who: 'olivia', text: 'Hm.' }],
  kind: [{ who: 'luke', text: 'I miss the supper.' }, { who: 'olivia', text: 'He misses it too!' }],
  hello: [{ who: 'olivia', text: 'Hello back!' }],
};
export const LANTERN_AFTER = {
  luke: [{ who: 'luke', text: 'Olivia, come and hang it with me.' }, { who: 'olivia', text: 'Together, then.' }],
  olivia: [{ who: 'olivia', text: 'Luke, hold the ladder?' }, { who: 'luke', text: 'Gladly.' }],
  both: [{ who: 'N', text: 'They carried it side by side.' }],
};
export const MEND = {
  intro: [{ who: 'N', text: "Olivia's lantern was burning low." }, { who: 'sagi', text: 'A note can be mended.' }],
  cards: ['Sorry.', 'I miss the supper.', 'Shall we hang it together?'],
  after: [{ who: 'N', text: 'Audrey carried the new note over the bow.' }, { who: 'olivia', text: 'Tell Luke I miss it too.' }, { who: 'N', text: "Olivia's lantern burned bright." }],
  other: [{ who: 'N', text: 'Olivia sent a lantern back across the bow.' }, { who: 'N', text: 'It burned bright.' }],
};
export const END = [
  { who: 'N', text: 'The two villages ate under the lanterns, on the new bridge.' },
  { who: 'N', text: 'Nobody remembered who hung the lantern first.' },
  { who: 'N', text: 'Everybody remembered the supper.' },
];

// ---- per puzzle ----
export const P = {
  'first-plank': { say: { who: 'mia', text: 'My rice is getting cold. Can you make a way?' }, ask: 'Lay a plank from stone to stone.', look: 'Touch a peg, then drag to the next peg.',
    win: 'Mia crossed. The rice is still warm.', arrive: [{ who: 'hugh', text: 'Thank you! Nobody has visited since the flood.' }, { who: 'N', text: 'Hugh gave Audrey a paper lantern.' }], word: 'lacquer' },
  'stones-in-the-stream': { say: { who: 'luke', text: "My kite wants to fly with Hugh's kite." }, ask: 'Planks bend. Give every joint a beam.', look: 'Which joint is hanging in the air?',
    reasons: { sag: 'It dipped in the middle. A beam can hold it.' }, win: 'The beams held. Luke ran across with his kite.', arrive: [{ who: 'hugh', text: 'Two kites! Now we can race.' }] },
  'two-legs': { say: { who: 'mommy', text: 'Rice cakes for the whole hamlet!' }, ask: 'One stone can hold two joints, with two legs.', look: 'Stand two beams on each stone.',
    reasons: { sag: 'Some joints hang loose. Which ones?', pull: 'Some joints hang loose. Which ones?', squeeze: 'Some joints hang loose. Which ones?' }, win: 'One stone, two legs, two joints held.', arrive: [{ who: 'bella', text: 'Warm rice cakes! Come in, come in.' }] },
  'short-and-sturdy': { say: { who: 'daddy', text: 'Steady now. The ox is heavy.' }, ask: 'Stand each beam on a rock.', look: 'Which rock is nearest the road?',
    reasons: { squeeze: 'Long beams bow. Short beams stay strong.', sag: 'Long beams bow. Short beams stay strong.' }, win: 'The ox crossed, and the beams stood straight.', arrive: [{ who: 'tristan', text: 'The mill can grind again!' }], word: 'buckle' },
  'the-long-lean': { say: { who: 'tristan', text: 'My flour must reach the hamlet today.' }, ask: 'Lean beams up from the ledges.', look: 'Short leans stay strong. Which ledge is nearer?',
    reasons: { sag: 'One joint is hanging. Reach it with a beam.', squeeze: 'Those long leans bow. Lean from the nearer ledge.' }, win: 'Leaning beams held the whole road.', arrive: [{ who: 'bella', text: 'Fresh flour! Rice cakes tomorrow.' }] },
  'the-square-that-leans': { say: { who: 'bella', text: 'The neighbours built this frame. It leans.' }, ask: 'Make the frame stop leaning.', look: 'What shape cannot lean?',
    reasons: { sway: 'A square can lean. A triangle cannot.', sag: 'A square can lean. A triangle cannot.', squeeze: 'A square can lean. A triangle cannot.', pull: 'A square can lean. A triangle cannot.' }, win: 'The triangle held. The frame stands still.', arrive: [{ who: 'olivia', text: 'A teapot! Yu will love this.' }], word: 'triangle' },
  'a-truss-for-the-cart': { say: { who: 'daddy', text: 'Apples for both villages, if the cart can cross.' }, ask: 'Build a road of triangles for the cart.', look: 'Find the squares. Cut each with a beam.',
    reasons: { sway: 'It dips. Which square is still a square?', sag: 'It dips. Which square is still a square?', squeeze: 'It dips. Which square is still a square?', pull: 'It dips. Which square is still a square?' }, win: 'A bridge of triangles is called a truss.', arrive: [{ who: 'daddy', text: 'Not a creak. The cart is over.' }], word: 'truss' },
  'the-storm': { say: { who: 'daddy', text: 'The apples will spoil. Can you help?' }, ask: 'Mend your bridge. {n} pieces are missing.', look: 'Find the gaps in the road.',
    reasons: { sway: 'A truss needs every triangle.', sag: 'A truss needs every triangle.', squeeze: 'A truss needs every triangle.', pull: 'A truss needs every triangle.' }, win: 'The road is open again.', arrive: [{ who: 'daddy', text: 'You came back. Thank you.' }] },
  'the-hanging-road': { say: { who: 'mommy', text: 'I must get this cart over the cliffs.' }, ask: 'Hang the road from the cliff with ropes.', look: 'Each joint needs one rope.',
    first: 'A rope can pull, but it can never push.', reasons: { sag: 'Ropes from far away pull sideways. Try the closer cliff.', pull: 'Ropes from far away pull sideways. Try the closer cliff.' }, win: 'The ropes pulled, and the road hung steady.',
    arrive: [{ who: 'olivia', text: 'Ropes! How clever.' }], word: 'tension' },
  'ropes-cannot-push': { say: { who: 'tristan', text: 'My cart wobbles on this frame.' }, ask: 'Add ropes to the squares. Ropes only pull.', look: 'Where would a rope pull the frame straight?',
    reasons: { slack: 'That rope hangs loose. Ropes only pull.', sway: 'The cart moves along, so ropes must pull both ways. Cross two.', sag: 'The cart moves along, so ropes must pull both ways. Cross two.', pull: 'The cart moves along, so ropes must pull both ways. Cross two.' }, win: 'Crossed ropes hold in both directions.', arrive: [{ who: 'tristan', text: 'Steady as a rock!' }] },
  'meet-in-the-middle': { say: { who: 'daddy', text: 'Bamboo for the lantern frames.' }, ask: 'Reach out from both cliffs, and meet in the middle.', look: 'The middle joint needs a rope from above.',
    reasons: { squeeze: 'Long beams bow. Use short beams at the ends.' }, win: 'Both cliffs reached. The middle held.', arrive: [], word: 'cantilever', note: true },
  'the-vine-road': { say: { who: 'mia', text: 'I will cross slowly. Vine bridges sway.' }, ask: 'Hang a road from the vine with ropes.', look: 'The vine goes tower to tower. Ropes go down.',
    reasons: { sag: 'A joint has no rope. Add one.', pull: 'A joint has no rope. Add one.' }, win: 'It sways, but it holds. Cross slowly.', arrive: [{ who: 'bella', text: 'A hanging road!' }], word: 'suspension' },
  'the-rainbow': { say: { who: 'mia', text: 'The moon is rising. It is so pretty.' }, ask: 'Bend a bow from rock to rock, then stand beams on it.', look: 'Start at the foot of the cliff.',
    first: 'This bamboo bow bends and springs back.', reasons: { sag: 'The beams must stand on the bow.', squeeze: 'The beams must stand on the bow.', pull: 'The beams must stand on the bow.' }, win: 'The bow held the road like a rainbow.', arrive: [], word: 'arch' },
  'soft-ground': { say: { who: 'hugh', text: 'The bank here is soft mud.' }, ask: 'Build the bow. The mud is soft.', look: 'Look at the feet of the bow.', rung2: 'A rope can tie the two feet together.',
    reasons: { slide: 'The feet slid apart. What could hold them together?' }, win: 'The rope held the feet. The bow stood.', arrive: [{ who: 'olivia', text: 'Moon dumplings!' }], word: 'thrust' },
  'the-lantern-supper': { say: { who: 'olivia', text: 'Home! I can see Yu.' }, say2: { who: 'luke', text: 'Everyone is coming.' }, ask: 'Build one last bridge. Everyone crosses together.', look: 'The pier rock can hold the middle.',
    reasons: { sway: 'The whole frame leans. Where is a square?', squeeze: 'Long beams bow. Keep the beam from the rock short.', sag: 'One half is still a square. Make triangles.', pull: 'One half is still a square. Make triangles.' }, win: 'All the lanterns crossed together.', arrive: [], word: 'pier' },
};

export const GROWNUPS = {
  teaches: 'Span and support, why triangles are strong, what squeezing (compression) and pulling (tension) do to a piece, how an arch pushes sideways and a rope can hold it, how a cable can hold a road. And patience: a bridge that bends is information, and mending is part of building.',
  question: 'Where on the bridge was the work hardest? How could you tell?',
  doThis: 'Build a bridge from books and a ruler. Press it gently with one finger to find the weakest spot. Add a triangle of card and press again.',
  credits: 'Pictures and music are drawn and made by code in the style of Japanese woodblock prints. Fonts: Shippori Mincho and Andika (SIL Open Font Licence).',
};

export const reasonLine = (id, reason) => (P[id]?.reasons?.[reason]) || (reason === 'sway' && P[id]?.reasons?.sag) || REASONS[reason] || REASONS.sag;
export const askLine = (id, n = 0) => (P[id]?.ask || '').replace('{n}', String(n));

/** Everything shown before the board of puzzle `id` opens (the chapter opener, choices, the storm), in order. */
export function preBeats(id) {
  const q = PUZZLES.find((u) => u.id === id); if (!q) return [];
  const first = ORDER.indexOf(id) === PUZZLES.findIndex((u) => u.chapter === q.chapter);
  const out = [];
  if (first) out.push({ who: 'N', text: OPEN[q.chapter], opener: q.chapter });
  if (id === 'short-and-sturdy') out.push({ choice: 'first' });
  if (id === 'the-storm') STORM.forEach((b) => out.push({ ...b, scene: 'storm' }));
  if (id === 'the-hanging-road') { /* opener only */ }
  if (id === 'meet-in-the-middle') out.push({ choice: 'note' });
  if (id === 'the-vine-road') out.push({ who: 'N', text: 'At the end of the cliffs, vines hung over a gorge.' });
  if (id === 'the-lantern-supper') { out.push({ who: 'N', text: 'Now the great river, and the lantern supper.' }); out.push({ who: 'sagi', text: 'The old pier rock is still standing.' }); }
  const p = P[id]; if (p?.say) out.push({ ...p.say }); if (p?.say2) out.push({ ...p.say2 });
  return out;
}

