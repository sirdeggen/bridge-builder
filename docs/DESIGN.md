# Bridge Builder: design

Status: binding for the rebuild. Written by the lead designer and art director for one strong engineer who will build the game without further questions. Where this file and the old code disagree, this file wins. Binding outside rules: `sparkle-studio/docs/BIBLE.md` and the `bridge-builder` entry in `docs/BRIEFS.md`.

Player: Audrey, a very bright 5-year-old, early reader, on an iPad (Safari, home-screen PWA), often beside a grown-up.

## 0. The game in ten lines

1. Two villages, **Asa** and **Yu**, stand on either side of a river. A spring flood took their old bridge and every little crossing on the road between them. Luke of Asa and Olivia of Yu had quarrelled over who hung the first lantern on it. Nobody went first to mend anything.
2. Audrey is the apprentice of **Old Sagi**, a grey heron who makes bridges. She mends the road one crossing at a time, from Asa to Yu, in six chapters and fifteen designed puzzles.
3. Each puzzle is a real structure problem. She nails **planks, beams, ropes and bamboo bows** between **pegs**. The bridge is a true frame: a small solver bends it, squeezes it and pulls it, and the pieces show what they feel by colour and by shape.
4. Nothing is lost. A bridge that sags is information. The traveller walks to the weak place, stops, and steps back. The weak piece glows and bows. She presses the deck with a finger to feel it, adds a piece, tries again.
5. Every bridge carries something kind across: rice, a kite, a teapot, a note. Each finished crossing lights a lantern on **her scroll map**, and the bridge is drawn on the map exactly as she built it, lacquered vermilion.
6. The virtue is **perseverance and reconciliation**. It shows in what she does: she tries again, she mends the bridge the storm hurt, she chooses what a note says, she carries a lantern across with two people who stopped speaking.
7. The look is a **Japanese woodblock print**: Prussian blue bokashi, foam-claw waves, mist bands, vermilion bridge and seals, visible wood grain, slight misregistration, carved blue-black keylines. All of it drawn in code.
8. Sound is a quiet koto-and-wood palette made with withMix. Every instruction is spoken and written.
9. Free play (the **Workshop**) is open from the first minute: a river of any width, every material, any traveller, a shelf of kept bridges.
10. Everything is saved after every action, including the half-built bridge.

Reading guide: sections 1 and 2 are the "what and why", 3 is the interaction and the solver, 4 is the puzzle list with exact data, 5 is what she builds, 6 and 7 are art and sound, 8 is the save, 9 is code and tests. The prototype solver and the verified puzzle data are in `docs/proto/` (see 3.1 and 4.1). Build from them; do not re-derive.

---

## 1. What stays, what goes, and why

I played the current build (`npm run build`, preview, screenshots of the title, the build board, a crossing and the job cards) and read `src/games/bridge-builder/`.

**What the game is today.** A beige wooden-toy card on a beige page. Title screen: a small stage in the middle of a big empty cream card, a tiny Audrey and a house, a plain "Tap to play". Build screen: a 6-by-4 grid of tiny dots, a flat blue creek, a goat on a cart, and a rack on the right with four pale pieces (beam, plank, rope, post). Five jobs ("goat", "apples", "gully", "long", "boat") on a row of faded picture cards. A soft-body spring simulation (matter.js with bending springs added after each tick) decides if a cart crosses. No story. No building that persists except six "kept" bridges.

**Audit against the bible**

| Part | Verdict | Reason |
|---|---|---|
| The look: beige paper-and-wood, peg people, rounded cream buttons, Fredoka, big empty cards | **Goes** | It is exactly what the bible says to leave. Rebuilt as the ukiyo-e world in section 6. |
| Grid of dots, fixed 6 by 4 board, slot-snapping ("nearest slot to the finger") | **Goes** | A member could only join neighbours one step apart, so a truss was a lot of tiny exact drops. New board: free pegs, any two pegs within reach. |
| Four jobs ending in a "creek bed" that does half the work (posts to the bed) | **Goes** | Posts to the bed made every job a "stand it on the floor" job. Supports now come from puzzle-specific rocks, ledges and anchors. |
| Matter.js soft-body (`physics.js`, `kit/physics.js`, `kit/wood.js`) | **Goes** | It fakes bending with springs, depends on a physics engine with tuned constants (`GRAVITY`, `NAIL`, `DAMP`), cannot say tension from compression, and gives different answers per device frame rate. Replaced by a deterministic frame solver (3.1): pure functions, about 13 KB of source. `matter-js` leaves `package.json` and the bundle. |
| "Crossed" / "back" verdict with a hint per reason (`lines.js`) | **Stays in spirit** | Nothing is lost and a sag is information: that is the right instinct. Kept, but the information is now shown on the material (colour and bend of every piece), and the lines are rewritten. |
| Undo with repeat; draft saved per job; Home saves | **Stays** | Moved into the new store. Undo is multi-step and works on removals too. |
| Drag from the pile onto a slot | **Becomes** | Drag from peg to peg, or tap peg then peg (3.3). The rack keeps "tap a material, then build". |
| Free build with a width chooser (4 to 8) and six kept bridges | **Stays and grows** | Becomes the Workshop (5.3). Old kept bridges migrate into it (8.2). |
| Voice: `createVoice`, `prepare` of hints | **Stays** | Every line in section 2 goes through it. New narrator entry. |
| Cast people drawn by `portrait()` from `kit/wood.js` (peg dolls) | **Goes** | People are redrawn in print style (6.7), taking names, hair colour and pronouns from `src/cast.js`. |
| `bindPress`, `loop/ease/tween` from `kit/motion.js`, `FINGER` and `pointFrom` from `kit/touch.js`, `guards`, `pwa`, `audio`, `sound.js`, `gesture.js` | **Stays** | Shared plumbing; not touched. |
| Layout table `IPAD_VIEWS`, `stageBox`, `cardBox` | **Goes** | Replaced by a fit rule (3.8). The viewport list moves into the test plan (9.4). |
| README, icons, manifest colours, `index.html` background, `meta.js` icon, favicon | **Goes** | All beige. Rebuilt in section 6.12. |

**Montessori and calm audit of what we keep**

- Control of error is in the material: yes (bend and colour of members, the deck dips, the traveller stops at the weak point). No buzzer, no red cross, no lives. The only red in the game is vermilion, and it is the colour of squeezing, of seals and of the finished bridge, never of "wrong".
- One difficulty isolated at a time: each puzzle has one new idea (section 4). The three early puzzles share the same peg grammar so only the idea changes.
- Concrete before abstract: she poke-tests a bridge with her own finger before any word like "compression" is spoken. Words arrive afterwards, each explained in one sentence (the **word seals**, 2.6).
- Calm: no timers, scores, stars, streaks, currencies, confetti, notifications, autoplay of the next chapter. The helper (Tama the cat) wiggles after 25 quiet seconds and never speaks.

---

## 2. Story bible

### 2.1 Frame and tone

The whole game is told by **Old Sagi**, a grey heron who stands in the shallows and makes bridges. Her voice is the narrator voice. Narration is shown as a caption on rice paper at the bottom of the picture. When Sagi speaks inside a scene her words are shown in a speech slip beside her. Both are the same voice, so nobody has to wonder who is talking. Lines are warm, plain, a little witty, one idea each, 12 words or fewer. No baby talk.

People come from `src/cast.js` only. Invented names are for places and animals only.

