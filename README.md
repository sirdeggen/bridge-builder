# Bridge Builder

A calm bridge-making game for an iPad, in the look of a Japanese woodblock print. Two villages, Asa and Yu, stand on either side of a river. A flood took their bridge and every little crossing on the road between them, and the two children who started the quarrel have not spoken since. Audrey is the apprentice of Old Sagi, a grey heron who makes bridges. She mends the road one crossing at a time, from Asa to Yu, until the last bridge joins the villages for a lantern supper.

It is a standalone PWA (add it to the Home Screen for full-screen offline play), also launched from [Sparkle Games](https://sparkle-games.vercel.app). The Home seal returns to the launcher.

## What you do

You nail **planks, beams, ropes and bamboo bows** between pegs. The bridge is a real frame: a small solver bends it, squeezes it and pulls it, and every piece shows what it feels by colour and by shape. Nothing is ever lost. A bridge that sags is information: the traveller stops at the weak place, steps back, and you try again.

Six chapters, fifteen designed puzzles, each with one new idea:

1. **The Brook**: span and support. A plank bends, a post holds.
2. **The Mill Stream**: compression. Short beams stay strong, long ones buckle.
3. **The Gully**: triangles, the truss, and mending the bridge the storm hurt.
4. **The Cliffs**: tension, ropes that only pull, the cantilever, suspension.
5. **Moon Crossing**: the arch, its sideways thrust, and the tie that holds it.
6. **The Great River**: a pier halves the span, and everything comes together.

Every bridge she builds is drawn on her scroll exactly as she built it: a washi river map from Asa to Yu between two rollers, with the river crossing the road at every bridge. The **Workshop** (free play) is open from the first minute: any width of river, every material, any traveller, a shelf of kept bridges.

## Develop

```bash
npm install
npm run dev
```

## Test and build

```bash
npm test          # solver, puzzles, rules, hints, save and migration, story, layout, fonts
npm run build
npm run icons     # redraws the app icons (no dependencies)
```

The acceptance gate lives in the studio folder (`qa/gate.mjs`) and plays the game with real pointer input through `scripts/play.mjs`, which finds what to do next through `window.__sparkleTest`.

## Where things are

`docs/DESIGN.md` is the design and the art direction. `docs/proto/` holds the reference solver, the verified puzzle data and the art study. The game is in `src/games/bridge-builder/`: `truss.js` (the solver), `puzzles.js` (fifteen puzzles), `rules.js`, `verdict.js`, `hints.js`, `save.js`, `story.js`, `art/` (everything is drawn in code) and `view/`.

Fonts: Shippori Mincho and Andika (SIL Open Font Licence, in `public/fonts`). The voices are made by a computer (Supertonic 3).
