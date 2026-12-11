# Box Balance level 7, *Same on both* (definition)

**Built:** level 7 (PR #3162); nothing further is defined here. The build's departures are noted in [the Box Balance page](../games/box-balance.md).

Documentation packet, 2026-12-10, branch `claude/define-box-balance-same-off-every-tray`, [PR #3159](https://github.com/rjdunlap/neo/pull/3159). From the [Box Balance definition](box-balance.md#build-batches)'s later proposals: "the universal operation the study names (one control that takes the same number of blocks off every tray of a seesaw) at depth". The [algebra-balance study](../deep-dives/subjects/algebra-balance.md) takes it from PhET's Equality Explorer, where one control does the same thing to both sides at once. This packet is a search check of that control and the level it leads to. Build batch: `box-balance 5`, one level.

The check splits the control in two. **Taking** a chosen number of blocks off both trays adds almost nothing: the game's first move already takes as many as both trays share, and taking fewer lowers 2 fewest counts in the 594 cases checked and removes no dead ends. **Putting** the same blocks on both trays, the same operation run the other way, does add something. It finishes cases that no built move can finish, even with Double offered and the tray limits lifted. So the level is built on the put. Taking stays the tap it is today.

## What you do

Two seesaws on the jetty, two letters, A and B, as at levels 3 and 5. A new button under each seesaw, **Same on both**, opens a row of numbers. Tap one and that many blocks go on both trays of the seesaw. The seesaw stays level, because both trays gained the same.

At this level no finish exists without it. A tray can hold a group's boxes but not enough of its blocks. One seesaw says A and 4 blocks balance 3 B. The other holds A, B and 2 blocks against 14. "A and 4" does not fit inside "A, B and 2", which has only 2 blocks. Put 2 more blocks on both trays of the second seesaw: A, B and 4 against 16. Now "A and 4" fits. Swap it for 3 B, and 4 B balance 16.

The learning is adding the same to both sides of an equation so that a substitution goes through. It is taking the same off run the other way, as Double is Share run the other way. It stays without a symbol on the screen, as the rest of the game does.

Use the next stable level ID, **7**, on the `grownup` band only (`grownup: { min: 1, max: 7 }`). Levels 1–6 keep their moves, rows, generator and pools unchanged. The ladder stays in plain order, with no `order`: level 7 has fewer seesaws and fewer moves than level 6, but its new move is the harder idea, and a player who reaches it has met every other move. Level 5 already sits between levels 4 and 6 the same way.

## The search check

A throwaway vitest probe beside the built `logic.ts` (not committed) added two moves to `moves` and searched with and without them, Double on at level 5 only as built:

- **Take n:** take any number of blocks off both trays of a seesaw, from 1 up to one fewer than both trays share. Taking all of them is the built move. It is never offered when it would empty a tray.
- **Put n:** put 1 to 9 blocks on both trays of a seesaw, never past 24 blocks on a tray.

**Levels 1–6 with each move offered.** The cases are seeds 1000–1149 from `generate` at levels 1–3 and every pooled case at levels 4–6. The search is bounded at each case's built fewest moves.

| Cases | Lowered by Take n | Lowered by Put n |
| --- | --- | --- |
| Level 1, 150 | 0 | 0 |
| Level 2, 150 | 0 | 0 |
| Level 3, 150 | 0 | 2 |
| Level 4 pool, 48 | 2 | 0 (15 searches stopped at a cap of 200,000 positions) |
| Level 5 pool, 48 | 0 | 20 (Put does Double's work, often in fewer moves) |
| Level 6 pool, 48 | 0 | 0 (46 searches stopped at the cap) |

**Dead ends** after one to four random moves (300 walks each, depth 12): level 2 had 1 and level 3 had 13. Take n removed none of them. Put n removed the level 2 one and 10 of the 13 at level 3.

So Take n earns nothing as a move of its own. Put n changes level 5's counts and removes most dead ends. At levels 4 and 6 it makes the search too big to give hints, so it is not added to the built levels. It gets a level of its own.

**Cases that need Put n.** The probe drew 8,000 level-3 cases (`drawCase(3, …)`, seed 20261211):

- **Shaped:** 3,530 kept level 3's shape rules.
- **No finish without Put:** 64 had no finish with the built moves, even with Double offered and the limits lifted, searched to depth 14. A further 250 stopped at the search cap of 60,000 positions and were set aside. So Put is needed because a group's blocks do not fit, not because of the 24-block limit.
- **Fewest moves with Put n (1–9):** 5: 7, 6: 20, 7: 14, 8: 14, 9: 7, 10: 2.
- **In the row:** 51 have fewest moves 6–9, and every shortest finish found uses a Put.
- **Within the bound:** 40 of those 51 have a reachable graph of at most 20,000 positions with Put n offered, level 6's bound. Every tray holds at most three piles in every reachable position. Reachable graphs ran from 3,960 to 58,007 positions, with a median of 12,126.
- **Search time:** drawing and checking all 8,000 took about five minutes on a laptop.

Allowing Take n as well found the same 64 cases with the same fewest moves. So the control's Take half would add nothing even here.

Offering only 1 to 5 blocks was also tried. It kept fewer cases (45 in the row, 37 within the bound), pushed more of them to longer finishes, and shrank the graphs only a little (median 11,640). So the row of numbers runs 1 to 9.

## Level 7 and its pool

| Level | Letters and seesaws | Fewest moves | Also required |
| --- | --- | --- | --- |
| 7 · *Same on both* | A, B; two seesaws | 6–9 | Level 3's shape rules. No finish without Put, with Double offered and the limits lifted, to depth 14, and no search stop. A finish with Put (1–9, within the limits) in the row, Double off. The reachable graph with Put stays within 20,000 positions, with at most three piles a tray. |

About 1 draw in 200 passes, and each pass walks a large graph. So level 7 draws from a **prebuilt pool**, like levels 4–6: the cases that pass in 8,000 draws, about 40 (raise the draws if fewer than 40 pass). Extend `scripts/box-balance-pool.mjs` to write a fourth export, `LEVEL_7_POOL`, in `pool.ts`: seed 20261211, a few minutes, with the same comment header style. Add `7: { min: 6, max: 9 }` to `ROWS`. The rule tests recompute every pooled case's shape, fewest moves and graph bound. They also recheck that it has no finish without Put, as a slow test if it needs one.

**Changes the build makes in `logic.ts`.**
- **A new move kind:** `{ kind: 'put'; seesaw; n }`, with `n` from 1 to 9. It adds `n` blocks to both trays. Do not reuse `same` with a negative count. A put never finds a letter: it adds blocks to both trays, so it cannot leave a box alone against blocks.
- **The option:** `MoveOptions` gains `put`, and `optionsFor` becomes `{ double: level === 5, put: level === 7 }`. The option is carried through `moves`, `solve`, `fewest`, `hintFor` and `maxReachablePiles`, as `double` is.
- **The limit:** a put is offered only while both trays stay at 24 blocks or fewer. The 24-block limit and the search's seen set keep the search finite.
- **Hints:** `hintWords` gains the put.
- **The pool:** `generate` sends level 7 to `LEVEL_7_POOL`.
- **Descriptions:** `describeLevel` clamps to 7.
- **A pool helper:** `needsPut(c)` for the pool script, alongside `needsDouble`.

**What level 7 asks.** The probe found both cases; their moves are a shortest finish.
- A weighs 8 and B 4. Three A and 4 blocks balance two A and three B; A, B and 2 blocks balance 14. Take two A off both trays of the first seesaw (A and 4 against three B). **Put 2** on the second (A, B and 4 against 16). Swap the first seesaw's "A and 4" for three B inside it (four B against 16), and share in 4: B weighs 4. Swap B for 4 blocks, three times, into the first seesaw (A and 4 against 12), and take 4 off both: A weighs 8. Six moves.
- A weighs 4 and B 9. A and B balance 13; three B and 3 blocks balance three A and two B. Take two B off the second seesaw (B and 3 against three A). **Put 3** on the first (A, B and 3 against 16). Swap "B and 3" for three A inside it (four A against 16), and share in 4: A weighs 4. Swap A in three times (B and 3 against 12) and take 3 off both: B weighs 9. Six moves.

## Moving, feedback and credit

As levels 1–6, plus:
- **Same on both** sits in each seesaw's middle column above **Share**, in the box level 5 gives Double (`SeesawPlace.double`). Double is not drawn at level 7. The button is drawn ready while some put is offered and dimmed otherwise; tapping a dimmed one wobbles it, free.
- **The row of numbers.** Tapping it opens nine number tiles, 1 to 9, in one row across the board over that seesaw's upper piles, at least 64 units each. A tile is dimmed when putting that many would pass 24 blocks. Tapping a tile closes the row and makes the move: that many blocks slide onto both trays together and the stacks' counts step up. The plank stays level, and a soft pentatonic note plays. Tapping outside the tiles, or the button again, closes the row, free. Opening the row is not a move.
- **Taking stays as it is.** Tapping a block stack that has blocks across from it still takes all the blocks both trays share. The row has no take tiles: the check found that taking fewer is never needed.
- **Help** can light the button and name the number: "Put {n} blocks on both trays." (new line `box-balance.hint.put`, slot `n`). If the row is open, the hint lights that number's tile. The player always makes the move. The definition's test that every hint the search can produce has a voice line covers it.
- **The rest is unchanged.** Misses stay 0, hints count as before, and Back and Start over stay free; Back takes a put away like any other move. The finish note and the fewest moves are unchanged.

## Play and presentation

- **Layout.** Reuse the `double` box for the button. The row of tiles is a new box per seesaw in `layout.ts`. A throwaway check of the built `layout(view, 2)` measured the room: the board is 768 units wide on the upright phones (390 × 625 with captions and 390 × 844), with each seesaw's pile rows starting 244–426 units apart, and about 750 units sideways between the caption rail and the buttons. Nine tiles of 64 to 72 units with 8-unit gaps (640 to 712 units) fit in one row on all three, and the Double box (156 × 68 on the captioned phone) already holds the button. The layout test adds that at two seesaws the button and Share are each at least 64 units and do not overlap, and that the nine tiles are each at least 64 units, inside the board, and clear of the caption and the pet's corner, at 390 × 625 with captions, 390 × 844 and sideways.
- **Art.** The button is a paper tag in the Share button's style, with a small block stack and "+" on both sides of a plank. Its word is **Same on both**. Each tile is a paper square with its numeral and that many small blocks, crayon-outlined ([art style](../ART-STYLE.md)).
- **Describe line.** "Same on both: put the same blocks on both trays so a group fits, then swap and share."
- **How-to card, level 7.** Two seesaws; the first seesaw's group outlines but finds no place to fit; **Same on both** lights on the second, 2 is tapped, and both trays gain two blocks; then the group fits and swaps in. Note: "Adding the same to both sides keeps the seesaw balanced." It names no other level, as the how-to test requires.
- **Voice.** One new line under the unrendered `box-balance.*` prefix: `box-balance.hint.put`, "Put {n} blocks on both trays." No render is needed.
- **Ghost finger.** It plays the first shortest finish at level 7, which always includes a put: it taps the button, then the tile.
- **Grown-ups' wording** may add: "and by adding the same to both sides so what you know fits in." No claim beyond that.

## Build batch `box-balance 5` (level 7)

**Checks:** typecheck and unit tests:
- **The put move**, on hand-written positions: both trays gain `n` blocks; it is not offered past 24 blocks; it never finds a letter; Back undoes it; and every seesaw stays level for the case's weights. (The built take removes all the blocks both trays share, so it undoes a put only when one tray had no blocks before.)
- **`moves` without the option** never offers a put, and levels 1–6's tests pass unchanged.
- **Every pooled level-7 case recomputed:** its shape, its fewest moves with Put in 6–9, and its graph within 20,000 positions with at most three piles.
- **The hint walk at level 7** from sampled positions, including any dead ends.
- **The layout and voice:** the layout test above, and voice coverage for the new hint.

**Browser:** one filtered `boxbalance` play at level 7 on the 390 × 625 captioned phone: one put through the row of numbers, one cancelled row, one hint. Add one upright screenshot with the row open, and `fingerdemo` at level 7. No build is needed unless shared files change.

## Source check

Nothing new was opened. The study's row for PhET's Equality Explorer recalls its universal operations: one control that does the same to both sides at once. That they cover adding, subtracting, multiplying and dividing is recalled here too, not opened. Box Balance now has three of them as moves: take the same off (subtract), Share (divide) and Double (multiply). This level adds the fourth, add, with the number the player chooses. Adding the same to both sides of an equation is in the standards the study opened (Common Core 6.EE.B.5–7 and 8.EE.C.8; the grown-ups' wording does not cite them). The moves, limits and counts are game rules checked by the probe; the boxes and blocks are invented. Whether a row of numbers over the seesaw reads clearly on a phone is a question for the build's screenshot and the grown-ups' phone play.
