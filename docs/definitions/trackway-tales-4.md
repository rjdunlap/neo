# Trackway Tales, level 4: A turn (definition)

**Defined:** 2026-12-10, school top (and the grown-up window). **Built 2026-12-10** ([PR #3104](https://github.com/rjdunlap/neo/pull/3104)). Level 4 is the first of the [deep-time study](../deep-dives/subjects/deep-time.md)'s later cases that [Trackway Tales](trackway-tales.md#levels) names as appending above level 3 ("a turn, two creatures, a real reviewed trace"): the turn. It keeps the invented mud walker, the toy model, the practice strip, the cards, Check and Can't tell of levels 1–3, and adds one thing: a walker that goes out, turns round and comes back.

## Why this rung

Levels 1–3 asked *how* it moved (walk or hop), *which way* (the toes) and *whether the marks can tell* (a puddle and a pause that leaves no mark). Level 4 asks *where something happened along the way*. The walker went out along the mud, turned round and came back beside its own outward prints, and the cards differ only by where it turned. When the turn is in plain view the marks tell; when a puddle covers the far end, every turn hidden under it leaves the same visible marks, and Can't tell is right. The same observed walk is read twice with the puddle in two places, so the child sees that *what is hidden* decides what the evidence can settle, which is the study's point about traces (an absence of marks is not evidence of an absence of steps).

Nothing new is claimed about real animals. A turning trackway is a real thing ichnologists read (the outward and return rows lie side by side, toes opposite), but this game's walker, mud and gait model stay invented and the how-to card keeps saying so.

## What you do

1. The mud strip now has **two rows of prints**: an upper row with toes pointing right (the way out) and a lower row with toes pointing left (the way back). Small landmarks stand along the strip's top edge over four columns: a **shell** (column 3), a **stick** (column 5), a **fern** (column 6) and a **rock** (column 7). The pet: "It walked out and came back. Where did it turn round? Tap Play on each card."
2. Each turn card shows its landmark and a little U of prints; tapping Play runs the gray walker out along the upper half of the practice strip, round at its landmark and back along the lower half, stamping ghost prints. A *walked straight on* card (no turn) runs it off the far end on the upper half only.
3. She lifts a card onto the study board and Checks, as before. Ghost prints slide onto the mud and light green mark by mark in the walker's own order (out, round, back).
4. When the puddle covers the far end, two turn cards both light every visible mark green; Can't tell (on the table at level 4 as at level 3) is right, and the pet says why: "It turned somewhere under the puddle. We can't tell where, and that's a real answer."

## Rules (`logic.ts`)

- **Lanes.** A `Mark` gains `lane: 0 | 1` (0 the way out, 1 the way back; levels 1–3 use lane 0 only, so every existing stamp, key and test is unchanged). The mark key becomes `lane:col:row:heading`. `rowOf` is unchanged within a lane.
- **Turning movements.** `Movement` gains an optional `turnAt?: number`. `contacts()` for a movement with `turnAt = t` walks lane 0 from column 0 to `t` (one foot per column, alternating, heading 1), then lane 1 from column `t` back to column 0 (heading -1), **continuing the foot alternation** across the turn. Four new `MoveId`s, each a walk with a turn: `turn-shell` (t = 3), `turn-stick` (5), `turn-fern` (6) and `turn-rock` (7); spoken names "turned round at the shell / stick / fern / rock". `walk` on the level 4 strip is the existing straight walk (lane 0 only), spoken "walked straight on". `COLS[4] = 8`.
- **Path order.** `orderedSpots(m, o)` replaces `orderedCols` for comparison order: lane 0's columns in the walker's heading, then lane 1's columns back toward column 0, skipping puddle columns on both lanes. `columnDiff` and `firstMismatch` take a `(lane, col)` spot; for lane-0-only movements `orderedSpots` visits lane 0 exactly as `orderedCols` did and then lane 1, so level 1–3 mismatches are unchanged (lane 1 is empty in their mud and their stamps).
- **The two cases** (verified with an enumeration prototype; the build's tests assert them):

  | Case | `observedFrom` | `puddle` (both lanes) | `cards` | `accepted` | First mismatch of each wrong card |
  | --- | --- | --- | --- | --- | --- |
  | `L4-near` | `turn-stick` | columns 3–4 | `turn-shell`, `turn-stick`, `walk`, Can't tell | `turn-stick` | `turn-shell`: missing mark, lane 0 column 5 (the mud's way out goes on past the puddle). `walk`: extra mark, lane 0 column 6 (straight on leaves prints past the stick where the mud has none) |
  | `L4-far` | `turn-fern` | columns 5–7 | `turn-shell`, `turn-fern`, `turn-rock`, Can't tell | `turn-fern`, `turn-rock` → **Can't tell** | `turn-shell`: missing mark, lane 0 column 4 |

  Why `L4-far` is ambiguous: turning at the fern (out L0 … L6, back R6 L5 R4 …) and at the rock (out L0 … R7, back L7 R6 L5 R4 …) put the same foot on every column from 4 down to 0 on the way back, so with columns 5–7 under water the visible marks are identical (10 marks each). Why `L4-near` is not: the stick is in view, and the way out stops there. Can't tell is right in exactly one level-4 case and wrong in the other, as at level 3.
- **Rounds.** One of the two cases by seed, cards shuffled with Can't tell last; the session's first round is authored: `L4-near` with cards `walk`, `turn-shell`, `turn-stick`, and the magnifier starting on lane 1's column 0 mark (toes left: "this row came back"). `makeRound`'s pre-magnified mark at level 4 is always a lane 1 mark, so the toes that say "back" are shown once.
- **Accounting** is level 3's, unchanged: a non-fitting card is a miss; Can't tell with one fit is a miss; Checking a fitting card while another fits is never a miss (the pet replays the other fit and Can't tell wiggles, with `trackway-tales.both-fit-turn`); two misses light the glow and count one hint; Show a hint plays the lowest spot in path order where the remaining cards differ (`informativeSpot`), counted once per round.

## Ranges and saved levels

`PLANS` gains `{ id: 4, name: "A turn: it walked out and came back; where did it turn round? A puddle can hide the turn" }`. `LEVELS` becomes `{ school: { min: 1, max: 4 }, grownup: { min: 2, max: 4 } }`. No `order`. Saved progress needs no migration: level 4 is new at the top of both bands. `src/games/registry.test.ts` lists the game; grep it for pinned ranges when changing `LEVELS`.

## Code touchpoints (`game.ts`, art)

- **Strip.** Same `STRIP_H` (160) and column widths as level 3, so `trackLayout` and the upright layout keep their sizes. At level 4 the strip is split by a faint dashed line into two 80-unit lanes; a print is drawn 70 units long and 40 across (rows at ±20 within a lane), so all four rows fit without overlap. The landmarks (about 36 units, paper cut-out with crayon outline, [ART-STYLE](../ART-STYLE.md)) sit on the strip's top edge, above the puddle, so they stay visible when the far end is under water. Card art: the landmark plus a little U of four prints; `walk` keeps its straight line of prints.
- **Replay and scrub.** The ghost walks out on the upper lane, swings round at the turn column (a short curved hop of the sprite, no extra mark) and returns on the lower lane. Scrubbing maps the finger's x to the column and its y to the lane (upper half: the way out, lower half: the way back), so dragging along the lower half replays the return; on a `walk` card the lower half is empty.
- **Magnifier.** Tapping picks the nearest mark in both lanes; the lens says "toes point right: the way out" or "toes point left: the way back".
- **Check sweep** lights marks in path order (out, round, back); the orange flash names the spot.

## Voice and how-to

Six new lines, first built under the unrendered prefix `trackturn.*` on device speech, then renamed into `trackway-tales.*` and given clips in the voice pass (PR #3116):

- `trackway-tales.instruct-turn`: "It walked out and came back. Where did it turn round? Tap Play on each card."
- `trackway-tales.back-row`: "These toes point back. This row is the way home."
- `trackway-tales.fits-turn`: "Out along the top, round, and back along the bottom. Every mark fits!"
- `trackway-tales.both-fit-turn`: "This one fits. But look, this one fits too. The puddle hides where it turned. Can we tell which?"
- `trackway-tales.cant-tell-wrong-turn`: "Look past the puddle. The way out stops before it, so the marks can tell."
- `trackway-tales.fits-cant-tell-turn`: "It turned somewhere under the puddle. We can't tell where, and that's a real answer."

The existing `extra-mark`, `missing-mark`, `wrong-toe`, `empty-slot`, `hint-look-here` and `done` lines are reused. How-to (`howto.ts`): extend the step `{ from: 3, to: 3 }` to `{ from: 3, to: 4 }` and add `{ from: 4, to: 4, text: 'Some walkers turned round: the upper row of prints is the way out, the lower row the way back. Tap the card that turns where the mud does.' }`; extend both general notes to `to: 4` and the puddle note to `{ from: 3, to: 4 }` with "or where it turned".

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Levels 1–3 cases, stamps, mismatches and rounds are unchanged (existing tests pass untouched; any test that loops over all cases or plans is scoped to levels 1–3 where it asserts lane-0-only facts).
- Every turn movement stamps lane 0 columns 0..t and lane 1 columns t..0, one mark each, feet alternating across the turn, toes right on lane 0 and left on lane 1.
- `accepted(L4-near)` is exactly `turn-stick`; `accepted(L4-far)` is exactly `turn-fern`, `turn-rock`; `answer` is `turn-stick` and `cant-tell`; `fits(observedFrom)` holds; each wrong card's `firstMismatch` is the spot and kind in the table, never in the puddle.
- `L4-far` is ambiguous *because of* the puddle: with no puddle, `turn-fern` and `turn-rock` differ (the test asserts it).
- Rounds over 500 seeds: both cases appear, cards are a permutation with Can't tell last, the pre-magnified mark is a visible lane 1 mark; the authored first round matches the table.
- Accounting: at `L4-far`, `turn-fern`, Check, then Can't tell, Check gives misses 0; at `L4-near`, Can't tell, Check gives misses 1; three wrong Checks then the glowing card gives hints 1.
- `upright.test.ts` and the landscape layout test run `[1, 2, 3, 4]`; four rows of 40-unit prints fit inside the strip at every view.

## Check tier

Level tier on a built game: typecheck, the Trackway Tales rule and upright tests, registry, lands, how-to, voice/clips and game-docs tests, one filtered browser play of level 4 (one wrong card, one wrong Can't tell at `L4-near`, a scrub along the lower lane, a hint), `fingerdemo` at level 4 (the bot plays the fitting card or Can't tell), and a 390×844 phone screenshot of each case. `npm run build` because the voice and how-to files change.

## Open decisions

Each has a default the build uses; none blocks it.

1. **Landmark set.** Default shell, stick, fern, rock (shore things the island already draws). Alternative: numbered pebbles, rejected because counting columns is not the skill here.
2. **Two creatures** (the study's other later case) stays a separate definition, now [level 5](trackway-tales-5.md); level 4 keeps one walker.