| Who | Role | Voice (`who`) |
|---|---|---|
| Audrey | the apprentice (the player's part); indigo work coat, red headband, golden ponytail (`CAST.audrey.hair`) | `audrey` |
| Old Sagi | grey heron, master bridge maker, the narrator | `narrator` (new entry, 7.5) |
| Tama | white cat, the helper; never speaks; mews | none |
| Mia | child of Asa | `mia` |
| Luke | child of Asa; one half of the quarrel | `luke` |
| Mommy | rice-cake maker in Asa | `mommy` |
| Olivia | child of Yu; the other half of the quarrel. The flood caught her visiting her aunt at the Orchard, and she has not been able to get home since | `olivia` |
| Bella | child of Reed Hamlet, the potter's daughter | `bella` |
| Hugh | child of Reed Hamlet | `hugh` |
| Tristan | the miller's child | `tristan` |
| Daddy | the carter with the ox cart; lives at the Mill and travels between all the places | `daddy` |

Places (invented, so allowed): **Asa** (the morning village, east bank, high up), **Reed Hamlet**, **the Mill**, **the Orchard**, **the Cliffs** (with the Vine Gorge at their end), **Moon Crossing**, **the Great River**, **Yu** (the evening village, west bank).

### 2.2 The quarrel, and how the virtue shows in play

Each autumn Luke and Olivia hung one paper lantern on the old bridge together, and the two villages ate supper under it. One year each said "I hung it first!" Neither would say sorry. The flood came and took the bridge, and nobody wanted to be the one who went first to mend it.

**Perseverance** is never a lecture. It is what the rules make her do and what the world answers:
- A bridge that bends is "telling you something" (Sagi's one refrain). Trying again is the only way forward and it is always free.
- After a third try on the same puzzle Sagi says one kind line (2.5, "stuck lines"). There is no counter.
- Chapter 3's storm hurts the bridge she built. She **mends** it (puzzle 8). Going back is the brave thing, and Daddy thanks her for it.
- Her mallet gets a seal for each bridge on the scroll; the seals are never lost.

**Reconciliation** is three safe, real choices (2.4), all mendable:
1. Whom to wave on first (courtesy; no wrong answer).
2. What Luke's note to Olivia says (carry it as it is, ask for a kind line, or say hello instead). A note carried as it is makes Olivia's lantern (the one hung at the P11 bridge) burn low until Audrey helps write a better one in chapter 5. Mending is itself the good act.
3. Whose lantern goes first at the supper (Luke's, Olivia's, or both carried together).

### 2.3 Chapters at a glance

| # | Chapter | Place | New idea | Puzzles |
|---|---|---|---|---|
| 1 | The Brook | Asa to Reed Hamlet | span and support (a plank bends; a post holds) | P1 first-plank, P2 stones-in-the-stream, P3 two-legs |
| 2 | The Mill Stream | Reed Hamlet to the Mill | compression (short posts stay strong, long ones bow) | P4 short-and-sturdy, P5 the-long-lean |
| 3 | The Gully | the Mill to the Orchard | triangles and the truss; mending | P6 the-square-that-leans, P7 a-truss-for-the-cart, P8 the-storm |
| 4 | The Cliffs | the Orchard to the high road | tension (a rope pulls, never pushes); cantilever; suspension | P9 the-hanging-road, P10 ropes-cannot-push, P11 meet-in-the-middle, P12 the-vine-road |
| 5 | Moon Crossing | the high road, at dusk | the arch, its sideways thrust, the tie | P13 the-rainbow, P14 soft-ground |
| 6 | The Great River | the river, then Yu | a pier halves the span; everything together | P15 the-lantern-supper |

Chapter 6 is one big puzzle on purpose: it is the supper, and it is the longest build in the game. The story around it (the opener, the choice, the ending) is what fills the chapter.

Each chapter ends at a quiet resting scene (2.7). The story never starts the next chapter by itself.

### 2.4 The three choices

**C1, Chapter 2 (before P4): "Whom do you wave on first?"** Two friends wait at the stream: Daddy with the ox cart, and Bella with a bamboo flute. Two large portrait buttons. Whoever she picks crosses first after the bridge passes its test; the other says "I can wait." After both are over, the first says "Thank you for waiting." The bridge test itself is always the heavy ox cart. Nothing is gained or lost either way.

**C2, Chapter 4 (before P11; the answer comes after P11): Luke's note.** Luke gives her a folded paper note for Olivia ("I hung the lantern first. Luke."). Three picture buttons of equal size:
- **Carry it as it is** (a folded note). Olivia reads it and says "Hm." Her lantern on the scroll burns low (pale, small flame). Chapter 5 offers the mending scene.
- **Ask for a kind line** (a brush and a heart). Luke adds "I miss the supper." Olivia says "He misses it too!" Her lantern burns bright.
- **Say hello instead** (a waving hand). She carries "Luke says hello." Olivia says "Hello back!" Her lantern burns bright.

**C3, Chapter 6 (after P15): "Whose lantern goes first?"** Three buttons: Luke's lantern, Olivia's lantern, both carried together. Sagi: "There is no wrong lantern." Each gives a different last picture (2.8). Chosen whichever, the supper happens.

### 2.5 Every line, in final wording

Format: `[speaker] line`. `[N]` is the narrator caption (Sagi's storyteller voice). Speaker ids are voice ids from `CAST_VOICES` or `narrator`. Lines are keyed in `story.js` by the ids shown in `code`. Lines use plain apostrophes in source; no emoji.

**UI and system lines**

| key | speaker | text |
|---|---|---|
| `title.tag` | (text only) | Two villages. One river. One lantern. |
| `title.begin` | button | Begin |
| `title.continue` | button | Continue (second line, small: where she was, e.g. "The Mill Stream, bridge 2") |
| `title.new` | button | New game |
| `title.scroll` | button | My scroll |
| `title.workshop` | button | Workshop |
| `new.ask` | narrator | Start a new story? The scroll is put away. Your workshop stays. |
| `new.yes` / `new.no` | buttons | Start again / Keep my story |
| `hint.look` | label | Hint (cat paw icon) |
| `try.label` / `undo.label` / `home.label` / `map.label` | labels | Try / Undo / Home / Scroll |
| `talk.next` | label | Next |
| `pause.line` | narrator | Let us rest. The bridges will wait. |
| `pause.stay` / `pause.on` / `pause.home` | buttons | Stay and look / Keep going / Home |
| `rest.stay` / `rest.next` / `rest.free` | buttons | Stay and look / Next chapter / Free play |
| `idle` | (picture) | Tama sits up and wiggles her tail. No words. |
| `stuck` (after the third try) | narrator | Take your time. Bridges are made slowly. |
| `stuck2` (after the sixth try) | narrator | Even Old Sagi's first bridge fell in the water. |

**Prologue** (five illustrated panels; tap Next; a small Skip seal at the corner; panels 1 to 5)

1. [N] Two villages live on either side of a river.
2. [N] Every autumn they hung one lantern on the old bridge, together.
3. [N] Then Luke and Olivia each said, "I hung it first!" [N] Then the spring flood took the bridge.
4. [N] Nobody wanted to go first and mend it.
5. [narrator] I am Old Sagi. I make bridges. You hold the mallet. [audrey] I will try. [narrator] A bridge is made one plank at a time. [N] Audrey picked up her mallet. Tama picked up the lunch.

**Chapter 1, The Brook**

- `c1.open` [N] The first crossing was a small brook below Asa.
- P1 `first-plank`: [mia] My rice is getting cold. Can you make a way? Ask: [narrator] Lay a plank from stone to stone. Look (rung 1): [narrator] Touch a peg, then drag to the next peg. Win: [N] Mia crossed. The rice is still warm. Arrive: [hugh] Thank you! Nobody has visited since the flood. Gift: [N] Hugh gave Audrey a paper lantern. Word (first lacquering): [narrator] Lacquer is a shiny paint that keeps wood safe.
- P2 `stones-in-the-stream`: [luke] My kite wants to fly with Hugh's kite. Ask: [narrator] Planks bend. Give every joint a post. Look: [narrator] Which joint is hanging in the air? Sag: [narrator] It dipped in the middle. A post can hold it. Win: [N] The posts held. Luke ran across with his kite. Arrive: [hugh] Two kites! Now we can race.
- P3 `two-legs`: [mommy] Rice cakes for the whole hamlet! Ask: [narrator] One stone can hold two joints, with two legs. Look: [narrator] Stand two beams on each stone. Sag: [narrator] Some joints hang loose. Which ones? Win: [N] One stone, two legs, two joints held. Arrive: [bella] Warm rice cakes! Come in, come in.
- `c1.rest` [narrator] One brook mended. The scroll remembers it. [narrator] That is the span: how far a bridge reaches. (word seal **span**)

**Chapter 2, The Mill Stream**

- `c2.open` [N] Below the hamlet, a mill stream runs deep and quick.
- C1 prompt: [narrator] Two friends wait to cross. [narrator] Wave one on first. Buttons: Daddy and the ox / Bella. After: [other] I can wait. ... [first] Thank you for waiting.
- P4 `short-and-sturdy`: [daddy] Steady now. The ox is heavy. Ask: [narrator] Stand each post on a rock. Look: [narrator] Which rock is nearest the road? Squeeze: [narrator] Long posts bow. Short posts stay strong. Win: [N] The ox crossed, and the posts stood straight. Word: [narrator] To buckle is to bow out under a squeeze. Arrive: [tristan] The mill can grind again!
- P5 `the-long-lean`: [tristan] My flour must reach the hamlet today. Ask: [narrator] Lean beams up from the ledges. Look: [narrator] Every joint needs something to lean on. Sag: [narrator] One joint is hanging. Reach it with a beam. Win: [N] Leaning beams held the whole road. Arrive: [bella] Fresh flour! Rice cakes tomorrow.
- `c2.rest` [narrator] Beams that hold things up are squeezed. That is compression.

**Chapter 3, The Gully**

- `c3.open` [N] Past the mill, a deep gully. No stones to stand on.
- P6 `the-square-that-leans`: [bella] The neighbours built this frame. It leans. Ask: [narrator] Make the frame stop leaning. Look: [narrator] What shape cannot lean? Sway: [narrator] A square can lean. A triangle cannot. Win: [N] The triangle held. The frame stands still. Word: [narrator] A triangle cannot change its shape. (seal **triangle**) Arrive: [olivia] A teapot! Yu will love this.
- P7 `a-truss-for-the-cart`: [daddy] Apples for both villages, if the cart can cross. Ask: [narrator] Build a road of triangles for the cart. Look: [narrator] Find the squares. Cut each with a beam. Sway: [narrator] It dips. Which square is still a square? Win: [narrator] A bridge of triangles is called a truss. (seal **truss**) Arrive: [daddy] Not a creak. Well done.
- `c3.storm.1` [N] That night, rain came down hard on the gully. `c3.storm.2` [N] In the morning, the road was hurt. `c3.storm.3` [narrator] Bridges get hurt. Good makers mend them. `c3.storm.4` [audrey] I will mend it.
- P8 `the-storm`: [daddy] The apples will spoil. Can you help? Ask: [narrator] Mend your bridge. {n} pieces are missing. Look: [narrator] Find the gaps in the road. Sway: [narrator] A truss needs every triangle. Win: [N] The road is open again. Arrive: [daddy] You came back. Thank you.
- `c3.rest` [narrator] You came back. That is what bridge makers do.

**Chapter 4, The Cliffs**

- `c4.open` [N] Beyond the orchard the cliffs begin, and the maple leaves turn red.
- P9 `the-hanging-road`: [mommy] I must get this cart over the cliffs. Ask: [narrator] Hang the road from the cliff with ropes. First rope placed: [narrator] A rope can pull, but it can never push. Look: [narrator] Each joint needs one rope. Squeeze/pull: [narrator] Ropes from far away pull sideways. Try the closer cliff. Win: [N] The ropes pulled, and the road hung steady. Word: [narrator] Tension means being pulled. (seal **tension**) Arrive: [olivia] Ropes! How clever.
- P10 `ropes-cannot-push`: [tristan] My cart wobbles on this frame. Ask: [narrator] Add ropes to the squares. Ropes only pull. Look: [narrator] Where would a rope pull the frame straight? Slack: [narrator] That rope hangs loose. Ropes only pull. Sway: [narrator] The load pushes both ways. Cross two ropes. Win: [N] Crossed ropes hold in both directions. Arrive: [tristan] Steady as a rock!
- C2 prompt: [luke] Take this to Olivia. It says I hung the lantern first. Buttons as in 2.4. The answer comes when the note arrives (after P11, below).
- P11 `meet-in-the-middle`: [daddy] Bamboo for the lantern frames. Ask: [narrator] Reach out from both cliffs, and meet in the middle. Look: [narrator] The middle joint needs a rope from above. Squeeze: [narrator] Long beams bow. Use short beams at the ends. Win: [N] Both cliffs reached. The middle held. Word: [narrator] A cantilever is a beam held at one end. (seal **cantilever**) Arrive (the note reaches Olivia, who is at the Orchard side, and the lantern hung at this bridge is hers): Carry: [olivia] Hm. (the lantern is lit low) Kind line: [luke] I miss the supper. [olivia] He misses it too! (bright) Hello: [olivia] Hello back! (bright)
- `c4.vine` [N] At the end of the cliffs, vines hung over a gorge.
- P12 `the-vine-road`: [mia] I will cross slowly. Vine bridges sway. Ask: [narrator] Hang a road from the vine with hangers. Look: [narrator] The vine goes tower to tower. Hangers go down. Sag (a joint with no hanger): [narrator] A joint has no hanger. Add one. Win: [N] It sways, but it holds. Cross slowly. Word: [narrator] A suspension bridge hangs from a cable. (seal **suspension**) Arrive: [bella] A hanging road!
- `c4.rest` [narrator] Beams push and ropes pull. A bridge can use both.

**Chapter 5, Moon Crossing**

- `c5.open` [N] At dusk the road came to a gorge. The moon rose over it.
- P13 `the-rainbow`: [mia] The moon is rising. It is so pretty. Ask: [narrator] Bend a bow from rock to rock, then stand posts on it. First rib: [narrator] This bamboo bow bends and springs back. Look: [narrator] Start at the foot of the cliff. Sag: [narrator] The posts must stand on the bow. Win: [N] The bow held the road like a rainbow. Word: [narrator] An arch is a curve that holds by pushing. (seal **arch**)
- P14 `soft-ground`: [hugh] The bank here is soft mud. Ask: [narrator] Build the bow. The mud is soft. Look: [narrator] Look at the feet of the bow. Slide (feet moved apart): [narrator] The feet slid apart. What could hold them together? Rung 2 text: [narrator] A rope can tie the two feet together. Win: [N] The rope held the feet. The bow stood. Word: [narrator] Thrust is the sideways push of an arch. (seal **thrust**) Arrive: [olivia] Moon dumplings!
- **The note scene** (only if she carried the note as it is): [N] Olivia's lantern was burning low. [narrator] A note can be mended. Three word cards on a slip of paper (she taps one or more): "Sorry." / "I miss the supper." / "Shall we hang it together?" Whatever she picks is written on a fresh note. [N] Audrey carried the new note over the bow. [olivia] Tell Luke I miss it too. [N] Olivia's lantern burned bright. If she chose another path at C2: [N] Olivia sent a lantern back across the bow. [N] It burned bright.
- `c5.rest` [narrator] You mended more than a bridge.

**Chapter 6, The Great River**

- `c6.open` [N] At last, the great river. Yu shines on the far bank.
- `c6.supper.1` [N] Now the great river, and the lantern supper. `c6.supper.2` [narrator] The old pier rock is still standing.
- P15 `the-lantern-supper`: Intro: [olivia] Home! I can see Yu. [luke] Everyone is coming. Ask: [narrator] Build one last bridge. Everyone crosses together. Look: [narrator] The pier rock can hold the middle. Sway: [narrator] The whole frame leans. Where is a square? Squeeze: [narrator] Long beams bow. Keep the beam from the rock short. Sag: [narrator] One half is still a square. Make triangles. Win: [N] All the lanterns crossed together. Word: [narrator] A pier is a rock or post that holds a bridge up. (seal **pier**)
- C3 prompt: [narrator] Whose lantern goes first? [narrator] There is no wrong lantern. Results: Luke's: [luke] Olivia, come and hang it with me. [olivia] Together, then. Olivia's: [olivia] Luke, hold the ladder? [luke] Gladly. Both: [N] They carried it side by side. 
- `c6.end.1` [N] The two villages ate under the lanterns, on the new bridge. `c6.end.2` [N] Nobody remembered who hung the lantern first. `c6.end.3` [N] Everybody remembered the supper.

### 2.5b Who crosses, with what, and who receives it

| Puzzle | Who crosses | Vehicle (train) | Carries | From to | Receives |
|---|---|---|---|---|---|
| P1 | Mia of Asa | on foot (`light`) | a bowl of warm rice | Asa to Reed Hamlet | Hugh |
| P2 | Luke of Asa | on foot (`light`) | a kite | Asa to Reed Hamlet | Hugh |
| P3 | Mommy of Asa | on foot with a basket (`basket`) | rice cakes | Asa to Reed Hamlet | Bella |
| P4 | Daddy and the ox (or Bella, first, by choice) | ox cart (`ox`) | sacks of rice | Reed Hamlet to the Mill | Tristan |
| P5 | Tristan of the Mill | a flour cart (`ox`) | flour | the Mill to Reed Hamlet | Bella |
| P6 | Bella of Reed Hamlet | on foot (`light`) | a clay teapot | Reed Hamlet to the Orchard | Olivia |
| P7 | Daddy | cart (`cart`) | apples | the Orchard onward | Daddy himself, at the far end |
| P8 | Daddy | cart (`cart`) | the same apples | the Orchard onward | Daddy |
| P9 | Mommy | cart (`cart`) | paper lanterns | the high road | Olivia |
| P10 | Tristan | cart (`cart`) | a wheel of cheese | the high road | Tristan's aunt (unseen) |
| P11 | Daddy | wagon (`wagon`) | bamboo for lantern frames; Luke's note | the high road to the Orchard side | Olivia (the note) |
| P12 | Mia | on foot (`light`) | a cup of tea | the Vine Gorge | Bella |
| P13 | Mia and Bella | a handcart (`cart`) | moon dumplings | Moon Crossing | the lantern keepers |
| P14 | Hugh | a handcart (`cart`) | moon dumplings (a second basket) | Moon Crossing | Olivia |
| P15 | everyone | five lantern bearers (`lanterns`) | the lanterns of both villages | Asa to Yu | all |

Where people are met: Asa (Mia, Luke, Mommy), Reed Hamlet (Hugh, Bella), the Mill (Tristan, Daddy), the Orchard (Olivia, visiting her aunt), then everyone travels with the road. Each solved puzzle hangs one lantern; the one hung at the P11 bridge is Olivia's, and its brightness follows the note choice. The note reaches Olivia right after P11.

### 2.6 Word seals ("Words I know")

Every hard word is introduced the first time she can already feel it, then explained once, in one sentence, and kept as a small vermilion seal in the margin of her scroll (tap it: it says its sentence again). The twelve words and their sentences (all true, all checked):

| Seal | Sentence | Where |
|---|---|---|
| span | A span is how far a bridge reaches. | end of C1 |
| compression | Compression is a piece being squeezed. | end of C2 |
| triangle | A triangle cannot change its shape. | P6 |
| truss | A truss is a bridge made of triangles. | P7 |
| tension | Tension is a piece being pulled. | P9 |
| cantilever | A cantilever is a beam held at one end. | P11 |
| arch | An arch is a curve that holds by pushing. | P13 |
| thrust | Thrust is the sideways push of an arch. | P14 |
| suspension | A suspension bridge hangs from a cable. | P12 |
| pier | A pier is a rock or post that holds a bridge up. | P15 |
| lacquer | Lacquer is a shiny paint that keeps wood safe. | first lacquering, P1 |
| buckle | To buckle is to bow out under a squeeze. | P4 |

### 2.7 Resting scenes and pacing

At the end of each chapter the picture shows the **scroll map** zoomed on that chapter, evening light, her bridge drawn on it, the new lantern lit, the people who crossed standing around it. Three equal large buttons: Stay and look (pans and zooms the scroll freely), Next chapter, Free play. Nothing moves except slow ambient things. No fanfare.

After about three chapters in one sitting the story offers **one** soft pause (`pause.*`): Old Sagi pours tea. Three equal buttons. Offered once per page load, only at a chapter end, never mid-puzzle.

### 2.8 The ending

After the supper bridge passes, the whole procession crosses in the evening (the five lantern bearers, Luke and Olivia, everyone she met). The C3 picture follows. Then the last resting scene: the finished scroll, every lantern lit, the great river bridge at the centre, a vermilion seal stamped "done". Buttons: Stay and look / Free play / Home. A small "Begin the story again" appears inside the grown-ups' note (not here). After the ending the Workshop and every old puzzle stay open forever (she can rebuild any bridge on the scroll).

---

## 3. Core interaction, the solver, feedback, control of error, hints

### 3.1 The bridge is a real frame (solver spec)

`docs/proto/truss.mjs` is the reference implementation (13 KB, pure functions, no DOM, no dependencies). Promote it unchanged to `src/games/bridge-builder/truss.js` and test it (9.3). Do not replace it with a physics engine and do not retune its constants without re-running `docs/proto/verify.mjs`: every puzzle in section 4 is tuned to these numbers.

**Model.** A plane frame in a vertical plane. 1 length unit = 1 **ken** (the peg spacing). x to the right, y up. Every piece is a beam-column element with axial stiffness EA and bending stiffness EI. Pegs are joints with three degrees of freedom (x, y, turn). Rock pegs (`pin`) fix x and y (the turn stays free). Soft-ground pegs (`roll`) fix only y: they hold things up but slide sideways. A tiny stiffness (1e-6) on every degree of freedom keeps a loose bit from making the matrix singular. A frame that is a mechanism then simply shows a huge displacement, which reads as "it folds", the same as the real thing.

- **Planks** and **ribs** are continuous: each is split into two elements with a middle joint (so a wheel can stand mid-plank), and joints between planks and ribs are rigid (they carry bending).
- **Beams** and **ropes** are **lashed**: EI = 0, a hinge at both ends. That is why a square of beams folds flat and a triangle does not: it is the true teaching of the game, and the reason beams are cheap to reason about. (The earlier prototype with rigid beam joints let a ladder of squares stand; it taught the wrong thing.)
- **Ropes** are tension-only. After each solve every rope with a negative axial force is switched to nearly zero stiffness (1e-4) and the frame is solved again, up to 12 passes. A rope that ends up switched off is **slack** and is drawn limp.

**The train.** Each puzzle names a train (the table below): a list of loads, each with a weight and a distance behind the front. It walks the road (the shortest chain of planks from `start` to `end`, found by breadth-first search) in steps of `STEP` = 0.25 ken, front load from the start to the end, and on past the end until the last load has left. At each step every load that is on the road is shared between the two joints of the plank it stands on, by distance. One solve per step.

**The verdict.** For every piece and every step, its **use** is a number where 1 means "working as hard as it safely can":
- rope: `max(0, N) / T`
- beam: pulled `N / T`; squeezed `-N / min(C, π²·EIb / L²)` (the Euler limit: **long beams buckle first**, a 3-ken post carries about a ninth of what a 1-ken post does, capped at C)
- plank and rib: `(N≥0 ? N/T : -N/min(C, rib ? π²·EIb/L² : C)) + Mmax / M` (the larger of the two end moments)

`worstUse` is the largest use of any piece at any step. **Sag** is the largest downward move of any road joint at any step. The bridge **passes** iff `worstUse ≤ 1` and `sag ≤ sagLimit`. Reasons when it does not, in priority order: `gap` (no road), `steep` (a plank steeper than the grade), `strain` (worstUse above 1), `sag`. The feedback layer refines these (3.4).

**Constants (dumped from `truss.mjs` when this file was written; `truss.mjs` is the authority, so if a constant changes, re-run `docs/proto/verify.mjs` and update this block and section 4):**

```js
export const MATERIAL = {
  beam: {
    EA: 400,
    EI: 0,
    EIb: 1,
    T: 8,
    C: 8
  },
  plank: {
    EA: 160,
    EI: 0.5,
    T: 4,
    C: 4,
    M: 0.45
  },
  rope: {
    EA: 120,
    EI: 0,
    T: 6,
    C: 0
  },
  rib: {
    EA: 400,
    EI: 8,
    EIb: 8,
    T: 8,
    C: 8,
    M: 1
  }
};
export const REACH = {beam:3.3,plank:2.3,rope:7.5,rib:2.6}; // per puzzle override: puzzle.reach
export const SAG_LIMIT = 0.12; // per puzzle override: puzzle.sagLimit
export const STEP = 0.25; // ken between load stations when the train walks
export const GRADE = 0.5; // steepest plank slope, per puzzle override: puzzle.grade
```

Trains (weights in bundles; `dx` is how far behind the front the load stands):

| train | loads | total |
|---|---|---|
| light | 1 at 0 | 1 |
| basket | 1.2 at 0 | 1.2 |
| cart | 1 at 0, 1 at 1.2 | 2 |
| ox | 1.5 at 0, 1.5 at 1.5 | 3 |
| wagon | 1.4 at 0, 1.4 at 1.5 | 2.8 |
| lanterns | 0.9 at 0, 0.9 at 0.9, 0.9 at 1.8, 0.9 at 2.7, 0.9 at 3.6 | 4.5 |

`T` and `C` are the tension and compression limits, `M` is the bending limit, `EIb` the stiffness used only for the buckling limit (beams are lashed, so the solver sees EI = 0).

**Calm numbers.** Every stored solution in section 4 is verified to pass with at most 90% of the sag limit and at most 90% of any piece's limit. Every trap is verified to fail with at least 125% of the limit (or no road). `verify.mjs` asserts these bands. A child cannot see 0.93 against 1.07, so we do not keep puzzles that depend on it.

**Visual exaggeration.** Displayed displacement = actual × k, with k = `max(1, 0.3 / sagLimit)`, then softly clamped to 1.4 ken with `1.4·tanh(d/1.4)`. A bridge at its limit therefore dips about 0.3 ken on screen (a quarter of a plank's length: clearly visible, never alarming), and a mechanism folds a lot.

### 3.2 Pieces

| Piece | Picture | Reach | Where it can go | Feels |
|---|---|---|---|---|
| Plank (cedar board) | pale cedar board with grain and two nail heads | 2.3 ken | only between two **road pegs**, slope at most 0.5 | bends; carries a little |
| Beam (lashed cedar) | round-ended cedar pole with rope lashings at both ends | 3.3 ken | any two pegs | pushes and pulls; **bows** when squeezed if long |
| Rope (twisted straw) | two-tone straw rope with a tight twist | 7.5 ken (a puzzle may shorten it) | any two pegs | **pulls only**; goes limp when it cannot |
| Bow (rib, laminated bamboo) | green-gold bamboo, curved a little | 2.6 ken | any two pegs | stiff, springs back; makes arches |

The rack in a puzzle shows only the kinds with a non-zero pile. The bow appears in chapter 5 for the first time and carries a spoken one-line introduction (2.5).

Only one piece may join the same two pegs. A piece may not pass through a third peg (within 0.12 ken of the line): it must go to that peg instead. Pieces may cross each other in the air (cross-bracing is real); the crossing is drawn with the lower piece broken by a small gap on each side of the upper one so nobody thinks they are joined.

### 3.3 Hands-on: placing, lifting, tap-tap

All input is pointer events. Targets are at least 64 px (main actions 84). The hit radius of a peg is 0.45 ken but never less than 32 px, and the **nearest** peg inside the radius wins.

1. **Pick a material.** Tap a block in the rack, or just start dragging from a peg. The selected material is raised and lit; it stays selected. The first puzzle selects planks automatically. The rack block shows a stack of its remaining pieces (up to six drawn, then a count).
2. **Drag from peg to peg.** Press a peg (it swells, a ring of light grows round it). A live piece of the selected material stretches from that peg to the finger. As the finger comes within the peg radius of a legal second peg, the piece **snaps** to it (it leaps the last few pixels with a soft ease) and that peg swells too. Releasing there nails it: two short mallet taps (sound 7.2), a tiny dust puff, the piece settles with a 120 ms ease.
3. **Tap, tap.** Tap peg A: it stays pulsing (a quiet breathing ring, for up to 8 s or until the next action). Tap peg B: the piece appears between them exactly as if dragged. Tap A again, or tap a blank place, to cancel. This is the accessible path (no drag needed) and the one the grown-up beside her will use.
4. **Dragging through a peg lays the chain.** If the straight line from peg A to peg B passes within 0.12 ken of other pegs, the game lays one piece between each pair of neighbouring pegs along the line (in P1, dragging from `L` to `R` over the stone `S` lays two planks; in P14 dragging from `F1` to `F2` over `T` lays two ropes). Every link must be legal and the pile must hold all of them, otherwise nothing is laid and the refusal below applies. One undo step covers the whole chain. The reference helper is `chain(puzzle, kind, a, b)` in `rules.js`.
5. **Illegal drops refuse politely.** The live piece grows pale and slides back to peg A with a soft wooden "tock" and no red. Sagi speaks one short line, only the first time per reason per puzzle: reach ("That reaches too far."), pegs ("Planks go on the road pegs."), grade ("That plank is too steep to walk."), pair ("A piece is already there."), pile ("No more of those. Lift one first."). Each line is also written in the speech slip.
6. **Lift.** Tap a piece: it rises 6 px, and a lift seal (84 px, a hand lifting) appears above its middle. Tap the seal and the piece goes back to the rack. Or drag a piece off the board to the rack. Pieces that came with the puzzle (`fixed`) wobble once and show a small lacquer lock; they cannot be lifted.
7. **Undo.** Large seal in the top bar, repeats while held. Multi-step, covers placements and lifts, survives nothing across a reload (the structure itself is saved, the undo stack is not).
8. **Poke** (3.5) is a separate gesture on the road.
9. **Pan** only exists in pan mode (3.8): drag on empty sky or water.

Priority when a finger lands: peg, then lift seal, then piece, then road (poke), then background (pan).

### 3.4 Feedback: the material tells her

The solver result is shown on the pieces themselves, always, in three ways at once (colour is never the only cue).

| Signal | Squeezed | Pulled | Calm |
|---|---|---|---|
| Colour (wood to tint, by use 0.15 to 1.0) | cedar to soft pink `#F2A28F` to vermilion `#D9432A` | cedar to pale celadon-blue `#7FA7C4` to Prussian `#1B4F8C` | cedar `#E0BE86` |
| Shape | the piece **bows** sideways by `0.18 · L · min(1.4, use)` (always to the left of a to b, a before b by x then y) | stays straight and taut; a rope shows tight twist | straight |
| Marks | small inward chevrons at each end (appear above use 0.25) | small outward chevrons (same) | none |

A rope that is switched off is drawn **limp** (a hanging curve, no tint). A plank or rib in bending shows two edge strips (top squeezed in vermilion, bottom pulled in blue) whose widths follow its bending use. Over 1.0 the colour is fully saturated, the piece trembles by 1 px at 8 Hz, a faint breath of dust leaves it, and it creaks once (sound 7.2). Over 1.0 is also what the traveller stops for.

**The crossing (Try).** The Try seal (84 px, a lantern with the traveller's little face) starts the train.
1. Input locks for the crossing only (the Home, Scroll and Undo seals stay live; Undo cancels the crossing).
2. The traveller (and the train, drawn from the puzzle's train table) walks the road at 1.1 ken per second (at least 3 s in all), the pose and colours interpolated between the precomputed stations (the stations store displacement and each piece's use, `cross(..., { keep: true })`).
3. **Pass:** at the far end the traveller waves, a vermilion brush sweeps along every piece in time with the walk and leaves it lacquered, a stamp seal presses onto the scroll corner (scale 1.15 to 1 with a hair of rotation and ink bleed), a lantern lights on the map, the win line is spoken, and a large **Next** seal appears (equal to **Scroll**). She decides when to go on.
4. **Not yet:** the traveller stops 0.3 ken short of the first station where a piece went over 1.0 or the sag went over the limit. The weak piece pulses slowly three times. The reason line is spoken once (3.4.1). Then the traveller turns, **walks back** with a small shrug, and the bridge relaxes to rest. Nothing is removed and nothing resets. Tama looks at the weak place.
5. Reduced motion: no walk; the train jumps to its stopping point for 1.4 s with all colours and bows, then relaxes. The same lines are spoken.

**3.4.1 Reason lines** (spoken once per reason per puzzle, written in the speech slip, `reason.*` in `story.js`; the puzzle-specific lines in 2.5 take priority when a puzzle has one for that reason). Reason is chosen from the worst piece at the stopping station:

| Condition (first that applies) | Reason id | Default line |
|---|---|---|
| no road | `gap` | The road does not reach the other side yet. |
| a plank over the grade | `steep` | That plank is too steep to walk. |
| a `roll` peg moved sideways by more than 0.5 ken | `slide` | The feet slid apart. What could hold them together? |
| any joint moved more than 0.8 ken | `sway` | The whole frame is leaning. Where is a square? |
| worst piece is squeezed (beam or rib) | `squeeze` | Long and thin bows. Short and sturdy holds. |
| worst piece is pulled (rope or beam) | `pull` | This one is pulled hard. Share the pull with another. |
| a switched-off rope near the worst piece | `slack` | That rope hangs loose. Ropes only pull. |
| otherwise (sag over the limit) | `sag` | It dips here. What could hold it up? |

### 3.5 The poke (hands-on feeling of the bridge)

Pressing and holding on the road (not on a peg) puts the train's **front load** at that spot, solved live at up to 30 Hz (pointer moves are throttled; the factorised matrix is cached for the current piece set and rebuilt only when a piece is added or lifted). The bridge bends, colours and bows under her finger exactly as in a crossing, and relaxes in 300 ms when she lifts. A small seal beside the finger shows the traveller's face so she knows what is pressing. No verdict, no line. It works at any time, also on a bridge that already passed, and on the scroll map in visit mode. This is the main way she learns before words come.

### 3.6 Hint ladder (look here, then a step, then show me)

A cat-paw **Hint** seal (84 px, labelled) sits in the top bar. It never costs anything and never changes the score (there is none). The rung number belongs to the *current structure*: it resets to 0 whenever she places or lifts a piece.

1. **Look here.** Sagi speaks the puzzle's `look` line (2.5) and the pegs where the next stored-solution piece would attach glow softly for 4 seconds.
2. **A partial step.** A pale ghost of the next piece appears (a drawn-in-ink outline) between its two pegs and stays until she acts. Sagi says the puzzle's rung-2 line when it has one, otherwise "Like this."
3. **Show me.** The piece is nailed for her (sound and puff as usual) as if by Sagi's beak. It goes onto the undo stack, so she can undo it.

"Next piece" is chosen from the stored solution that **shares the most pieces with her board** (ties go to the lowest number), so a hint never fights a second valid approach she has begun: the first of that solution's pieces that is not already on the board, in the order given in section 4 (road first, then the rest as listed). If she built another valid-looking structure that contains pieces the stored solution lacks, nothing she placed is touched; if the pile of the needed kind is empty, Sagi says "Lift one first" and the piece she should lift (one that is not in the stored solution, preferring the least stressed) lifts a little. After a successful pass the Hint seal is hidden.

### 3.7 The helper, quiet time, stuck lines

- After **25 s** with no input on a puzzle Tama sits up, ears forward, tail wiggles for 2 s, and she looks at the weak or missing place if there is one. No speech. At most twice per puzzle (the second only after a further 60 s of quiet). Timers pause when the page is hidden.
- After her **third** Try on the same puzzle that did not pass, Sagi says `stuck` once; after the **sixth**, `stuck2` once. Never again, no counter anywhere.
- No timers under pressure exist anywhere.

### 3.8 Layout and fit

One scene fills the whole viewport (full bleed). The **board** is a rectangle inside it; the print is drawn all the way under and around it. Safe-area insets are always applied.

- Top bar (72 px plus the top inset): Home (64, left corner, always, never moves), then the puzzle's name in Shippori Mincho, then Hint, Undo, Scroll seals on the right.
- Rack (the "tray"): bottom, 128 px plus bottom inset in landscape; 190 px in portrait (two rows: materials above, Try below); it holds the blocks and the Try seal (84 px).
- **Fit rule.** Let `spanX` and `spanY` be the extents of the puzzle's pegs. `scale = min(boardWidth / (spanX + 1.2), boardHeight / (spanY + 1.0))` px per ken. The pegs are centred in the board. The terrain, water, sky and mist run beyond the board to the screen edges.
- **Minimum 64 px per ken.** If the rule gives less, the board enters **pan mode**: scale is held at 64 px per ken, the board is wider than the screen, and dragging on empty sky or water pans (with edge-pan while a piece is dragged near the edge, and a small map glyph of the whole span that she can tap to centre). No page scrolling ever occurs: the pan is inside the scene.

Results of the fit rule for the largest puzzle (spanX 8, spanY 5.7):

| viewport | board area | px per ken (8-ken puzzle) | note |
|---|---|---|---|
| 1024x768 (landscape) | 1000x568 | 84 | fits whole |
| 768x1024 (portrait) | 744x762 | 80 | fits whole |
| 1366x1024 (large landscape) | 1342x824 | 122 | fits whole |
| 744x1133 (small portrait) | 720x871 | 78 | fits whole |
| 390x844 (phone portrait) | 366x590 | 39 | below 64: pan mode, 64 px per ken |

The 8-ken puzzles never need pan mode on an iPad.

### 3.9 Accessibility

- Every control has an accessible name (icon + word). Pegs are `button`s with names like "Peg D2, on the road, free" so a switch user can tab through and use tap-tap (Enter on peg A, Enter on peg B).
- A single `aria-live="polite"` region carries every spoken line and verdict ("Stopped: this beam is squeezed too hard").
- Colour never carries meaning alone (bow, chevrons, limp ropes, glyphs).
- Voice can be switched off (a speaker seal in the grown-ups' note and on the title); the game is fully playable silent because every line is also shown.
- `prefers-reduced-motion`: no walk, no waves, no parallax, no petals; the loops stop and the scene keeps its still print.
- Loops pause when `document.hidden`.

---

## 4. The puzzles

### 4.1 Data and how it was checked

All data below is generated from `docs/proto/puzzles.mjs` (the source of truth). Promote that file to `src/games/bridge-builder/puzzles.js` unchanged and add the story keys of section 2 to each entry (`who`, `carries`, `lines`). `docs/proto/verify.mjs` runs every stored solution and trap through the reference solver; run it in CI as a test (9.3).

What the verifier asserts for **every** puzzle: each stored solution passes (sag at most 90% of the limit, every piece at most 90%), is inside the pile, every piece is legal (reach, road pegs, grade, no peg in the line, one piece per pair); each trap is inside the pile and fails by at least 125% (or has no road); for difficulty 7 and up, **no choice of exactly one piece from every free road peg to a rock or anchor passes within the pile** (the pattern of the first puzzles must not solve the late ones: this is asserted, and for P12 to P15 it holds because the free road pegs have no rock in reach, or the pile is too small); the storm repairs (4.3) pass on all three P7 solutions and the damaged bridge has no road.

Alternative solutions (counts below are exactly what was printed by `verify.mjs --count` and the search scripts; "of N" is the number of combinations tested):

| Puzzle | Alternatives found |
|---|---|
| P1 | 1 (two planks; a drag from `L` to `R` lays both, 3.3) |
| P2 | 4 of the 11 combinations of up to 2 supporting beams over the 4 candidates: each joint held from either stone |
| P3 | 4 of 70 sets of 4 beams over 8 candidates |
| P4 | 9 of 28 pairs of beams over 8 candidates (the tall stream-bed posts are among those that fail) |
| P5 | 12 of 210 sets of 4 beams over 10 candidates |
| P7 | with 19 candidate beams (none between two road pegs): 3 of the 7-beam sets and 69 of the 8-beam sets pass at evaluation step 0.5 (the three stored ones were re-checked at step 0.25) |
| P8 | determined by P7 (4.3) |
| P9 | 8 of 252 sets of 5 ropes over 10 candidates |
| P10 | 18 legal rope candidates: 4 of 816 sets of 3 ropes, 96 of 3060 sets of 4 and 695 of 8568 sets of 5 pass at evaluation step 0.5. The 3-rope answers all use long crossing ropes from the two middle road pegs (re-checked at step 0.25: sag 0.098 to 0.116 of 0.12, so not stored) |
| P11 | 4 of 480 (3 of 4 ledge struts, 3 of 10 anchor ropes) |
| P12 | 1 stored (cable and hangers are forced by the reach limit) |
| P13 | 3 of 220 sets of 3 posts (12 candidates) pass |
| P14 | 1 of 455 sets of 3 posts (15 candidates): the posts are forced, and the tie must run through the peg T, so it is two ropes |
| P15 | three stored (A-frame halves, lighter halves, one of each), 15 to 17 beams; a pier with nothing else, and two half trusses with no pier, both fail |

Not every puzzle has many solutions: P1 is a first touch, P12 is a build whose form is the lesson, P14 is a discovery with one right shape on purpose.

### 4.2 Conventions

- Peg flags: `P` rock, `R` soft ground, `d` a plank may end here, none = a free peg in the air. Coordinates are in ken, y up, deck at y = 0.
- `road A-B-C` = planks A-B, B-C. `b`, `p`, `r`, `rib` = beam, plank, rope, bow. The order of the stored solution is the hint order: road first, then the rest as listed.
- `Land ends at x = ...`: terrain draws left land for x at or below the left number and right land at or above the right number, with a vertical cliff face dropping to `floor`. Rock pegs not on a bank are drawn as stones, ledges or the old pier according to the story; their art is chosen by id (6.5).
- Piles list only kinds with more than zero.
- Trains are in 3.1. Who crosses and what they carry is in section 2.5.

### 4.3 The storm (puzzle 8, built from her own bridge)

At the start of the storm scene, the game takes the bridge she built in P7 (her saved `bridges['a-truss-for-the-cart']`; if none exists, because the save was sanitised, use stored solution 1 of P7, which is `D1-T1 D2-T1 D2-T3 D3-T3 L-T1 R-T3 T1-T2 T2-T3` plus its road), removes four pieces by one rule, and **snapshots the result into the save** (`storm`, 8.1). The snapshot is what the puzzle uses from then on, so improving P7 later never changes it. The rule:

1. Let `cx` be the middle of the road pegs' x range and `cy = 0`. For every piece take the distance from its midpoint to `(cx, cy)`.
2. Remove the two **planks** with the smallest distance, and the two **other** pieces with the smallest distance (ties by their order in the list).

The rest become `fixed`. The pile is exactly the removed pieces. The stored solution is the removed pieces. The reference implementation is `storm()` in `docs/proto/verify-lib.mjs`. Because the removed pieces were part of a bridge that passed, **restoring them always passes**, whatever she built (verified on all three stored P7 solutions). Other repairs usually pass too (the pile limits the kind, not the place).

### 4.4 The list

Each puzzle names its **one new idea**. Difficulty is 1 to 10.

| # | id | New idea | d |
|---|---|---|---|
| P1 | first-plank | the gesture: peg to peg, a plank is a road | 1 |
| P2 | stones-in-the-stream | a plank bends; a post under a joint holds it (two ways in) | 2 |
| P3 | two-legs | one stone can hold two joints with two legs (a triangle's first sign) | 3 |
| P4 | short-and-sturdy | long posts buckle; pick the near rock | 3 |
| P5 | the-long-lean | struts that lean from ledges | 4 |
| P6 | the-square-that-leans | a square folds; a diagonal makes triangles | 4 |
| P7 | a-truss-for-the-cart | a whole truss; many right answers (A-frames, fans, Warren) | 5 |
| P8 | the-storm | mending: the repair is your own earlier bridge | 5 |
| P9 | the-hanging-road | ropes hold the road from above; nearer cliffs pull straighter | 5 |
| P10 | ropes-cannot-push | a rope only pulls: cross them | 6 |
| P11 | meet-in-the-middle | a cantilever: two arms reach and the middle hangs between | 6 |
| P12 | the-vine-road | suspension: a cable and hangers; the dip is information | 7 |
| P13 | the-rainbow | the arch: a bow and posts, pushing against the rock | 7 |
| P14 | soft-ground | an arch pushes sideways; on soft ground a rope ties its feet | 8 |
| P15 | the-lantern-supper | a pier halves the span; two half trusses; five lanterns at once | 10 |

Notes the engineer needs:
- **P3** the hint order is the stored solution's first. Of the four solutions, the cross-legged one (s1 to A and C, s2 to B and D) is the one a bright child will discover.
- **P4** the trap (posts from the stream bed, 3 ken long) buckles: this is the whole puzzle. Rock `m` is the one short answer (the V of two short posts); the two tall rocks are the tempting straight-down move. The bow of a squeezed post is visible and slow: that moment is the lesson.
- **P6** the neighbours' frame (three fixed pieces) is drawn already lashed with old rope and a hand-lettered "mend me" tag.
- **P7** the traps: a ladder of squares. Display the three families with names in the scroll later ("A-frame", "fans", "Warren") as hung labels, not in the game flow.
- **P9** the trap (all five ropes from the left cliff) fails; the closer-cliff pattern passes.
- **P10** the frame is fixed (nine beams, drawn as a bamboo scaffold). Pile 5 ropes. The same-lean trap (three ropes all leaning toward the right) fails by strain because the cart pushes the other way. Many answers pass (4.1); the story line "cross two ropes" is the idea, not the only way.
- **P11** the stored solutions differ in which side gets the long ledge strut; the middle peg is always roped from above.
- **P12** `reach.rope = 3.4` makes a straight fan of ropes from the tower tops impossible (P9 already taught that), so the cable and its hangers are the only form. The limit is 0.5 and the light walker is the train: the displayed dip is large on purpose (vine bridges sway) and Sagi says so. This is a concept puzzle with a large build (11 ropes and 8 planks), not a deep one. Its place is chapter 4 because it is a tension structure.
- **P13, P14** the bow is the new piece. P14's feet are soft (`R`), the banks are rock. The slide is shown: the feet visibly creep outward during a failed crossing, then relax.
- **P15** the pile is 8 planks and 18 beams, no ropes and no anchors: there is no rock near most of the road, so nothing can be hung or leaned on; the only help is the old pier `m` in the middle of the river (1.2 ken below the road). The idea she must find: the pier makes two spans of four, and each half is the truss of P7 with its far end on the pier. The A-frame halves (8 beams each) and the lighter halves (7 each) both work, and one pier beam holds the middle (a second, as a V, also works with A-frames). Every route needs free pegs above the road (the `T` pegs), which is why this is not the pattern of the early puzzles. The build is long (25 pieces); the hints offer the next piece of a half-truss at a time.

### 4.5 The data

#### P1 `first-plank` (chapter 1, difficulty 1)

- Train: `light`. Start `L`, end `R`. Land ends at x=0 (left) and x=2 (right); water at y=-0.9; lowest drawn y=-2.
- Pegs: L(0,0,P,d) S(1,0,P,d) R(2,0,P,d)
- Pile: 2 planks.
- Stored solution 1: road L-S-R. (sag 0.03 of 0.12, hardest piece 45% of its limit)

#### P2 `stones-in-the-stream` (chapter 1, difficulty 2)

- Train: `light`. Start `L`, end `R`. Land ends at x=0 (left) and x=3 (right); water at y=-0.8; lowest drawn y=-2.
- Pegs: L(0,0,P,d) A(1,0,d) B(2,0,d) R(3,0,P,d) sA(1,-1,P) sB(2,-1,P)
- Pile: 3 planks, 2 beams.
- Stored solution 1: road L-A-B-R; beam A-sA B-sB. (sag 0.03 of 0.12, hardest piece 45% of its limit)
- Stored solution 2: road L-A-B-R; beam A-sB B-sA. (sag 0.04 of 0.12, hardest piece 59% of its limit)
- Trap "one post only": road L-A-B-R; beam A-sA -> sag (sag 0.21, hardest 84%).

#### P3 `two-legs` (chapter 1, difficulty 3)

- Train: `basket`. Start `L`, end `R`. Land ends at x=0 (left) and x=5 (right); water at y=-0.9; lowest drawn y=-2.4.
- Pegs: L(0,0,P,d) A(1,0,d) B(2,0,d) C(3,0,d) D(4,0,d) R(5,0,P,d) s1(1.5,-1.2,P) s2(3.5,-1.2,P)
- Pile: 5 planks, 4 beams.
- Stored solution 1: road L-A-B-C-D-R; beam s1-A s1-B s2-C s2-D. (sag 0.04 of 0.12, hardest piece 63% of its limit)
- Stored solution 2: road L-A-B-C-D-R; beam s1-A s2-B s1-C s2-D. (sag 0.04 of 0.12, hardest piece 65% of its limit)
- Trap "posts under A and D only": road L-A-B-C-D-R; beam s1-A s2-D -> strain (sag 0.53, hardest 122%).

#### P4 `short-and-sturdy` (chapter 2, difficulty 3)

- Train: `ox`. Start `L`, end `R`. Land ends at x=0 (left) and x=3 (right); water at y=-2.4; lowest drawn y=-3.4.
- Pegs: L(0,0,P,d) A(1,0,d) B(2,0,d) R(3,0,P,d) tA(1,-3,P) tB(2,-3,P) m(1.5,-1.4,P)
- Pile: 3 planks, 2 beams.
- Stored solution 1: road L-A-B-R; beam m-A m-B. (sag 0.05 of 0.12, hardest piece 75% of its limit)
- Trap "tall posts from the stream bed": road L-A-B-R; beam tA-A tB-B -> strain (sag 0.05, hardest 132%).

#### P5 `the-long-lean` (chapter 2, difficulty 4)

- Train: `ox`. Start `L`, end `R`. Land ends at x=0 (left) and x=4 (right); water at y=-3.1; lowest drawn y=-3.9.
- Pegs: L(0,0,P,d) A(1,0,d) B(2,0,d) C(3,0,d) R(4,0,P,d) lL(0,-2.8,P) lR(4,-2.8,P) kL(0,-1.0,P) kR(4,-1.0,P)
- Pile: 4 planks, 4 beams.
- Stored solution: road L-A-B-C-R; beam kL-A kL-B kR-C kR-B (the near ledges). The only answer: round 1 moved the low ledges down to -2.8 so a lean from them is 3.4 ken long and bows (hardest piece 137% of its limit; the stored solution is at 84%).
- Trap "long leans from the low ledges": road L-A-B-C-R; beam lL-A lL-B lR-C lR-B -> strain (the leans buckle, so she sees a squeeze and meets the word).
- Trap "only the near pegs": road L-A-B-C-R; beam kL-A kR-C -> strain (the middle joint hangs).

#### P6 `the-square-that-leans` (chapter 3, difficulty 4)

- Train: `light`. Start `L`, end `R`. Land ends at x=0 (left) and x=3.6 (right); water at none (dry gully); lowest drawn y=-3.
- Pegs: L(0,0,P,d) D1(1.2,0,d) D2(2.4,0,d) R(3.6,0,P,d) T1(1.2,1.2) T2(2.4,1.2)
- Fixed pieces (already built, cannot be lifted): b:D1-T1 b:D2-T2 b:T1-T2
- Pile: 3 planks, 4 beams.
- Stored solution 1: road L-D1-D2-R; beam L-T1 T2-R D1-T2. (sag 0.05 of 0.12, hardest piece 56% of its limit)
- Stored solution 2: road L-D1-D2-R; beam L-T1 T2-R D2-T1. (sag 0.05 of 0.12, hardest piece 59% of its limit)
- Trap "no braces": road L-D1-D2-R -> strain (sag 1.92, hardest 194%).

#### P7 `a-truss-for-the-cart` (chapter 3, difficulty 5)

- Train: `cart`. Start `L`, end `R`. Land ends at x=0 (left) and x=4 (right); water at none (dry gully); lowest drawn y=-3.
- Pegs: L(0,0,P,d) R(4,0,P,d) D1(1,0,d) D2(2,0,d) D3(3,0,d) T1(1,1) T2(2,1) T3(3,1)
- Pile: 4 planks, 8 beams.
- Stored solution 1: road L-D1-D2-D3-R; beam D1-T1 D2-T1 D2-T3 D3-T3 L-T1 R-T3 T1-T2 T2-T3. (sag 0.03 of 0.12, hardest piece 50% of its limit)
- Stored solution 2: road L-D1-D2-D3-R; beam D1-T1 D1-T3 D2-T1 D2-T3 D3-T1 D3-T3 L-T1 R-T3. (sag 0.06 of 0.12, hardest piece 87% of its limit)
- Stored solution 3: road L-D1-D2-D3-R; beam D1-T1 D2-T3 D3-T1 L-T1 R-T3 T1-T2 T2-T3. (sag 0.08 of 0.12, hardest piece 68% of its limit)
- Trap "a ladder of squares": road L-D1-D2-D3-R; beam L-T1 T3-R T1-T2 T2-T3 D1-T1 D2-T2 D3-T3 -> sag (sag 0.2, hardest 87%).

#### P8 `the-storm` (chapter 3, difficulty 5)

- Train: `cart`. Start `L`, end `R`. Land ends at x=0 (left) and x=4 (right); water at none (dry gully); lowest drawn y=-3.
- **Mend of `a-truss-for-the-cart`.** Pegs, road ends, train and sag limit are the same as that puzzle. `fixed` = the bridge she built there, minus the storm's damage (rule in section 4.3). Pile = exactly the removed pieces. Stored solution = the removed pieces.
- Canned fallback (no saved bridge): damage to stored solution 1 of `a-truss-for-the-cart` removes p:D1-D2 p:D2-D3 b:D2-T1 b:D2-T3; pile {plank:2,beam:2,rope:0,rib:0}.
- Pegs: same as `a-truss-for-the-cart`.

#### P9 `the-hanging-road` (chapter 4, difficulty 5)

- Train: `cart`. Start `L`, end `R`. Land ends at x=0 (left) and x=6 (right); water at none (dry gully); lowest drawn y=-3.
- Pegs: L(0,0,P,d) R(6,0,P,d) aL(0,3,P) aR(6,3,P) D1(1,0,d) D2(2,0,d) D3(3,0,d) D4(4,0,d) D5(5,0,d)
- Pile: 6 planks, 5 ropes.
- Stored solution 1: road L-D1-D2-D3-D4-D5-R; rope aL-D1 aL-D2 aL-D3 aR-D4 aR-D5. (sag 0.07 of 0.12, hardest piece 58% of its limit)
- Stored solution 2: road L-D1-D2-D3-D4-D5-R; rope aL-D1 aL-D2 aR-D3 aR-D4 aR-D5. (sag 0.07 of 0.12, hardest piece 56% of its limit)
- Trap "every rope from the left cliff": road L-D1-D2-D3-D4-D5-R; rope aL-D1 aL-D2 aL-D3 aL-D4 aL-D5 -> sag (sag 0.16, hardest 99%).

#### P10 `ropes-cannot-push` (chapter 4, difficulty 6)

- Train: `cart`. Start `L`, end `R`. Land ends at x=0 (left) and x=5 (right); water at none (dry gully); lowest drawn y=-3.
- Pegs: L(0,0,P,d) R(5,0,P,d) D1(1,0,d) D2(2,0,d) D3(3,0,d) D4(4,0,d) T1(1,1) T2(2,1) T3(3,1) T4(4,1)
- Fixed pieces (already built, cannot be lifted): b:L-T1 b:T4-R b:T1-T2 b:T2-T3 b:T3-T4 b:D1-T1 b:D2-T2 b:D3-T3 b:D4-T4
- Pile: 5 planks, 5 ropes.
- Stored solution 1: road L-D1-D2-D3-D4-R; rope D2-T1 D2-T3 D3-T2 D3-T4. (sag 0.06 of 0.12, hardest piece 61% of its limit)
- Stored solution 2: road L-D1-D2-D3-D4-R; rope D1-T2 D2-T1 D2-T3 D3-T2 D3-T4. (sag 0.06 of 0.12, hardest piece 55% of its limit)
- Trap "every rope leaning the same way": road L-D1-D2-D3-D4-R; rope D1-T2 D2-T3 D3-T4 -> strain (sag 0.62, hardest 147%).

#### P11 `meet-in-the-middle` (chapter 4, difficulty 6)

- Train: `wagon`. Start `L`, end `R`. Land ends at x=0 (left) and x=6 (right); water at none (dry gully); lowest drawn y=-3.5.
- Pegs: L(0,0,P,d) R(6,0,P,d) lL(0,-1.5,P) lR(6,-1.5,P) aL(0,2.5,P) aR(6,2.5,P) D1(1,0,d) D2(2,0,d) M(3,0,d) E2(4,0,d) E1(5,0,d)
- Pile: 6 planks, 3 beams, 3 ropes.
- Stored solution 1: road L-D1-D2-M-E2-E1-R; beam lL-D1 lL-D2 lR-E1; rope aL-D2 aR-E2 aL-M. (sag 0.09 of 0.12, hardest piece 87% of its limit)
- Stored solution 2: road L-D1-D2-M-E2-E1-R; beam lL-D1 lR-E1 lR-E2; rope aL-D2 aR-E2 aR-M. (sag 0.09 of 0.12, hardest piece 87% of its limit)
- Trap "three struts and no ropes": road L-D1-D2-M-E2-E1-R; beam lL-D1 lL-D2 lR-E1 -> strain (sag 0.76, hardest 266%).

#### P12 `the-vine-road` (chapter 4, difficulty 7)

- Train: `light`; sag limit 0.5; reach {rope:3.4}. Start `L`, end `R`. Land ends at x=0 (left) and x=8 (right); water at none (dry gully); lowest drawn y=-3.5.
- Pegs: L(0,0,P,d) R(8,0,P,d) P1(1,3,P) P2(7,3,P) D1(1,0,P,d) D7(7,0,P,d) D2(2,0,d) C2(2,2.22) D3(3,0,d) C3(3,1.76) D4(4,0,d) C4(4,1.6) D5(5,0,d) C5(5,1.76) D6(6,0,d) C6(6,2.22)
- Pile: 8 planks, 11 ropes.
- Stored solution 1: road L-D1-D2-D3-D4-D5-D6-D7-R; rope P1-C2 C2-C3 C3-C4 C4-C5 C5-C6 C6-P2 C2-D2 C3-D3 C4-D4 C5-D5 C6-D6. (sag 0.39 of 0.5, hardest piece 90% of its limit)
- Trap "hangers under every second cable peg": road L-D1-D2-D3-D4-D5-D6-D7-R; rope P1-C2 C2-C3 C3-C4 C4-C5 C5-C6 C6-P2 C2-D2 C4-D4 C6-D6 -> strain (sag 2.92, hardest 183%).

#### P13 `the-rainbow` (chapter 5, difficulty 7)

- Train: `cart`; sag limit 0.2. Start `L`, end `R`. Land ends at x=0 (left) and x=6 (right); water at y=-2.7; lowest drawn y=-3.4.
- Pegs: L(0,0,P,d) R(6,0,P,d) F1(0,-3,P) F2(6,-3,P) D1(1.5,0,d) D2(3,0,d) D3(4.5,0,d) A1(1.5,-1.2) A2(3,-0.6) A3(4.5,-1.2)
- Pile: 4 planks, 3 beams, 4 ribs.
- Stored solution 1: road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A2-D2 A3-D3. (sag 0.14 of 0.2, hardest piece 77% of its limit)
- Stored solution 2: road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A1-D2 A3-D3. (sag 0.14 of 0.2, hardest piece 83% of its limit)
- Stored solution 3: road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A3-D2 A3-D3. (sag 0.15 of 0.2, hardest piece 83% of its limit)
- Trap "a bow with only two posts": road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A3-D3 -> strain (sag 0.71, hardest 120%).

#### P14 `soft-ground` (chapter 5, difficulty 8)

- Train: `cart`; sag limit 0.2. Start `L`, end `R`. Land ends at x=0 (left) and x=6 (right); water at y=-2.7; lowest drawn y=-3.4.
- Pegs: L(0,0,P,d) R(6,0,P,d) F1(0,-3,R) F2(6,-3,R) D1(1.5,0,d) D2(3,0,d) D3(4.5,0,d) A1(1.5,-1.2) A2(3,-0.6) A3(4.5,-1.2) T(3,-3)
- Pile: 4 planks, 3 beams, 2 ropes, 4 ribs.
- Stored solution 1: road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A2-D2 A3-D3; rope F1-T T-F2. (sag 0.14 of 0.2, hardest piece 79% of its limit)
- Trap "the bow with no tie": road L-D1-D2-D3-R; rib F1-A1 A1-A2 A2-A3 A3-F2; beam A1-D1 A2-D2 A3-D3 -> strain (sag 1.12, hardest 247%).

#### P15 `the-lantern-supper` (chapter 6, difficulty 10)

- Train: `lanterns`; sag limit 0.2. Start `L`, end `R`. Land ends at x=0 (left) and x=8 (right); water at y=-2.4; lowest drawn y=-3.4.
- Pegs: L(0,0,P,d) R(8,0,P,d) m(4,-1.2,P) D1(1,0,d) D2(2,0,d) D3(3,0,d) D4(4,0,d) D5(5,0,d) D6(6,0,d) D7(7,0,d) T1(1,1) T2(2,1) T3(3,1) T5(5,1) T6(6,1) T7(7,1)
- Pile: 8 planks, 18 beams.
- Stored solution 1: road L-D1-D2-D3-D4-D5-D6-D7-R; beam m-D4 D1-T1 D2-T1 D2-T3 D3-T3 L-T1 D4-T3 T1-T2 T2-T3 D7-T7 D6-T7 D6-T5 D5-T5 R-T7 D4-T5 T7-T6 T6-T5. (sag 0.05 of 0.2, hardest piece 57% of its limit)
- Stored solution 2: road L-D1-D2-D3-D4-D5-D6-D7-R; beam m-D4 D1-T1 D2-T3 D3-T1 L-T1 D4-T3 T1-T2 T2-T3 D7-T7 D6-T5 D5-T7 R-T7 D4-T5 T7-T6 T6-T5. (sag 0.09 of 0.2, hardest piece 69% of its limit)
- Stored solution 3: road L-D1-D2-D3-D4-D5-D6-D7-R; beam m-D4 D1-T1 D2-T1 D2-T3 D3-T3 L-T1 D4-T3 T1-T2 T2-T3 D7-T7 D6-T5 D5-T7 R-T7 D4-T5 T7-T6 T6-T5. (sag 0.08 of 0.2, hardest piece 67% of its limit)
- Trap "a pier and nothing else": road L-D1-D2-D3-D4-D5-D6-D7-R; beam m-D4 -> strain (sag 4.67, hardest 348%).
- Trap "two half trusses and no pier": road L-D1-D2-D3-D4-D5-D6-D7-R; beam D1-T1 D2-T1 D2-T3 D3-T3 L-T1 D4-T3 T1-T2 T2-T3 D7-T7 D6-T7 D6-T5 D5-T5 R-T7 D4-T5 T7-T6 T6-T5 -> strain (sag 15.79, hardest 1522%).


---

## 5. What she builds, how it is kept, how it is visited

### 5.1 Her scroll (the persistent thing)

The scroll is an **emaki**: a long hand scroll painting of the river road from Asa to Yu, unrolled as the story goes. It is where every bridge she has built lives, drawn exactly as she built it.

- **Built from six chapter panels.** Each panel is a complete painting of that chapter's place (the same scene engine as the puzzle backdrop, 6.4). Landscape: panels run left to right, each as wide as the screen; drag to pan, panels settle softly when released. Portrait: it becomes a hanging scroll (kakemono): panels run top to bottom, each as tall as 0.62 of the screen. Panels are joined by mist bands. A real wooden roll (a dark rod with a pale paper curl) closes each end.
- **It unrolls with the story.** Only panels she has reached are painted. The rest is rolled up: you see the roll's thickness at the end, not a locked or ghosted future (no teasing). The title, the resting scenes and the "Scroll" seal in every top bar open it.
- **Each solved puzzle puts its bridge in its panel**, from `bridges[id]` in the save (the structure she built the last time it passed), drawn in lacquered style: pieces vermilion (`#D9432A`) with the grain showing, planks cedar with a vermilion edge, ropes straw with a small vermilion tassel at each end, bows lacquered green-gold with vermilion bands at the joints. Rocks and cliffs are the puzzle's own terrain at the same shape, small. P8 (the storm) replaces the P7 bridge on the map (the mended one is the one standing), with a small white bandage-cloth tied to each mended piece.
- **Sites.** Each bridge has a fixed place in its panel (centre x as a fraction of the panel width, baseline y as a fraction of its height, and a width as a fraction of the panel width). These are art-directed; the order and the rule that each bridge keeps its own aspect ratio are fixed:

| Panel | Bridge | cx | baseline y | width |
|---|---|---|---|---|
| 1 Brook | P1 / P2 / P3 | .18 / .45 / .78 | .66 / .60 / .54 | .16 / .20 / .30 |
| 2 Mill | P4 / P5 | .30 / .72 | .62 / .58 | .22 / .28 |
| 3 Gully | P6 / P7 (P8) | .20 / .62 | .64 / .58 | .20 / .36 |
| 4 Cliffs | P9 / P10 / P11 / P12 | .14 / .38 / .62 / .86 | .55 / .64 / .50 / .58 | .22 / .22 / .22 / .24 |
| 5 Moon | P13 / P14 | .30 / .74 | .60 / .56 | .36 / .36 |
| 6 Great River | P15 | .50 | .60 | .80 |

- **Lanterns.** Each solved puzzle hangs one paper lantern beside its bridge (from a small rope on a post). Lit: warm gold `#F2C25B` glow with a vermilion frame, a slow flicker (scale 1 to 1.04, 3 s). The Olivia lantern (P13's arrive scene) burns at 0.7 scale in pale gold with a quicker flicker if she carried the note as it is and has not yet mended it.
- **Margins.** The bottom margin of the scroll shows her **word seals** (2.6) as small vermilion seals in order; tap one and Sagi says its sentence. The top margin shows Asa on the left edge and Yu on the right edge of the whole scroll (the last panel ends at Yu).
- **Visiting a bridge.** Tap a bridge: the scroll glides to it and it grows to fill the width. The traveller who first crossed it walks across once, quietly. She can poke it (3.5). Two seals appear: **Improve it** (opens the puzzle board with her members in place; the saved bridge is replaced only if the new one passes, so she cannot lose a good one) and **Back**. Nothing in a visit is scored.
- **The resting scene** at the end of a chapter is this scroll opened at that panel with the evening light, her new bridge, the people she met standing round it (positions in 6.9), three equal buttons (2.7).

### 5.2 Why this is the right thing to build

It is true to the brief ("a scroll map of the river, each of her own bridges drawn on it exactly as she built them") and it makes the one thing a child cannot easily see (the shape of her own thinking) into a picture she can show to a grown-up. Every bridge is hers: two children's scrolls differ the way their bridges differ (P7 alone has at least 69 valid eight-beam answers).

### 5.3 The Workshop (free play, open from the first minute)

An open-ended maker mode on the title and from every resting scene. It never needs the story.

- **The place.** A river scene of its own, in morning light, with the same board.
- **Controls.** Width: two large seals (Narrower, Wider), 4 to 8 ken, shown as a row of that many small stones. Creek: two picture buttons, **shallow** (stones on the bed, row y = -2 are rocks) and **gorge** (no bed). Traveller: a tray of seven faces: Audrey, Mia, Luke (train `light`), Mommy (`basket`), Daddy with the ox cart (`ox`), five lantern-bearers (`lanterns`), and Tama the cat (`cat`, a single load of 0.4). Keep: a seal that hangs the bridge on the shelf.
- **Pieces.** All four materials from the start, unlimited (the rack shows an infinity mark and the piece).
- **Board.** Pegs at every whole (x, y) with x from 0 to W and y from -2 to 3. The column x = 0 and the column x = W are rock (cliff faces, so anchors and ledges exist anywhere). With a shallow creek the row y = -2 is rock too. Road pegs are the whole row y = 0 (planks go only there); start (0,0), end (W,0). Sag limit 0.2. Grade 0.5. Everything else follows the rules of section 3.
- **Result.** Try works exactly as in the story: the bridge walks, bends, glows. A pass lacquers it and plays the lantern chime. Reasons are spoken as in 3.4.1. There is nothing to win.
- **The shelf.** Up to 12 kept bridges hang as small prints (thumbnails drawn by the same piece renderer) along the bottom; tap one to load it; a pass is marked with a tiny vermilion seal. When the shelf is full, Keep asks with a picture which print to take down. Old kept bridges from the previous version are the first prints (8.2).
- **Autosave.** The current Workshop board saves after every action and restores on reload.

---

## 6. Art specification

The reference study is `docs/proto/art-study.html` (open it in Chrome) with its screenshot `docs/proto/art-study.jpg`: chapter 1 dawn, landscape. It proves the recipes below on one scene and was redrawn three times. It also shows its own weak spots, which the build must fix: flat cliff slabs (strata need more variation and a rim light that follows the edge, not a pink strip), a mist band with a hard end (use a horizontal fade as well), a peg-person traveller (replaced by section 6.7), seals without icons. The engineer must still do **at least four look-and-improve rounds on the real build**, with screenshots in `sparkle-studio/shots/bridge-builder/` read with the eyes, not just run.

### 6.1 Palette (CSS custom properties on `:root` and a `PAL` object in `art/palette.js`)

| Name | Hex | Used for |
|---|---|---|
| `--paper` rice white | `#F4EEDC` | paper, foam, claws, mist, speech slips, icon strokes |
| `--paper-shade` | `#E8DDBF` | paper shadow, tray bottom |
| `--prus` Prussian blue | `#0F3A5F` | upper sky, water, deep shapes |
| `--deep` | `#0A2742` | foreground water, night |
| `--indigo` | `#1D2B63` | clothes, roofs, secondary seals, storm sky |
| `--key` keyline (blue-black) | `#0B1430` | every carved outline and all dark text |
| `--blue` | `#2D6A9F` | far water, mid sky, pulled tint at 60% |
| `--pale` | `#8DB5D1` | seigaiha strokes, rain, pale water |
| `--cel` pale celadon | `#BFD8CA` | grass caps, bamboo light, panel top bands |
| `--cel-mid` | `#8DB7A3` | bamboo, hills |
| `--pine` | `#2F5E55` | pines, leaves, dark grass |
| `--ver` vermilion | `#D9432A` | lacquered bridge, seals, Try, sun |
| `--ver-deep` | `#A82E1E` | pressed seals, squeezed tint at 100% |
| `--pink` sunrise pink | `#F2B8A6` | glow, blossom, squeezed tint at 50% (`#F2A28F`) |
| `--pink-deep` | `#E58B7E` | cheeks, halo core |
| `--cedar` | `#DDB77B` | unlacquered wood, wood pieces |
| `--cedar-shade` / `--cedar-light` | `#B58A4E` / `#F0D7A6` | grain lines and lit edge |
| `--lantern` | `#F2C25B` | lantern glow only |
| `--skin` | `#F2D0B1` (from `cast.js` `SKIN`) | faces and hands |

Rice-white is never pure white; there is no pure black anywhere (the darkest is `--key`). Stress tints: squeezed `cedar to #F2A28F to #D9432A`, pulled `cedar to #7FA7C4 to #1B4F8C`.

### 6.2 Type

- **Display: Shippori Mincho 700** (`@fontsource/shippori-mincho@5.3.1`, file `files/shippori-mincho-latin-700-normal.woff2`, 28,720 bytes). Titles, chapter names, big labels under seals, numerals.
- **Body: Andika 400 and 700** (`@fontsource/andika@5.3.1`, files `files/andika-latin-400-normal.woff2` 19,208 bytes and `files/andika-latin-700-normal.woff2` 19,472 bytes). Captions, speech, small labels, the grown-ups' note. Andika is made for early readers: single-storey a and g.
- Rejected: Yuji Boku (the brief's other option). I rendered it (`docs/proto/fonts-study.png`): its capital B reads as an A, and the title has two B words for a child who has just learned to read.
- Both are OFL. Get the woff2 with `npm pack @fontsource/<name>@<version>` in a temp folder, **copy the three files to `public/fonts/`** as `shippori-mincho-700.woff2`, `andika-400.woff2`, `andika-700.woff2`, and the licence texts as `public/fonts/OFL-shippori-mincho.txt` and `public/fonts/OFL-andika.txt` (take the text of each package's `LICENSE`). Latin subset only. **Delete** `public/fonts/fredoka-700.woff2` and `public/fonts/OFL.txt`, the Fredoka `@font-face` and every `Fredoka` family name in `src/style.css`. **In `public/sw.js` REQUIRED replace** `'/fonts/fredoka-700.woff2'` **with the three new paths.** A missing REQUIRED path makes the offline install fail silently: add a test that every REQUIRED path exists in `dist` after `npm run build` (9.3).
- Sizes: body 24 px (min 20), speech 26, titles 34 to 64, seal labels 19 to 22 (Mincho 700, rice-white with a 4 px keyline stroke, `paint-order: stroke`). Line height 1.35. Words are never over art without a slip or a keyline stroke behind them.
- `font-display: swap`; the title text is drawn as DOM so it works before the font loads.

### 6.3 Rendering technique: concrete recipes

**Architecture.** Each scene is one `<svg>` of layers plus a few DOM overlays (pegs as buttons, text, seals). Heavy texture is **baked once per scene and size** (`art/bake.js`): the static layers are drawn into an offscreen `<canvas>` by serialising an SVG with filters to an `Image` and `drawImage` (device-pixel-ratio capped at 2), cached under `scene:orientation:width:height`. Only the things that move are live (water and waves, mist, particles, lanterns, characters, pieces, the traveller). **No SVG filter runs per frame.** This is what keeps an old iPad at 60 fps. Use `document.createElement('canvas')`, not `OffscreenCanvas` (Safari support is not certain).

**Layers, back to front** (the same order in every scene; each scene fills its own):
1. Paper ground: `--paper`.
2. Sky bokashi (gradient) + streak overlay.
3. Sun or moon, halo.
4. Far hills (flat, 2 ridges) with the first mist band.
5. Mid hills and pines with the second band.
6. Terrain of the puzzle (banks, rocks, pier).
7. Water: bokashi body, seigaiha pattern, 3 rows of claw waves.
8. The bridge board (pegs, pieces, traveller, people).
9. Foreground (dark bank band, bamboo, a blossom or maple branch, reeds) and particles.
10. Paper overlay (grain and mottling, multiply).
11. UI (seals, slips, tray).

**Recipes** (these are the numbers used in the study; they work):
- **Paper grain** (`filter#paper`): `feTurbulence type=fractalNoise baseFrequency=.9 numOctaves=3 seed=4`, then `feColorMatrix` with rows `0 0 0 0 .35 / 0 0 0 0 .27 / 0 0 0 0 .15 / 0 0 0 .55 -.18` (a warm brown speckle with alpha from the noise), on a full-screen rect at opacity .9, `mix-blend-mode: multiply`. **Mottling** (`filter#mott`): `baseFrequency=".012 .03" numOctaves=3 seed=9`, same matrix with `.3/.22/.12` and alpha `.5 -.2`, opacity .55, multiply. Both are baked into one overlay canvas per size and drawn over everything under the UI.
- **Wood grain** (`filter#grain`): `feTurbulence baseFrequency=".006 .32" numOctaves=3 seed=2` (long streaks along x), matrix `0 0 0 0 .45 / 0 0 0 0 .3 / 0 0 0 0 .1 / 0 0 0 1.1 -.42`, over rock faces and tray at opacity .35 to .5. For the pieces, grain is a **pattern tile** generated once (cedar 120 by 60: base `--cedar`, five wavy `--cedar-shade` lines at 70% opacity, 1.2 px); straw (rope) and bamboo tiles likewise, made once into `<pattern>`s. Pieces then use `fill="url(#cedar)"`.
- **Carved keyline** (`filter#carve`): `feTurbulence baseFrequency=.05 numOctaves=2 seed=3` into `feDisplacementMap scale=3.4`, applied to stroke-and-fill shapes: the outline wobbles like a knife cut. Stroke 3 px `--key` (2.4 px for small things, 2 px for waves). Used only on baked layers and on the few big live shapes that hold still (cliffs); live pieces get the wobble **baked into their symbol** instead (draw each piece's outline path once with a seeded jitter along its length).
- **Misregistration**: every coloured plate is drawn with a deterministic offset of (+1.5, +1) px from its keyline in a lighter or warmer second tone (the vermilion ghost under pieces; the pink ghost beside the sun). Pieces carry a ghost rect in `--ver` at 45% opacity, offset (1.5, 1.5).
- **Bokashi**: multi-stop `linearGradient` (the dawn sky: `#0F3A5F 0, #2D6A9F .22, #8DB5D1 .45, #E9D3C6 .62, #F2B8A6 .78, #F7DCC8 1`) with a **streak overlay**: `feTurbulence baseFrequency=".004 .09" numOctaves=2 seed=5` thresholded to rice-white at 16% so the wipe looks uneven like a damp brush.
- **Mist bands** (kasumi): ragged polygons (7 jittered points top and bottom, heights 18 to 52 px) filled with a vertical gradient `paper 0 to .85 to 0` and drawn in a group with `feGaussianBlur stdDeviation=5` (baked). Add a horizontal alpha fade at both ends (mask). Two to three per scene at different depths; the live copy drifts 0.5 px/s.
- **Seigaiha** (water): `<pattern>` 44 by 22 of concentric arcs (three radii 22, 16, 10) stroked `--pale` 1.4 px at 38% opacity, over the water body.
- **Foam-claw waves** (the Hokusai hand): three rows (far `#2D6A9F`, mid `#0F3A5F`, near `#0A2742`) of crests with pitch 230, 200 and 260 px at y = 560, 610, 690 of 768 (scale with scene height), amplitude 26, 34 and 44. Each crest is a body path (rise to a peak at x, curl over to 0.3 pitch, back into the trough) filled with the row colour and a keyline, then **5 to 6 claws**: tapered hooked fingers starting at points t = 0.1 to 0.84 along the leading edge, direction = the tangent rotated about -70 to -40 degrees plus 0.28 rad per finger, length 7 to 14% of the pitch, rice-white with a 1.6 px keyline, then 12 to 24 foam dots r 1.2 to 3.6 scattered under the claws. A `waves(width, y, amp, colour, pitch, seed)` function in `art/wave.js` returns the markup (see the study for the exact code). Live: each row slides left by one pitch over 18, 12 and 9 s (linear, looping) and bobs 4 px with a 4 s sine. Stopped when hidden or reduced-motion.
- **Light.** One key light per chapter (6.4). Pieces get a 2.4 px lit-edge stroke `--cedar-light` on the lit side and the shade tone on the other; cast shadows are flat `--deep` shapes at 22% offset away from the light on terrain and water. Glow is a radial gradient `paper .85 to pink .55 to pink 0` behind the sun, and lantern glow is the same in `--lantern`.
- **Atmosphere.** Mist, particles (6.4), a slow overall breath on the sun halo (opacity .85 to 1, 9 s).
- **Seals** (`hanko`): see 6.8.

### 6.4 The six worlds (light, colour, particles)

| Ch | Place and time | Sky bokashi (top to horizon) | Key light | Set pieces | Particles |
|---|---|---|---|---|---|
| 1 | Asa edge, dawn | Prussian to blue to `#8DB5D1` to pink to `#F7DCC8` | from the left, low; vermilion sun at 22% x, 52% y, halo | thatched houses (indigo roofs), pines, a stone lantern, plum blossom branch, bamboo | pink petals, 24, falling 14 px/s with 8 px sway |
| 2 | the Mill, morning | pale celadon to rice | from upper left | a water mill, its wheel (r 14% of screen height) turning once per 14 s, mossy rocks, stepping stones, the stream running in white lines | spray dots at the wheel, mist |
| 3 | the Gully, afternoon; storm night | Prussian top to `#8DB5D1` to rice; storm: `#1D2B63` to `#0F3A5F` | from upper right, cloud-cut | steep cliffs (Prussian and indigo), crooked pines on ledges, a mist band across the gap | storm: 220 rain strokes `--pale` 18 px long at 78 degrees, 700 px/s, a lantern glowing at the bridge end |
| 4 | the Cliffs, late afternoon; the Vine Gorge at the end | pink to rice to pale celadon | from the right, warm | stratified cliffs with vermilion maple, a rope-hung lantern, a cloud sea below the bridge; for P12 two weathered wooden towers and long hanging vines | maple leaves (vermilion, 14 px), falling and turning |
| 5 | Moon Crossing, dusk | `#1D2B63` to `#0F3A5F` to pink at the horizon | cool from above (the moon) plus warm lantern glow low | a huge rice-white moon (r 14% of height) with a pink halo, stone lanterns, reeds, the moon's reflection in vertical wavy strokes | fireflies (gold dots, 18, drifting, soft blink) |
| 6 | the Great River at night | `#0A2742` to `#1D2B63` to pink at the far shore | lantern light from below and the Yu shore glow | the old pier rock with the stumps of the old bridge on it, Yu village on the far bank with lit windows, big foam-claw waves in the foreground, a string of lanterns | lantern sparks, fireflies |

Every scene has a **foreground frame** (a dark bank band, bamboo or a branch at the edges) so nothing is flat and empty: no large empty area is allowed; in a review, cover any area above 140 by 140 px that has only one flat colour with set dressing or a bokashi.

### 6.5 Terrain and the objects in a puzzle

- **Cliffs** (`art/terrain.js`): from `banks` and `floor`: a face polygon with a ragged edge (every 44 px a jitter of 6 to 14 px), body `#6E8BA3`, darker toward the bottom (`--deep` at 35%), 3 to 6 strata lines (stroke `--key`, width 1.4 to 2.8, 50% opacity, with `carve`), the lit-edge rim (a 26 px band of `--pink` at 50% on the lit side only), grass cap `--cel` with `--pine` tufts (26 per bank), the wood-grain overlay at 35%. Land beyond the cliff edge is drawn all the way to the screen edge.
- **Water**: `water` gives the level; null (a gully) draws a deep mist-filled gap instead with Prussian walls and a cloud floor.
- **Rock pegs** are drawn as what the story says: `s*`/`t*`/`m*` in a stream are rounded stones (`#8f8f95`, `--key` keyline), `l*`/`k*` are ledge shelves cut into the cliff, `a*` anchors are iron-banded stakes on the cliff top, `P1`/`P2` are weathered wooden towers, `m` in P15 is the old pier: a rounded tower of rock with the stumps of the old bridge on top, `F1`/`F2` are rock footings. Roll pegs are mud with reeds.
- **Pegs**: a rice-white disc r 9 px with a 3 px keyline and a vermilion centre (r 3). Road pegs have a thin cedar ring. Hover/press: r 12 and a light ring. Free pegs in the air look the same (a nail head on nothing, so she sees where to build).
- **Pieces**: plank 17 px thick, beam 15 px, rope 10 px, bow 16 px, at 106 px per ken; thickness scales with `scale/106`, min 0.7. Beams show the two lashings (3 straw wraps in `--straw` `#D9C48F`, keyline 2 px) at each end. Ropes are two intertwined strokes of `#D9C48F` and `#B58A4E` with a repeating twist (dash 5 and 3). Bows are `#9DBE7A` with 2 vermilion bands at each end. All pieces: grain pattern, keyline, misregistration ghost, lit-edge stroke.
- **Fixed pieces** (the neighbours' work) are weathered: grain pattern darkened 12%, and an old straw lashing; they carry a tiny lacquer lock when touched.

### 6.6 Pieces' states (what changes on screen)

Calm, placed (a 120 ms settle), ghost (hint), lifted (6 px rise and a lift seal), stressed (tint + bow + chevrons, 3.4), over limit (saturated, 1 px tremble at 8 Hz, dust), slack rope (limp), lacquered (vermilion, shiny: a moving highlight sweeps once). Pegs: idle, near (r 12), selected (breathing ring), glow (hint: a pink ring at 4 s).

### 6.7 Characters

All characters are SVG groups on a 120 by 200 unit stage, drawn with 3 px keyline (carve baked), flat colour, **no gradients except a pink cheek dot**, and in print style: head r 26 (`--skin`), eyes two `--key` ovals r 2.6 at x ±9, mouth as a small stroke (calm) or a small open oval (glad), blush `--pink-deep` dots at 50% opacity, hands as mitten shapes with a thumb, feet as flat zori. Hair uses `CAST[id].hair` and `CAST[id].style` (ponytail, long, bun, short, swept), as bold flat shapes with 2 or 3 carved strands. Clothes are kimono or jinbei shapes with a **pattern fill** (kasuri crosses, stripes) and a sash.

| Character | Look | Colours |
|---|---|---|
| Audrey | indigo work coat (happi) with celadon kasuri crosses, vermilion sash and headband, ponytail, a mallet (cedar head, ochre handle) in her sash, a measuring cord on her belt | `#1D2B63`, `#BFD8CA`, `#D9432A` |
| Old Sagi (heron) | tall grey heron, `#C6D3CC` body, `#6E8CA0` wings, indigo eye stripe, `#DDB77B` beak and legs, a drooping white crest, round spectacles, a tiny cedar-shaving apron; stands one leg in the shallows with a ripple ring | |
| Tama | white cat (`--paper` with a keyline), vermilion ribbon collar and a gold bell, a pink nose; sits as a loaf | |
| Mia | pale celadon kimono, vermilion obi | `#BFD8CA` |
| Luke | Prussian jinbei with pale stripes | `#0F3A5F` |
| Mommy | celadon kimono, white apron, tasuki cords | `#8DB7A3` |
| Olivia | pink kimono, indigo obi, holds a paper lantern | `#F2B8A6` |
| Bella | `#E8DDBF` smock with a clay-brown apron | |
| Hugh | straw-coloured coat and a reed hat | `#D9C48F` |
| Tristan | indigo trousers, flour-dusted apron (a white dusty pattern) | |
| Daddy | indigo happi with vermilion cuffs, a straw hat; stands beside the ox (grey-brown, `#B7A68A`, with a rope harness) | |

**States, all characters** (each is a pose of the same rig: head tilt, arm angles, a body bob): *idle* (breath bob 2 px over 3 s, blink every 4 s), *glad* (arms up, a 6 px hop, mouth open), *thinking* (hand to chin, head tilted 8 degrees, eyes look at the weak piece), *walk* (two-frame leg swing, 0.5 s loop, body bob 3 px), *carry* (arms forward holding the item), *wave* (right arm swings 25 degrees at 2 Hz). Sagi has *idle, speaking* (beak opens a little in time with the voice), *pointing* (neck stretches toward a peg), *glad* (wings spread slightly), *thinking* (head down). Tama has *sleep* (title), *idle*, *alert* (ears up), *wiggle* (tail swish 2 s), *paw* (hint). Characters react to what she does: Sagi's head turns to where she is building; the traveller shrugs when stopped; everyone near the bridge turns to watch the crossing and claps (two small arm raises) at a pass.

### 6.8 Buttons, frames, type in this world

- **Seal (hanko) button** is the one button language. A square with chipped, carved corners: `M12 0 H(s-14) L s 10 V(s-12) L(s-12) s H10 L0 (s-10) V14 Z` for size s (84 main, 72 tool, 64 minor), `--key` 3 px keyline with `carve`, a soft offset shadow (`--key` at 35%, +3,+3). Fill: **vermilion** for the primary action on a screen (Begin, Continue, Try, Next), **indigo** for secondary (Hint, Undo, Scroll, Home), **cedar** for material blocks in the rack, **celadon** for choices. The icon is carved in rice white with a pink ghost offset (+1.5, +1.5). The label sits under the seal in Mincho 700 20 px, rice white with a keyline stroke. Pressed: scale .94 and fill darkened to `--ver-deep` over 80 ms, then back with a 120 ms ease; sound `clack`.
- **Home**: indigo seal 64 px with a carved torii gate icon, always at (safe-left + 8, safe-top + 8). It never moves, on every screen.
- **Icons** (all drawn in code, 40 by 40 viewbox, stroke 4 round): torii (Home), a cat paw (Hint), a curved arrow with a notch (Undo), a lantern with a face (Try), a scroll (Scroll), a bridge arch (Next), a rolled arrow (Next chapter), a paintbrush (Free play / Workshop), a hand lifting (Lift), a speaker (Voice).
- **Frames and slips**: panels are **rice-paper slips** (`--paper`) with a 2.6 px keyline, one clipped corner (10 px), a celadon bokashi band at the top 14 px, and a vermilion mini seal in a corner. The speech slip has a ribbon tail to the speaker. The caption is a wider slip at the screen bottom (above the tray in the board scene). No rounded cream rectangles anywhere.
- **The tray** (rack): a rice-paper strip with the celadon top band and a 5 px vermilion rule above it; material blocks are cedar seals; the Try seal sits at the right in portrait and landscape; piece counts are drawn as stacks of tiny pieces.
- **Cursor, focus**: focus ring is a 4 px `--ver` ring with a 4 px paper offset.

### 6.9 Scene compositions

Percentages are of the viewport width and height; "L" = landscape (1024 by 768 reference), "P" = portrait (768 by 1024). Insets are always added. Every scene uses the layer order of 6.3.

**S1 Title (no save: Begin; with save: Continue and New game)**
- L: sky to 58% height with the Ch1 dawn bokashi; the sun at (22%, 52%) half behind far hills; thatched Asa on the left bank at 8% to 36% x; the **taiko arch bridge** (vermilion, one broken span: the left half stands, the right half is only stumps) in the middle at 34% to 66% x, y 56%; Sagi stands in the shallows at 72%, 62%, Tama sleeps on a post at 40%, 54%; claw waves occupy the bottom 22%; blossom branch top right; bamboo frame on the left; petals. The title "Bridge Builder" in Shippori Mincho 700, 64 px, rice-white with a 5 px keyline stroke, centre at (50%, 17%) on a hand-torn paper slip; under it the tagline in Andika 26. Buttons along the bottom: Continue (vermilion seal 84, with the small "where she was" line under it on a slip), New game (indigo 72), and small seals Scroll and Workshop (indigo 64) and the grown-ups' corner seal (a small lantern, 64, bottom-right, long-press 1 s or tap).
- P: the same picture re-composed: sky to 48%, the bridge at 30% to 70% x and y 46%, Sagi at the right foreground (70%, 56%), claws bottom 24%; the title at (50%, 12%); buttons in a row at 80%.
- With a save the Tama on the post wakes and blinks; with none Begin is one vermilion seal centred at (50%, 84%).

**S2 Prologue panels** (five full-bleed paintings with a caption slip)
- L and P: panel 1 Asa and Yu on far banks under mist, sky dawn; panel 2 a paper lantern on the old bridge (a big vermilion bridge, whole, golden lantern at its centre); panel 3 Luke and Olivia back to back on the bridge, speech bubbles "I hung it first!" with the flood a Hokusai wave rising behind; panel 4 the bridge gone, two stumps, villages dim; panel 5 Sagi, Audrey and Tama on the bank at dawn. The caption slip at the bottom 20% (L) or 24% (P); Next seal (84, vermilion) at bottom-right; Skip (indigo, 64) at top-right; no autoplay.

**S3 Chapter opener**
- The chapter's board scene fades in with no pegs; a large paper slip appears at the centre (50%, 44%): the number in a vermilion seal (72) and the chapter name in Mincho 54; then the caption slip with the opening line; Next to begin.

**S4 Puzzle board**
- L: top bar 72 px (Home 64 at the left; the puzzle slip at 12% to 50% x; Hint, Undo, Scroll seals right); board rectangle x 2% to 98%, y 11% to 78% (the fit rule, max 120 px per ken, centred so the bridge sits at y about 56%); the tray y 83% to 100% (128 px) with the material seals left and Try right and a one-line instruction slip between; characters: Sagi at the left bank lower edge and Tama on a post near Home (visible not covering), the traveller waiting at the start peg.
- P: top bar the same; the board y 9% to 68%; the tray y 70% to 100% in two rows (190 px): row 1 the material seals, row 2 the instruction slip and Try. Sagi on the left foreground, Tama on the right.
- Sagi's speech slips appear over the sky, never over the board's pegs or pieces: if the board's top reaches the slip's area, the slip moves to the lower tray's slip.

**S5 Choices C1, C2, C3** — the board scene darkened 30% with two or three large celadon seal cards (128 by 160) side by side (L: centred row at y 50%; P: stacked at y 34%, 58%) each with a portrait or a picture, the label in Mincho 26, a voice line; all equal size and colour.

**S6 Storm** — Ch3 night: sky `#1D2B63`, rain, a lantern at the bridge end, the P7 bridge with the damage drawn (planks gone, two pieces missing, torn lashings) from the exact save; Daddy with the cart on the left bank with a lantern; Sagi and Audrey under a straw umbrella. The three narration lines in sequence, then the board.

**S7 Resting scene** — the scroll opened at the chapter's panel (6.9 S8), evening light (overlay of `--pink` 12% and a darker top), the lantern newly lit, the people she met standing round the bridge (1 to 3 characters, glad pose), three seals at the bottom: Stay and look (celadon), Next chapter (vermilion), Free play (celadon), all 84 and the same size, centred.

**S8 Scroll map** — described in 5.1. L: a strip 100% wide by 100% high per panel; the rolled ends at x -4% and 104%; word seals along the bottom margin at y 92%; the chapter lantern rail at y 8% (six small lantern seals, 64 px, that jump to a chapter; unreached ones are not drawn). P: the kakemono with panels 62% tall, the rail on the right edge.

**S9 Workshop** — L: the river scene of Ch1 at noon (lighter); the board centred; the tray at the bottom holds four material blocks with infinity marks and Try; the width and creek controls at the top-left under Home; the traveller tray at the right edge (a vertical strip of 7 faces); the shelf as a row of small hung prints along the bottom of the board area. P: width/creek in the top bar's second row, the traveller tray under the board, the shelf above the tray.

**S10 Pause** — the Ch1 bank at dusk: Sagi pouring tea from a pot into two cups on a straw mat, Tama in Audrey's lap, lanterns lit; caption slip; three equal seals.

**S11 Grown-ups' note** — a rice-paper scroll slip over a darkened title: four paragraphs (the text is in 7.4), the voice and sound toggles (seals with speaker icons), the credits, a "Begin the story again" link seal at the bottom (opens the confirm S12), a Close seal (64). Open by long-pressing the lantern corner seal for 1 s or tapping it; it is never on the play path.

**S12 New-game confirm** — a slip over the title with a picture (a scroll being rolled and put in a box, drawn), the line `new.ask` spoken, two equal seals (Start again, Keep my story). The first-focused one is Keep.

**S13 Ending** — the whole scroll rolled open to the Great River panel, all lanterns lit and the supper bridge with the procession on it, a vermilion "done" seal stamped on the paper corner; three equal seals: Stay and look, Free play, Home.

### 6.10 Motion list

| Name | What | Timing |
|---|---|---|
| nail | piece settles after release | 120 ms ease-out, 2 px overshoot |
| peg swell | peg grows to r 12 near the finger | 100 ms |
| refuse | live piece fades and slides back | 220 ms |
| lift | piece rises 6 px, seal fades in | 140 ms |
| walk | traveller along the road, 1.1 ken/s, 2-frame leg swing 0.5 s | min 3 s |
| bend | pose interpolation between stations | per frame (linear in s) |
| bow | squeezed piece bows | 160 ms ease to target |
| relax | bridge returns to rest | 300 to 400 ms ease |
| lacquer | vermilion brush sweep along pieces in step with the walk | 3 s, then a 600 ms shine |
| stamp | seal press | 160 ms: scale 1.15 to 1, 3 degrees of rotation, ink bleed ring |
| lantern light | a flame grows, then flickers | 600 ms then 3 s loop |
| waves | rows slide and bob | 18/12/9 s linear, 4 s sine |
| mist | bands drift | 0.5 px/s |
| particles | petals, leaves, rain, fireflies | per 6.4 |
| tama wiggle | tail swish | 2 s |
| talk slip | slip rises 12 px and fades in; text appears whole (no typewriter) | 180 ms |
| scroll pan | momentum then a 240 ms settle to the panel | |

Everything uses `loop` and `ease` from `src/kit/motion.js`, runs at 60 fps with the frame clamped by `MAX_FRAME_MS`, pauses on `visibilitychange`, and is replaced by the still version under `prefers-reduced-motion`.

### 6.11 Transitions

A **block-print wipe**: a vertical band of paper, torn on the leading edge and with an ink-gradient trailing edge, sweeps across the whole viewport left to right (top to bottom in portrait) in 360 ms, covering the old scene; the new scene is built behind it (from the baked cache) and the band sweeps off the same way in 320 ms. Under reduced motion: a 120 ms cross-fade. Between a puzzle and its resting scene or opener: the wipe. Within a scene (talk lines, hint rungs): no wipe.

### 6.12 Icon, favicon, hub tile, manifest

- **App icon** (`scripts/make-icons.mjs`, which currently draws the beige style and must be rewritten): 512 by 512, indigo-to-Prussian vertical bokashi ground (`#1D2B63` to `#0F3A5F`), a vermilion sun at (360, 150) r 62 with a pink halo ring, a foam-claw wave across the bottom third in rice white with `--key` keylines, a vermilion **taiko arch bridge** (an arc from (70, 330) to (442, 330) with rise 120, thickness 26, two short railing posts, keyline 6), and a small vermilion seal square (52 px) at the bottom-right with a white arch. The maskable icon draws the same inside the central 80%. Outputs: `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/apple-touch-icon.png` (180).
- **Favicon** (`public/favicon.svg`): `<svg viewBox="0 0 64 64">`: indigo rounded square r 12, a vermilion arc `M8 44 Q32 14 56 44` stroke 7, a rice-white wave line `M6 52 q6-6 12 0 t12 0 t12 0 t12 0` stroke 3.
- **Hub tile** (`meta.js`, 160 by 150): exactly this, in the new style:

```svg
<svg viewBox="0 0 160 150" aria-hidden="true">
  <defs>
    <linearGradient id="bbsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D2B63"/><stop offset=".55" stop-color="#2D6A9F"/><stop offset="1" stop-color="#F2B8A6"/></linearGradient>
    <clipPath id="bbclip"><rect x="4" y="4" width="152" height="142" rx="10"/></clipPath>
  </defs>
  <rect x="4" y="4" width="152" height="142" rx="10" fill="url(#bbsky)"/>
  <g clip-path="url(#bbclip)">
    <circle cx="120" cy="47" r="14" fill="#F2B8A6"/><circle cx="116" cy="43" r="14" fill="#D9432A"/>
    <path d="M0 106 C34 96 58 98 82 106 S130 114 160 104 V150 H0 Z" fill="#0A2742"/>
    <path d="M10 122 q3-15 21-11 q-9 1-8 8 q4 1 6 5 q-8-4-19-2 Z M58 130 q3-15 21-11 q-9 1-8 8 q4 1 6 5 q-8-4-19-2 Z M104 122 q3-15 21-11 q-9 1-8 8 q4 1 6 5 q-8-4-19-2 Z" fill="#F4EEDC" stroke="#0B1430" stroke-width="2" stroke-linejoin="round"/>
    <path d="M22 102 Q80 44 138 102" fill="none" stroke="#0B1430" stroke-width="14" stroke-linecap="round"/>
    <path d="M22 102 Q80 44 138 102" fill="none" stroke="#D9432A" stroke-width="9" stroke-linecap="round"/>
    <path d="M46 80 V100 M80 68 V100 M114 80 V100" stroke="#0B1430" stroke-width="4" stroke-linecap="round"/>
    <rect x="120" y="112" width="26" height="26" rx="3" fill="#D9432A" stroke="#0B1430" stroke-width="2.4"/><path d="M125.5 130 Q133 119 140.5 130" fill="none" stroke="#F4EEDC" stroke-width="2.6" stroke-linecap="round"/>
  </g>
  <rect x="4" y="4" width="152" height="142" rx="10" fill="none" stroke="#0B1430" stroke-width="3"/>
</svg>
```

- `manifest.webmanifest`: `name` "Bridge Builder", `short_name` "Bridge", `description` "Mend the river road with planks, ropes and bamboo, one bridge at a time.", `background_color` `#0F3A5F`, `theme_color` `#1D2B63`.
- `index.html`: `<meta name="theme-color" content="#1D2B63">`, the description meta the same as the manifest, `html, body { background: #0F3A5F; }`.
- `README.md`: new title paragraph, what the game is, the six chapters, how to run tests and the gate, where the design is (`docs/DESIGN.md`).

---

## 7. Sound specification

### 7.1 Principles

All sound is synthesised through the shared mix (`audio.tone(...)` and `withMix(audio, (ctx, dest, time) => ...)` from `src/sound.js`); `audio.unlockFromGesture()` on the first tap. Quiet: every cue peak gain is 0.04 or less, the ambient bed 0.012. A **sound** switch (a speaker seal, in the grown-ups' note and on the title) turns off everything except the voice; a separate **voice** switch turns off speech. Both saved. The game is fully playable silent. The palette is **wood, water, koto and a distant shakuhachi breath**, in the pentatonic yo scale on D (D, E, G, A, B) so nothing can clash.

### 7.2 Cue table

| Cue | When | Recipe |
|---|---|---|
| `clack` | piece nailed | `tone` sine 164 to 92 Hz, 0.09 s, gain .042; plus triangle 308 Hz 0.045 s at +0.014 s (.018); plus a noise tick (white noise through a 2.4 kHz band-pass, 0.02 s, .012). Gate at 80 ms so a fast finger cannot stack it. This is the old `playClack`, kept |
| `lift` | piece lifted | sine 274 to 190 Hz, 0.08 s, .02 |
| `peg` | peg selected | sine 587 Hz 0.05 s .008 |
| `tock` (refuse) | illegal drop | triangle 130 Hz 0.07 s .02 |
| `creak` | a piece goes over 0.7 use (once per piece per 420 ms) | triangle slide from 190 + 320 use down to 80 Hz, 0.18 s, gain .016, plus a sine an octave below at +0.02 s (.01) |
| `hum` | while a piece is above 0.6 | a quiet sine at 196 + 80 use Hz, gain .006, fades in 120 ms and out 300 ms: the sound of strain, rising as it strains |
| `step` | traveller's steps | soft geta ticks: noise 2.5 kHz band-pass 0.015 s, .01, at 2 Hz |
| `brush` | lacquer sweep | pink noise through a band-pass sweeping 3 kHz to 700 Hz over 3 s, gain .012 |
| `stamp` | seal press | sine 90 Hz 0.15 s .03 with a noise thump 0.03 s |
| `lantern` | lantern lit | koto pluck chord of D5, G5, B5 arpeggiated 0.12 s apart (below) |
| `pluck` | koto note | Karplus-Strong: a 5 ms noise burst into a delay of 1/f with feedback .94 and a 3 kHz low-pass, gain .03, 1.4 s decay (build with `withMix`: `createDelay`, `createBiquadFilter`, `createGain`) |
| `breath` | chapter opener, ending | shakuhachi-ish: sine on D4 or A3 with a band-passed noise layer (900 Hz Q 4) at 15%, slow attack 0.6 s, release 1.2 s, gain .012, vibrato 5 Hz depth 4 Hz after 0.5 s |
| `river` (ambient) | all scenes except title and storm | looping noise buffer low-passed at 420 Hz with a slow filter LFO (0.07 Hz, 120 Hz depth), gain .012 (this is the existing `playCreek` idea, made a continuous bed that fades 800 ms in and out) |
| `rain` (ambient, storm) | S6 and the storm puzzle only | noise high-passed at 1.8 kHz, gain .014, plus river; stops at the morning line |
| `chime` | word seal tapped, chapter lantern jump | sine A5 0.4 s .012 |
| `tama` | Tama wiggles | a tiny triangle glide 880 to 1100 Hz 0.12 s .008 |
| `page` | block-print wipe | noise sweep 600 to 2000 Hz 0.3 s .008 |

Chapter beds add one pluck phrase every 20 to 40 s (a random walk on the yo scale, 3 notes, soft), only while the page is visible and nothing is being spoken. Nothing ever plays over a line of speech louder than .006.

### 7.3 Voice

Every instruction and story line in section 2 is spoken with `voice.speak(text, { who })` (never awaited by any logic), at most one line at a time (`voice.cancel()` before the next), and also shown. Tap the speech slip or its speaker icon to repeat. `voice.prepare([...])` is given the next puzzle's lines when its opener appears, and the hint lines when the board opens. **No game state, timer or button may wait for speech to end**: the gate blocks `.onnx` and `.wasm`, so in the test the voice falls back to the system voice or silence, and play must proceed regardless.

### 7.4 The grown-ups' note (text, final)

- **What this teaches.** Span and support, why triangles are strong, what squeezing (compression) and pulling (tension) do to a piece, how an arch pushes sideways and a rope can hold it, how a cable can hold a road. And patience: a bridge that bends is information, and mending is part of building.
- **One question to talk about.** "Where on the bridge was the work hardest? How could you tell?"
- **One thing to do away from the screen.** Build a bridge from books and a ruler. Press it gently with one finger to find the weakest spot. Add a triangle of card and press again.
- **Credits.** Pictures and music are drawn and made by code in the style of Japanese woodblock prints. Fonts: Shippori Mincho and Andika (SIL Open Font Licence). `VOICE_CREDIT` ("The voices are made by a computer (Supertonic 3).").
- Two switches (sound, voice) and "Begin the story again".

### 7.5 Narrator entry

In `src/voice/speakers.js`, add to `NARRATORS`:

```js
'bridge-builder': { voice: 'F4', speed: 0.78, pitch: 1 },
```

F4 is a preset no cast member uses (the cast uses F1, F2, F5, M1, M4), so Old Sagi never sounds like a villager. Listen to it once on the real engine before committing; M2 is the free alternative. This is the only change allowed outside the game folder besides the font and service-worker paths, the icons and `package.json`.


---

## 8. Save schema and migration

### 8.1 The new payload

One storage key, unchanged: **`sparkle-bridge-builder`**. The code must contain this string literal exactly once and **no other string literal that starts with `sparkle-`** anywhere under `src/games/bridge-builder/` (the gate scans every `.js` file there for `'sparkle-...'` and writes broken values into each key it finds). CSS class names and ids must not start with `sparkle-`.

```jsonc
{
  "v": 2,
  "started": true,                    // she tapped Begin at least once; Continue vs Begin
  "at": { "stage": "build",           // prologue | open | build | rest | ending
          "chapter": 3,               // 1..6
          "puzzle": "a-truss-for-the-cart",   // an id, or null (prologue, open, rest, ending)
          "replay": null,             // a DONE puzzle id while she is improving or replaying it (from the scroll or after the ending), else null
          "talk": 0 },                // index of the talk line being shown, 0..60
  "done": ["first-plank", "stones-in-the-stream"],   // puzzle ids, unique, in order
  "bridges": { "first-plank": [["p","L","S"],["p","S","R"]] },  // last passing structure per solved puzzle
  "draft": { "puzzle": "a-truss-for-the-cart", "members": [["p","L","D1"]] },   // the open puzzle, or the replay puzzle; or null
  "storm": null,                      // after the storm scene starts: { "fixed": [...], "pile": {...}, "solution": [...] } (4.3), else null
  "choices": { "first": null, "note": null, "mended": false, "lantern": null },
  "words": ["span"],                  // word seals earned, in order
  "free": { "width": 6, "creek": "shallow", "who": "audrey",
            "draft": [["p","0,0","1,0"]], "shelf": [], "next": 1 },
  "settings": { "voice": true, "sound": true },
  "welcome": false                    // true once, after a migration that kept old bridges
}
```

- Members are `[kind, a, b]` with kind one of `p b r i` (plank, beam, rope, bow) and `a`, `b` peg ids as strings (puzzle ids as in section 4; Workshop ids are `"x,y"` in ken). Max 60 members per structure, ids 1 to 12 characters.
- `shelf` items: `{ id: "k1", width, creek, who, members, passed }`, at most 12.
- `choices.first` is `"daddy"` or `"bella"`; `note` is `"carried"`, `"kind"` or `"hello"`; `lantern` is `"luke"`, `"olivia"` or `"both"`.
- **Autosave** after every placement, lift, undo, hint step, Try result, choice, talk advance, scene change, setting change, Workshop change. Writes are synchronous `localStorage.setItem` inside `try/catch`; if storage throws, the game keeps running from memory and says nothing.
- **Nothing in the save is a score, count of tries, time or streak.**

### 8.2 Sanitising on load (never throws, never blocks play)

`parseSave(raw)` returns a complete valid session or a fresh one:
1. Not a string or not valid JSON: fresh. (The gate writes `'{"v":99,"x":[1,'`.)
2. Not an object: fresh.
3. No `v` (a number): treat as the **legacy** payload and run `migrate(raw)` (8.3).
4. `v` of 2 **or greater**: read the known fields best-effort (the gate writes `{"v":2,"chapter":"zz","done":7,"progress":null}` and expects a clean fresh game, not an error). Field by field:
   - `done`: array of known puzzle ids, unique; otherwise `[]`. Then keep only the **longest prefix** that follows the story order (P1, P2, ...); a puzzle cannot be done before its predecessors.
   - `at`: `chapter` an integer 1 to 6, else the chapter of the first puzzle not done; `stage` one of the five, else `build` if started else `prologue`; `puzzle` must be the first not-done puzzle (clamped); `talk` an integer 0 to 60.
   - `bridges`: only for ids in `done`; each structure must pass `legal` for every member, stay inside that puzzle's pile, and have no duplicate pair; the solver is **not** run at load (cheap load); the first time the bridge is drawn on the scroll it is solved once, and if it does not pass it is quietly dropped (then P-n remains done, its drawing falls back to the stored solution).
   - `at.replay`: kept only if it is the id of a done puzzle (and `at.stage` is `build`); otherwise null.
   - `storm`: members must be legal on P7's pegs and the pile must equal the count of the solution pieces; otherwise null (it is then recomputed from `bridges['a-truss-for-the-cart']` or the canned solution when the storm scene is next entered).
   - `draft`: its `puzzle` must be the open puzzle, or `at.replay`; members legal and inside the pile (members that do not fit are dropped one by one, in order); `fixed` pieces never appear in a draft.
   - `choices`, `words`, `settings`, `free` (`width` clamped 4 to 8, `creek` one of two, `who` a known traveller id else `audrey`, members legal on the lattice, `shelf` up to 12, `next` an integer 1 to 99999).
   - Unknown keys are dropped.
5. A chapter start (`stage: open`, `rest`) is kept only if `done` supports it (rest of chapter n needs all of that chapter's puzzles done); otherwise it is recomputed from `done`.

### 8.3 Migration from the current save (the unversioned payload)

The current payload is `{ done: [jobIds], drafts: { [jobId or "free"]: members }, freeWidth, traveler, book: [...up to 6], next }` where a member is `{ id, kind: beam|plank|rope|post, a: {col,row}, b: {col,row} }`, jobs are `goat, apples, gully, long, boat`, the free grid is `cols` by 4 with the deck on row 2 and the creek bed on row 0.

**What survives**
- **Kept bridges (`book`)** become Workshop shelf prints (up to 12 in all), oldest first. Conversion: `x = col`, `y = row - deckRow` (deckRow 2 for free and for `goat`, `apples`; 3 for `gully`; 0 for `long`, `boat`), `post` becomes `beam`, ids dropped; width is `clamp(banks[1] - banks[0], 4, 8)` (free ones use their own `width`); `creek` is `shallow` when the old job had a bed, else `gorge`; members that land outside `x 0..W, y -2..3` are dropped; `passed: false` until the first time it is shown, when it is solved once (a pass marks its seal). The traveller maps `goat` to `audrey`.
- `freeWidth` (clamped 4 to 8) becomes `free.width`; `traveler` (`audrey, mommy, daddy, mia, luke`; `goat` becomes `audrey`) becomes `free.who`.
- `drafts.free` becomes `free.draft` (same conversion).

**What does not survive, on purpose**
- `done` (the old jobs are gone and do not map to the new story; **no story puzzle is ever marked done by a migration**) and the per-job drafts.

After a migration `started` is false (the title shows **Begin**, not Continue), `welcome` is true: the title shows once the line "Welcome back. Your old bridges are in the Workshop." (spoken; `welcome` is reset after it has been shown), and the Workshop shelf holds the old bridges. The new payload is written back at once, so the migration runs only once. The legacy payload is not kept.

### 8.4 New game

`New game` is on the title only when `started` is true. It asks once (S12, voice line `new.ask`). On yes it resets `started, at, done, bridges, draft, choices, words, welcome` and **keeps `free` (the Workshop and its shelf) and `settings`**. The confirm says so in its picture (the scroll goes in the box; the Workshop prints stay on the wall).

### 8.5 Reload mid-puzzle

On load with `at.stage = "build"` the board opens on that puzzle with `draft.members` placed, the selected material reset to the first in the rack, the undo stack empty, the hint rung 0, no crossing in progress. `Continue` on the title shows the puzzle's name on a slip under the seal ("The Mill Stream, bridge 2").

---

## 9. Module plan and test plan

### 9.1 What the repository looks like

```
src/games/bridge-builder/
  meta.js            hub tile (6.12), id, name "Bridge"
  game.js            mount(root, api) -> mountGame; installs window.__sparkleTest
  main-loop.js       scenes, wipes, the single rAF loop, visibility pause
  state.js           the store: scene, story cursor, board, rack, crossing, undo; pure reducers + subscribe
  story.js           chapters, every line of 2.5 keyed by id, speaker ids, word seals, choices
  puzzles.js         from docs/proto/puzzles.mjs (data) plus `who`, `carries`, per-puzzle line keys
  truss.js           from docs/proto/truss.mjs (the solver, unchanged)
  storm.js           storm(base, members) from docs/proto/verify-lib.mjs
  rules.js           legal(), place(), lift(), pair rule, pile, grade, snap radius, free-play lattice
  verdict.js         reason chosen from a solver result (3.4.1), the exaggeration (3.1), stress -> tint, bow, chevrons
  hints.js           the three-rung ladder (3.6) and the idle helper timers
  save.js            the schema, parseSave, migrate, saveSession, loadSession (8)
  layout.js          fit rule, pan mode, board <-> screen transforms (3.8)
  input.js           pointer gestures: peg drag, tap-tap, lift seal, poke, pan, multi-touch safe
  sound.js           the cue table of 7.2 on audio.tone / withMix
  test-hook.js       window.__sparkleTest (9.5)
  art/
    palette.js defs.js (filters, patterns) bake.js (offscreen bake and cache) paper.js
    sky.js terrain.js water.js wave.js mist.js particles.js
    pieces.js (planks, beams, ropes, bows, pegs, ghost, lacquer) rocks.js
    people.js (characters and states) seal.js (hanko buttons) slip.js (frames) icons.js
    scenes.js (one function per scene of 6.9) lantern.js map.js (scroll)
  view/
    title.js talk.js choice.js board.js rack.js map.js workshop.js grownups.js confirm.js pause.js
  game.css           only layout and the type; art lives in SVG
scripts/play.mjs     the gate script (9.6)
scripts/make-icons.mjs   rewritten (6.12)
docs/DESIGN.md       this file
docs/proto/          reference solver, data and study; keep as tests' fixtures (9.3), the study files can go after the build
test/                the tests of 9.3
```

Keep under about 5,500 lines of JS in all; total JS well under 900 kB (expect about 150 kB: no physics engine, no runtime dependencies).

### 9.2 What goes

- Delete from `src/games/bridge-builder/`: `art.js`, `jobs.js`, `layout.js` (old), `lines.js`, `logic.js`, `physics.js`, `play.js`, `view.js`, and the old `save.js` and `sound.js` bodies (rewritten), `game.css` (rewritten). `game.js`'s dev shortcut (`?bridge=`) is replaced by `?puzzle=<id>` and `?scene=<name>` (dev only, `import.meta.env.DEV`).
- Delete `src/kit/physics.js`, `src/kit/wood.js` and their tests `test/kit-physics.test.js`, `test/kit-wood.test.js`. Keep `kit/motion.js`, `kit/touch.js` and their tests.
- Delete the `matter-js` dependency from `package.json` and `package-lock.json` (and run `npm install` to refresh the lock).
- Delete `test/bridge-builder.test.js` (rewritten, 9.3), `public/fonts/fredoka-700.woff2`, `public/fonts/OFL.txt`, and the Fredoka font face and family name in `src/style.css`; replace the whole `:root` palette block (beige variables) with the palette of 6.1.
- `public/sw.js` REQUIRED: replace the Fredoka path with the three new font paths.

### 9.3 Test plan (`npm test` = `node --test`)

All run without a browser. Fixtures come from `docs/proto` (promote the data, keep the proto folder until the build is accepted).

| Test file | What it asserts |
|---|---|
| `truss.test.js` | a plank over span 1 passes with a train of 1 and use about 0.45; over span 2 fails; a post under a joint holds; a square of beams folds (huge sag) and a triangle does not; a rope pushed goes slack (and a slack-aware second solve); a 3-ken beam fails where a 1-ken beam carries the same load (Euler); a bow arch with pinned feet carries a cart and with soft feet and no tie fails; the tie fixes it; results are identical across 3 runs (determinism); the solver never returns NaN for any puzzle's empty structure or for a random subset of candidate pieces (fuzz, 2,000 sets) |
| `puzzles.test.js` | every puzzle in the file validates (ids unique, pegs unique, start and end exist, pile known); the section 4.1 assertions: solutions pass inside the 90% bands and the pile and `legal`, traps fail at 125% or have no road; difficulty strictly non-decreasing along the list with the final puzzle at 10; at least 12 puzzles in at least 4 chapters; every chapter has at least one puzzle; every `who` is in `cast.js` |
| `storm.test.js` | the rule of 4.3 on the three stored P7 solutions: the damaged bridge has no road and restoring the removed pieces passes; the fallback when no bridge is saved; the pile equals the removed pieces |
| `rules.test.js` | the chain laid when a drag passes through pegs (P1 `L` to `R`, P14 `F1` to `F2`; one undo step; refused whole if the pile is short), reach, road pegs only for planks, grade, no peg in the line (0.12 ken), one piece per pair, fixed pieces cannot be lifted, pile counts, undo of a placement and of a lift, snap picks the nearest peg inside max(0.45 ken, 32 px), the Workshop lattice (rock columns, bed row, road row) |
| `verdict.test.js` | the reason priority of 3.4.1 on prepared results (gap, steep, slide, sway, squeeze, pull, slack, sag); tint and bow functions are monotone in use; exaggeration formula and clamp |
| `hints.test.js` | for every puzzle, from an empty board, rung 1 then 2 then 3 repeated places the stored solution in order and the board passes; with a wrong extra piece present nothing she placed is removed and the pile-empty case lifts the least stressed non-solution piece; the ladder resets on a change; the idle helper fires at 25 s and at most twice (fake timers) |
| `save.test.js` | fresh on bad JSON, on non-objects, on the gate's two broken payloads; round trip; every field's clamp; prefix rule for `done`; `draft` of another puzzle dropped; members that do not fit dropped; **migration**: a sample legacy payload (including a `post` and a job bridge on `gully`) becomes the expected shelf prints, `started` false, `welcome` true, `done` empty, and writing back removes the legacy shape; `v: 99` valid JSON reads known fields; storage that throws on `getItem`, `setItem` and `removeItem` leaves the game running; only one `sparkle-` string literal exists in the game folder (a test greps for it) |
| `story.test.js` | every line is at most 14 words (normal lines 12, the longest allowed are listed); every speaker is `narrator`, `audrey` or in `CAST`; every key referenced by a puzzle, chapter or choice exists; word seals have exactly one sentence each; no emoji; the prologue has 5 panels |
| `layout.test.js` | for the ten iPad views of the old `IPAD_VIEWS` plus 390 by 844, the board fits or pan mode is on and px per ken is at least 64; the Home seal is at the same corner on every screen; all targets at least 64 px (main at least 84) |
| `fonts.test.js` | every path in `public/sw.js` REQUIRED exists in `public` (or is `/`, `/index.html`, or the stamped assets after a build); the three font files exist with their licence texts; no `Fredoka` string remains in `src` or `public` |
| `audio-session`, `press`, `kit-motion`, `kit-touch`, voice tests | unchanged |

Run `node docs/proto/verify.mjs` in the same CI step (or import it); it must print `all puzzles verified`.

### 9.4 Viewports to check by eye (screenshots, every round)

1024 by 768, 768 by 1024 (the gate's four cells), 1366 by 1024, 744 by 1133, 1133 by 744, 820 by 1180, and 390 by 844 (pan mode). On each: the title, the prologue panel 3, a chapter opener, the board for P3, P7, P13, P15 with and without a traveller mid-crossing, a stressed bridge, a failed crossing, the scroll map at 3 panels, the resting scene, the Workshop, the grown-ups' note. Read the pictures. Fix what you see. Repeat at least four times.

### 9.5 `window.__sparkleTest` (read-only, never changes play)

Installed in `game.js` (always, not only in dev). It returns data and screen positions; it has no setters and no `click`.

```js
window.__sparkleTest = {
  state() {          // plain JSON, safe to call at any time
    return {
      screen,        // 'title' | 'talk' | 'choice' | 'board' | 'rest' | 'map' | 'workshop' | 'pause' | 'grownups' | 'confirm' | 'ending'
      chapter, puzzleId, stage,
      talk,          // null or { index, total }
      members,       // [[kind,a,b], ...] on the board now (not fixed ones)
      fixed,         // [[kind,a,b], ...] the puzzle's fixed pieces
      pile,          // { plank, beam, rope, rib } remaining
      selected,      // 'plank' | 'beam' | 'rope' | 'rib' | null
      busy,          // true during a crossing, a wipe, or a placement animation
      verdict,       // null or { ok, reason, sag, worstUse }
      solved,        // true when the open puzzle has passed
      done,          // puzzle ids done
      hasSave, canContinue, started,
      hintRung, voiceOn, soundOn,
    };
  },
  solution() {},     // stored solution 1 of the open puzzle as [[kind,a,b], ...] in hint order, road first
  pegPoint(id) {},   // { x, y } client pixels of a peg's centre, or null (puzzle ids, or "x,y" in the Workshop)
  rackPoint(kind) {},// { x, y } client pixels of a rack seal
  button(name) {},   // { x, y } client pixels of a named seal, or null: begin continue new confirm-new keep-story
                     // talk-next skip try undo hint home scroll next stay free workshop word:<id> choice:<n> grownups
};
```

Positions are always the centre of the visible control (after layout, pan and scale), so a test taps exactly where a finger would.

### 9.6 `scripts/play.mjs` (the gate contract)

The gate imports `play({ page, shot, reload, assert, tap, drag, viewport, browser })` and requires it to **return `{ solved, continued, reset }` with `solved >= 2`, `continued: true`, `reset: true`**. `tap(x, y)` and `drag(x1, y1, x2, y2, steps)` use the mouse (the page uses pointer events, so both work). It runs in four cells in parallel (Chrome and WebKit, landscape and portrait), with the service worker blocked, and `.onnx`/`.wasm` aborted, so speech may not load: **no step may wait on speech**. Any 4xx response, any external request and any page error fails the cell. The whole gate has 6 minutes; one cell needs about 90 s.

Algorithm (all waits are `waitFor(fn, 8000)` polling `__sparkleTest.state()` every 100 ms; all taps use the positions the hook returns):

1. Wait for `__sparkleTest`. Assert `screen === 'title'` and `hasSave === false`. `shot('title')`.
2. Tap `button('begin')`. Loop: while `state().screen === 'talk'` tap `button('talk-next')` (prologue 5 panels, then the chapter opener). `shot('prologue')`.
3. **Solve puzzle 1** (`first-plank`): wait `screen === 'board'`, `puzzleId === 'first-plank'`. For each member of `solution()`: select its kind (tap `rackPoint(kind)` if `selected !== kind`), then **drag** from `pegPoint(a)` to `pegPoint(b)` with 12 steps; wait until `members.length` grows. `shot('board')` once half built. Tap `button('try')`; wait `solved`; `shot('solved')`. Tap `button('next')`.
4. **Solve puzzle 2** (`stones-in-the-stream`): this time place pieces by **tap, tap** (tap peg a, tap peg b) to prove both gestures. Try, wait `solved`.
5. Return to the board for puzzle 3 (tap `next` and talk through any lines). Place **one** member only (so there is a half-built board). `shot('half')`.
6. `await reload()`. Wait for the title: assert `canContinue === true`. Tap `button('continue')`; wait for `screen === 'board'`; assert `puzzleId` equals the one before the reload and `members.length === 1` (the half-built board came back). `continued = true`.
7. Do not tap Home (it leaves the page for the hub). `await reload()` again, then on the title tap `button('new')`; assert `screen === 'confirm'`; tap `button('confirm-new')`; wait for `state().screen === 'title'` and `state().started === false` and `done.length === 0`. `reset = true`. `shot('end')`.
8. `return { solved: 2, continued, reset }`. Total assertions use `assert(cond, message)`.

For portrait cells (768 by 1024) the same code works because the hook gives pixel positions. Keep each wait under the gate's per-command limits and take no more than 12 screenshots.

### 9.7 Gate and other checks the build must pass

- `npm run build && node ~/git/sparkle-studio/qa/gate.mjs bridge-builder` (add `--quick` for one Chrome cell). The gate fails on: a page that scrolls, 4xx responses, external requests, a missing `scripts/play.mjs`, a service worker that does not activate (a missing REQUIRED path), an empty `#app` after broken or throwing storage, a missing COEP header, and offline reload that is empty.
- The gate's **warnings** (targets under 60 px, off-screen buttons) are to be read and fixed too; pegs are `button` elements with a 64 px hit box (overlay), so on the 8-ken board at 80 px per ken neighbouring boxes overlap by design (the nearest peg wins).
- **Gate review:** I read `qa/gate.mjs` and found nothing wrong with it. Two things the engineer should know: it writes broken values into **every** `'sparkle-...'` literal in the game folder (so keep one), and its `drag` helper steps with `page.mouse` (mouse pointer events), so touch-only handlers would fail it; the game uses pointer events, which is correct.

---

## 10. Build order and risks

1. Promote the solver and data; write `truss.test.js`, `puzzles.test.js`, `storm.test.js` first. They are the contract.
2. Save, rules, verdict, hints (pure, tested).
3. The board with plain flat art (boxes and lines) so the interaction can be felt on a real iPad before any painting. Tune `snap`, `lift`, `poke` here.
4. `play.mjs` and the gate on the flat build. Keep it green from here on.
5. Art in this order: palette, defs and bake, the Ch1 scene, pieces and pegs, the characters, seals and slips; then one chapter world at a time (6.4). After each: screenshots, look, fix. Four rounds minimum.
6. Story (talk, openers, choices), the scroll map, the Workshop, the grown-ups' note, sound.
7. Icons, manifest, README, service worker paths, fonts.

Risks and the choices already made:
- **SVG filters on an iPad.** Baked once per scene and size; no per-frame filters; piece wobble is baked into symbols. If a bake takes over 120 ms on an old iPad, bake at 1x and upscale.
- **The solver's cost.** Largest puzzle: 9 road pieces, up to about 25 pieces in all, 30 stations: measured in the verifier at a few ms per station in plain JS. The Try result is computed in one go (under 100 ms) before the walk starts; the poke solves one station.
- **Suspension is floppy in a linear model.** That is why P14 uses a light walker and a sag limit of 0.5 and Sagi says so. The data teaches exactly that: a hanging bridge dips, and the dip is information.
- **Counts of alternatives** are what was printed in this session; if the engineer retunes any constant, re-run `docs/proto/verify.mjs --count` and update 4.1.
- Things I did not build (so they are not in the design): a scoring of efficiency (it would break the calm rule), multiple travellers in the story, any text input.


---

## 11. What the build changed in this design

The game was built from this file. These are the places where the build found the spec wrong or incomplete, and what is now true. Where this section and an earlier one disagree, this section wins.

**Voice (7.5).** `F4` is on the flat-voice list that `test/voice-speakers.test.js` guards (`M2`, `M3`, `F4`), and that test also asks for a speed of at least 0.75. Old Sagi is `{ voice: 'F3', speed: 0.76, pitch: 0.95 }`: the voice the other narrators use, a little slower and lower. No cast member uses `F3`, so she still never sounds like a villager.

**Solver constants (3.1).** `docs/proto/truss.mjs` does not export `GRADE` (the grade 0.5 is inline); `rules.js` holds `GRADE = 0.5`. `truss.js` itself is the prototype file, byte for byte.

**The story cursor (8.1).** `at.stage = "open"` means "the run of pictures before the board of the first puzzle not yet done" (the chapter opener, a choice, the storm, the first speech line); `at.talk` indexes into `preBeats(puzzleId)` of `story.js`, and `at.puzzle` is always that puzzle. What comes after a pass (the receiver's thanks, a choice's answer, the word) is not saved: the pass writes `done` and moves `at` on at once, so a reload after a pass lands on the next picture, never on a half-told one. The note-mending scene lives at the start of the chapter 5 resting scene (it reappears until `choices.mended`), so a reload cannot lose it. The lantern choice (C3) is asked when the ending is opened and its answer is shown once (`at.talk` 0 to 1).

**Sagi and Tama (6.7, 6.9 S4).** The banks of the long puzzles are only a few pixels wide on an iPad, so a heron "in the shallows" or a cat "on a post near Home" would stand on the bridge. They stand in the lower left foreground of the board, in front of the dark bank band, large and clear of every peg. The traveller waits at the start peg and the one who receives waits past the end peg.

**Layout (3.8).** The road sits at about 54 percent of the height (50 in portrait). Puzzles that reach far below the road (P4, P5, P13 to P15) get a smaller scale so that the sky still shows above the road; the lowest peg and the highest peg always stay on screen. The scale is capped at 150 px per ken. The tray is 134 px in landscape. Pan mode widens the stage and the live layer together and moves them as one.

**Reasons (3.4.1).** `slide` fires when a soft-ground peg has moved more than 0.15 ken (not 0.5) in the picture where the traveller stops. The traveller stops at the first station over the limit, not at the worst one, and at that moment the feet of P14 have only begun to creep. The walk stops 0.3 ken short, the bridge then eases to the failing station, so what she sees is the cause.

**The scroll (5.1).** A panel is one painting per chapter: the chapter's sky and hills, stepped land, a gap cut for each bridge she has built there, the bridge lacquered and a lantern on a post. In portrait the panels are 70 percent of the screen height (not 62) so that the scroll fills the page. Word seals show three letters (the first three of the word); tapping one speaks the whole sentence. Visiting a bridge zooms the scroll to it, the traveller who first crossed walks over once, and a press on the road pokes it exactly as on the board (the solver runs live at up to 30 Hz).

**The poke on the board (3.5).** After a pass only the poke works on the board (the bridge cannot be rebuilt while the Next seal is up); she can still lift nothing and place nothing there. The Workshop starts a new bridge as soon as she touches a piece after a pass.

**Workshop (5.3).** The Workshop's banks are drawn with one tall post on each side (for the anchors at the top of the lattice) and slabs only below the road. Controls sit in two columns (landscape) or two rows (portrait) and the board is laid out inside the space that is left. Prints on the shelf are drawn thin (a fifth of the board's thickness).

**Gate (9.6).** The gate cannot see `busy` when it is true during a pass; the hook reports `busy` as true only while a crossing is walking, a scene is being built, or a wipe is running, so `play.mjs` can press Next the moment the bridge has passed. `__sparkleTest.state().talk` carries a unique `id` per scene, because two single-line scenes in a row look identical otherwise.

**Art technique (6.3).** Heavy texture is baked into canvases through an `<img>` of a strict-XML SVG; every bake has a flat fallback. Cliff faces are courses of cut stone (each block a little lighter or darker, with a carved keyline), not plain strata. The live art (pieces, people, pegs) uses no filters; outline wobble is a seeded offset along the length of each piece. Paper grain is a normal-blend brown speckle, not `multiply`, which looks the same on this paper and costs less on an iPad.

**Not built, on purpose.** The mist band does not drift with a horizontal mask per frame (it slides one baked strip). Keyboard control of the Workshop controls is the default focus order of the seals.

**Found by playing it (second pass).**
- A choice ends a run of pictures: the talk before it is one scene, the choice is its own, and the talk after it is a new one, with `at.talk` counting beats across all of them. (The first build handed the whole list to one scene and the C1 choice never showed.)
- The Workshop has a Back seal in the place of Scroll. It returns to where she came from: the title, a resting scene or the ending. "Improve it" parks the half-built draft of the open puzzle and puts it back when she leaves the replay, by passing or by the Back seal of the scroll.
- Turning the iPad on a solved board keeps it solved (the lacquer, the Next seal) and does not move the story.
- Tapping the line in the tray, or the caption on the scroll, says it again.
- Migration (8.3) was checked against what the old game really wrote (`book` entries are `{ id, jobId, width, traveler, members }`, with the old rows `goat` 2, `apples` 2, `gully` 3, `long` 0, `boat` 0 for the road and a creek bed on every job but `long` and `boat`).
- The blossom branch of the title comes from the top left (the heron stands on the right); the reed worlds have no branch.

**Round 1 review (what is true now; this wins over everything above).**

- **Phone (390 by 844).** The board name is a one-line chip under the top bar (the ema plaque on larger screens). The rack, Try and the line of words sit in two rows. The grown-ups' note is a scroll region over a fixed footer of four seals. Resting buttons use short labels ("Look", "Next", "Free") with the long ones as accessible names.
- **Title (6.9 S1).** The name is a noren banner hung in the picture with a vermilion seal and the tagline (`art/banner.js`), swaying a little. The buttons sit on a dark lacquer tray (`trayStrip`), a wrapping 2 by 2 on a phone, with Continue's place written inside the tray. The speaker mutes sound and voice together. The welcome-back words are a small scroll beside Sagi, never over his face.
- **Chapter opener (6.9 S6).** A tall hanging strip at the right with the chapter number as a vermilion seal, the name one word to a line, the place under a vermilion rule. It sits below the sun or moon and never in the middle of the picture.
- **People (6.7).** One rig, drawn as colour blocks printed 1.6 px off a carved line (heavier on the silhouette than inside), kimono patterns (kasuri, asanoha, seigaiha, stripes), almond eyes without cheek dots, mitten hands with a thumb. Each person has their own height, hair, hat and thing carried (Audrey her mallet, Luke the note, Olivia the lantern, Bella the pot and her flute, Hugh a bucket, Mia a ribbon, Daddy the straw hat). Poses: idle, glad (cheer), think (hand to chin), point, bow, carry, wave, walk, sit. Talk lines choose a pose from the words (a thank or sorry bows, a question thinks, "look" points); the pause shows Audrey sitting; a traveller who has failed twice stands thinking.
- **Her scroll (5.1).** "My scroll" is `view/scroll.js`: washi between two wooden rollers (left and right on a landscape screen, top and bottom on a portrait one). A serpentine road from Asa to Yu, a river that swells into a pool and crosses the road at every crossing (14 crossings: the storm shares the cart truss site), a small lacquered print of each bridge she built standing on its crossing with a lantern on a post (low for Olivia's until the note is mended), place names on small tags with the chapter number, a dotted road ahead, and the words in a strip of paper tags below, whole words, each speaking its sentence. Tapping a bridge opens the closer look (`view/map.js` with `focus`), where Improve it lives. Only built crossings are drawn, so no empty chapter shows. `rowCounts` keeps the middle rows odd so the river can follow the road round each bend on the outside. The resting scenes and the ending still use the chapter panels.
- **Resting scene (2.7).** Three equal dark indigo seals with a vermilion icon (an eye, an arrow, a brush). The bridges are lifted 17 percent of the height and drawn at 72 percent of their width so Audrey and the travellers stand large on the banks beside them; the caption sits just above the seals.
- **Mending the note (2.5).** Olivia and Sagi stand on the banks of her own lacquered bow bridge. The three cards sit low in a row and Send waits until one is chosen.
- **Workshop (5.3).** The peg lattice is small pale dots that wake near a finger, a chosen peg or a piece, and are hidden in the empty sky. The chosen traveller shows a name. Twelve prints of 58 px fit the shelf.
- **Words (2.6).** "buckle" (and "compression", whose line ends chapter 2) is named only after she has watched a post bow (`seen.squeeze` in the save, set when a squeeze line is said). A save from before that field keeps what it has.
- **P4 (4.5).** One near rock `m` (the V of two short posts) and the two tall trap rocks. The second stored solution is gone.
- **Reasons (3.4.1).** "sway" is only chosen when the structure has a beam or a rope; the line falls back to the puzzle's own "sag" line. A dropped piece with no peg under it is cancelled quietly. A second finger never takes over a live drag. The kind "take your time" line follows the reason after 2.6 s instead of replacing it.
- **Save (8.1).** `seen: { squeeze }`; `at.resume` keeps the place she came from while she improves a finished bridge, and `at.replay` now survives a reload even after the story is done.
- **Icons (6.8).** Stay and look is an eye, Back and Close are a left arrow, the brush is a brush with an ink drop. Seals can take an icon colour.
- **Plates (6.8).** The puzzle name is an ema (wooden plaque), the action bar is an indigo noren strip, the title tray is lacquer, the opener is a hanging strip; cream paper is for body text only.
- **Sky (6.4).** A low road stands a tall pale range of hills behind it; the sun and moon are kept below the top buttons; the moon has soft maria, not crater strokes. Cliff faces take a warm wash on the lit side and the mill stream has a thin waterfall.
- **Modules and the test hook (9.1, 9.5).** New: `view/scroll.js` (her scroll, `mapGeometry`, `rowCounts`), `art/banner.js` (the title banner and the lacquer tray). `view/map.js` is now the resting scene, the ending and the closer look at one bridge (`focus`). `state().screen` is one of `title`, `talk`, `choice`, `board`, `workshop`, `scroll` (My scroll), `map` (the closer look), `rest`, `ending`, `mend`, `pause`, `grownups`, `confirm`. Button names added: `bridge:<puzzle id>` (a bridge on the scroll), `word:<id>`, `card:<n>` (a word card in the mend scene), `improve`, `back`, `close`.
- **Lines (2.5).** "Not a creak. The cart is over." and, in the Workshop, "Build a bridge. Then press Try." The P5 squeeze line is "Those long leans bow. Lean from the nearer ledge."

---

## 10. Round 2 revisions (binding, they replace anything above that disagrees)

- **3.3 pegs and the poke.** A press that starts a piece must be within `max(0.28 ken, 30 px)` of a peg (`GRAB.near`); once a first peg is chosen or a piece is being dragged, the second peg is caught within `max(0.45 ken, 32 px)` (`GRAB.far`). A press more than `max(0.2 ken, 22 px)` from a peg but on a plank is a poke. The poke is taught once, on P2, by a pulsing hand on the deck and the line "Press the road. Feel it bend." (`seen.poke` in the save).
- **3.6 hints and helpers.** The idle wiggle starts after 8 s on P1 and P2 (25 s elsewhere). P1 shows a looping hand that lays the first plank until she touches the board. The second hint rung is a vermilion dashed ghost that breathes, with a pointing hand on the first peg.
- **3.8 fit.** A puzzle may carry `lead` (ken of extra bank on the left, P15 has 2) for a queue. A board wider than the screen opens at its left bank, shows paper arrows at the edges and slides while a piece is held near an edge. Undo and the hint rung survive a turn of the screen.
- **5.3 Workshop.** Nothing is thrown away: a change of river that would drop pieces, or taking up a kept print, first puts the unkept bridge on the shelf (or, with a full shelf, holds it behind a Bring back seal, `free.lastDraft`).
- **6 art.** Lacquer is a glossy vermilion with a bright highlight and two gold lines; stress is an orange-coral wash on bare wood with bow and chevrons. Skies carry stepped bokashi bands with a hard top edge; cliffs carry wood grain; a washi fibre layer lies over every print. The people have a head a fifth larger, open eyes, cheeks, a real smile and fingers. Resting scenes and the ending put the words and seals on an indigo wave plate. The chapter banner is one line, sized by its text, and clears after about 3.6 s. Dialogs are ema plaques; the grown-ups note has two pages (notes, credits).
- **8 save.** `seen.poke`, `parked` (the story draft set aside during Improve) and `free.lastDraft` are saved and sanitised.
- **Words.** Lines say "beam" for the rack's Beam. Compression and tension are only ever said about what a piece is doing, never as a rule for every beam or rope.
