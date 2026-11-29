# Block Tower level 8: A block behind helps (definition)

*Game `block-tower` · school band · defined 2026-11-28 from [dive slice 7](../deep-dives/block-tower.md#build-slices-in-order) and the level 8 row of the dive's [new levels table](../deep-dives/block-tower.md#new-levels-on-top), under the decisions the developer delegated on 2026-10-23 (the dive's [decided paragraph](../deep-dives/block-tower.md#decisions-for-the-developer)). **Built 2026-11-28** ([game page](../games/block-tower.md)): `MendTrial` generalized into a shared `RopeTrial`; the star sits above the held blocks so it clears the raised buttons' captions. It reuses the ropes, release, result buttons and trial state that [level 7](block-tower-mend.md) built. Level 9 (safe removal) stays as the dive records it.*

**Fun action and purpose.** A block juts out past the table edge so far that it touches the star, with blocks stacked on it, and the whole tower would tip off the table, so ropes from the beam hold it. She drags **one more block** from the tray onto the top, slides it to where she thinks it helps, taps **Let go**, and watches: the tower stands and still touches the star, or it tumbles with level 5's fallen outlines and middle lines. Two held towers finish. Learning goal: **a block put back toward the table holds up a block that reaches out; putting it farther out tips the tower, and too far back it slides off.** Level 6 built *out* to the star one block at a time; here the reach is already there and the decision is the opposite one, a counterweight *behind*, which level 6's place-and-settle play cannot ask because the tower only stands once the last block is on.

**Overlap checked.** Level 6 (*Reach the star*) asks for the same star line but each block settles at once, so every stable prefix stands on its own; level 7 (*Mend*) moves a block that is already on the tower, on the floor. [Block Topple](../games/block-topple.md) knocks blocks down. No other game in [GAMES.md](../GAMES.md) or [IDEAS.md](../IDEAS.md) asks for a counterweight. Equal blocks only: no new mass, width or friction rule (the dive's "no new mass rule").

## What the model allows, and one departure

Every number on this page was enumerated with the existing `topples` (strict support: a middle exactly on an edge falls) over whole-eighth slots while writing it; the build's rule tests recheck them.

- **How far equal blocks can reach.** Searching every final arrangement on the table (`SLOTS`, −12 to 8, each block within seven eighths of the one below): one block reaches at most 3 eighths past the edge, two 5, three 6 and four 7 (21, 259, 3,325 and 43,043 arrangements).
- **Departure from the dive's witness.** The dive's example (ropes hold `[-2,2]`, the third block at −1, star 6) is right, but −1 is the **only** standing place, and that is not special to it: every task whose star is out of reach of one fewer block (three blocks to 6, four to 7) has exactly one standing slot for the last block. The decision also asks for alternative placements, so this page keeps the alternatives and states the proof for the held tower instead: with the held blocks where the ropes hold them, they fall alone, **no** place for the last block at or past the table edge stands, and every place that stands is behind the edge. (In W3 below two blocks arranged differently could reach the star; nothing in play lets her rearrange the held blocks.) The dive's held prefix also had its middle exactly on the edge (mean 0); both tasks here have it past the edge (1/3 and 1/2 of an eighth); W3 is the only two-block held tower with its middle past the edge and two standing slots, and W4 is one of the three-slot four-block ones whose bottom block does the reaching, so the red line at the table edge always shows which way it tipped.

## Level ID and play order

`mode: 'counterweight'`, appended to `PLANS` as **level 8**, `rounds: 2`. If another level takes 8 first, this takes the next free ID and this page's number is read as a name. Per the 2026-10-23 decision (school window toward 5–9, easier modes placed with `order`), placing one block on a held tower is easier than level 6's open build but asks more than level 7's mend (a table, a star, and a block from the tray), so `LEVELS.school` becomes `{ min: 5, max: 8, order: [5, 7, 6, 8] }`. A new school player still starts at 5; saved levels and pins at 5–7 are not renumbered. No other band lists 8. No couch rungs.

`describeLevel(8)` (the plan's `name`): "A block behind helps: put the last block on top so the tower touching the star stands, then let the ropes go".

## A round, step by step

1. **Two tasks**, always W4 then W3 (the table below): the wider standing window first. One reaches right and one left, in a seeded order (`rng.shuffle([1, -1])`), on level 6's table (`edgeX(v, direction)`, `tableTop`) with level 6's star line at the task's star.
2. **Held by ropes.** The held blocks stand on the table where the task puts them, a rope from the beam to each. The last block waits in the tray's first place (`tray(0)`, level 6's tray). "This block touches the star, but the tower would tip off the table, so the ropes hold it. Put the last block on top to hold it down, then tap the green button to let go." (`towerweight.task`, `ctx.instruct`).
3. **Placing the last block.** Only the tray block takes a drag (`draggable`); held blocks are frozen and show no touch response. While it is dragged, level 6's drop ghost shows the snapped slot on top of the held tower; a drop inside level 6's forgiving drop region snaps into the domain (nearest whole slot, clamped to its ends), a drop elsewhere or a cancelled drag returns it to where it was. Once on the tower it behaves exactly like level 7's top block: it slides along the block below, and each recorded change goes on the move list (the tray counts as a place, so the first move is "tray to slot").
4. **Undo** (level 7's back arrow): back one move, the first move back to the tray; hidden with nothing to undo. Free.
5. **Let go** (level 7's green button). With the block still in the tray it repeats "Put the last block on top first, then let go." (`towerweight.place-first`) and nothing is released; not a trial. Otherwise drag, undo and let go lock, the ropes slacken and lift, and the tower settles on the table.
6. **It stands.** The tower stays, a green line runs down the middle of all the blocks onto the table, left of its edge, the star sparkles (level 6's star sparkle), and "It stands, and it still touches the star! The block at the back keeps the middle of all the blocks over the table." (`towerweight.stands`). After a short wait the next task is dealt; after the second, `ctx.finish({ misses, hints })`.
7. **It tumbles.** The blocks from the one that lost support (`topples(xs, 0, direction)`) fall in the level 5/6 cartoon, outlines stay with the falling group's middle line and a red line at the edge that failed: the table edge with "Tip! The middle of the blocks was past the edge of the table." (`tower.fell-table`, existing), or the block below with `tower.fell-block` (existing). Then level 7's **Watch again** and **Try again** in the same two places, with `tower.mend-try` (existing: "Round arrow: watch again. Rope: hold the tower again and try a new place."). Try again puts the ropes back with the last block where she left it. One unsuccessful trial.

## Misses and hints

Exactly level 7's accounting (the 2026-10-23 decision: failed releases at 6–9 are unscored experiments, one counted hint after two unsuccessful trials).

- **No misses at 8.** A tumble, a let go with the block in the tray, a drag, undo, Watch again and Try again never add a miss; `ctx.finish` reports `misses: 0`.
- **After two unsuccessful trials on a task** the hint turns on once for that task (`hinted`, `hints++`, at most two per round): the hint slot glows on top of the tower as level 6's drop place glows, and "Try a block on the glowing place." (`tower.reach-hint`, existing). The glow stays until the task stands and returns after Try again.
- **What `difficulty.ts` sees:** an unhinted round `{ misses: 0, hints: 0 }` (smooth); two hinted tasks make it struggling. A hinted round is assisted, not independent mastery.

## The model (`logic.ts`)

Positions are eighths of a block width from the table edge, canonical reach to the right (as level 6's `reachX`), mirrored by multiplying by `direction`; the table holds the bottom block (`topples(xs, 0, direction)`).

- `WEIGHT_TASKS`, authored:

| ID | Held blocks (bottom up) | Star | Held middle | Held alone | Last block's domain | Slots that stand | Hint | Too far back falls from | At or past the edge falls from |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| W4 | `[2,0,-1]` | 6 | 1/3 | tips off the table (block 0) | −8 to 6 | −4 to −2 | −3 | block 1 (−5 to −8: the three on top slide off the jutting block) | the table (−1 to 6) |
| W3 | `[1,0]` | 5 | 1/2 | tips off the table | −7 to 7 | −3 to −2 | −2 | block 2 at −4, −5 (the last block slides off); block 1 at −6, −7 | the table (−1 to 7) |

  In both, the bottom block alone reaches the star (its outer side at 6 and 5), so the star is never the question; the held blocks fall only at the table, never between themselves; there are failing slots on both sides of the window; and every standing slot is behind the edge (x ≤ −2). The second task's window is narrower (two slots, 26 units, against three).
- `weightDomain(task)`: slots `x` with `|x − top| ≤ 7`, `top` the held top block (level 7's `mendDomain` rule).
- `weightFinal(task, x)`: the held blocks plus `x`; `weightStands(task, x)`: `topples(weightFinal(task, x), 0, direction) === -1 && reached`.
- `weightSlots(task, budget = 15)`: the **final-arrangement search**: it evaluates whole final towers (held blocks plus the last block), never stable prefixes, at most `budget` arrangements, and throws if the domain would exceed the budget (so a later task with more free blocks cannot silently grow the search). `weightHint(task)`: the middle of `weightSlots`, the slot nearer the table edge when the count is even (the least weight needed).
- `bestReach(blocks, budget = 50_000)`: the exhaustive final-arrangement search behind the numbers above; returns `null` past the budget. Used by the rule tests only.
- `makeWeightRounds(rng)`: `[W4, W3]` with directions `rng.shuffle([1, -1])` and a seeded colour start (`rng.int(0, 6)`), frozen like `makeMendRounds`.
- `WeightTrial`: level 7's `MendTrial` with `top: number | null` (null is the tray) and `start = null`; `move(x)` records the previous place, `undo()` walks back to the tray, `letGo()` is false while `top` is null, and `settle`, `watchAgain`, `tryAgain`, `hintDue` are unchanged. The build may generalize `MendTrial` (a start place and a stands function) rather than copy it; either way both levels' tests run on it.

### Rule tests

- Every task, both directions: the held blocks fall alone, from block 0; they reach the star; exactly the listed slots stand; at least two stand; every standing slot is behind the edge and no slot at or past the edge stands; there are failing slots on both sides of the window; the hint stands; the mirrored results equal the canonical ones slot for slot.
- Level 6's prefix search cannot do this: `finish(held, { blocks: held.length + 1, star })` is `null` for both tasks, while `weightSlots` is not empty.
- `bestReach` returns 3, 5, 6, 7 for one to four blocks within the budget, and `null` with a budget too small.
- `weightSlots` throws when the domain is larger than its budget.
- `makeWeightRounds` over 200 seeds: W4 then W3, one each way.
- `WeightTrial`: let go with the block in the tray releases and counts nothing; undo walks back to the tray; a cancelled or same-slot move records nothing; Try again keeps her slot; the hint is due after exactly two failures and counts once per task; never a miss.
- The ghost finger's plan (drag from the tray to `weightHint`, then let go) stands for both tasks in both directions.

## Screen and controls

- **Blocks** keep `BW` 104 × `BH` 62 and the tray hit area (`TRAY_HIT`, 124 × 102); one eighth is 13 units.
- **Buttons:** Undo and Let go, then Watch again and Try again, take level 7's two x places (`watchAgain.x`, `continueStand.x`), raised to **530 above the floor** for this mode only (`weightButtons` in `layout.ts`): a four-block tower on the table reaches about 420 above the floor, with its top block's hit area to about 440, and the buttons' lower edge sits at 476.
- **Table, star, beam, ropes:** level 6's table and star line, level 5's beam; ropes are drawing only.
- **Upright:** the build adds the mode to `upright.test.ts`: on every upright view and the minimum view, for both tasks leaning either way, the tray block, both ends of the domain on top of the held tower, the star and both buttons stay in view, clear of the guide's corner and of each other.

## Words and help

- **Voice lines** in `voice.ts`: new `towerweight.task`, `towerweight.place-first`, `towerweight.stands`; reused `tower.fell-table`, `tower.fell-block`, `tower.mend-try`, `tower.reach-hint`. `tower` is a rendered clip prefix and a cloud session cannot render clips, so the new lines use `towerweight`, which is not in `PREFIXES` (`scripts/voice-clips/clips.mjs`) and plays with device speech, as Stir and See's own prefix does; a session on the developer's Mac may later move them under `tower` and render them.
- **How-to card** (`howto.ts`, `from: 8, to: 8`): "Drag the last block from the tray onto the held tower, behind the table edge, then tap the green button to let the ropes go. Two towers that stand and touch the star finish." and the note "A tumble is an experiment, never a miss: the round arrow watches it again, the rope holds the tower again where she left it, and the back arrow undoes a move. After two tumbles a place that works glows." Finish line: "The round ends after two held towers stand without their ropes and still touch the star."
- **Ghost finger** (`autotouch()`): drag the tray block to `weightHint(task)`, then tap Let go; it reads the same function as the hint. **Guided first play** (`showMove`): the same move.
- **Sticker:** unchanged; round draws come from `ctx.rng`.

## Build checks

New interaction tier: typecheck; unit tests (the rule tests above, plus the difficulty, how-to, registry, lands and `upright.test.ts` walks that read every level); one filtered scripted play of level 8 (`BROWSER_SUITE=shortlist SHORTLIST_ONLY=tower FROM_LEVEL=8 TO_LEVEL=8`, after the suite's `tower` case learns the mode: one let go with the block in the tray, two failed releases, the hint, then a stand) and one portrait phone screenshot; `fingerdemo` at 8. No clips are added, so no build or offline check unless the build touches shared files.
