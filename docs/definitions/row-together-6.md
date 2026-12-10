# Row Together, level 6: Just enough (definition)

**Built:** level 6 (2026-12-08, PR #2996). Deviations: the round finishes right after the fourth delivery is settled at the jetty (no extra arrow tap after trip 4), and each trip's instruction plays when the arrow appears, so she counts while it waits.

Defined 2026-12-08 from the "school counted load" that the [levels 1–5 definition](row-together.md#build-slices) left as a later proposal. This takes the counted load for the first `school` rung. The loop is now [defined as level 7](row-together-7.md) (2026-12-10); the couch's Raft Delivery stays a later proposal that needs its own definition. Nothing here needs the developer, a reviewer or a device. Game ID `row-together`; level ID **6**, the next free one; `describeLevel(6)` is "Just enough".

**Fun action and purpose.** The river still splits around level 5's sandy island. Now a floating crate of apples is moored in each channel. The raft already carries some apples, and the friend on the far jetty holds up how many they want. She counts, chooses the crate that makes *just enough*, rows into that channel and the crate's apples hop aboard as the raft glides over it. The purpose is the **missing addend**, or counting on: "we have 5, Duck wants 8, so we need 3 more". The first two trips stay within ten. The last two cross ten, for example 7 and 6 make 13. Level 5's lesson was "look, then choose an oar". Level 6 keeps that and adds "work it out, then choose an oar", and the choice is a route, not a typed or tapped number.

## Overlap

- **[Duck Pond](../games/duck-pond.md)** level 10 (*Make ten*) and **[Little Helpers](../games/little-helpers.md)** level 5 (*how many more?*) ask the same question. There she **builds** the answer by adding ducks or helpers one at a time until it is full. Here she **chooses** between two ready-made amounts, one of which is right and one of which is off by one or two, and the choice is shown by steering.
- **[Roundup](../games/roundup.md)**'s put-exactly-N counts a crowd into a pen. It has no missing addend and no crossing of ten.
- **Row Together level 5** keeps the fork, the island's physics and the accounting. Only the clue changes, from a picture to match to an amount to work out.

## The seat contract

The 2026-10-23 [seat contract](../archive/DECISIONS-2026-10-23.md#decisions) is unchanged. As at levels 3–5, both oar pads are hers, a grown-up may share them, point, or ask "how many more do we need?", and nothing credits a second seat. There is no pet oar. Only the round's misses and hints reach `src/progress/difficulty.ts`.

## Bands

Add `school: { min: 5, max: 6 }`. Lap, toddler, preschool and pre-K keep their windows. A struggling school round steps down to *Follow the picture*, which is the same fork with an easier clue. Adding the `school` band puts the game on Bubble Beach's school page, so the build reruns the lands test (every land page fits one screen at every band). Targets stay at least 100 logical units: the two 200-unit oar pads and level 4's 124-unit dock arrow are the only targets.

## The trip

**Physics.** This is level 5's `step` unchanged. The nose is at y 300, the island's wall runs from there to the tip at y 440, the pool lies beyond it, there is no sideways pull, and the raft can never cross from one channel to the other. One difference: the far jetty spans the whole river end (`berth: null`, as at levels 1–2 and 4), and one friend waits in its middle. Every channel arrives directly at that jetty, and there is no drift. The dead zone (a centre within 5 of the middle at the nose, as when she only watched or dipped both oars on the same frame) carries the raft into the **right** channel, as level 5 carries it into the picture's channel.

**The crates.** One wooden crate floats in each channel at river position (±180, 360), past the nose where the wall already keeps a raft in that channel at least 120 from the middle, so the raft always passes over its channel's crate. The load is decided on the frame the raft takes its channel. The art plays as the raft reaches y 360: the crate's apples hop onto the raft one at a time with a rising pentatonic note each, and the basket's number tag counts up.

**The counting happens on the dock, never on the river.** Level 5 decides the channel with any stroke made by about 3 seconds after departure. That is enough time to steer, but not to count. So at level 6, **every** trip, trip 1 included, starts with the raft waiting at the start dock and level 4's 124-unit dock arrow in the river. The load tag, the friend's order card and both crates are already showing, and nothing moves until she taps the arrow. She can count for as long as she likes; there is no timer. After the arrow, the trip's instruction plays and the raft sets off through level 4's departure sequence.

## What she sees

- **The order card**, held by the friend in the middle of the jetty, is about 110 scene units across. It shows a large numeral for the amount wanted and one apple. Beside it on the jetty's boards is a **slot row**: one empty apple slot per apple wanted, in rows of five (so 13 is two rows of five and a row of three). The slot row is where the delivery is counted out, and where the help and the correction below play. The friend is Duck on trips 1 and 3 and Bunny on trips 2 and 4.
- **The load tag** on the basket, like level 5's picture tag, shows the number of apples already aboard as a numeral, and the basket shows a heap of apples.
- **Each crate**, about 110 scene units, shows its numeral on the front and its apples as countable dots in rows of five, so 8 is a row of five and a row of three. Nine is the most a crate ever holds.
- **Sizes on a phone.** At the smallest upright scene scale (0.7), every numeral is at least 40 logical units tall and every apple dot or slot at least 10 across with clear gaps. The order card, the slot row, the tag and both crates sit inside `view`, are not hidden by the friend, the raft at the dock or the island, and stay clear of the oar pads, the pet corner and the shell buttons. The island's level 5 picture board is not drawn at level 6.
- Numerals are fine for school age. The instruction also speaks both amounts, so nothing has to be read.

## The four trips

**Trip 1 is authored.** The raft carries 5 and Duck wants 8. The left crate holds 2 and the right crate holds 3. The right channel is correct, so the steering oar is the left one.

**Trips 2–4** are drawn once per round from `ctx.rng` by a pure `loadRound(rng)` in `logic.ts`:

| Trip | Wanted | Aboard | Right crate (the gap) |
| --- | --- | --- | --- |
| 1 | 8 | 5 | 3 (authored) |
| 2 | 6–10 | at least 2 | 2–6 |
| 3 and 4 | 11–18 (crossing ten) | 4–9 | 2–9 |

- **The other crate** is the gap plus or minus 1 or 2, kept within 1–9. So the wrong crate always lands one or two away from the order, close enough that she has to count rather than guess.
- **No shortcut wins a round.** The right crate is the **larger** of the two on exactly two trips: trip 1 and one of trips 2–4, chosen by the seed. "Always take the bigger crate" therefore gets two of four.
- **Sides.** The right channel is on the right for trip 1. Trips 2–4 take one of the three orders that give two lefts and two rights in the round (`R R L L`, `R L R L` or `R L L R`). No side comes up three times running, and "always row the same oar" gets two of four.
- No trip in a round repeats an earlier trip's pair of amounts. A draw that breaks a rule is drawn again. In the probe below, no trip needed more than seven draws.
- Replay draws a fresh round from the next seed. Trip 1 is always the authored one.

## Voice

All lines go under the existing `row-together.*` prefix, which stays on device speech with no clip render. Numbers and the friend's name are plain slot text, as level 5's picture names are. Run `node scripts/content-barrels.mjs` after adding them.

| Line | Text | When |
| --- | --- | --- |
| `load-intro` | "The river splits! Each way has a crate of apples." | Trip 1 only, before its arrow, while the pet points at each crate (an introduction, not scored help) |
| `load-instruct` | "{friend} wants {want} apples. We have {have}. Which crate makes {want}?" | Each trip, as `ctx.instruct`, when the arrow appears; the pet repeats it |
| `load-right` | "{have} and {crate} make {want}!" | When the right crate's apples hop on |
| `load-wrong` | "That crate has {crate}. {have} and {crate} make {sum}. {friend} wants {want}." | At the nose, after a stroke took the other channel |
| `load-short` | "{numbers}. {n} more!" | At the jetty when the raft is short |
| `load-extra-one` | "One too many. That one's for me!" | At the jetty when the raft has one extra |
| `load-extra-many` | "{n} too many. Those are for me!" | At the jetty when the raft has two or more extra (the scene picks the key by the number) |
| `load-glow` | "Count on from {have} to {want}. Try this oar!" | A helped trip, with the glow |

The instruction names the order and what is aboard, **never the gap and never the side**. Naming the gap would turn the question into matching a spoken number to a crate, and naming the side would give the answer away, as level 5's instruction never names the side.

## Mistakes, help and finishing

- **A miss** is the raft taking the other channel at the nose **after at least one stroke**. It is scored once per trip, on that frame, exactly as level 5's `forkMiss` does. It gets the gentle boing and `load-wrong` straight away. A trip she only watched, or rowed only after the nose, takes the right channel and is never a miss. Strokes after the nose never change a trip's result.
- **A wrong load is put right at the jetty, and the trip always finishes.** The wrong crate's apples still hop aboard, because her choice is shown honestly. At the jetty the delivered apples are set out in the slot row, one per slot.
  - **Short:** the empty slots blink, and the pet counts on aloud from the delivered amount to the order (`load-short`: "Seven… eight. One more!") while it hands the missing apples over from its pouch, one per number.
  - **Too many:** the slot row fills and the extra apples, left over beside it, hop back to the pet, which munches them (`load-extra-one` or `load-extra-many`, chosen by the number of extras).
  - Then the friend says "Thank you!" as usual. The correction shows *why* the other crate was wrong, without a second try and without a lost basket.
- **After two misses** in a round, each later trip starts with help while its arrow waits. The order card's numeral pulses, the slot row fills with the apples already aboard and then lights its empty slots one per number as the pet counts on from the load to the order ("Five… six, seven, eight"), the right crate pulses, a dotted line traces into its channel, and the steering oar glows with level 3's pointing hand while the pet says `load-glow`. Each trip that starts with this help counts as **one hint**. She still taps the arrow and rows herself.
- **Finish.** After the fourth delivery and the arrow tap, `ctx.finish({ misses, hints })` is called once for one ordinary sticker, with or without help. Replay restarts four trips and clears the tally. Nothing is kept, filed or saved beyond the shell's usual history.

## How-to card, ghost finger, registration and co-play

- **How-to card** (`howto.ts`, `{ from: 6, to: 6 }`). The goal stays the same. Steps: "Count the apples on the raft and the apples the friend wants"; "Find the crate that makes just enough"; "Row on the other side to turn toward it". Note: "Four trips; the last two go past ten. Taking the other channel after rowing counts as a miss, and the pet fixes the count at the jetty. After two, each later trip starts with the pet counting on and the oar glowing, which counts as a hint."
- **Ghost finger.** `autotouch()` at level 6 taps the dock arrow, then `farSide`'s pad at 0.5, 1.3 and 2.1 seconds after departure, the same schedule level 5's measured strokes cover. It never demonstrates a miss. The same bot drives the scripted play and `fingerdemo`.
- **Registration.** `bands` gains `'school'`. `skills` gains "Count on to find how many more, and steer to that crate". The land stays Bubble Beach, and the ID, icon and sticker are unchanged.
- **Co-play** (in the level-6 note of the how-to card, since `coplayHint` is one line for all levels): a grown-up asks "how many more do we need?" and lets her count on fingers before she taps the arrow.
- **Off-screen:** count out apples or spoons onto a plate for a named number of people, then ask how many more are needed.

## Build and proof

Without these `logic.ts` changes, the current code would silently do the wrong thing at level 6:

- `LEVELS` gains `school`, and `TITLES` gains "Just enough". Without it, `describeLevel(6)` falls back to "Row, row".
- `planFor(6)` gives four trips (`level >= 3` already does).
- `newTrip` gains a level 6 branch that returns the indexed trip of the round from `loadRound`, with `berth: null`, the friend, `have`, `want`, both crates and the right `goal` side. Today any level other than 3, 4 or 5 falls through to a null-berth trip with no crates.
- `farSide` has to read `goal` at level 6, because `berth` is null. Otherwise it returns null and the hint and the bot have no oar.
- `step` runs `island(state, goal)` at level 6 too, not only when `plan.level === 5 && trip.berth`.
- `forkMiss` and `outcome` gain the level 6 branch: a miss when she had rowed and the channel is not `goal`, otherwise `direct`. Today `outcome` falls through to `drift`.
- A pure `delivered(trip, channel)` gives the load at the jetty, for the scene and the tests.

The scene, crates, order card, load tag, apple hop, the correction at the jetty and the help all live in `game.ts` and `art.ts`. Check their `level === 5` branches as well: the mirror flag, the island and board, the fork introduction, the dock arrow on trip 1, and the glow. Level 6 needs the island and the arrow on every trip, but not the board, the signs or the mirror.

**Rule tests** (`logic.test.ts`):

- Determinism and mirror symmetry of `step`, as at levels 1–5. Level 6 uses level 5's island physics, so level 5's channel properties (a far-side stroke by 3 s takes the right channel, a near-side one the other) are rerun with `goal` in place of the picture's berth.
- Over 2,000 seeds of `loadRound`:
  - the right crate always fills the gap exactly, and the other never does;
  - both crates stay in 1–9 and differ by 1 or 2;
  - trips 1–2 want at most 10, and trips 3–4 want 11–18 with at most 9 aboard;
  - the right crate is the larger on exactly two trips;
  - two lefts and two rights, never three in a row;
  - no repeated pair of amounts;
  - the same seed gives the same round.
- `delivered` gives `want` for the right channel and `have` plus the other crate otherwise.
- Accounting: a watched trip and same-frame both oars take the right channel with no miss; one miss per trip at most; strokes after the nose never add one; a scripted round of two misses and then two helped trips records 2 misses and 2 hints.
- Levels 1–5 are unchanged.
- `upright.test.ts`: the order card, the slot row (at 18 slots), the load tag, both crates and the dock arrow sit inside `view` at the upright, short captioned and sideways views at the sizes above. Both oars stay clear of the river, the pet corner and the shell buttons.

**Tier:** new levels on an existing interaction. That means typecheck, the rule tests, Row Together's browser play filtered to level 6 and `fingerdemo` at level 6. The play should cover a clean trip on each side, one short and one too-many wrong channel, the two helped trips and one sticker, with one portrait screenshot. Rerun the lands test for the new `school` page.

## Sampled estimates

From a throwaway script of `loadRound` as specified above (20,000 seeds; the build's rule tests replace these figures):

- **No rule was broken.** Every round filled every gap exactly, never let the other crate make the order, kept the trip-2 order within ten and trips 3–4 at 11–18.
- **The bigger crate was right on exactly two trips** in every round, and each of the three side orders came up about a third of the time.
- **Gaps** ranged over 2–9. A gap of 3 was most common (it includes the authored trip 1), and 9 was the rarest.
- **19,688 different rounds** in 20,000 seeds. No trip needed more than seven draws.

The physics is level 5's, so level 5's [sampled estimates](row-together.md#sampled-estimates-1) hold: steering-oar schedules took the right channel, and a watched trip arrives in about 10 seconds. A full-width jetty only removes the drift.

## Phone playtest questions

These go to the [phone playtest](../OBSERVATIONS.md): whether the crate numerals and dots are easy to count at phone size, whether the jetty correction reads as kind rather than as being told off, and whether a grown-up playing finds "which crate makes just enough?" a fair question for a six-year-old.
