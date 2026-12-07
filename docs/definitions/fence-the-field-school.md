# Fence the Field, levels 5–6: the school opening on a little field (definition)

**Built:** levels 5–6 (PR #2869): all of this definition.

**Status:** defined 2026-12-06 (READY line 2289, docs only, branch `claude/nightly-define-fence-the-field-school`, [PR #2864](https://github.com/rjdunlap/neo/pull/2864)) from the [levels 1–4 definition](fence-the-field.md#build-batches)'s later proposal "a school opening for the study's M audience, with its own wording check". Built 2026-12-06 (PR #2869, `claude/nightly-fence-the-field-little-field`). The pool script printed level 5: 3,963 classes tried, 3,555 pass, 60 kept; level 6: 13,928 tried, 376 pass, 60 kept (levels 1–4 pools byte-identical). One change from this definition: on the little field the hint names a give plainly ("Give this one: it costs least.") and never the run1/run2/run3/loop lines, because a hinted play-out reached those on turns where every rail is equally good (19 + 7 middle-rail hints across the pools); a unit test confirms only claim, safe and give hints occur at levels 5–6.

**Fun action and purpose:** the same dots and boxes against the pet, on a **little field of six plots, three across and two down**, opened to the top of `school`. Level 5 *Little field: close it* starts with a plot or two ready to claim; level 6 *Little field: don't hand it over* starts with none ready, and the move is the rail that makes no plot ready. The learning is the first two ideas of the game (take what is ready; a third rail hands a plot over), with the runs and the leave-two kept for grown-ups.

## Why a little field, not levels 1–2

Opening the built levels 1–2 to `school` was the first reading of the proposal, and it fails the target rule. AGENTS sets **100 logical units** for every band but `grownup` (64). The three by three field's rail targets are half a plot (`s / 2`), and they are 100 only where the field gets 200-unit plots. The built layout measured (layout probe 2026-12-06, `layout()` on the upright test's views): 100 on the tall upright phones, but **85** on the captioned 375 × 667 phone (plots 170), **88.5** at 390 × 625 (177), **82.5** on the 625 × 390 sideways phone (165) and **90** on the sideways tablet (180). The field is 3.5 plots each way and the caption bubble, Home's column and the score strip leave no room for 700 units on those screens, so no layout change fits it.

A field one plot smaller in one direction does fit: three plots by two is 700 × 500 units (3.5 × 2.5 plots of 200), drawn three across upright and turned to two across sideways. Every rail target is **100 units on every view** with no shrinking:

| View (the upright test's set) | Space the field has | Little field at `s = 200` |
| --- | --- | --- |
| Upright phone, small, tall (no bubble) | 768 wide; from `top = 210` to `h − 124` (1,328 / 1,032 / 1,164) | 700 × 500, centred, room to spare |
| Captioned 375 × 667 (bubble from y 781) | 210 to 781 = 571 | 500 tall fits, 71 to spare; Help at x 644–764 beside the bubble's right edge (640) |
| Short phone 390 × 625 (bubble from y 806) | 210 to 806 = 596 | fits, 96 to spare |
| Sideways phone 625 × 390 (1,231 × 768) | 736 tall; right of the 640-wide bubble | turned, 500 × 700: left edge at 727, clear of the bubble; score and Help on the left above it, as now |
| Sideways tablet 1024 × 768 | 736 tall; 1,024 wide | turned, 500 × 700 at x 520–1,020: the bubble crosses its left column while the pet speaks, the tablet exception the built test already makes |

The three by three field stays exactly as built for grown-ups.

## Identity, band and placement

- **New level IDs 5 and 6, `school` only.** `LEVELS` in `logic.ts` becomes `{ school: { min: 5, max: 6 }, grownup: { min: 1, max: 4 } }`; `index.ts` changes `bands` to `['school', 'grownup']` and adds `entryLevels: [5, 6]`, so a birthday or pin that carries 5 or 6 into `grownup` starts that band at level 1 (`landing` in `src/progress/difficulty.ts`), not at the top. Two smooth rounds at 5 step to 6; two struggling rounds at 6 step back to 5. Grown-ups never play 5–6.
- **Top of `school`, no gate.** Under standing rule S2 ([decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)), older content sits at the top of `school` with an age note and no gate. The [strategy-games study](../deep-dives/subjects/strategy-games.md#candidates-and-recommended-order) lists Fence the Field for audiences G and M (11–14, today's top of `school`); the game page, README row and how-to `note` say **"about 11 and up"**.
- **Home stays Lantern Lake.** Add Fence the Field to the `lantern-lake` comment in `src/content/lands.ts` that lists the grown-up puzzles opening levels to school (Island Bridges, Lantern Lights, Pond Conga, Word Search, Observatory Files, Truth Bridge). Wonder Woods lists it by its Puzzle Peaks subject.
- **Overlap.** Shell Rows (`shell-rows`, Puzzle Peaks, school) is the other game against the pet; it has one right move per puzzle and a row to make. Meadow Pens fences pens with no opponent. Nothing in `school` has the claim-and-go-again turn.

## The little field

The rules are the built ones, on a field of `cols × rows` plots. Everything in [the field, the solver and the pools](fence-the-field.md#the-field-the-solver-and-the-pools) holds with the counts changed:

- **Geometry.** 3 × 2 plots, 4 × 3 posts, **17 rails**: 9 across (`r * 3 + c`, `r` 0–2, `c` 0–2), then 8 down (`9 + r * 4 + c`, `r` 0–1, `c` 0–3). Six plots. Her target is `(6 + value(start)) / 2`.
- **The build generalises the field, not the rules.** `PLOT_RAILS`, `RAIL_PLOTS`, `railPosts`, `FULL`, the symmetries and the solver's memo become per field (a `Field` value for 3 × 3 and one for 3 × 2, chosen by the level's plan); `value`, `sound`, `kindOf`, `runs`, `hint`, `petReply`, `fits` and the play-out filters take the field and are otherwise unchanged. The memo is keyed per field so the two never share entries.
- **Symmetry.** A three by two rectangle has four symmetries (identity, the two flips, the half turn), not eight. Turning the field sideways is drawing, not a symmetry: the scene draws post `(x, y)` at `(y, x)` when the view is not upright, and the rails keep their numbers.
- **Levels' tests.** Level 5 uses level 1's test, level 6 level 2's, each with **both** play-out filters (no turn whose only sound rails are leave-twos, none whose only sound rails are gives into a shortest run), so neither level charges a miss for a skill it has not taught.

| Level | Field | Open rails | The start position's test | Classes (4 symmetries) |
| --- | --- | --- | --- | --- |
| 5 · *Little field: close it* | 3 × 2 | 5–7 | Level 1's: at least one plot ready, every sound first rail a claim, at least one unsound rail | 228 + 1,064 + 2,263 = **3,555** |
| 6 · *Little field: don't hand it over* | 3 × 2 | 8–10 | Level 2's: no plot ready, a safe rail exists, every sound first rail is safe, at least one give is unsound | 62 + 175 + 139 = **376** |

**How the counts were found.** A standalone copy of `logic.ts` on `origin/main` (2026-12-06), with only the geometry block and the symmetry list rewritten for `cols × rows` and its `fits` unchanged, enumerated all 2¹⁷ rail sets with no plot closed. By open rails: level 1's test passes 12 classes at 4 open, 228 at 5, 1,064 at 6, 2,263 at 7, 3,016 at 8; level 2's passes 4 at 7, 62 at 8, 175 at 9, 139 at 10. The ranges above drop the thin ends (4 open is a two-rail round; 7 open for level 6 has four classes). Both pools are far over the 20-class floor; the pool script keeps the first 60 classes of each, as for levels 1–4, and the build records its own printed counts here.

## Turns, misses, hints, voice

Unchanged from [turns, misses, hints and credit](fence-the-field.md#turns-misses-hints-and-credit): tap to lay, the pet's sound rails at about 0.6 s each, *show me why* then step back, one miss per distinct unsound rail per position, the second miss and Help glow a sound rail of the level's kind (a claim at 5, a safe rail at 6), and hints always lead to her target (the rule test's hint walk runs on both new pools).

**Voice (`voice.ts`, `fence.*`, an unrendered prefix, so device speech, no Kokoro render).** Every line the little field can produce already exists except the finishing score, which today says the split of nine (`fence.score.n`, "*n* for you, *9 − n* for me"). Add **`fence.score6.0`–`fence.score6.6`** ("Three for you, three for me.", …) and pick the set by the field's plot count. Targets 0–6, "That handed me 1–6" and "Now you could only get 0–5" are inside the existing ranges. The leave-two line and the run-of-two middle-rail line cannot be reached (the filters exclude those turns); the build's voice test checks that every line the two new pools and their hinted play-outs produce has a voice line.

## Wording check (school, about 11 and up)

Every string reachable at levels 5–6, from `voice.ts`, `game.ts` and the how-to card:

| Where | Words | Check |
| --- | --- | --- |
| Instruction | "Lay one rail each. Close a plot to claim it and go again. Get as many as you can." | Three short sentences, the whole rule. "Rail", "plot" and "claim" are pictured at once (a rail darkens, a lantern fills the plot) |
| Score strip and target | "You can get *n*." | A promise, not a score to beat |
| Cost replay | "That handed me *n*." / "Now you could only get *n*. Try another rail." | Says what the rail cost and what to do; never "lose", "wrong" or "beat" (the built packet's rule) |
| Finish | "*n* for you, *6 − n* for me." | States the split without judging it |
| Hints | "Close this plot: it has three rails." / "This rail makes no plot ready." / "Give this one: it costs least." (built: the give hint is always this plain line on the little field, never the run lines) | Each names the thing that glows. "Ready" is the one game word: a plot with three rails, said in the level-5 hint the first time it matters |
| Turn lines | "Your turn." / "My turn again." / "That rail is down already." | Short, literal |
| Never at 5–6 | the leave-two line, "Give the two by the middle rail…", "the loop" | Excluded by the play-out filters; a unit test confirms no hinted play-out from either pool produces them |

No word is above an 11-year-old's everyday reading; the only abstract idea, "costs", is shown by the replay before it is said.

## How-to card, ghost finger, layout

- **How-to (`howto.ts`).** Add `{ from: 5, to: 5, text: 'A plot with three rails is ready: tap its last rail to claim it, then lay again.' }` and `{ from: 6, to: 6, text: 'No plot is ready: tap a rail that leaves every plot with two rails or fewer.' }` (levels 1 and 2's own words, so the card reads the same at school), and add to `note`: "At school (about 11 and up): a smaller field of six plots." The card stays under `howto.test.ts`'s 840 characters at every level and avoids its forbidden words.
- **`describeLevel`.** 5: "Little field: claim the plots that are ready, then play out six plots"; 6: "Little field: find the rail that makes no plot ready".
- **Layout (`layout.ts`).** `layout(view, field)`: for the little field, `s = 200` always; upright, the field 3 across under the score strip (`top = 210`), centred in what is left above the caption bubble or above Help, and Help below the field on the right (x 644–764 at 768 wide, clear of the 640-wide bubble); sideways, the field turned (2 across, 3 down) on the right, score and Help on the left as built. `railTarget`, `railAt`, `plotAt` and `railUnder` take the field (and the turn). The three by three layout does not change.
- **Ghost finger.** `autotouch` already taps the hinted rail; it works on the little field through `railAt`.

## Build slice

**`fence-the-field 3`, levels 5–6, the little field (school):** after this definition merges.

- **Changes:** `logic.ts` (a `Field` per plan, the 17-rail geometry, four symmetries, `LEVELS`, plans 5–6, `describeLevel`), `scripts/fence-the-field-pool.mjs` and `pools.json` (pools `5` and `6`), `layout.ts` (the field and the turn), `game.ts` (draw and hit-test through the field), `voice.ts` (`fence.score6.*`), `howto.ts`, `index.ts` (`bands`, `entryLevels`), `src/content/lands.ts` (comment), `docs/games/fence-the-field.md` and `npm run game-docs`.
- **Checks (new levels on the existing interaction, a new field size):** `npm run typecheck`; `npx vitest run src/games/fence-the-field src/games/registry.test.ts src/content/lands.test.ts src/content/howto.test.ts src/content/game-docs.test.ts`, with new cases: every listed 5–6 position passes its test under the 3 × 2 field, classes distinct under its four symmetries, the solver against a brute-force count on small 3 × 2 positions, the hint walk on both pools, no leave-two or middle-rail line reachable, voice coverage, and the upright test run for the little field on every view with the **100-unit** floor (`uprightProblems(v, targets, 100)`), Help clear of the bubble except the tablet; the levels 1–4 tests unchanged. **Browser and build:** extend `BROWSER_SUITE=fencethefield` with a `school` play at 390 × 625 with captions: finish level 5, then at level 6 lay one unsound rail (replay and step back), lay it again (no new miss), follow Help, rotate and finish with one sticker. `BROWSER_SUITE=fingerdemo FINGER_ONLY=fence-the-field FINGER_BAND=school FINGER_LEVELS=6`. Phone screenshots (390 × 844) of both levels. `npm run build`.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **The little field for school.** Default: 3 × 2 at levels 5–6. Alternative: levels 1–2 opened as they are, which needs the 100-unit rule waived on short and sideways screens; AGENTS does not allow that for `school`.
2. **Grown-ups and the little field.** Default: grown-ups keep 1–4 only. Alternative: list 5 first in `grownup`'s `order` as a warm-up; not chosen, because the grown-up ladder already opens on a short level 1.

## Source check

Nothing new was opened. The game's rules and the [Dots and Boxes article](https://en.wikipedia.org/wiki/Dots_and_boxes) check stand as recorded in [levels 1–4](fence-the-field.md#source-check); that article's note that a small board suits learning supports the smaller field. The target sizes, view sizes and pool counts above were read from `layout.ts`, `upright.test.ts`, `caption-layout.ts` and an enumeration of a copy of `logic.ts` on `origin/main`.
