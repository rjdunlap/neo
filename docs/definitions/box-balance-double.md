# Box Balance level 5, *Double* (definition)

**Built:** level 5 (PR #2867); nothing further is defined here. The build's departures are noted in [the Box Balance page](../games/box-balance.md).

Documentation packet, 2026-12-06, branch `claude/nightly-define-box-balance-double`, [PR #2865](https://github.com/rjdunlap/neo/pull/2865). From the [Box Balance definition](box-balance.md#build-batches)'s later proposals: "a **double** move (put the same again on both trays), the inverse of Share … it needs its own search check." This packet is that check and the level it leads to. Build batch: `box-balance 3`, one level. Built (PR #2867); the build's departures are noted below.

## What you do

Two seesaws on the jetty, two letters, A and B, as at level 3. A new button under each seesaw, **Double**, puts the same again on both of its trays: every pile on that seesaw doubles, so 1 A and 1 B against 10 blocks becomes 2 A and 2 B against 20. The seesaw stays level, because both trays doubled.

At this level no finish exists without doubling. The two seesaws hold the same letters in counts that do not fit inside each other: one says 2 A balance 3 B, the other A and B balance 10 blocks. The group 2 A does not fit inside a tray with one A, and the group "A and B" does not fit inside 2 A or 3 B. Doubling the second seesaw makes 2 A and 2 B against 20, and now 2 A fits: swap it for 3 B, and 5 B balance 20.

The learning is multiplying one equation so a substitution (elimination) can go through: the step that turns "two equations that will not combine" into two that do. It stays without a symbol on the screen, as the rest of the game does.

Use the next stable level ID, **5**, on the `grownup` band only (`grownup: { min: 1, max: 5 }`). Levels 1–4 keep their moves, rows, generator and pool unchanged.

## The double move

**Double** (`{ kind: 'double', seesaw }`): every pile on both trays of the seesaw is multiplied by 2. It is offered on a seesaw when the doubled trays stay within the limits (at most 24 blocks and 5 boxes of a letter on a tray). It is one move on the bar, and Back takes it away like any other. A double never finds a letter (a box that stands alone stays alone only if it was one box, which doubling makes two), so no tag hangs after it.

It is the inverse of **Share in 2**: a doubled seesaw always offers Share. A double followed by Share (or the reverse) returns the position the search has already seen, so the search's seen set keeps that loop finite. Only doubling, not tripling: the probe below found every level-5 case finishes with doubles alone.

**Offered only at level 5.** `moves(pos)` gains an option (for example `moves(pos, { double: true })`, carried through `solve`, `fewest`, `hintFor` and `maxReachablePiles`), on at level 5 and off at 1–4. The search check below is why levels 1–4 do not change: Double would lower none of their fewest counts, and it would only remove some of their dead ends, which those levels mean to keep with Back as the way out.

## The search check

A probe of the built `logic.ts` (a throwaway vitest file beside the game, not committed) added the double move to `moves` and searched with and without it.

**Levels 1–4 with Double offered.**

| Cases | Fewest moves lowered by Double |
| --- | --- |
| Level 1, seeds 1–300 | 0 of 300 (all stay 3) |
| Level 2, seeds 1–300 | 0 of 300 (4: 150, 5: 116, 6: 34, all unchanged) |
| Level 3, seeds 1–300 | 0 of 300 (4: 29, 5: 112, 6: 103, 7: 56, all unchanged) |
| Level 4 pool, all 48 | 0 of 48 (6: 4, 7: 11, 8: 33, all unchanged) |

Dead ends after one to four random moves (400 walks each, search depth 12): level 2, 5 without Double and 2 with it; level 3, 22 without and 11 with. So Double removes about half the dead ends at levels 2–3 and lowers no count. It earns a level of its own rather than a change to the built ones.

**Cases that need Double.** Over 6,000 level-3 draws (`drawCase(3, …)`, seed 20261206) that pass level 3's shape rules, 90 have no finish without Double and one with it; 75 of those finish in 6–9 moves (6: 10, 7: 12, 8: 27, 9: 26; 10–11: 15 more, left out). Every one of the 90 still had no finish without Double when the limits were lifted (search to depth 14), so Double is needed because the groups do not fit, not because a swap would pass 24 blocks. The reachable positions with Double run from 16 to 887 per case (the search cap is 60,000; no stops). Across the 75 in the row, 460 of 8,840 reachable positions are dead ends (about 5%), so Back and the Back hint stay as they are.

## Level 5 and its pool

| Level | Letters and seesaws | Fewest moves | Also required |
| --- | --- | --- | --- |
| 5 · *Double* | A, B; two seesaws | 6–9 | Level 3's shape rules (on each seesaw both letters stay after taking the same off both trays); no finish without Double, searched with the limits lifted to depth 14; a finish with Double in the row |

About 1 draw in 80 passes, too few to redraw live (the longest wait was 297 draws), so level 5 draws from a **prebuilt pool of 48 cases** (built from 3,377 draws, seed 20261206), like level 4: extend `scripts/box-balance-pool.mjs` to write a second export, `LEVEL_5_POOL`, in `pool.ts` (seed 20261206, about 4,000 draws, a few seconds), with the same comment header style. `generate(level)` picks from it at level 5; note that today `generate` sends every `level >= 4` to the level 4 pool, so that test becomes `level === 4`. Add `5: { min: 6, max: 9 }` to `ROWS`. Two letters keep every tray at three piles or fewer, so the level-3 layout fits with the new button.

**What level 5 asks.** Checked with the probe's search.
- 2 A balance 3 B; 2 A and B balance A and 10 blocks. Take the A off both trays of the second seesaw (A and B against 10). **Double** it (2 A and 2 B against 20). Swap the first seesaw's 2 A for 3 B inside it (5 B against 20), share in 5: B weighs 4. Swap B for 4 blocks inside the first seesaw (2 A against 12) and share in 2: A weighs 6. Six moves.
- 2 A, B and 3 blocks balance 2 B and 11 blocks; 14 blocks balance A, B and 4 blocks. Take 3 blocks and a B off the first seesaw (2 A against B and 8), 4 blocks off the second (A and B against 10), **Double** the second (2 A and 2 B against 20), swap 2 A for B and 8 (3 B and 8 against 20), take 8 off both and share in 3: B weighs 4. Swap B in (2 A against 12) and share: A weighs 6. Nine moves.

## Moving, feedback and credit

As levels 1–4, plus:
- **Double** sits between the two trays of each seesaw, above **Share**, in the same middle column, a pile tall (`cellH`) and as wide as Share (as built). It is drawn ready when doubling is offered and dimmed otherwise (tapping a dimmed Double wobbles it, free). On tap every pile on both trays grows to its doubled count with a copy of each piece sliding in and then a pop, the plank stays level, and a soft pentatonic note plays.
- **Help** can now light Double: "Double this seesaw." (new line `box-balance.hint.double`, no slots; the definition's unit test that every hint the search can produce has a voice line covers it).
- Misses stay 0, hints count as before, Back and Start over stay free. The finish note and the fewest moves are unchanged.

## Play and presentation

- **Layout.** Add a `double` box to `SeesawPlace` in `layout.ts`, in the middle column above `share`. Upright the middle is 156 units wide at two seesaws (112 in the compact single-row form); sideways 154. The layout test adds: at two seesaws, Double and Share are each at least 64 units, do not overlap each other, a tray, a pile or the plank, and stay out of the pet's corner, at 390 × 625 with captions, 390 × 844 and sideways. Levels 1–4 do not draw Double.
- **Art.** The button is a paper tag in the Share button's style with "×2" and the word **Double**, crayon-outlined ([art style](../ART-STYLE.md)).
- **Describe line.** "Double: put the same again on both trays so a group fits, then swap and share."
- **How-to card, level 5.** Two seesaws; Double lights on the second and its piles double; then the first seesaw's group outlines and fits inside it. Note (as built): "Twice as much on both sides keeps the seesaw balanced." (no word naming other levels; the how-to test forbids them).
- **Voice.** One new line under the unrendered `box-balance.*` prefix: `box-balance.hint.double`, "Double this seesaw." No render is needed.
- **Ghost finger.** Plays the first shortest finish at level 5, which always includes a Double.
- **Grown-ups' wording** may add: "and by doubling a seesaw so what you know fits in." No claim beyond that.

## Build batch `box-balance 3` (level 5)

**Checks:** typecheck and unit tests:
- the double move on hand-written positions: every pile doubled, not offered past 24 blocks or 5 boxes, never finds a letter, Share by 2 undoes it, and every seesaw stays level for the case's weights;
- `moves` without the option never offers Double, and levels 1–4's existing tests pass unchanged;
- every pooled level-5 case recomputed: level 3's shape rules, no finish without Double, a finish with Double in 6–9;
- the hint walk at level 5 from sampled positions, including dead ends;
- the layout test above and voice coverage for the new hint.

**Browser:** one filtered `boxbalance` play at level 5 with one Double and one hint, one upright 390 × 844 phone screenshot after a Double, and `fingerdemo` at level 5. No build is needed unless shared files change.

## Source check

Nothing new was opened. Multiplying an equation by a number so that two equations can be combined is the elimination method the [algebra-balance study](../deep-dives/subjects/algebra-balance.md) already places in the grown-ups' band (solving pairs of linear equations, Common Core 8.EE.C.8, which the grown-ups' wording does not cite). The moves, limits and counts are game rules checked by the probe; the boxes and blocks are invented. Whether Double reads as "the same again on both sides" on a phone is for the build's screenshot and the grown-ups' phone play.

Built detail: the idle note at level 5 reads "No group fits yet. Double a seesaw so one does, then swap and share."
