# Box Balance

<!-- generated: from src/games/box-balance; edit the text below the end mark (npm run game-docs) -->

**ID:** `box-balance` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Find the weight of each lettered box by doing the same to both sides of a seesaw, Swap in what you already know to find the next weight

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–6 |

| Level | Plays like |
| --- | --- |
| 1 | One box: take the same off both trays and share until the lettered box stands alone. |
| 2 | Pass the tag: find one letter, then swap it into the second seesaw to find the other. |
| 3 | Swap what balances: neither seesaw solves alone, so swap a group with a box in it first. |
| 4 | Three boxes: three seesaws and three letters—find one, pass its tag, and swap groups. |
| 5 | Double: put the same again on both trays so a group fits, then swap and share. |
| 6 | A fourth letter: four seesaws and four letters—find one, then pass each tag along. |

<!-- end generated -->

**Starts as:** One seesaw with lettered A boxes and blocks on both trays: take the same off both trays and share until one A box stands alone across from blocks, which is its weight.

**Grows into:** Two seesaws (level 2), where A is found on the first and swapped in for its blocks to find B on the second; group swaps before any letter is found when neither seesaw solves alone (level 3); and three seesaws with three letters (A, B, C) drawn from a prebuilt 48-case pool (level 4); and a **Double** button that puts the same again on both trays of a seesaw so a group fits (level 5); and four letters (A–D, D a blue lidded tin) on four seesaws from a 48-case pool, with the board sliding under a finger on short captioned phones (level 6).

## Design notes

- Built from [the definition](../definitions/box-balance.md), batches `box-balance 1` and `box-balance 2`: solving equations and small systems of equations by doing the same to both sides and by substitution, with no symbol on the screen. Grown-ups only, in Lantern Lake; Seesaw Balance levels 8–11 are the child's version of the same moves.
- Three moves, each one move on the bar: tap a pile that stands on both trays to take as many as both hold off both; tap **Share in n** when every pile on a seesaw splits evenly; tap a tray's edge, then a lit tray on another seesaw, to swap in what balances. Tapping elsewhere cancels a swap, free. A pile with nothing like it across wobbles, free.
- Every move keeps both trays level, so nothing is ever wrong and misses are always 0. A position can still be a dead end (most often a swap that would pass 24 blocks). **Back** and **Start over** are free and uncounted; the found tags belong to the position, so Back can take a tag away again.
- **Help** shows the first move of a shortest finish (breadth-first search over positions), or lights Back at a dead end. One hint counts once per position; asking again with nothing changed replays it free. The ghost finger plays the same moves.
- The finish says the move count and the fewest the case can be done in, worked out once from the start; nothing is saved.
- The lettered boxes reuse Seesaw Balance's parcel (A), crate (B) and hatbox (C) looks, shared from `src/games/seesaw-balance/common.ts`, with its plank.
- Voice lines use the unrendered `box-balance.*` prefix (the definition wrote `boxbalance.*`; the scaffold's prefix is unrendered too), so they stay on device speech with every number and letter slotted.
- Level 1 cases are drawn until their fewest is 3; level 2 until 4–6; level 3 until 4–7 with both letters remaining on each seesaw after taking the same off both trays; level 4 draws from a seeded 48-case prebuilt pool (`src/games/box-balance/pool.ts`, written by `scripts/box-balance-pool.mjs`) with fewest in 6–8 and at most three piles per tray in any reachable position so three seesaws fit above the caption at 390 × 625 with every target at least 64 units.
- Level 5 *Double* ([definition](../definitions/box-balance-double.md), PR #2867): a fourth move, `{ kind: 'double', seesaw }`, offered only at level 5 through `moves(pos, { double: true })`, so levels 1–4 are unchanged. It doubles every pile on both trays when the result stays within 24 blocks and 5 boxes of a letter. The 48 cases come from a seeded pool (`LEVEL_5_POOL`, 3,377 draws, seed 20261206) with no finish without Double and a finish in 6–9. The Double button is a pile tall (`cellH`) and as wide as Share; each piece's copy slides in, then pops. Help can say "Double this seesaw." The idle note reads "No group fits yet. Double a seesaw so one does, then swap and share." The how-to note is "Twice as much on both sides keeps the seesaw balanced." (the word "level" fails the how-to test).
- Level 6 *A fourth letter* ([definition](../definitions/box-balance-6.md), PR #3140): grownup levels 1–6. `LEVEL_6_POOL` is 48 cases (seed 20261210, 1218 draws, fewest 8–10, graphs at most 20,000 positions, at most 3 piles a tray, Double off); `optionsFor` offers Double only at level 5. Upright phones that are short and captioned (375×667, 390×625) show a window between the note and the buttons and slide the board up 149–173 units: touches on the sliding board act on lift and a drag drops them (drags are measured in round units, not screen px, a bug the browser run caught), edge strips show more seesaws and ring yellow when a lit tray is beyond, tapping one slides, Help slides to what it lights, and the ghost slides first. Sideways and tablet fit four seesaws at 64-unit piles over a shorter plank; the bar tag step is 112 at four letters. The how-to adds "Each tag you find can be swapped into more than one seesaw." and the Double step and note now say level 5. Tests: the level-6 block in `logic.test.ts` and the four-seesaw block in `upright.test.ts`; `BROWSER_SUITE=boxbalance` takes `BOXBALANCE_ONLY=<level>`. Screenshots in `docs/screenshots/box-balance-6/`.
