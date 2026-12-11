# Frog Hop level 22: Three frogs (definition)

**Status:** defined 2026-12-11, not built. Build line in [READY](../READY.md) (`docs/ready/next/`).

*Game `frog-hop` · top of `school` (about 9 and up) and the grown-up window · named in [Two frogs](frog-hop-two-frogs.md#left-for-later)' *Left for later* ("three frogs (2, 3 and 4 meet on 12)"), from the [number-structure study](../deep-dives/subjects/number-structure.md#candidates-and-recommended-order) NS3 and the [Frog Hop dive](../deep-dives/frog-hop.md#build-slices-in-order).*

**Fun action and purpose.** Level 21's winding lily pad path from 0 to 24, now with **three** frogs on pad 0: green, orange and a new purple one, each hopping by its own number. She taps the first pad she thinks **all three** will land on, then watches them hop along together, each leaving its own mark, until all three sit on one pad. The purpose is the least common multiple of three numbers, one step past [CCSS 6.NS.B.4](https://www.thecorestandards.org/Math/Content/6/NS/) (which names two), seen as three skip counts on one line. The new idea is the **two-frog trap**: a pad where two frogs meet but the third hops over it (for 2, 3 and 4, pad 6, where green and orange meet and the frog hopping by 4 skips from 4 to 8). Every question has at least one such pad before the answer, so "two of them meet here" is never enough.

## Overlap and identity

Checked against `origin/main` at `71b1b2baf` (`logic.ts`, `two-scene.ts`, `game.ts`, `howto.ts`, `voice.ts`, `scripts/voice-clips/clips.mjs`, the game page and the woods browser suite).

- **Frog Hop 21 *Two frogs*** is the same path and question with two frogs. Level 22 keeps its path, its pads, its watch-first opening and its miss rules, and adds a third frog, a third mark and the two-frog trap. Level 21 is unchanged.
- **Swing Pals 10 *A row of three*** asks which swings come back together, a least common multiple in time, felt and never numbered. Here the multiples are numbered pads she reads. Same idea from another side, which is fine at this age.
- Nothing else in the game, or in Orchard Rows, Monster Munch's lunch boxes or Sum Crates, asks for a multiple shared by three numbers.

## Bands and level ID

The next free ID is **22** (levels 1–21 are built). It is appended, is not an entry level, and nothing is renumbered:

| Band | After this level |
| --- | --- |
| school | `{ min: 3, max: 22, order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21, 22] }` |
| grownup | `{ min: 13, max: 22, order: [13, 14, 15, 20, 21, 22] }` |
| lap, toddler, preschool, pre-K | unchanged |

`describeLevel(22)` gives the plan's name; the game page's row carries the *about 9 and up* note. Not a couch stop. Wherever level 21 is listed for the woods `hop` loop, `fingerdemo` and `upright.test.ts`, 22 is added beside it.

## The model (`logic.ts`)

- `HopMode` gains `'three'`; `ownScene('three')` is true. A plan `{ mode: 'three', top: 24, questions: 5, name: 'Three frogs: three hop sizes from 0, such as 2, 3 and 4; tap the first pad all three will land on' }` is appended to `PLANS` as entry 22. `THREE_LEVEL = 22`.
- **Triples** come from `THREE_TRIPLES`, computed by one rule: three different hop sizes from 2 to 8 whose least common multiple is at most 24 (so the meeting is on the path), where **two of them meet sooner** (some pair's least common multiple is below the three's, so a two-frog trap exists), and where the meeting is **not the biggest hop's first landing** (so following one frog is not enough). That gives exactly nine:

  | Triple | All three meet | Pads where exactly two meet first |
  | --- | --- | --- |
  | 2, 3, 4 | 12 (again on 24) | 4, 6, 8 |
  | 2, 4, 6 | 12 (again on 24) | 4, 6, 8 |
  | 3, 4, 6 | 12 (again on 24) | 6 |
  | 2, 4, 5 | 20 | 4, 8, 10, 12, 16 |
  | 2, 3, 8 | 24 | 6, 8, 12, 16, 18 |
  | 2, 6, 8 | 24 | 6, 8, 12, 16, 18 |
  | 3, 4, 8 | 24 | 8, 12, 16 |
  | 3, 6, 8 | 24 | 6, 12, 18 |
  | 4, 6, 8 | 24 | 8, 12, 16 |

  Left out by the rule: 2, 3, 6 (two frogs never meet before all three, on 6) and 2, 4, 8 (the answer, 8, is just the biggest hop's first landing). No triple with 7 fits on the path. In every triple one frog's hops are covered by the other two (the green frog's 2 in 2, 3, 4): with sizes to 8 and a path to 24 that cannot be avoided, and it is fine, because she still has to check all three.
- **Questions:** `threeQuestions(rng)` returns five, easiest meetings first. Question 1 is a **watch first** round with 2, 3, 4 (the frogs hop the whole path before she taps). Question 2 is 2, 3, 4 predicted. Question 3 is 2, 4, 6 or 3, 4, 6 (seeded). Question 4 is 2, 4, 5. Question 5 is one of the five triples that meet on 24 (seeded). So 2 × 5 = **10** triple orders. Which colour takes which hop is a seeded permutation per question (6 ways), so the smallest hop is not always green.
- `HopQuestion` gains `hopC` (the purple frog's hop size) beside level 21's `hopA` and `hopB`; `watch?: true` as on level 21. `start` is 0 and `target` is the least common multiple of the three, so `answerSlot`, the glow and `autotouch` work as on level 21.
- `allMeet(a, b, c)`: the least common multiple of three (built on `firstMeet`). `meetingsAll(a, b, c, upTo = 24)`: the pads from 1 to 24 all three land on (via `landings`).
- `threeMiss(q, pad)`: `'zero'` (pad 0), `'correct'`, `'later'` (all three land there, past the first; only 24 on the meet-on-12 triples), `'two'` (exactly two land there), `'one'` (exactly one), or `'none'`. For `'two'` and `'one'` it also says which colours land (`lands: ('green' | 'orange' | 'purple')[]`) so the voice can name them.

### Rule tests

- `THREE_TRIPLES` is exactly the nine triples above, computed in the test from the rule (sizes 2–8, three-way meeting at most 24, some pair meets sooner, meeting is not the biggest hop), not copied.
- For every triple, `allMeet` equals the least common multiple and at least one pad before it is a `'two'` pad.
- Five questions for 200 seeds: question 1 watches 2, 3, 4; question 2 predicts 2, 3, 4; question 3 meets on 12; question 4 is 2, 4, 5; question 5 meets on 24; all ten triple orders appear; each colour gets each of 2, 3 and 4 somewhere across the seeds.
- `threeMiss` names every pad 0–24 for every triple and colour order; exactly one pad is `'correct'`; `'two'` pads match the table's last column.
- The layout tests below, and levels 1–21 plan as before (same seeds, same questions).

## A round, step by step

1. The path: level 21's 25 pads, 0 to 24, laid out by `twoLayout`. All three frogs sit on pad 0. The sign at the top shows three frog faces, each with a small hop arc in its colour and its number under it; no other text.
2. **Watch first (question 1 only).** `hopthree.watch`: "Watch the three frogs hop: {a} by {n}, {b} by {k}, {c} by {m}. Then tap the first pad all three landed on!" The frogs hop together to the end of the path, a beat at a time, each landing playing its own note (green lowest, orange middle, purple highest) and leaving its mark. Then all three hop back to 0, the marks stay, and input opens.
3. **Predict (questions 2–5).** `hopthree` (the instruction the pet repeats): "The {a} frog hops by {n}, the {b} frog by {k} and the {c} frog by {m}. Which pad will all three land on first?" She taps a pad.
4. **Right pad.** The frogs hop together, leaving marks, until all three sit on that pad; the three marks turn into a three-colour ring, the frogs croak together, and `hopthree.yay` says "Yes! All three land on {n} first!". On the meet-on-12 triples they hop on to 24, which twinkles, with `hopthree.again`, "And all three meet again on {n}!". On 20 and 24 there is no second meeting on the path and the line is skipped (as level 21 skips it when there is none). Marks clear for the next question.
5. After five questions, the usual finish.

## Misses and hints

- **A tap during the hops** is ignored, with the touch-down ripple shown. **Pad 0** is never a miss: `hopthree.zero`, "They all start on 0. Where will all three land together next?".
- **A wrong pad is one miss.** The frogs hop together up to her pad (each stops on its last landing at or before it), leaving their marks, and the pet names what happened; then all three hop back to 0, **the marks stay**, and the question is open again:
  - `'two'` (the trap this level is for): `hopthree.two`, "The {a} and {b} frogs land on {n}, but the {c} frog hops over it." The frog that hops over gives one small hop in place on its last landing, so she sees which one is missing.
  - `'one'`: `hopthree.one`, "Only the {a} frog lands on {n}."
  - `'none'`: `hopthree.none`, "No frog lands on {n}."
  - `'later'`: `hopthree.later`, "All three land on {n}, but they met sooner. Look back along the path!", and the first meeting pad's three marks pulse once.
- **After two wrong pads** in a question, the meeting pad glows with `hopthree.hint`, "Find the pad with all three marks." One hint, counted as on level 21; the pause sheet's Show a hint does the same and counts once per question.
- **Watch first** can still be missed (a pad without all three marks): the same lines, with the marks already showing.
- **Accounting:** misses are wrong pads other than 0; hints are glows. A question won after the glow counts as helped.

## Screen and controls

- **Path and pads** exactly as level 21 (`twoLayout`: five rows of five upright at 130 by 130 hits, three rows sideways at 104 by 140, clear of the sign and the guide's corner). `twoLayout` gains an optional sign width (`signW`, default 460 so level 21 is unchanged); level 22 passes **600** for three faces, which fits every view (the narrowest, upright, is 768 wide).
- **Sign:** three faces at 0.46 scale at a fifth, a half and four fifths of the sign's width, each with its colour's hop arc and its number under it.
- **Marks,** told apart by shape and place as well as colour: green leaf at a pad's upper left and orange flower at its upper right (level 21's), and a **purple berry pair** (two small circles on a stalk, `swatch.purple`) at the pad's top centre, above the numeral. The meeting ring is three 120° arcs, green, orange and purple.
- **Frogs:** the purple frog is `frogArt(swatch.purple)`. Three frogs on one pad sit at 0.6 scale, offsets −28, 0 and +28 with the middle one 8 higher, so all three show on a 130 pad; two on one pad use level 21's ±22 at 0.6; one alone sits centred at 0.7.
- `upright.test.ts` gains level 22 at 390 × 844 and 844 × 390. A layout test checks, at four views, that the 600 sign clears the top row's hits and stays on screen.

## Ghost finger, how-to card and voice

- **Ghost finger:** `autotouch` returns the meeting pad (on question 1 after the watch). Level 22's right answers hop up to 24 beats, like level 21's, so run `FINGER_ONLY=frog-hop FINGER_LEVELS=22` early against the 75 s finger limit (`MAX_SECONDS_FINGER`); if it overruns, shorten the right-answer beat for this level (0.22 s to 0.18 s), not the watch.
- **How-to card,** level-scoped, and within `howto.test.ts`'s 840-character card cap (shorten level 21's own entries' wording only if the cap needs it, never their meaning):
  - step `{ from: 22, to: 22, text: 'Three frogs hop from 0, each by its own number. Tap the first pad all three will land on. Two frogs meeting is not enough!' }`
  - finish `{ from: 22, to: 22, text: 'Five sets of three frogs meet, then the round is done.' }`
- **Voice:** `hopthree`, `hopthree.watch`, `hopthree.zero`, `hopthree.yay`, `hopthree.again`, `hopthree.two`, `hopthree.one`, `hopthree.none`, `hopthree.later`, `hopthree.hint`, worded above; colours ride `{a}`, `{b}`, `{c}` and numbers `{n}`, `{k}`, `{m}`. `hop` is a rendered prefix in `scripts/voice-clips/clips.mjs`, so these go under the new, unrendered `hopthree` prefix (as Key It Out 6 used `keyentry`), with a voice-clip READY line added at build. Every line is under 180 characters. Run `node scripts/content-barrels.mjs`.

## Scene

Its own class, `ThreeFrogs` in `three-scene.ts`, chosen by `create` like the other `ownScene` levels. It reuses `twoLayout`, `pad-art.ts`, level 21's path drawing and frog art in the paper cut-out style with crayon outlines ([ART-STYLE](../ART-STYLE.md)). Moving level 21's path and mark drawing into a shared helper is fine if level 21 draws the same; do not turn `TwoFrogs` into a three-frog class. Busy flag while frogs hop, so the browser play can wait on it rather than on timeouts.

## Content review

The least common multiple of three numbers extends 6.NS.B.4's two; the age note (about 9 and up) follows level 21 and the number-structure study's table. The arithmetic and the trap pads are checked by the rule tests. No claim is made beyond what she does on screen.

## Left for later

- Four frogs, or sizes past 8 on a longer folded path (the M rung named in level 21's *Left for later*).
- A "which frog can stay home?" question (the frog whose hops the other two already cover), once a child has played this.
- **Device check** (for DEVICE-CHECKS once built): does a 9-year-old tap the first two-frog pad, and does the hop-in-place on a `'two'` miss make the missing frog clear?

## Build checks

New level with its own scene: typecheck, the rule tests above (existing Frog Hop tests unchanged), `upright.test.ts`, `howto.test.ts`, registry, one filtered browser play of 22 upright on a touch phone (`HOP_LEVELS=22` in `woods-batch`) with one `'two'` miss (pad 6 on 2, 3, 4), one `'later'` miss (24 on a meet-on-12 triple) and one glow, `fingerdemo` at 22, and a 390 × 844 phone screenshot after a right answer.
