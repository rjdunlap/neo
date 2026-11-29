# Magnet Fishing: a Sink or Float level (definition)

Defined 2026-11-29 as slice E8 of the [energy and waves study](../deep-dives/subjects/energy-waves.md#build-slices-in-order), the material-test round its [overlap row](../deep-dives/subjects/energy-waves.md#candidates-and-overlap-decisions) and the [IDEAS row](../IDEAS.md) describe. Status: built 2026-11-29 (see [the game page](../games/sink-float.md)). *Magnet fishing* is **level 13** of Sink or Float (`src/games/sink-float/`), not a new game. The tank, the water, the guess buttons and the evidence question of level 10 stay. What is new is a magnet on a fishing line that she lowers onto named samples resting on the bottom of the tank.

**Fun action and purpose:** three or four samples lie on the sand at the bottom of the tank. For each one she guesses whether the magnet will pick it up, then lowers the magnet onto it: a steel washer clicks onto the magnet and rides up to the "picked up" tray; an aluminum spoon, a copper wire, a wooden block or a shell stays where it lies. At the end of each round she answers one question from what she saw: two shiny metal things, which one did the magnet pick up? The learning goal is that a magnet test sorts things by what they are made of, that not every metal is picked up, and that the answer comes from the test, not from how a thing looks. Anchors (opened in the study):
- Head Start P-SCI 1–6: observe, compare, predict, investigate and use results.
- NGSS 3-PS2-3, the magnet–material half only: a magnet attracts some materials and not others. Here the magnet touches each sample on purpose so the result is plain; acting without contact, distance, poles and magnet–magnet tests are the later horizon, not this level.
- The American Chemical Society's *Metals and Magnetism* activity: steel is picked up by an ordinary magnet and aluminum is not, so samples must be named by material, not by object.

## Who owns it, and why Sink or Float

The study left one choice open: the round belongs in an existing observation or fishing activity rather than a second stand-alone fishing game, with the owner confirmed when this slice is selected ([decisions](../deep-dives/subjects/energy-waves.md#decisions-for-the-developer), decided on the developer's delegation 2026-10-23). This definition chooses **Sink or Float**:
- No fishing game exists, so a fishing owner would be a new game, which the study and READY line rule out.
- Photo Safari is a words and vocabulary game; its *Field notes* cases describe animals, not test materials.
- Sink or Float's own loop is the same meaningful action: a named thing, a free guess, a one-tap test with an honest answer, the result kept in view, and one evidence question (level 10's "which tank has the salt?"). AGENTS says to extend an existing game when the meaningful action is the same. Its skills (science, prediction, sorting) and land (Bubble Beach, a rock pool) already fit. Fishing things out of water with a magnet is the real activity the name comes from.

This reverses the [Sink or Float dive](../deep-dives/sink-float.md#what-makes-sense-here), which had kept Magnet Fishing out as "a different property with a different action (pull, not drop)". That objection is answered by keeping the two properties apart rather than mixing them: at level 13 nothing is dropped and nothing floats; every sample already lies on the bottom, and the question is only about the magnet. The dive's handoff bullet and its *Left out on purpose* line change in this same PR.

## The stated model (true, and simplified on purpose)

One rule, one spoken line and one picture: **this magnet picks up things made of steel; it does not pick up aluminum, copper, wood or shell.**
- Steel contains iron, which an ordinary magnet attracts strongly. Aluminum and copper respond far too weakly for an ordinary magnet to lift or visibly move them ([Exploratorium background](https://annex.exploratorium.edu/wsw/progress_snacks/diamagnetism_www/), cited in the study), so the honest words are "this magnet did not pick it up", never "not magnetic" or "has no magnetic response".
- The voice never says or implies that all metal sticks, and every round from the second on contains a metal the magnet does not pick up.
- Samples are named by material every time they are named: "a steel washer", "an aluminum spoon", "a copper wire". A spoon, key, coin or paper clip without a material is never a sample (Sink or Float's `key`, `spoon`, `coin` and `paperclip` things are not reused, and coins vary by country).
- Left out of the model: poles and repulsion, distance and strength, magnets through water versus air, and magnetising steel. Water plays no part in the result; the voice does not suggest it does.

## Band, ID and order

Pre-K and school, as **level 13** (the next free ID; 12 is lap's *One big thing*):
- `prek: { min: 4, max: 13, order: [4, 5, 9, 6, 13] }`: the new top of pre-K, after *Guess and test surprising things*.
- `school: { min: 5, max: 13, order: [5, 6, 9, 13, 7, 8, 11, 10] }`: after *Big and small*, the other "what it is made of decides" level, and before the design levels.

`SINK_PLANS` gains `13: { mode: 'magnet', count: 3, surprises: false, name: 'Magnet fishing: guess whether the magnet picks it up, then try it' }` (`count` rounds), and `SinkMode` gains `'magnet'`. The build checks how `rangeFor` reads a `max` above IDs that are not in `order` (12 is lap-only and must not appear in pre-K or school), that every existing pin stays valid, and that the step-down targets change only where 13 was inserted (pre-K's 13 steps down to 6; school's 7 now steps down to 13).

## The model in `logic.ts` (testable)

- `MATERIALS = { steel: true, aluminum: false, copper: false, wood: false, shell: false }` is the only place pickup is decided: `pickedUp(sample) = MATERIALS[SAMPLES[sample].material]`.
- `SAMPLES`, kept out of `THINGS`, each with a material and a spoken word: `washer` (steel washer), `nail` (steel nail), `clip` (steel paper clip), `alspoon` (aluminum spoon; Sink or Float's `spoon` thing keeps its key), `foil` (aluminum foil ball), `wire` (copper wire), `block` (wooden block), `shell` (shell). Eight samples, three of steel.
- **Rounds** (`MAGNET_ROUNDS`, a fixed shape; the seed picks which sample of each slot and the positions on the sand):

  | Round | Name | Samples | Evidence question | What it teaches |
  | --- | --- | --- | --- | --- |
  | 1 | Steel and not | one steel, the block, the shell | the steel one against the block or shell | The magnet picks some things up and not others. |
  | 2 | Two shiny metals | one steel, one aluminum, the block or shell | the steel one against the aluminum one | Shiny metal is not enough: the aluminum stayed. |
  | 3 | Three metals | two steel, the copper wire, one aluminum | one steel against the copper or aluminum one | Steel is what this magnet picks up. |

- `magnetRoundsFor(rng)` returns the three rounds. Every round has at least one sample picked up and one not; rounds 2 and 3 contain a metal that is not picked up; each evidence pair holds exactly one picked-up sample, and both were tested in that round.

## First round

1. **Meet the sample.** The first sample glows on the sand. "Here is the steel washer. Will the magnet pick it up?" (`sink.magnet-ask`, instructed; the exact lines are in *Voice lines* below). Two guess buttons, the existing size, show a magnet holding a washer shape and a washer left on the sand. The guess is free: no boing, no cost, either answer just says what she expects.
2. **Fish.** The magnet hangs from a short rod over the tank. After the guess she taps the glowing sample (or the magnet) and the magnet lowers on its line to touch it. Picked up: a click, the sample snaps to the magnet and rides up to the "picked up" tray on the bank (`sink.magnet-up`). Not picked up: the magnet touches, lifts away alone, a small puff of sand, and the sample slides to the "stayed" tray (`sink.magnet-stays`). Then `sink.right` or `sink.surprise` as at levels 3 and 6.
3. **The next sample** glows, until all three are tested. Both trays stay in view as the round's record.
4. **The evidence question.** The two samples of the evidence pair hop back to the middle of the bank, side by side. "Which one did the magnet pick up?" (`sink.magnet-which`). The right tap gets `sink.magnet-yes`, both return to their trays.

Rounds 2 and 3 run the same way; round 2's question opens with `sink.magnet-shiny`. After round 3, `sink.magnet-done`. The level finishes through `ctx.finish` after the third question: one sticker, help or no help.

## Voice lines

Each line carries a `{thing}` slot (the sample's word: "steel washer", "aluminum spoon", "copper wire", "wooden block", "shell") or the `{name}` slot, as Sink or Float's newer lines do, so none needs a rendered clip of its own and the build does not run the voice-clip renderer.

| ID | Line |
| --- | --- |
| `sink.magnet-ask` (instructed) | `Here is the {thing}. Will the magnet pick it up?` |
| `sink.magnet-up` | `The magnet picked up the {thing}!` |
| `sink.magnet-stays` | `This magnet did not pick up the {thing}.` |
| `sink.magnet-which` | `Which one did the magnet pick up, {name}?` |
| `sink.magnet-shiny` | `They are both shiny metal, {name}.` |
| `sink.magnet-yes` | `Yes, {name}! The magnet picked up the {thing}.` |
| `sink.magnet-wrong` | `The magnet did not pick up the {thing}. Look at the other one, {name}.` |
| `sink.magnet-hint` | `Look for the one that went up, {name}.` |
| `sink.magnet-done` | `This magnet picks up steel, {name}. Not every metal!` |

Before copying them the build checks that one line may carry both slots (or splits `sink.magnet-yes` and `sink.magnet-wrong` into a `{name}` line and a `{thing}` line). Every `{thing}` line puts "the" before the word, so no line needs "a" or "an".

## Mistakes, hints and accounting

- **Guesses and tests are never misses.** A surprise is an observation.
- **The evidence question is the only scored step**, as at level 10. A wrong tap gets the boing and a re-test: the magnet lowers onto the tapped sample again and lifts away alone, with `sink.magnet-wrong`. One miss per look; taps during the re-test count nothing.
- **The glow comes after two misses on one question:** the right sample glows and `sink.magnet-hint` counts **one hint**, at most one per question. The pause sheet's Show a hint does the same during a question without double counting, and during testing replays the instruction and counts nothing.
- **Adaptation** is the ordinary rule: three questions per level, so a smooth round has at most one miss and no hints. Help-assisted completion is not mastery.

## Layout and targets

Logical width never below 1024; landscape about 1024×768, portrait about 1024×1365, and an upright phone as Sink or Float plays now.
- **Samples** on the sand are tap targets at least 160×120 in a row across the tank (four fit beside the pet at 1024 wide); each keeps an explicit rectangular hit area larger than its drawing.
- **Guess buttons** reuse levels 3 and 6's buttons, size and place.
- **Trays** sit on the two banks, labelled by picture (magnet holding a sample; sample on sand), never by text. In the evidence question the two samples on the bank are at least 200×160 each, with at least 60 between them.
- **The magnet, rod and line** are decoration, drawn from `view` in `resize()`; the magnet's own tap target, when it is one, is at least 160×160.

## Controller and couch

`sinkFloat` sets `liveController`, so level 13 needs a controller path in island play, as 7, 8, 10 and 11 have. `control()` at level 13 moves the existing guess-button ring during a guess, and a ring over the two samples during a question; the test itself starts from the action button. `autoplay()` guesses by `pickedUp`, tests each sample and answers each question right. Couch trips and courses never use 13, so the couch catalog does not change. The build verifies the ring with one direct `control()` call and records that a real island key press was not run.

## Couplings the build must handle

- **Keep samples out of `THINGS`.** `ALL_THINGS` stays fourteen; the pools of levels 1–6 and the journal count do not change; the `thingsFor` loops add `'magnet'` to the modes they skip, and magnet mode skips `thingsFor`, `pairsFor` and the sort baskets as raft and boat modes do.
- **Discoveries.** Level 13 files none. A journal page for the samples is a later candidate with its own lines and tests.
- **Water.** The tank keeps its water and a still surface (no splash, bob or bubbles at this level); the magnet's line enters it without a splash so nothing suggests the water matters.
- **Cleanup.** Every sample, the magnet and its line are stage children or tracked; tween chains use `ctx.tw` or are guarded against a destroyed scene, and a test in flight when the scene ends does not resolve.
- **`order` and clamps.** As in *Band, ID and order*: the `SINK_LEVELS`, `sinkPlan` and `rangeFor` tests change where 13 is inserted, and `sinkPlan(13).mode === 'magnet'`.

## What the build adds

- The nine voice lines below in `voice.ts`, then `node scripts/content-barrels.mjs`.
- `describeLevel(13)` from the plan name.
- How-to card lines scoped `{ from: 13, to: 13 }`: steps "Guess whether the magnet will pick it up. Tap it to try." and "Then show which one the magnet picked up."; finish "The round ends after three questions."; note "In this test the magnet picks up steel, not aluminum, copper, wood or shell. Not every metal is picked up." The card suggests **no** real-magnet activity (see below) and stays within its length limit.
- The ghost finger's `autotouch()` at level 13: a guess, a test, and a right answer to the question.
- Art in `art.ts`, drawn with `Graphics` and `palette.ts`: the eight samples (steel and aluminum the same silver, so only the test tells them apart; copper its own orange-brown, wood and shell their own colours), the magnet (a horseshoe in the palette's red with grey tips, no N/S letters), the rod and line, and the two picture trays.
- Sounds from the existing `sfx` set (a click for pickup, the soft thunk for a sample left behind); music stays `STYLES.bubbles`.
- Sink or Float's game page, the README and GAMES.md rows (`npm run game-docs`), and a verification entry.

## Rule tests (`logic.test.ts`)

- `pickedUp` is true exactly for the three steel samples, and `MATERIALS` is the only table that decides it.
- No sample key or word is a bare `key`, `spoon`, `coin` or `paperclip`, and every sample word names its material (except the shell and the wooden block, whose words already do).
- For many seeds: every round has a picked-up sample and one left behind; rounds 2 and 3 hold a metal that is not picked up; each evidence pair holds exactly one picked-up sample, and both are in that round.
- Every `sink.magnet-*` line the level names exists, carries a `{thing}` or `{name}` slot, and none contains "not magnetic", "all metal" or "every metal sticks".
- `sinkPlan(13).mode === 'magnet'`; pre-K's and school's `order` lists are as above and list only built IDs; levels 1–6 still draw only from `THINGS`, and `ALL_THINGS` has fourteen entries. The registry, lands, how-to and voice tests pass.

## Check tier for the build

New interaction tier:
- Typecheck, then Sink or Float's rule tests and the registry, lands, how-to and voice tests.
- **One** filtered scripted play at school level 13: round 1 with both guesses, round 2 with a wrong answer then a second wrong (the glow, one hint), round 3 to the sticker; one at pre-K level 13's first round.
- One portrait screenshot (1024×1365) during a test and one upright phone screenshot with four samples on the sand.
- `fingerdemo` with `FINGER_ONLY=sink-float` at level 13 explicitly, since it is the top of pre-K but not of school.
- One direct `control()` call for the rings.
- `npm run build`, because the voice script and how-to are shared.
- No `couchgames`: the couch levels' paths do not change.

## Left out and owned elsewhere

- **No practical magnet card or off-screen suggestion.** Small magnets are a swallowing danger, and the study keeps real magnet cards behind a named reviewer; `offScreen` and co-play suggestions for this level stay screen-only (a grown-up guesses aloud, the child runs the test, then they swap).
- **Left out of this level:** poles, repulsion and magnet–magnet tests; distance and strength; a compass; magnetising a nail; mixing floating and the magnet in one round; numbers or words to read; a score for guesses.
- **Owned elsewhere:** the older distance and poles comparison is a later definition of the study's Magnet Fishing horizon, not part of E8; circuits belong to Circuit Garden; floating and sinking stay at Sink or Float's levels 1–12.
