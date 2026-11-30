# Block Tower level 9: Take one away (definition)

**Built:** level 9 ([PR #2509](https://github.com/rjdunlap/neo/pull/2509)). See the [game page](../games/block-tower.md#design-notes) for portrait caption clearance and hint timing.

*Game `block-tower` · school band · defined 2026-11-29 from [dive slice 8](../deep-dives/block-tower.md#build-slices-in-order) and the level 9 row of the dive's [new levels table](../deep-dives/block-tower.md#new-levels-on-top), under the decisions the developer delegated on 2026-10-23 (the dive's [decided paragraph](../deep-dives/block-tower.md#decisions-for-the-developer)). It reuses the ropes, release, result buttons and shared rope trial that [level 7](block-tower-mend.md) and [level 8](block-tower-counterweight.md) built.*

**Fun action and purpose.** Ropes hold a tower on the table that stands and touches the star with one block more than it needs. She pulls one block out by its tab, the blocks above it drop down to close the gap, she taps **Let go**, and watches: the tower still stands and still touches the star, or it tumbles, or it stands but no longer reaches. Two towers finish. Learning goal: **a block is spare only if the tower still has its middle over the table, every group still has its middle over the block below, and some block still touches the star; the block at the back holding the others down and the block doing the reaching are not spare.** Level 7 moved one block, level 8 added one; here she judges every block of the tower at once, the Jenga question without Jenga's dexterity or losing.

**Overlap checked.** Level 6 lets her take the top block off a settled stack (undo, not a judgment); levels 7 and 8 move or add one block. [Block Topple](../games/block-topple.md) knocks blocks down. No game in [GAMES.md](../GAMES.md) or [IDEAS.md](../IDEAS.md) asks which piece of a structure is unnecessary. Equal blocks only: no new mass, width or friction rule.

## What the model allows, and one departure

Every number on this page was computed with the existing `topples` (strict support: a middle exactly on an edge falls) and `reached` while writing it; the build's rule tests recheck them.

- **Closing the gap.** Taking out block `k` gives the tower `xs` without index `k`: every block keeps its x, the blocks above `k` drop one block height, and the block that was above `k` now rests on the one that was below it (or on the table when `k` is the bottom). All supports are then recomputed from the table up.
- **Departure from the dive's witness.** The dive's example (ropes hold `[-3,-2,0]`, star 4) works, but its spare blocks are the bottom and the middle and only the top fails, by no longer reaching. With only the top failing, "never the top" answers it, and lifting the top block off is what level 6 already lets her do. So both tasks here make **taking the top block off fail**, for a different reason in each: in the first the top block is the counterweight (without it the tower tips off the table), in the second it is the block touching the star (without it the tower stands but falls short). The two tasks' spare blocks are different sets, the failing removals fail clearly (the middle a third or a half of an eighth past the table edge, never exactly on it), no two spare choices leave the same tower, and after every removal each block still overlaps the one now below it (at most 3 eighths apart), so closing the gap never drops a block through empty space.

## Level ID and play order

`mode: 'spare'`, appended to `PLANS` as **level 9**, `rounds: 2`. If another level takes 9 first, this takes the next free ID and this page's number is read as a name. Per the 2026-10-23 decision (school window 5–9, easier modes placed with `order`), judging every block of a whole tower (the table, each support and the star at once) asks more than level 8's one placement, so `LEVELS.school` becomes `{ min: 5, max: 9, order: [5, 7, 6, 8, 9] }`. A new school player still starts at 5; saved levels and pins at 5–8 are not renumbered. No other band lists 9. No couch rungs.

`describeLevel(9)` (the plan's `name`): "Take one away: pull out a spare block so the tower still stands and still touches the star, then let the ropes go".

## A round, step by step

1. **Two tasks**, always S3 then S4 (the table below): the three-block tower first. One reaches right and one left, in a seeded order (`rng.shuffle([1, -1])`), on level 6's table (`edgeX(v, direction)`, `tableTop`) with level 6's star line at the task's star (`drawTable(direction, star, blocks)`).
2. **Held by ropes.** The full tower stands on the table where the task puts it, a rope from level 5's beam to each block, and a **tab** beside each block (Screen and controls). "This tower touches the star with one block too many. Pull one block out by its tab, then tap the green button to let go." (`towerspare.task`, `ctx.instruct`).
3. **Taking one out.** A tap on a tab lifts its block out to the tray's first place (`tray(0)`, level 6's tray); the blocks above it drop down one block height with a short settle (about 200 ms, scene-owned tween), still held by their ropes; touch-down lights the tab and its block. Only one block is out at a time: a tap on another tab while one is out puts the first one back and takes the new one out, as one recorded move. The block in the tray is scenery and takes no touch; putting it back is the back arrow's job.
4. **Undo** (level 7's back arrow): back one move (the block in the tray returns to its place, the blocks above lift back up; after a swap the earlier choice is out again). Hidden with nothing to undo. Free.
5. **Let go** (level 7's green button). With nothing taken out it repeats "Pull one block out first, then let go." (`towerspare.take-first`) and nothing is released; not a trial (the full tower already stands and reaches, so a release would be a success she did not make). Otherwise tabs, undo and let go lock, the ropes slacken and lift, and the tower settles.
6. **It stands and reaches.** The tower stays, a green line runs down the middle of all the blocks onto the table, the star sparkles (level 6's sparkle), and "It still stands, and it still touches the star! That block was spare." (`towerspare.stands`). After a short wait the next task is dealt; after the second, `ctx.finish({ misses, hints })`.
7. **It tumbles.** The blocks from the one that lost support (`topples(xs, 0, direction)`) fall in the level 5/6 cartoon, with the falling group's outline and middle line and a red line at the edge that failed: the table edge with `tower.fell-table` (existing) or the block below with `tower.fell-block` (existing).
8. **It stands but falls short.** The tower stays, the star line stays dim and a yellow gap marker spans from the nearest block's outer side to the star line, and "It stands, but no block touches the star now. That block was doing the reaching." (`towerspare.short`). The existing `tower.not-yet` is not used: it tells her to move the top block, which is not a move here.
9. **After 7 or 8:** level 7's **Watch again** and **Try again** in the same two places, with `towerspare.try` ("Round arrow: watch again. Rope: hold the tower again, then try a different block."). Try again puts the ropes back with the same block still out, as levels 7 and 8 keep her last place; Undo or another tab then changes it. Each of 7 and 8 is one unsuccessful trial.

## Misses and hints

Exactly levels 7 and 8's accounting (the 2026-10-23 decision: failed releases at 6–9 are unscored experiments, one counted hint after two unsuccessful trials).

- **No misses at 9.** A tumble, a release that falls short, a let go with nothing out, a tab tap, a swap, undo, Watch again and Try again never add a miss; `ctx.finish` reports `misses: 0`.
- **After two unsuccessful trials on a task** the hint turns on once for that task (`hinted`, `hints++`, at most two per round): the hint block and its tab glow as level 6's drop place glows, and "Try taking out the glowing block." (`towerspare.hint`). With another block out, the glowing one is still the one to tap (a swap). The glow stays until the task stands and returns after Try again.
- **What `difficulty.ts` sees:** an unhinted round `{ misses: 0, hints: 0 }` (smooth); two hinted tasks make it struggling. A hinted round is assisted, not independent mastery.

## The model (`logic.ts`)

Positions are eighths of a block width from the table edge, canonical reach to the right (as level 6's `reachX`), mirrored by multiplying by `direction`; the table holds the bottom block (`topples(xs, 0, direction)`). Block indices count from the bottom, 0 up.

- `SPARE_TASKS`, authored:

| ID | Held tower (bottom up) | Star | Full tower | Take out 0 | Take out 1 | Take out 2 | Take out 3 | Spare | Hint |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S3 | `[1,0,-2]` | 4 | stands (middle −1/3), reaches 5 | `[0,-2]` stands, reaches 4 | `[1,-2]` stands, reaches 5 | `[1,0]` tips off the table (middle +1/2) | | 0, 1 | 0 |
| S4 | `[0,-2,0,1]` | 5 | stands (middle −1/4), reaches 5 | `[-2,0,1]` stands, reaches 5 | `[0,0,1]` tips off the table (middle +1/3) | `[0,-2,1]` stands, reaches 5 | `[0,-2,0]` stands, reaches only 4 | 0, 2 | 0 |

  In S3 the top block at −2 is the counterweight that keeps the tower's middle behind the edge; in S4 the block at −2 (second from the bottom) is the counterweight and the top block at 1 is the only one that touches the star. Neither tower falls between its own blocks after any removal; every unsuccessful removal fails at the table or at the star, which the red edge line and the gap marker show plainly. Mirrored (`direction` −1, every x times −1), every result is the same, checked.
- `spareFinal(task, k)`: the held tower without index `k`; `spareStands(task, k)`: `topples(spareFinal(task, k), 0, direction) === -1 && reached(...)` (level 8's `weightStands` with a removal instead of an added block); `spareOutcome(task, k)`: `'stands' | 'table' | 'block' | 'short'`, read by the result step (`'block'` is not dealt by these tasks but the result step handles it, so a later task can use it).
- `spareChoices(task)`: the indices whose removal stands and reaches (the search is the whole final tower for each of the tower's blocks: three or four arrangements, no budget needed). `spareHint(task)`: the lowest spare index.
- `makeSpareRounds(rng)`: `[S3, S4]` with directions `rng.shuffle([1, -1])` and a seeded colour start (`rng.int(0, 6)`), frozen like `makeWeightRounds`.
- `SpareTrial`: the shared `RopeTrial` builds its tower as base plus a top block, which does not fit a choice that indexes into the tower. The build gives `RopeTrial` a final-tower hook (the tower for the current choice) or a small sibling with the same phases: `choice: number | null` (null: nothing out) with `start = null`; `move(k)` records the previous choice (a swap is one move; a move to the current choice records nothing); `undo()` walks back to nothing out; `letGo()` is false while `choice` is null; `settle`, `watchAgain`, `tryAgain`, `hintDue` keep levels 7 and 8's meaning. Levels 7 and 8's trial tests run unchanged on whatever the build shares.

### Rule tests

- Every task, both directions: the full tower stands and reaches; exactly the listed indices are spare; at least two are spare; the top block is not spare; there is at least one unsuccessful removal; each unsuccessful removal has the listed outcome and, for a tip, the falling middle is at least a quarter of an eighth past its edge (never on it); no two spare removals leave the same tower; after every removal each block is within 7 eighths of the block below it; the hint is spare; mirrored results equal canonical ones index for index.
- S3 and S4 have different spare sets.
- `makeSpareRounds` over 200 seeds: S3 then S4, one each way.
- `SpareTrial`: let go with nothing out releases and counts nothing; a swap is one move and undo after it restores the earlier choice; undo walks back to nothing out; a release that stands but falls short counts one unsuccessful trial like a tumble; Try again keeps her choice; the hint is due after exactly two failures and counts once per task; never a miss. Levels 7 and 8's trial tests still pass.
- The ghost finger's plan (tap the hint block's tab, then let go) stands and reaches for both tasks in both directions.

## Screen and controls

The blocks themselves are not touch targets: stacked blocks are 62 units tall (`BH`), so 100-unit hit areas on them would overlap the block above and below. Each block gets a **tab** instead.

- **Tabs:** a round handle 100 across in its block's colour, joined to the block's inner side (toward the table) by a short bar. Tabs stand in two columns on the table side of the tower, centred 60 and 170 units in from the tower's innermost block side (the tower as dealt, so the columns never move sideways), alternating by **current row** (even rows in the near column, odd rows in the far one). Same-column tabs are two rows apart, 124 units between centres; the two columns are 110 apart; so no two tabs overlap. When a block is out, the tabs follow their blocks down and recompute their columns from the new rows, so the rule holds in every state.
- **Clearance, checked while writing** with `uprightProblems` (`src/games/upright-check.ts`) for both tasks, both directions, the full tower and every removal, on the four upright phone views, the 768 × 1024 minimum view, the 1024 × 768 landscape view and the 844 × 390 landscape phone view: no problems. With tabs, the Undo and Let go buttons and, once a block is out, the tray block all as targets: the tab columns span x 25 to 235 (reaching right) and 533 to 743 (reaching left) on the 768-wide upright views; the highest tab's top edge is 39 units below the buttons' lower edge on the four-block tower in the minimum view (517 against 478), and the lowest tab clears the guide's corner (its lower edge is 221 units up from the bottom edge; the corner is 170 tall).
- **Buttons:** Undo and Let go, then Watch again and Try again, at level 8's raised places (`weightButtons`), since the four-block tower stands on the table as level 8's does.
- **Blocks** keep `BW` 104 × `BH` 62; table, star line, beam and ropes as level 8; ropes are drawing only.
- **Upright:** the build adds the mode to `upright.test.ts` with the check above (tabs, buttons, tray block, every removal state, both tasks, both directions), plus every block and the star inside the view.

## Words and help

- **Voice lines** in `voice.ts`: new `towerspare.task`, `towerspare.take-first`, `towerspare.stands`, `towerspare.short`, `towerspare.try`, `towerspare.hint`; reused `tower.fell-table`, `tower.fell-block`. Like level 8's `towerweight` lines, the new prefix is not a rendered clip prefix (`scripts/voice-clips/clips.mjs`) and plays with device speech; a session on the developer's Mac may later render them.
- **How-to card** (`howto.ts`, `from: 9, to: 9`): "Tap a block's round tab to pull it out of the held tower, then tap the green button to let the ropes go. Two towers that still stand and still touch the star finish." and the note "A tumble or a tower that falls short is an experiment, never a miss: the round arrow watches it again, the rope holds the tower again with the same block out, and the back arrow puts a block back. After two tries a block that is spare glows." Finish line: "The round ends after two towers stand without their ropes, one block lighter, and still touch the star."
- **Ghost finger** (`autotouch()`): tap the tab of `spareHint(task)`, then tap Let go; it reads the same function as the hint. **Guided first play** (`showMove`): the same move.
- **Sticker:** unchanged; round draws come from `ctx.rng`.

## Build checks

New interaction tier: typecheck; unit tests (the rule tests above, plus the difficulty, how-to, registry, lands and `upright.test.ts` walks that read every level); one filtered scripted play of level 9 (`BROWSER_SUITE=shortlist SHORTLIST_ONLY=tower FROM_LEVEL=9 TO_LEVEL=9`, after the suite's `tower` case learns the mode: one let go with nothing out, two unsuccessful releases (the top block out, then the counterweight), the hint, then a stand) and one portrait phone screenshot; `fingerdemo` at 9. No clips are added, so no build or offline check unless the build touches shared files.
