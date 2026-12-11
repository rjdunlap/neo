# Box Balance, levels 1–4 (definition)

Documentation packet, 2026-12-03, branch `claude/nightly-define-box-balance`, [PR #2688](https://github.com/rjdunlap/neo/pull/2688). Slice 6 of the [algebra-balance study](../deep-dives/subjects/algebra-balance.md#build-slices-in-order); the study's *Decided 2026-10-23* note made it a Lantern Lake puzzle if the capacity test passed, and the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) says that test is met (Lantern Lake pages), so it is an ordinary new grown-up game. Two build batches follow below. **Built:** batch `box-balance 1` (levels 1–2), 2026-12-03, [PR #2695](https://github.com/rjdunlap/neo/pull/2695); batch `box-balance 2` (levels 3–4), 2026-12-03, [PR #2699](https://github.com/rjdunlap/neo/pull/2699).

## What you do

A few seesaws stand on the jetty at Lantern Lake, each one level. On their trays are lettered boxes and stacks of blocks. Every box with the same letter weighs the same whole number of blocks, and nobody has said how many. Work the seesaws until every letter's weight is known. A seesaw stays level through every move you are offered: take the same thing off both trays, share both trays into equal parts and keep one, or swap something for what it balances on another seesaw. When a box stands alone on a tray with only blocks across from it, its weight is found and a tag with that number hangs on every box of its letter. The round is finished when every letter has a tag. The finish says how many moves it took and the fewest it can be done in.

The learning is solving equations and small systems of equations by doing the same to both sides and by substitution, without a symbol on the screen: each seesaw is an equation, each move an equivalent one. The study pitches it at 13 and up for the grown-ups' band. The child's versions of the same moves (one box, two steps, two different boxes) are Seesaw Balance levels 8–11, so this game is only for `grownup`.

Use stable level IDs 1–4 and the `grownup` band only. Use Tinker Lab as the learning region, the home of Seesaw Balance, and Logic as the challenge. Add one Lantern Lake tile through the existing land paging; every page keeps its targets. Use the classic round contract: level progress and one sticker. The seesaws, the moves and the move count are round state. It carries no economy, inventory, streak, daily case, saved best or record of moves.

The shape comes from the study's sources: DragonBox Algebra's "get the box alone" with no rule spoken, a balance that only ever does the same to both sides (PhET's Equality Explorer), and a menu of unknown prices found from totals (Lure of the Labyrinth), which is the two- and three-box cases here.

## Identity and overlap

- **Seesaw Balance** (`seesaw-balance`) levels 8–11 teach the child taking the same off both trays, two steps and a second box weighed through the first, one seesaw at a time and with the toy model said aloud. Box Balance keeps its model (only weight matters, whole blocks, every tray level) and its tray art, puts boxes on both trays, gives up to three letters on up to three seesaws, and adds a par. It never appears in a child's band.
- **Rule Machine** (`rule-machine`) finds a rule from what comes out of a machine. There is no rule here: the weights are fixed and the moves are the work.
- **Weights Case** (the provisional [measurement packet](weights-case.md)) weighs known parcels with a fixed set of weights on either pan. Box Balance does not own that case: it has no weight set to choose from, nothing is placed by the player, and the unknowns are the boxes. The two stay separate, as that packet's first finalization step asked to check; Weights Case still needs its own admission.
- **Harbor Orders** and **Jar Clues** are the shelf's other grown-up number puzzles. Neither has a balance or an equation.
- **Not here:** symbols such as *x* or "=" on the seesaws (the grown-ups' page may name the idea); negative weights or fractions of a block; a typed answer; a timer; a star rating, a ranking or a saved best; a box that weighs nothing.

## The seesaws, the moves and the fewest moves

Keep the model in `logic.ts`. It is small and closed.

**Letters and weights.** A case has one, two or three letters, A, B and C. Each letter has a hidden weight, a whole number of blocks from 2 to 9, and no two letters in a case share a weight.

**A tray** holds a number of blocks (0 to 24) and a number of boxes of each letter (0 to 5). Blocks are drawn as one stack with its number, and the boxes of one letter as one pile with its number, so a tray has at most four **piles**. A tray is never empty.

**A seesaw** is two trays of equal weight. **A case** is one seesaw for each letter (one, two or three). The player sees the piles and never the weights until they are found.

**Found.** A letter is found when some seesaw has a single box of that letter alone on one tray (no blocks, no other box) and only blocks on the other. That number is its weight. A tag with the number hangs on every box of the letter on every seesaw, and stays for the round. Finding is not a move; it happens after the move that makes it true.

**The moves.** Each counts as one move and works on one seesaw (a swap works across two):

1. **Take the same off both trays.** Tap a pile that has a pile of the same thing on the other tray of the same seesaw. As many as both trays share lift off both together: from 3 boxes of A and 1 box of A, one comes off each side. Not offered when it would empty a tray.
2. **Share.** When every pile on a seesaw's two trays is a multiple of some number above 1, **Share** under that seesaw divides every pile by the largest such number (their greatest common divisor) and keeps one share: 4 A and 6 blocks against 2 B becomes 2 A and 3 blocks against 1 B.
3. **Swap what balances.** Tap a tray that holds at least one box. Its contents are a group that weighs the same as the other tray of its seesaw. Every tray on another seesaw that contains that group (at least as many of each pile) lights. Tap one: the group comes off it as many times as it fits and the other tray's contents go on in its place, the same number of times. Swapping a found letter for its blocks is the commonest case (a tray with A alone, across from 6 blocks, swaps every A on a lit tray for 6 blocks); swapping A for B and 2 blocks, or A and B together for 10 blocks, is the same move. A swap is never offered on the seesaw the group came from, never into a tray that would pass the limits above, and never from a tray of blocks alone.

Every move keeps every seesaw level and keeps the set of seesaws true of the same weights, so no move is ever wrong and nothing is judged. A position can still be a **dead end**: no sequence of moves finds every letter (sharing too early can do it). In the prototype's random walks of one to four moves, 3 of 400 positions at level 2 and 23 of 400 at level 3 had no finish within twelve moves. **Back** takes the last move away and **Start over** restores the case, both free and uncounted.

**The fewest moves** (`fewest(case)`) is a breadth-first search over positions, where a position is the seesaws' piles and the set of found letters, and the goal is every letter found. The same search from the current position gives the hints. Moves the limits forbid are not offered, so the search is finite.

## Levels and the generator

| Level | Letters and seesaws | Fewest moves | Also required |
| --- | --- | --- | --- |
| 1 · *One box* | A; one seesaw | 3 | Boxes of A on both trays (more on one), blocks on both trays; a share is needed |
| 2 · *Pass the tag* | A, B; two seesaws | 4–6 | The first seesaw holds only A. The second holds A and B, and after taking the same off both trays still holds both letters, so B is found only through A |
| 3 · *Swap what balances* | A, B; two seesaws | 4–7 | On each seesaw both letters stay after taking the same off both trays, so neither seesaw can be solved alone and a swap of a group with a box in it comes before any letter is found |
| 4 · *Three boxes* | A, B, C; three seesaws | 6–8 | Exactly one seesaw can be solved alone; the other two each keep at least two letters after taking the same off; every letter is on at least two seesaws |

**At every level** no seesaw starts already solved (a box alone against blocks), no seesaw has the same piles on both trays, and every tray is within the limits.

**The generator** for levels 1–3 draws a case from `ctx.rng` and redraws until it is valid:

1. Draw the letters' weights, 2 to 9, all different.
2. For each seesaw, draw how many boxes of each letter go on each tray (level 1: 2 to 4 boxes of A on one tray and fewer on the other; otherwise each letter goes on the left, the right, both or neither, 1 to 3 at a time, with the level's rule above). Put blocks on the lighter tray to make up the difference, then add the same blocks to both trays: 1 to 6 at level 1, and 1 to 5 four times in ten at the other levels. Swap the two trays half the time.
3. Check the row and the limits, and run `fewest` with the level's top as its depth. Redraw unless it finds a finish within the row.

Level 4 draws from a **prebuilt pool** of at least 40 cases, made by a seeded script beside the game's logic with the same steps and checked into the game folder, because few draws pass (19 of 1,500 in the prototype) and its search can visit some ten thousand positions. The rule tests recompute every pooled case's fewest moves and row.

A prototype of this model, written with this packet and not committed, kept these shares of seeded draws: level 1, 1,786 of 5,000 (258 different cases, the longest wait 19 draws); level 2, 1,468 of 5,000 (fewest moves 4: 896, 5: 486, 6: 86; longest wait 22); level 3, 1,055 of 5,000 (4: 161, 5: 402, 6: 368, 7: 124; longest wait 48; at most 470 positions searched); level 4, 19 of 1,500 (6: 4, 7: 3, 8: 12; longest wait 275). Levels 1–3 drew all their cases in under a second on a laptop. These numbers show the generator is practical. They are not rule-test totals: the build's tests check the properties below on their own seeds.

**What each level asks.** Each example was checked with the prototype's search.
- **Level 1.** Three boxes of A and 4 blocks balance one box of A and 10 blocks. Take the blocks off both (3 A against 1 A and 6), take the A off both (2 A against 6), share in two: A weighs 3. Three moves.
- **Level 2.** Two A and 1 block balance 13 blocks; A and 12 blocks balance three B and 3 blocks. Take a block off both and share: A weighs 6. Take 3 blocks off both trays of the second seesaw (A and 9 against 3 B), swap A for 6 blocks (15 against 3 B) and share: B weighs 5. Five moves.
- **Level 3.** Three A and 3 blocks balance two A, a B and 6 blocks; a B and 18 blocks balance three A and 1 block. The second seesaw's tray of three A and a block is inside the first seesaw's left tray, so swap it for B and 18 (B and 20 against two A, B and 6). Take 6 blocks off both, take the B off both and share: A weighs 7. Swap the three A for 21 blocks, and take 18 off both: B weighs 4. Six moves. The two-box classic, A and B balancing 10 and A and two B balancing 14, takes four: swap the A and B inside the second seesaw for 10.
- **Level 4.** Two C and 4 blocks balance 14; A and C balance B and 10; three A balance A, B, two C and 4. Find C (5) in two moves, swap it into both other seesaws, then swap B and 10 (from the second seesaw) for A and 5 inside the third seesaw's right tray: three A against two A and 9, so A weighs 9 after taking two A off both. Swap A into the second seesaw and take 10 off both: B weighs 4. Eight moves.

One case is a round at every level. Redisplay the same piles, tags and move count through resize and rotation.

## Moving, feedback and credit

- **Tapping a pile.** Touch-down lifts the pile at once. If the same thing stands on the other tray, both lift and come off together (move 1). If not, nothing moves and the pile wobbles, free.
- **Tapping a tray's edge** (a strip along the tray, beneath its piles) starts a swap (move 3): the tray's group is outlined and every place it fits lights with a ring. Tap a lit tray to swap; tap anywhere else, or the same tray again, to cancel, free. A tray of blocks alone does not start a swap and says so once: "Pick a tray with a box on it."
- **Share** sits beneath each seesaw and is drawn ready only while sharing is possible; it shows the number it shares by ("Share in 2").
- **Moves** counts on the top bar. Back takes one off.
- **Finish.** When every letter has a tag, the seesaws settle, the tags ring in turn on pentatonic notes and the pet says the weights ("A weighs 9, B weighs 4, C weighs 5"). The note under the seesaws says the move count and the fewest: "Found in 10 moves. It can be done in 8." or "Found in 8 moves, the fewest there is." Any finish completes the round through the normal shell with its hints. The fewest moves are never shown before the finish.
- **No misses.** Every offered move is true, so nothing counts as a miss. The game reports 0 misses, as Lantern Lights does.
- **Help** gives one hint and counts one, and repeating a hint with no change replays it, free. A hint is the first move of a shortest finish from the current position, shown by lighting its pile, its **Share** button or its two trays, with a short reason: "Take the blocks off both trays.", "Share this seesaw in 2.", "This tray balances 6 blocks. Swap it in here." If the position is a dead end, the hint lights **Back** and says "That way has no finish. Take a move back." (Back is lit until the position has a finish again.) The player always makes the move.
- **Hints always lead somewhere.** Following hints from any position reaches a finish within that position's fewest moves plus the number of moves since the last position that had a finish. The rule test walks sampled cases from sampled positions, including dead ends, at every level.
- **Supported finish.** Following every hint finishes the round, with those hints counted. No round can end unfinished, and no move is ever made for the player.

## Play and presentation

- **Scaffold and helpers.** Use the [new-game scaffold](../NEW-GAME.md) and the existing `onTap`, coach and round helpers. Reuse Seesaw Balance's beam, stand and tray art and its box looks (parcel and crate) for the letters, from its `index.ts` and `game.ts`, rather than drawing new ones; check the [reuse map](../DESIGN.md#reuse-map).
- **Piles.** A pile is one drawn box or block with its letter and its count ("3 ×" beside a box marked A); the count is shown at 1 too. Each letter has its own box shape and colour, so no letter is told apart by colour alone. A found letter's tag is a paper label hanging from each of its boxes with the number.
- **Upright phone first.** At 390 × 625 with captions and the active guide, set out top to bottom: the top bar (the move count and each letter's tag or a blank tag), the seesaws stacked one under another, each with its **Share** beneath, and **Back**, **Start over** and **Help** in a row at the bottom. Each tray lays its piles two by two.
- **Targets.** Every pile, tray edge and button is at least the grown-up minimum of 64 logical units, and a pile is 80 where the view allows. A layout test checks those sizes, that three seesaws with four piles on every tray fit above the caption at 390 × 625, and that nothing sits in the pet's bottom-left corner. If three seesaws cannot fit with four piles a tray, the level 4 pool is limited to cases whose trays never hold more than three piles in any position the search reaches, and no target is shrunk below 64.
- **Landscape.** Put the seesaws side by side (one, two or three across) and the buttons on the right.
- **Captions and the guide.** Reserve their space first.
- **Reading.** The counts and tags are numerals beside drawn things, as befits a grown-up puzzle. The instruction, every hint and the finish are spoken, so the round never depends on print alone. Navigation to the game requires no reading.
- **Art.** Draw the jetty, the seesaws on it, the piles, the tags and the new hub icon (a seesaw with a lettered box on each tray and a tag) in Pixi `Graphics` with palette colours, in the paper cut-out and crayon outline style ([art style](../ART-STYLE.md)). Use existing tray-settle and confirmation sounds or pentatonic notes.

**Voice.** Keep the voice lines in `voice.ts` under the game's own unrendered prefix (`boxbalance.*`, not in the clip renderer's prefixes), so they stay on device speech; slot every number and letter. The lines are:

- **Stage lines:** the instruction; "Every letter has its weight."; the finish line with its letters and weights slotted.
- **Hint lines:** four ("Take {thing} off both trays." "Share this seesaw in {n}." "This tray balances {what}. Swap it in here." "That way has no finish. Take a move back.").
- **Cues:** "Pick a tray with a box on it."; "{letter} weighs {n}." when a letter is found.

A unit test checks that every hint the search can produce has a voice line. The instruction is `ctx.instruct`: "Find what each lettered box weighs. Anything you do to one tray, do to the other."

**How-to cards.**
- Level 1 shows taking blocks off both trays, then **Share**, with the note "Same off both sides keeps it level."
- Level 2 shows a found tag and a swap of A for its blocks on the second seesaw.
- Level 3 shows a tray of two piles outlined and lit inside another seesaw's tray.
- Level 4 shows three seesaws and the tags filling in.

The ghost finger plays the first shortest finish from the start.

**Co-play and off-screen.** In co-play, one person says the next move and the other says whether it keeps the seesaw level before it is made; swap each letter. Off-screen, hide coins in two identical cups and balance them with loose coins on a coat-hanger balance or the kitchen scale, then take the same off both sides until one cup stands alone.

**Grown-ups' wording.** Name what the game asks: "Find the weight of each lettered box by doing the same to both sides of a seesaw, and by swapping in what you already know." It may add that this is solving equations and simultaneous equations without symbols. It makes no claim about school results or algebra readiness.

## Build batches

1. **`box-balance 1`, levels 1–2.** This is the new game: the seesaws, piles and trays, taking the same off both, **Share**, swapping what balances, found tags, **Back** and **Start over**, the move count, `fewest` and its hints, and the finish with the fewest moves.

   **Checks:** typecheck and unit tests, which cover:
   - every move on hand-written positions, including a swap that fits twice, a share by the greatest common divisor, and the moves not offered (emptying a tray, a swap into its own seesaw or past a limit, a share with no common factor);
   - that every move keeps every seesaw's two trays equal in weight for the case's hidden weights;
   - found letters, including a box alone against a tray that also holds a box (not found);
   - `fewest` against the worked examples above;
   - the generator: over sampled seeds at levels 1 and 2, a valid case is found within 500 draws and meets its row;
   - the hint walk from sampled positions and dead ends, and that no hint makes a move;
   - the layout test at two seesaws;
   - voice coverage;
   - registry, lands and paging.

   **Browser and build:** one filtered `boxbalance` play at 390 × 625 with captions, reaching Lantern Lake through the normal grown-up route and its page. Finish level 1, then at level 2 make a dead end, take it back with Help, follow Help to the finish, rotate, and finish with one sticker. Take one upright screenshot mid-case with a tag hanging, run `fingerdemo` at level 2, and build.
2. **`box-balance 2`, levels 3–4.** This adds group swaps without a found letter (level 3), the third letter and seesaw, and the level 4 pool with its script.

   **Checks:** typecheck and unit tests (the generator and its row at level 3, every pooled level 4 case recomputed against its row, the hint walk at levels 3–4 including dead ends, the layout test at three seesaws with four piles a tray), one filtered play at level 4 with one swap of a two-pile group and one hint, one upright screenshot of three seesaws, `fingerdemo` at level 4, and a build. The batch runs after batch 1.

Later proposals, not in these batches:
- **Same case again** after the finish, so a player who went over the fewest can try for it; it needs a shell choice about replaying one round.
- A **double** move (put the same again on both trays), the inverse of Share: **built** as level 5, [*Double*](box-balance-double.md) (PR #2867). Its search check found Double lowers no fewest count at levels 1–4 and removes about half their dead ends, so it is offered only at level 5, whose cases cannot finish without it.
- The universal operation the study names (one control that takes the same number of blocks off every tray of a seesaw) at depth. [Defined](box-balance-same-on-both.md) 2026-12-10 as level 7, *Same on both*: its search check found taking a chosen number off adds almost nothing, while putting the same blocks on both trays finishes cases no built move can, so the level is built on the put. Built 2026-12-11 (PR #3162).
- A fourth letter, which needs its own layout check. [Defined](box-balance-6.md) 2026-12-10 and built (PR #3140) as level 6, *A fourth letter*, with that check and a search check.

## Source check

Nothing new was opened for this packet. The study's sources stand as it recorded them: the DragonBox Algebra 5+ product page was opened (the box alone on one side of a board, cards replaced by symbols over chapters); PhET's Equality Explorer and Lure of the Labyrinth are recalled; the Common Core's 6.EE, 7.EE and 8.EE text was opened, and solving pairs of equations is 8.EE.C.8, which the grown-ups' wording does not cite.

The moves, the limits, the validity rules and the fewest-moves count are game rules, and every example on this page was checked with the prototype's search. The boxes and blocks are invented, so no fact needs a source or a reviewer. Whether a pile of 80 units with a letter and a count reads clearly on a phone, and whether dead ends feel like part of the puzzle or like a trap, are for the building session's screenshot and the grown-ups' phone play. Completing a round shows that the player found every weight in this case. It is not evidence about algebra in general.
