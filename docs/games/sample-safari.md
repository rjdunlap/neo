# Sample Safari

<!-- generated: from src/games/sample-safari; edit the text below the end mark (npm run game-docs) -->

**ID:** `sample-safari` · **Land:** Rainbow Meadow · **Ages:** school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** choosing where to look, claims and evidence, most, every and some

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Look on one side of the meadow, then stamp claims about it yes or no |
| 2 | Choose where to look before stamping a claim about one side or the whole meadow |
| 3 | Check a friend's report against where they looked, then fix the claim |

<!-- end generated -->

**Starts as:** lift the leaves on one side of a hidden meadow, then stamp a friend's claims about it Yes or No

Twelve critters hide under big leaves, a sunny side and a shady side: a conclusion only reaches as far as where you looked.

**Grows into:** choosing where to look before stamping a claim about one side or the whole meadow, with Can't tell yet as an honest answer (level 2), then checking Pip's one-side report, looking somewhere new and choosing the true note (level 3).

## Design notes

Built 2026-11-30 from the [definition](../definitions/sample-safari.md) (the data and AI literacy study's D6). `logic.ts` holds the 36 layouts per mirror, the claim pool and `judge`, which treats every hidden card as either mark (a claim depends only on its count, so the seen count to the seen-plus-hidden count is every possibility; a test checks it against every fill). The answer key is always `judge` on what is seen at that moment, never the authored five-and-one split. `Round` holds the one-look-per-stamp rule, the tally, the glow after two misses on one claim and the hints (a repeated hint counts nothing). Looking, card taps, claim taps and a right Can't tell yet are free. Upright on a phone: the claim card, the 4 × 3 grid, then one region that holds the windows and stamps or level 3's three notes, so nothing moves between steps; the 768 × 1024 upright view takes 130 × 120 cards. Sideways: the grid and windows left, the claim card and stamps (or notes) in a column right. No probability words anywhere; a test guards the voice and how-to text.
