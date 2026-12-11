# Frog Hop level 21: Two frogs (definition)

**Status:** built 2026-12-02 ([PR #2639](https://github.com/rjdunlap/neo/pull/2639), `agy/frog-hop-21`).

*Game `frog-hop` · top of `school` (about 9 and up) and the grown-up window · from the [number-structure study](../deep-dives/subjects/number-structure.md#candidates-and-recommended-order) NS3, handed to the [Frog Hop dive](../deep-dives/frog-hop.md#build-slices-in-order).*

**Fun action and purpose.** A long lily pad path winds across the pond from 0 to 24, like a board-game track. Two frogs sit together on 0. The green one always hops by one number, the orange one by another (3 and 4, say). She taps the first pad she thinks **both** frogs will land on, then watches: the frogs hop along together, each leaving its own mark on every pad it lands on, until they sit side by side on the same pad. The purpose is common multiples and the least of them ([CCSS 6.NS.B.4](https://www.thecorestandards.org/Math/Content/6/NS/): "the least common multiple of two whole numbers less than or equal to 12", opened by the study), seen as two skip counts on one line rather than as a rule. The tempting wrong answer is the product (24 for 4 and 6), and the level is built so that answer is on the path and gets its own explanation.

## Overlap and identity

Checked against `origin/main` at `b5a0550f8` (`logic.ts`, `game.ts`, `howto.ts`, `voice.ts`, the game page and GAMES.md).

- **Frog Hop 19 *Who is further along?*** already puts two frogs on the line and compares where they sit. It never hops them by sizes or asks where they meet. Two frogs reuses its orange frog and the green one, not its question.
- **Frog Hop 3–13** hop one frog by a given amount. Nothing in the game skip counts two sizes at once.
- **Swing Pals 10 *A row of three*** asks which two swings come back together first, which is a least common multiple in time (`firstMeet` in its `logic.ts`). There the beats are felt and never counted or numbered; here the multiples are numbered pads she can read. Different act, same idea from another side, which is fine for a 9-year-old.
- **Orchard Rows 4–6** (NS1) are factor pairs of one number, not multiples shared by two.

## Bands and level ID

The next free ID is **21** (levels 1–20 are built). It is appended, is not an entry level, and nothing is renumbered:

| Band | After this level |
| --- | --- |
| school | `{ min: 3, max: 21, order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21] }` (16–20 stay out of school, as now) |
| grownup | `{ min: 13, max: 21, order: [13, 14, 15, 20, 21] }` |
| lap, toddler, preschool, pre-K | unchanged |

School gains an `order` only so that 21 can sit above 15 without pulling 16–20 in; play order for 3–15 is unchanged. `describeLevel(21)` gives the plan's name, and the game page's row carries the *about 9 and up* note. Not a couch stop. The woods `hop` loop's level list and `fingerdemo`'s levels add 21.

## The model (`logic.ts`)

- `HopMode` gains `'two'`; `ownScene('two')` is true. A plan `{ mode: 'two', top: 24, questions: 5, name: 'Two frogs: one hops by 3, one by 4, from 0; tap the first pad both will land on' }` is appended to `PLANS` as entry 21. `TWO_LEVEL = 21`.
- **Hop pairs** come from `TWO_PAIRS = [[2, 3], [2, 5], [3, 4], [4, 6]]`: every pair of hop sizes from 2 to 6 whose least common multiple is at most 12 and where neither size divides the other (so the answer is never just the bigger hop's first landing). Their first meetings are 6, 10, 12 and 12, and every pair meets again on the path (12, 20, 24, 24), so a "later meeting" pad is always tappable.
- **Questions:** `twoQuestions(rng)` returns five. Question 1 is a **watch first** round with `[2, 3]`: the frogs hop the whole path before she taps. Question 2 is `[2, 3]` predicted. Questions 3–5 are `[2, 5]`, `[3, 4]` and `[4, 6]` in a seeded order with `[3, 4]` always before `[4, 6]` (so the product trap comes after she has seen 12 once). Which colour takes the smaller hop is seeded per question.
- `HopQuestion` gains `hopA` and `hopB` (the green and orange hop sizes) and `watch?: true`. `start` is 0 and `target` is `firstMeet(hopA, hopB)`, the least common multiple, so `answerSlot`, the glow and `autotouch` work as on the other levels.
- `landings(hop, upTo)`: the multiples of `hop` from `hop` to `upTo`. `meetings(a, b)`: the common multiples from 1 to 24.
- `twoMiss(q, pad)`: `'correct'`, `'zero'` (pad 0), `'later'` (a common multiple past the first), `'green'` or `'orange'` (only that frog lands there), or `'none'`.

### Rule tests

- `TWO_PAIRS` is exactly the pairs above, computed in the test from the rule (sizes 2–6, least common multiple at most 12, neither divides the other), not copied.
- `firstMeet` equals the least common multiple for every pair, and every pair has a second meeting at most 24.
- Five questions; question 1 watches `[2, 3]`, question 2 predicts `[2, 3]`, 3–5 hold each other pair once with `[3, 4]` before `[4, 6]`; colours seeded, for 200 seeds.
- `twoMiss` names every pad 0–24 for every pair, and exactly one pad is `'correct'`.
- `twoLayout` (below) at four views: 25 pads on screen, every hit at least 120 by 120, no two overlapping, all clear of the guide's corner, and the path's order follows the snake.
- `LEVELS.school` and `LEVELS.grownup` are the tables above, `planFor(21)` is the two plan, and levels 1–20 plan as before (same seeds, same questions).

## A round, step by step

1. The path: 25 pads 0 to 24, each with its numeral, laid out as a winding track. Both frogs sit on pad 0. The sign at the top shows the two frog faces, each with a small hop arc and its number (3 under green, 4 under orange); no other text.
2. **Watch first (question 1 only).** `hop.two.watch`: "Watch the {a} frog hop by {n} and the {b} frog hop by {k}. Then tap the first pad they both landed on!" The frogs hop together to the end of the path, a beat at a time, each landing playing its own note (green lower, orange higher) and leaving its mark. Then input opens.
3. **Predict (questions 2–5).** `hop.two` (the instruction the pet repeats): "The {a} frog hops by {n}. The {b} frog hops by {k}. Which pad will they both land on first?" She taps a pad.
4. **Right pad.** The frogs hop together, leaving marks, until both sit on that pad; both marks turn into a two-colour ring, the frogs croak together, and `hop.two.yay` says "Yes! They both land on {n} first!". Then they hop on to their next meeting pad, which twinkles, and `hop.two.again` says "And they meet again on {n}!". Marks clear for the next question.
5. After five questions, the usual finish.

## Misses and hints

- **A tap during the hops** is ignored, with the touch-down ripple shown. A tap on **pad 0** is never a miss: `hop.two.zero`, "They both start on 0. Where will they land together next?".
- **A wrong pad is one miss.** The frogs hop together up to her pad (each stops on its last landing at or before it), leaving their marks, and the pet names what happened; then both frogs hop back to 0, **the marks stay**, and the question is open again:
  - `'green'` or `'orange'`: `hop.two.one`, "The {a} frog lands on {n}, but the {b} frog hops over it."
  - `'none'`: `hop.two.none`, "Neither frog lands on {n}."
  - `'later'` (the product trap): `hop.two.later`, "They both land on {n}, but they met sooner. Look back along the path!", and the first meeting pad's two marks pulse once.
- **After two wrong pads** in a question, the meeting pad glows with `hop.two.hint`, "Find the pad with both marks." One hint, counted as on the other levels; the pause sheet's Show a hint does the same and counts once per question.
- **Watch first** can still be missed (a pad without both marks): the same lines, with the marks already showing.
- **Accounting:** misses are wrong pads other than 0; hints are glows. A question won after the glow counts as helped.

## Screen and controls

- **The path** is drawn as a soft paper water channel joining the pads in order, so a turn at a row's end reads as the track bending, not a new line. Pads reuse `pad-art.ts` (`drawPad`) with numerals; two-digit numerals fit the pad at four views.
- **Upright (the phone, 768 wide):** five rows of five, `0–4` left to right, `5–9` right to left, `10–14`, `15–19` right to left, `20–24` left to right, at a 140 pitch (hits 130 by 130) under the sign. Every upright phone is taller than 768 by 1024 here (390 × 844 gives about 1660), so the five rows fit with the bottom row above the guide's bottom-left corner (about 160 by 170).
- **Sideways (1024 by 768):** three rows, `0–8`, `9–17` right to left, `18–24` left to right, at `PAD_STEP` (104 across, hits 104 by 140, which the school band's 100 floor allows); the last row starts at the left under 17, so the rows sit high enough (about 145 apart) that pad 18 clears the guide's corner.
- **Marks:** the green frog leaves a small leaf at a pad's upper left, the orange frog a small flower at its upper right, so the two are told apart by shape as well as colour. Both frogs share pad 0 and any meeting pad side by side at about 0.7 scale.
- `twoLayout(view, corner)` in `logic.ts` returns the 25 pad centres, the hit size and the sign; `upright.test.ts` gains level 21 at 390 × 844 and 844 × 390.

## Ghost finger, how-to card and voice

- **Ghost finger:** `autotouch` returns the meeting pad (on question 1 after the watch).
- **How-to card,** level-scoped:
  - step `{ from: 21, to: 21, text: 'Each frog hops from 0 by its own number. Tap the first pad both frogs will land on. A wrong pad shows where each frog lands.' }`
  - finish `{ from: 21, to: 21, text: 'Five pairs of frogs meet, then the round is done.' }`
- **Voice:** `hop.two`, `hop.two.watch`, `hop.two.zero`, `hop.two.yay`, `hop.two.again`, `hop.two.one`, `hop.two.none`, `hop.two.later`, `hop.two.hint`, worded above. Colours ride `{a}` and `{b}` as on level 19 (`furtherNames`), numbers ride `{n}` and `{k}`. The `hop.` prefix is not rendered (`scripts/voice-clips/clips.mjs`), so no clip is needed in a cloud session. Every line is under 180 characters. Run `node scripts/content-barrels.mjs`.

## Scene

Its own class, `TwoFrogs` in `two-scene.ts`, chosen by `create` like the other `ownScene` levels. It reuses `pad-art.ts` and level 19's frog drawing (green and the orange swatch), in the paper cut-out style with crayon outlines ([ART-STYLE](../ART-STYLE.md)). Busy flag while frogs hop, so the browser play can wait on it rather than on timeouts.

## Content review

Common multiples and the least of them are 6.NS.B.4 as the study opened it; the age note (about 9 and up, U, with M later) follows the study's table. The arithmetic is checked by the rule tests. No claim is made beyond what she does on screen.

## Left for later

- **The M rung** (11–14): any two hops to 12 on a longer path (the study's M row), for instance 6 and 8, or 9 and 12, which needs a line to 72 and a sliding or folded view.
- **Three frogs** (2, 3 and 4 meet on 12): **defined** 2026-12-11 as level 22, [*Three frogs*](frog-hop-three-frogs.md).
- **Device check** (for DEVICE-CHECKS once built, parked while the focus is the phone): does a 9-year-old count on in each frog's steps, or guess the product?

## Build checks

New level with its own scene: typecheck, the rule tests above (existing Frog Hop tests unchanged), `upright.test.ts`, registry, one filtered browser play of 21 upright on a touch phone with one wrong pad (the product on `[4, 6]`) and one glow, `fingerdemo` at 21 (`FINGER_ONLY=frog-hop FINGER_LEVELS=21`), and a 390 × 844 phone screenshot after a right answer.
