# Row Together, level 7: The loop (definition)

Defined 2026-12-10 from the loop that the [levels 1–5 definition](row-together.md#build-slices) and [level 6](row-together-6.md) left as a later proposal. The couch's Raft Delivery stays a proposal that needs its own definition. Nothing here needs the developer, a reviewer or a device. Game ID `row-together`; level ID **7**, the next free one; `describeLevel(7)` is "The loop". Levels 1–6 are unchanged.

**Why the loop runs behind the bank, not round the island.** The river already fills the 600-unit scene from bank to bank, and the island's other channel carries the current up to the jetty, so there is no water left for a channel round the island. Instead, one channel ends in a willow arch in the outer bank. A hidden stream behind the willows carries the raft back to the start dock, where it meets the split again.

**Fun action and purpose.** The river splits around level 5's island as before. One channel runs straight to the friend's jetty, passing a crate of apples, as at level 6. The other channel is **the loop**. An apple tree leans over its willow arch, and each time the raft goes round, one bunch of the same size drops into the basket. Then the raft is back at the dock with the split ahead again. On every trip, the raft carries some apples and the friend orders some. On every visit to the dock she asks herself: "If we go to the jetty now, will the crate make just enough? If not, go round again." That is two ideas together:

- **Equal groups, counted on.** Five, then eight, then the crate's two makes ten. This is counting on by the same step.
- **A loop that stops on a condition.** The route repeats until the plan is complete. This is the "loops and conditions" step of the [E2 horizon](../ROADMAP.md), done with a raft rather than with code.

She never types a number. Each answer is a route.

## Overlap

- **[Row Together level 6](row-together-6.md)** asks a single missing addend: which of two crates makes the order. At level 7 the jetty crate is fixed and the gap is closed by repeats. Level 6's one choice becomes a choice at every visit to the dock, and every choice involves counting.
- **[Robot Path](../games/robot-path.md)** level 9 repeats a block a set number of times, planned in advance. Here the repeat count is never stated. She decides at each pass whether one more is needed, so the condition is checked every time round.
- **[Orchard Rows](../games/orchard-rows.md)** and **[Frog Hop](../games/frog-hop.md)** skip count to a total. Here the skip count is a means. It is followed by a final unequal addend (the crate), and the total is a target she has to land on, not a total she has to report.

## The seat contract

The 2026-10-23 [seat contract](../archive/DECISIONS-2026-10-23.md#decisions) is unchanged. As at levels 3–6, both oar pads are hers. A grown-up may share them, point, or ask "if we go to the jetty now, how many will Duck get?". Nothing credits a second seat, and there is no pet oar. Only the round's misses and hints reach `src/progress/difficulty.ts`.

## Bands

Change `school` to `{ min: 5, max: 7 }`. Lap, toddler, preschool and pre-K keep their windows. The game is already on Bubble Beach's school page, so no land page changes. A struggling round at 7 steps down to *Just enough*, the same split with a single choice. Targets stay at least 100 logical units: the two 200-unit oar pads and level 4's 124-unit dock arrow are the only targets.

## The river

**Physics** is level 5's `step` unchanged: the nose at y 300, the island's wall up to the tip at y 440, no sideways pull, and no crossing between channels.

- **The loop side** is drawn once per round from `ctx.rng`, with even chances, and stays the same for the whole round, as level 5's mirror flag does.
- **The jetty** is on the other side. It is level 3's berth: centred at x ±170 and 220 wide, with one friend waiting on it. A raft from that channel always docks directly (level 5's sampled estimates). The jetty crate floats at level 6's spot, (±180, 360) on the jetty side, and its apples hop aboard as the raft passes.
- **The loop channel** is closed at the top. The island's tip joins the outer bank with a reedy sandbar, which has the willow arch in it and the apple tree beside it. On the first frame a raft in the loop channel reaches the tip (y ≥ 440), the pass ends in a new terminal phase, `looped`.
- **The loop ride, about 2.5 seconds, automatic.**
  - The raft slides into the upper arch and fades as it passes under, while the tree's bunch drops into the basket and the load tag counts up, one rising pentatonic note per apple.
  - A row of small current arrows lights down the loop-side bank, from the arch to the dock.
  - The raft fades in at a lower arch beside the start dock and glides onto the dock.
  - Strokes do nothing during the ride.
- **Every return waits on the dock, as level 6 does.** Each pass, trip 1's first included, starts with the raft stopped on the dock and level 4's dock arrow in the river. The order card, the load tag, the crate and the tree card are all showing. Nothing moves until she taps the arrow, so she can count for as long as she likes. After the arrow, the pass's instruction plays and the raft sets off through level 4's departure sequence.
- **The dead zone** (a centre within 5 of the middle at the nose: a pass she only watched, or both oars dipped on the same frame) carries the raft into that pass's **right** choice, as at levels 5 and 6.

## What she sees

- **The order card** and **the slot row** sit on the jetty, as at level 6. The slot row has one slot per apple wanted, in rows of five, up to 20 (four rows).
- **The load tag** on the basket shows the numeral of apples aboard and updates as apples hop on.
- **The crate** (about 110 scene units) shows its numeral and its apples as dots in rows of five.
- **The tree card** (about 110 scene units) stands on the sandbar by the arch. It shows one bunch: the numeral and that many apple dots, with a small round-arrow mark meaning "each time round". The tree's branches show the same bunches hanging, so the picture carries the meaning without reading.
- **Sizes on a phone.** At the smallest upright scene scale (0.7), every numeral is at least 40 logical units tall and every apple dot or slot at least 10 across. The order card, slot row, tag, crate, tree card, both arches and the dock arrow sit inside `view`. Nothing hides another, and all of them stay clear of the oar pads, the pet corner and the shell buttons. Level 5's picture board and level 6's second crate are not drawn.

## The four trips

A trip is one delivery. It may take several passes: one round of the loop for each lap, then one pass to the jetty.

**Trip 1 is authored.** The raft carries 5, Duck wants 10, the tree drops 3 and the crate holds 2. Pass 1: 5 and the crate's 2 make 7, not 10, so go round. The tree's bunch makes 8. Pass 2: 8 and 2 make 10, so row to the jetty. One lap.

**Trips 2–4** are drawn once per round by a pure `loopRound(rng)` in `logic.ts`:

| Trip | Laps | Wanted | Aboard | Tree | Crate |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 10 | 5 | 3 | 2 (authored) |
| 2 | one of 0, 1, 2 | 6–10 | 2–9 | 2–5 | 1–4 |
| 3 and 4 | the other two | 11–20 (crossing ten) | 2–9 | 2–5 | 1–4 |

- **Laps.** Trips 2–4 take the laps 0, 1 and 2 in a seeded order, so a round always has exactly one trip with no lap, two with one lap and one with two. "Never go round" wins one trip of four, "always go round once" wins two, and "always go round twice" wins one. No fixed habit wins a round.
- **The numbers.** For each trip, draw the tree and the crate (never equal, so the two cards never look alike). Then draw the load aboard from the range that puts the order inside the trip's window: `want = have + laps × tree + crate`. A draw whose range is empty is drawn again.
- **No repeats.** No trip in a round repeats an earlier trip's four amounts.
- **Replay** draws a fresh round and a fresh loop side from the next seed. Trip 1 is always the authored one.

## Each pass's right choice

`passGoal(load, aboard)` is pure:

- If `aboard + crate === want`, the right choice is the jetty.
- If `aboard + crate < want`, the right choice is the loop.
- Once aboard plus the crate is more than the order, there is no right choice. The trip is already wrong, and the next pass is carried (below). A carried pass still sets `goal` to the jetty side, so `step` runs the island and the raft goes up the jetty channel past the crate and docks directly. Only `carried`, which drops her strokes, marks it as a pass without a choice.

The scene builds each pass's `Trip` with that `goal`, `berth` on the jetty side and the loop side. This keeps `farSide`, `forkMiss` and `island` reading `trip.goal` as they do at level 6.

## Voice

All lines go under the existing `row-together.*` prefix, which stays on device speech with no clip render. Numbers and the friend's name are plain slot text. Run `node scripts/content-barrels.mjs` after adding them.

| Line | Text | When |
| --- | --- | --- |
| `loop-intro` | "This way goes round and back to the dock. The tree drops {tree} apples every time round!" | Trip 1 only, before its first arrow, while the pet points at the arch, then the tree card (an introduction, not scored help) |
| `loop-instruct` | "{friend} wants {want}. We have {have}. Round the loop, or to {friend}?" | Each pass, as `ctx.instruct`, when the arrow appears; the pet repeats it |
| `loop-round` | "{have} and {tree} make {sum}!" | As the bunch drops in during a loop ride |
| `loop-jetty` | "{have} and {crate} make {want}!" | As the crate's apples hop on, on the right pass to the jetty |
| `loop-early` | "That goes to {friend}. {have} and {crate} make {sum}, and {friend} wants {want}." | At the nose, after a stroke took the jetty channel too soon |
| `loop-extra` | "That goes round again. We had just enough with the crate!" | At the nose, after a stroke took the loop when the jetty was right |
| `loop-carry` | "Off to {friend}!" | At the dock after an extra lap, before the carried pass |
| `loop-glow` | "We have {have}. Will the crate make {want}? Try this oar!" | Each pass of a helped trip, with the glow |

Level 6's `load-short`, `load-extra-one` and `load-extra-many` are reused for the correction at the jetty.

The instruction names the order and what is aboard. It **never names the side, the crate's sum or the number of laps**. The intro names the tree's bunch, because the bunch is a rule of the river, not an answer.

## Mistakes, help and finishing

- **A miss** is a pass taking the wrong channel at the nose **after at least one stroke on that pass**. It gets the gentle boing straight away, with `loop-early` or `loop-extra`. A pass she only watched, or rowed only after the nose, takes the right choice and is never a miss. Strokes after the nose never change a pass. **A trip scores at most one miss**, because a miss always ends the choosing:
  - **Too soon.** The raft is in the jetty channel, the crate's apples hop on and the raft docks short. The jetty correction is level 6's short case: the empty slots blink, the pet counts on aloud to the order (`load-short`) and hands the missing apples over from its pouch.
  - **One lap too many.** The bunch still drops in, because her choice is shown honestly, and the raft returns to the dock. The arrow waits as usual and the pet says `loop-carry`. After the arrow, that last pass is **carried**: the pads rest (strokes are dropped by `step` while the pass's `carried` flag is set), and the current takes the raft up the jetty channel past the crate. The jetty correction is level 6's too-many case: the extra apples hop back to the pet, which munches them (`load-extra-one` or `load-extra-many`).
  - So a trip has at most laps + 2 passes, and a round at most 12. There is no timer, and the raft can never go round for ever.
  - Then the friend says "Thank you!" as usual, and the trip is finished.
- **A fully watched round** takes every right choice and finishes with no misses, exactly as a watched round does at levels 5 and 6. It still earns one sticker. Level 7 is the band's top, so a watched round never steps up past anything, and the instruction asks the question every pass. Whether children just watch is a [phone playtest question](#phone-playtest-questions), not a rule change here.
- **After two misses** in a round, each later trip starts with help while its first arrow waits:
  - The slot row fills with the apples aboard, then outlines one group per lap still needed, in the tree's size, and finally the crate's group.
  - The pet counts on by the bunch: "Five… eight, and two more makes ten".
  - On every pass of that trip, the right channel's dotted line traces, the steering oar glows with level 3's pointing hand and the pet says `loop-glow`.
  - Each helped **trip** counts as **one hint**, however many passes it takes. She still taps the arrow and rows herself.
- **Finish.** After the fourth delivery and the arrow tap, `ctx.finish({ misses, hints })` is called once for one ordinary sticker, with or without help. Replay restarts four trips and clears the tally. Nothing is kept, filed or saved beyond the shell's usual history.

## How-to card, ghost finger, registration and co-play

- **How-to card** (`howto.ts`, `{ from: 7, to: 7 }`). The goal stays the same. Steps:
  - "Count the apples on the raft and the apples the friend wants".
  - "If the crate makes just enough, row to the jetty".
  - "If not, row round the loop for another bunch".

  Note: "Four trips; some need no lap, some one, one needs two. Going the wrong way after rowing counts as a miss, and the pet fixes the count at the jetty. After two, each later trip starts with the pet counting it out and the oar glowing, which counts as a hint."
- **Ghost finger.** `autotouch()` at level 7 taps the dock arrow on every pass, then `farSide`'s pad at 0.5, 1.3 and 2.1 seconds after departure (level 5's measured schedule). It goes round the right number of times and never demonstrates a miss. The same bot drives the scripted play and `fingerdemo`.
- **Registration.** `skills` gains "Count on in equal steps and decide when to stop going round". The bands are unchanged apart from the school window. The land stays Bubble Beach, and the ID, icon and sticker are unchanged.
- **Co-play** (in the level-7 note of the how-to card): a grown-up asks "if we go to the jetty now, how many will Duck get?" before she taps the arrow.
- **Off-screen:** drop spoons into a cup two at a time, then add one more, and decide before each drop whether one more pair is needed for a named number.

## Build and proof

Without these `logic.ts` changes, the current code would do the wrong thing at level 7:

- `LEVELS.school` becomes `{ min: 5, max: 7 }`, and `TITLES` gains "The loop". Without it, `describeLevel(7)` falls back to "Row, row".
- **The trip and pass types.**
  - `Trip` gains `loop?: { have: number; want: number; tree: number; crate: number; laps: number; side: Side }` and `carried?: boolean`.
  - A pure `loopTrip(round, index, loopSide)` gives the trip.
  - A pure `loopPass(trip, aboard)` returns that pass's `Trip`: `berth` on the jetty side, an `aboard` field with the apples aboard on this pass (which `delivered` and the `{have}` slot of `loop-instruct` read; `loop.have` stays the trip's starting load), the `goal` from `passGoal`, and `carried` set when aboard plus the crate is already more than the order. A carried pass's `goal` is the jetty side.
