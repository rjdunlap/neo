# Lantern Lights level 11, *Five by five, three steps* (definition)

**Built:** level 11 ([PR #3182](https://github.com/rjdunlap/neo/pull/3182)); nothing left to build here.

Defined 2026-12-11, docs only, branch `claude/define-lantern-lights-five-three`. This is the first item of [Half-lit lanterns](lantern-lights-half-lit.md#left-for-later)' *Left for later* ("a 5 by 5 three-step level 11") and slice 6 of the [Lantern Lights dive](../deep-dives/lantern-lights.md#build-slices-in-order). **Ready to build:** every call below has a default the build uses under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S8: the definition's leans are adopted). The rule is a game rule and every number below was measured with the game's own `solveSteps`, `makeStepPond` and `namedStepHint` in a throwaway test (not committed), so no fact needs a source or a reviewer.

## What you do

Level 10's pond, one size up. The same paper lanterns with three steps, **dark**, **half lit** and **lit**; a tap moves the lantern and the four beside it one step on, a lit one round to dark; every lantern lit finishes the pond. Nothing about the rule, the taps, Undo's step back, the hint or the replay changes: only the pond is 5 by 5 and the plan asks for more presses.

**Why it is a level and not just more of level 10.** A 4 by 4 three-step pond has two free choices (9 ways to win), so its fewest is usually a short, local fix. A 5 by 5 one has three free choices (27 ways), and at the plan below its fewest is 8 to 12 presses spread across the pond, with a lantern pressed twice in every pond's short way. She has to carry *how many times* across a board too big to see at once, the same step up that levels 5–6 make over levels 3–4 on the two-step pond.

**Band.** `grownup` only, the next level after *Half-lit lanterns*: `LEVELS` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 11 } }`. School keeps its two 3 by 3 ponds; levels 1–10, the couch course (pinned at 6) and couch trips (to level 5) do not change.

## The pond and the fewest presses

What the throwaway test found on 5 by 5 three-step ponds:

| What was measured | Result |
| --- | --- |
| Free choices on every pond | 3, so **27 ways** to win a pond that can be lit (every one of 3,000 kept ponds) |
| Random 5 by 5 boards that can be lit at all | 65 of 2,000 (about 1 in 27), so a pond is always made by pressing from all lit, as on level 10 |
| Raw draws kept at scramble 6, at least 8 | 2,643 of 3,000 (88%); the longest run of dropped draws was 3, far under `makeStepPond`'s 300 tries |
| Fewest presses over 3,000 seeded ponds (`makeStepPond`, seeds 1–3,000) | 8: 837, 9: 1,008, 10: 802, 11: 296, 12: 57 |
| Ponds with more than one fewest way | 20 of 3,000 (under 1%); 16 of the 3,000 hint walks heard `lantern.hint-many` |
| Hint walk (cursor starting mid-pond, following each glow) | lit all 3,000 ponds in exactly their fewest presses |
| Hint walks that said `lantern.hint-twice` at least once | all 3,000 |

A scramble of 7, at least 9, was also measured (fewest 9–14, 94% kept) and left as a harder later step: 8–12 is already a clear rise from level 10's 6–8 and from level 6's two-step 5 by 5 ponds (at least 8).

**Worked example (for the tests).** From a lit pond, press top-left (row 1 column 1) twice, row 2 column 2 once, the centre twice, row 4 column 4 once and bottom-right once. Rows read top to bottom, `o` lit, `h` half, `.` dark:

`h o o o o / o . o o o / o o h o o / o o o . h / o o o h .`

Its fewest is **8**, and there is one fewest way: row 1 column 1 once, row 2 column 2 twice, the centre once, row 4 column 4 twice and bottom-right twice (each count is `3 − k` of the scramble's). `solveSteps` reports `ways: 27`, and `namedStepHint` from the centre glows the centre with `lantern.hint-one`.

**Seeded example.** `makeStepPond` at this plan with `new Rng(1)` gives `o o . o o / o o h . . / o . h . o / . . . . h / o . o o h`, fewest 8 in one way (row 1 column 4 twice, then row 2 columns 4 and 5, row 3 column 4, row 4 column 2 twice and row 4 column 5, once each); its first hint from the top-left corner glows row 1 column 4 with `lantern.hint-twice`. A build that changes how `makeStepPond` draws may change this board; the tests should then re-derive it rather than pin it.

## The level

| ID | Name (`describeLevel`) | Plan |
| --- | --- | --- |
| 11 | *Five by five, three steps: half-lit lanterns on a 5 by 5 pond* | 5 by 5, two ponds, scramble 6, at least 8, `steps: 3` |

`makeStepPond` takes the plan as it is: it presses six different lanterns once or twice each (seeded), drops a board still all lit or under eight presses, and keeps the first that passes. No new code path.

## What stays as built

Checked against the code on `main` (2026-12-11):

- **Taps, Undo, Start over, Hint, Show me a short way and credit** are level 10's table unchanged; `solveSteps`, `namedStepHint` and `shortStepWay` already take any size.
- **Voice.** `lantern.three` is said once a round whenever the pond has steps (`toldSteps` in `game.ts`), so it opens level 11 too; `lantern.hint-twice`, `hint-one` and `hint-many` are reused. No new line, so **no voice pass**.
- **How-to.** The `{ from: 10 }` step has no `to`, so it already covers level 11. No change.
- **Pictures and layout.** The 5 by 5 pond is the layout of levels 5, 6 and 9 (`pondLayout`), and the half picture scales with the cell as the lit and dark ones do. No layout or art code.
- **Counts** read `N presses · M of 25 lit` from the existing `lanternCount`.

## Rule tests (`logic.test.ts`)

1. `planFor(11)` is 5 by 5, `steps: 3`, scramble 6, at least 8, two boards; `describeLevel(11)` is its name and the grown-up max is 11.
2. The worked example: pressing the scramble above from all lit gives that board; `solveSteps` gives `ways: 27`, weight 8 and the one way listed; pressing that way lights it.
3. Over 200 seeded level-11 ponds: never all lit, fewest between 8 and 12, `ways` is 27, the hint walk lights each in exactly its fewest presses, and the short way's replay (with repeats) lights it.
4. Levels 1–10 unchanged: the existing tests pass as they are.
5. The registry, lands and how-to tests as they stand.

## Build slice

1. **Level 11, *Five by five, three steps*** (new level on an existing interaction): the `PLANS` row, `LEVELS` grown-up max 11, the rule tests above, and the game page's Grows into line. **Checks:** typecheck and the game's rule tests; one browser play of level 11 on a 390 × 844 touch phone (a press, Undo, a hint that says twice, then hints to the glow-up and Show me a short way) with a portrait screenshot mid-pond showing dark, half-lit and lit lanterns at the 5 by 5 cell size (level 10's screenshot was a 4 by 4 pond, so this is the one new thing to look at); `fingerdemo` at 11. No couch suite (the course and trips do not reach level 11).

## Left for later

A harder plan above this one (scramble 7, at least 9: fewest 9–14); a 6 by 6 three-step pond (one way to win, like the two-step 6 by 6); three steps on lily-pad shapes (`solveSteps` takes no mask today, though it could take one as `solve` does, and each shape's brute force would need redoing). None is queued.
