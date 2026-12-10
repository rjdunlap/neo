# Box Balance level 6, *A fourth letter* (definition)

**Built:** level 6 (PR #3140); nothing further is defined here. The build's departures are noted in [the Box Balance page](../games/box-balance.md).

Documentation packet, 2026-12-10, branch `claude/define-box-balance-6`, [PR #3134](https://github.com/rjdunlap/neo/pull/3134). From the [Box Balance definition](box-balance.md#build-batches)'s later proposals: "A fourth letter, which needs its own layout check." This packet is that layout check, a search check of the shape rules and the fewest moves, and the level they lead to. Build batch: `box-balance 4`, one level.

## What you do

Four seesaws on the jetty and four letters, A, B, C and D, one past level 4's *Three boxes*. As at level 4, one seesaw can be solved alone. Each of the other three holds two letters, so its letter is found by swapping in a tag already found. Find the first letter, then pass each tag on until all four hang. The moves are level 4's: take the same off both trays, Share, and swap what balances. Nothing new is offered.

The learning is the same as levels 1–4: solving equations by doing the same to both sides and by substitution, now across a system of four. What is new is planning which tag to pass first when two seesaws both wait on it.

Use the next stable level ID, **6**, on the `grownup` band only (`grownup: { min: 1, max: 6 }`). Levels 1–5 keep their moves, rows, generator and pools unchanged.

## The search check

A throwaway vitest probe beside the built `logic.ts` (not committed) drew four-letter cases with a level-6 version of `drawCase`. Four letters have weights 2–9, all different. One seesaw holds one letter. The other three hold letters placed as level 4 places them: left, right or both, 1 to 3 at a time. Blocks then balance the seesaw as at level 4. It searched each case with the built moves, **Double off**.

**Letters placed freely on the other three seesaws** (level 4's rule: every letter on at least two seesaws). This does not work. Of 172 cases that kept the shape rules in 1,481 draws, only 2 finished in 10–11 moves. Most need 12–14 moves, 63 had no finish within 14, and 75 stopped at the search cap of 60,000 positions. A level that long would be a chore, and its hints could stop at the cap and say "no finish" wrongly. Allowing two or three letters a seesaw was little better: 1 of 158 shaped cases finished in 9, and 39 stopped.

**Two letters on each of the other three seesaws.** This works. Over 1,218 draws (seed 20261210):

- **Shaped cases:** 144 kept the shape rules below.
- **Fewest moves within 11:** 7 moves: 3, 8: 19, 9: 20, 10: 38, 11: 29.
- **No finish:** 27 had none within 11 moves.
- **Search stops:** 8 stopped at the search cap.
- **Accepted for the pool:** 48 distinct cases with fewest moves 8–10 (8: 11, 9: 13, 10: 24). Every one has a reachable graph of at most 20,000 positions and at most three piles on any tray in any reachable position.
- **Reachable graphs:** the largest has 11,068 positions, the median 276. The largest took 71 ms to walk on a laptop.
- **Rejected for the pool:** 8 cases had a larger graph, 6 passed 60,000 positions and 15 reached a fourth pile.

Because every reachable position's own reachable set lies inside the start's, a hint's search from any position stays under 11,068 positions. No hint can stop at the cap.

**Dead ends are rare here.** One in 25 reachable positions was sampled from the first six pooled cases, 437 positions in all. Every one had a finish. Back and the Back hint stay as they are; they will seldom be needed.

**Double stays off at level 6.** This packet did not search with it. `optionsFor` becomes `double: level === 5`, so level 6 offers only levels 1–4's moves and its counts match this check.

## Level 6 and its pool

| Level | Letters and seesaws | Fewest moves | Also required |
| --- | --- | --- | --- |
| 6 · *A fourth letter* | A, B, C, D; four seesaws | 8–10 | Exactly one seesaw can be solved alone. Each of the other three keeps exactly two letters after taking the same off both trays. Every letter is on at least one of those three. The reachable graph stays within 20,000 positions with at most three piles a tray. |

The two-letter rule replaces level 4's "every letter on at least two seesaws", which three two-letter seesaws and one solo seesaw cannot meet. They make seven appearances for four letters, and that rule needs eight. So one letter, often the last found, stands on a single seesaw.

About 1 draw in 25 passes. Each pass also walks a reachable graph, so level 6 draws from a **prebuilt pool of 48 cases**, like levels 4 and 5. Extend `scripts/box-balance-pool.mjs` to write a third export, `LEVEL_6_POOL`, in `pool.ts` (seed 20261210, about 1,300 draws, some seconds), with the same comment header style. Add `6: { min: 8, max: 10 }` to `ROWS`. The rule tests recompute every pooled case's shape, fewest moves and graph bound.

**Changes the build makes in `logic.ts`.**
- `LETTERS` gains `D`.
- `drawCase(6, …)` draws four letters with the placement above.
- `shapeProblems(6, …)` holds the row's rules.
- The level-4 branch's loop over three letters stays as it is.
- `generate` sends level 4 to `LEVEL_4_POOL`, 5 to `LEVEL_5_POOL` and 6 to `LEVEL_6_POOL`. Today `level >= 4` picks between two pools only, so 6 would fall to level 5's pool.
- `describeLevel` clamps to 6.
- `maxReachablePiles` gains a way to report the graph's size (or a separate count) for the pool's bound.

**What level 6 asks.** The search found this example; its moves are one shortest finish.

The case: A weighs 8, B 5, C 2 and D 3.
- 16 blocks balance two A.
- Two A balance B and 11 blocks.
- 10 blocks balance three C, D and a block.
- Two A, three C and a block balance 23 blocks.

1. Share the first seesaw in 2: A weighs 8.
2. Swap A for 8 blocks into the second seesaw (16 against B and 11).
3. Swap it into the fourth seesaw (three C and 17 against 23).
4. Take 11 off both trays of the second seesaw: B weighs 5.
5. Take 17 off both trays of the fourth seesaw (three C against 6).
6. Share it in 3: C weighs 2.
7. Swap C for 2 blocks, three times, into the third seesaw (10 against D and 7).
8. Take 7 off both trays: D weighs 3.

Eight moves. D stands on one seesaw only and is found last, through C.

## Play and presentation

**The layout check.** A second throwaway probe ran the built `layout(view, 4)` through the upright check used by `upright.test.ts`. Piles, tray edges, Share and the buttons were targets of at least 64 units, kept clear of each other and of the pet's corner, and the note and bar were included.

| View | Four seesaws as built | At 64 units |
| --- | --- | --- |
| 390 × 844 phone | Fits: trays two by two, piles 81 | Fits |
| 375 × 667 phone, no caption | Fits: one row of three, piles 88 | Fits |
| 430 × 932 phone with notch | Fits: two by two, piles 68 | Fits |
| 375 × 667 phone with captions | **Piles 44**: 10 targets under 64 | Needs 650 units of seesaws; the window has 491, so 159 units hide |
| 390 × 625 phone with captions | **Piles 47**: 10 targets under 64 | Needs 650; the window has 516, so 134 hide |
| Sideways 844 × 390, tablet 1024 × 768 | Fits: one row of three, piles 72 | Fits, but the seesaws' spacing comes out at −7 units, so a plank meets the piles below |

So four seesaws cannot stand stacked at 64 units on the two captioned phones, and no target may shrink. Four seesaws side by side do not fit either. A two-by-two grid with each tray's piles in one column fits only if no tray ever holds more than two piles, and only 24 of 278 probed cases kept to two.

**On those views the seesaws scroll.** AGENTS allows a grown-up board that cannot fit to scroll, and Word Search's sliding grid is the precedent. Reuse `clampSlide` and `slideCentering` from `src/engine/slide.ts`, and read the [input and rendering pitfalls](../DESIGN.md#input-and-rendering-pitfalls) first.
- **The window.** The board stands between the note and the buttons, which do not move. The seesaws lay out in the single-row form at 64-unit piles. The board is masked to that window and slides up and down. The slide is less than one seesaw's height: 134–159 units.
- **Tap or slide.** One pointer layer over the window tells a tap on a pile or tray edge from a vertical slide, as Word Search does. A pile still lifts on touch-down; a touch that becomes a slide drops the lift and does nothing else. Palm rejection and cancellation stay.
- **Out of view.** A soft edge strip shows at the top or bottom when seesaws lie beyond the window. While a swap is picking its target, the strip also carries a ring when a lit tray is out of view. Tapping the strip slides that way.
- **Hints.** A hint slides the board so everything it lights is in view (the source tray and the lit tray of a swap if both fit, else the lit one).
- **Elsewhere.** On every view that fits, nothing slides and the layout is today's at four seesaws. The layout records which form it chose and the window's height, so the test can check it.

**The rest of the layout.**
- **The top bar** holds the move count and four tags. Today's tag step of 130 units puts D's box icon over the move count on an upright 626-unit bar. Bring the step to about 112 units at four letters and check that the count and all four tags stay apart.
- **Sideways** needs plank room between four stacked seesaws: a shorter plank at four, or the board slides there too. The layout test checks plank-to-pile clearance.

**The fourth box.** D gets its own box shape and colour in `art.ts`, so no letter is told apart by colour alone: a round, lidded tin in a palette colour not used by A's paper parcel, B's slatted crate or C's orange hatbox. It also gets a crayon outline and its letter.

**Moving, feedback and credit.** As levels 1–4. Misses stay 0, hints count, Back and Start over are free, and the finish note names the fewest moves. The finish line slots four letters ("A weighs 8, B weighs 5, C weighs 2, D weighs 3"). The tags ring in turn on four pentatonic notes.

**Voice.** No new line is needed. The hint, cue and finish lines already slot the letter and number, and `pileWords` and `trayWords` read `LETTERS`, so D is said like the others. The voice coverage test runs at level 6.

**Describe line.** "A fourth letter: four seesaws and four letters—find one, then pass each tag along."

**Idle note at level 6.** "One seesaw solves alone. Find it, then pass each tag to the seesaw that waits on it."

**How-to card, level 6.** Four seesaws with the first tag found and swapped into two seesaws at once. Note: "Each tag you find can be swapped into more than one seesaw." Name no other level; the how-to test forbids it. The ghost finger plays the first shortest finish, sliding the board first on a view that slides.

**Grown-ups' wording.** Unchanged.

## Build batch `box-balance 4` (level 6)

**Checks:** typecheck and unit tests:
- every pooled level-6 case recomputed: its shape rules, fewest moves in 8–10 with Double off, a reachable graph within 20,000 positions, at most three piles a tray, and no search stop;
- the hint walk at level 6 from sampled positions;
- `generate` at levels 4, 5 and 6 picks from the right pool;
- levels 1–5's tests pass unchanged, and `optionsFor(6)` offers no Double;
- the layout test at four seesaws on every view in `upright.test.ts`: every target at least 64 units, the sliding form chosen on the two captioned phones and nowhere else, the window clear of the caption and the buttons, the bar's four tags clear of the move count, and plank clearance sideways;
- voice coverage at level 6.

**Browser:** one filtered `boxbalance` play at level 6 on the 390 × 625 captioned phone, with one swap whose lit tray starts out of view and one hint. Take one upright screenshot mid-slide with two tags hanging, and run `fingerdemo` at level 6. Build, since `art.ts` gains a box.

## Source check

Nothing new was opened. Solving a system by substitution, one equation's answer into the next, is what the [algebra-balance study](../deep-dives/subjects/algebra-balance.md) already places in the grown-ups' band. The moves, limits and counts are game rules checked by the probes; the boxes and blocks are invented. Whether a sliding board feels natural on a short captioned phone, and whether 8–10 moves over four seesaws feels like a satisfying finish or a long one, are for the build's screenshot and the grown-ups' phone play.