- **`newTrip`** gains a level 7 branch. Today any level other than 3–6 falls through to a null-berth trip with no crates.
- **`step` and `island`.**
  - `step`'s fork selection reads `trip.goal` at level 7 as at level 6. Today the `plan.level === 6` test drops level 7 to no island.
  - `step` drops player strokes while `trip.carried` is set.
  - `step` sets the new `looped` phase on the first frame a raft in the loop channel reaches `TIP_Y`. The phase is terminal for the pass, like `docked`.
- **Per-pass state.** Each pass starts from `initialState()`, so `channel`, `rowed` and `rowedAtFork` reset per pass. Misses are judged per pass but scored at most once per trip, because a miss ends the choosing.
- **`outcome`** gains the level 7 branch, with the two misses told apart because they end differently: `early` when `forkMiss` and the raft docked (short, the jetty correction), `extra` when `forkMiss` and the phase is `looped` (the loop ride, then the carried pass), `loop` for a right loop pass, otherwise `direct`. Both `early` and `extra` count as one miss. Today it falls through to `drift`.
- **`delivered(trip, channel)`** reads the pass at level 7: its `aboard`, plus the crate when the channel is the jetty's.

The arches, sandbar, tree card, bank arrows, loop ride, fade and the carried pass all live in `game.ts` and `art.ts`. Check their `level === 5` and `level === 6` branches too: the island, the crates, the slot row, the dock arrow on every pass and the glow. Level 7 needs the island, one crate, the slot row and the arrow, but not the board, the signs or the second crate.

