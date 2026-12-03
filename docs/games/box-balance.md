# Box Balance

<!-- generated: from src/games/box-balance; edit the text below the end mark (npm run game-docs) -->

**ID:** `box-balance` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Find the weight of each lettered box by doing the same to both sides of a seesaw, Swap in what you already know to find the next weight

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | One box: take the same off both trays and share until the lettered box stands alone. |
| 2 | Pass the tag: find one letter, then swap it into the second seesaw to find the other. |

<!-- end generated -->

**Starts as:** One seesaw with lettered A boxes and blocks on both trays: take the same off both trays and share until one A box stands alone across from blocks, which is its weight.

**Grows into:** Two seesaws (level 2), where A is found on the first and swapped in for its blocks to find B on the second. Levels 3–4 (group swaps before any letter is found, and a third letter and seesaw with a prebuilt case pool) follow in batch `box-balance 2` of [the definition](../definitions/box-balance.md).

## Design notes

- Built from [the definition](../definitions/box-balance.md), batch `box-balance 1`: solving equations and a pair of equations by doing the same to both sides and by substitution, with no symbol on the screen. Grown-ups only, in Lantern Lake; Seesaw Balance levels 8–11 are the child's version of the same moves.
- Three moves, each one move on the bar: tap a pile that stands on both trays to take as many as both hold off both; tap **Share in n** when every pile on a seesaw splits evenly; tap a tray's edge, then a lit tray on the other seesaw, to swap in what balances. Tapping elsewhere cancels a swap, free. A pile with nothing like it across wobbles, free.
- Every move keeps both trays level, so nothing is ever wrong and misses are always 0. A position can still be a dead end (most often a swap that would pass 24 blocks). **Back** and **Start over** are free and uncounted; the found tags belong to the position, so Back can take a tag away again.
- **Help** shows the first move of a shortest finish (breadth-first search over positions), or lights Back at a dead end. One hint counts once per position; asking again with nothing changed replays it free. The ghost finger plays the same moves.
- The finish says the move count and the fewest the case can be done in, worked out once from the start; nothing is saved.
- The lettered boxes reuse Seesaw Balance's parcel and crate looks (and its hatbox for C, in batch 2), now shared from `src/games/seesaw-balance/common.ts`, with its plank.
- Voice lines use the unrendered `box-balance.*` prefix (the definition wrote `boxbalance.*`; the scaffold's prefix is unrendered too), so they stay on device speech with every number and letter slotted.
- Level 1 cases are drawn until their fewest is exactly 3 (a share is always needed); level 2 cases until it is 4–6, with the second seesaw keeping both letters after taking the same off, so B is found only through A.