**Rule tests** (`logic.test.ts`):

- **Physics.** Determinism and mirror symmetry of `step` as at levels 5–6. A far-side stroke by 3 s takes the pass's goal on both loop sides. A loop-channel raft reaches `looped` and never `docked`. A jetty-channel raft docks directly. A carried pass ignores strokes and docks.
- **`loopRound`, over 2,000 seeds:**
  - `want = have + laps × tree + crate` always holds;
  - the tree and crate are never equal;
  - trip 2 wants 6–10 and trips 3–4 want 11–20;
  - trips 2–4 take the laps 0, 1 and 2 once each;
  - no trip repeats an earlier trip's four amounts;
  - the same seed gives the same round;
  - the loop side is left about half the time.
- **`passGoal`.** Following the goal from `have` reaches the jetty after exactly `laps` loops, with `delivered` equal to `want`.
- **Accounting.**
  - A watched round and same-frame both oars take every goal with no miss.
  - A too-soon pass delivers short, with one miss.
  - An extra lap is one miss, followed by a carried pass that delivers `want + tree`.
  - A round of two misses, then two helped trips with several passes each, records 2 misses and 2 hints.
- Levels 1–6 are unchanged.
- **`upright.test.ts`:** the order card, the slot row (at 20 slots), the tag, the crate, the tree card, both arches and the dock arrow sit inside `view` at the upright, short captioned and sideways views at the sizes above. Both oars stay clear of the river, the pet corner and the shell buttons.

**Tier:** new levels on an existing interaction. That means typecheck, the rule tests, and Row Together's browser play filtered to level 7 (`ROW_LEVELS=7`), plus `fingerdemo` at level 7. The play covers a no-lap trip, a two-lap trip, one too-soon pass, one extra lap with its carried pass, two helped trips and one sticker, with one portrait screenshot. No lands rerun is needed, because the school page already lists the game.

## Sampled estimates

These come from a throwaway probe that used the shipped `Rng` and `step` with the round rule above (20,000 seeds). The build's rule tests replace these figures.

- **No rule was broken.** Every trip met `want = have + laps × tree + crate`, kept tree and crate different and stayed in its window. Every round had laps 0, 1, 1 and 2.
- **Laps.** Each of the three lap orders for trips 2–4 came up about a third of the time. The loop side was left in 10,052 of 20,000 rounds.
- **Tree sizes.** Trees of 2 and 5 were the most common (about 16,400 each over trips 2–4), and 4 the least (12,301), because a 4 pushes two-lap trips past their window more often. Crates were even across 1–4.
- **Draws.** There were 19,052 different rounds in 20,000 seeds. The hardest draw is trip 2 with two laps, which must fit in ten; no trip needed more than 23 draws.
- **Pass times** (shipped level 5 physics):
  - A watched loop pass reaches the tip in 8.8 s, and a watched jetty pass docks in 10.0 s.
  - With the steering strokes at 0.5, 1.3 and 2.1 s, these are 6.75 s and 7.95 s.
- **Round time.** A clean round has 8 passes: 4 laps and 4 deliveries. That is about 69 s of river time with steering and about 85 s watched, including four 2.5-second loop rides, plus however long she counts at the dock. Help after two misses does not stop further misses, so the worst case is an extra lap on every trip: each adds one more loop pass and ride, about 11 s (the carried pass takes the place of the trip's delivery), so about 45 s in all. This is about twice level 6's round, which is why laps are capped at 2.

## Phone playtest questions

These go to the [phone playtest](../OBSERVATIONS.md):

- whether "go round again or go to the jetty?" reads as a fair question to a grown-up playing on a phone;
- whether the loop ride back to the dock is clear without words, or looks like the raft vanishing;
- whether the tree card's bunch and the crate are told apart at phone size;
- whether a child would rather just watch each pass, now that a level can take a minute and a half.
