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

**Starts as:** twelve critters hide under leaves in a meadow, half sunny and half shady. At level 1 she lifts the leaves on one side and stamps two claims about it Yes or No ("Most sunny critters have leaves."): a conclusion reaches only as far as where she looked.

**Grows into:** level 2, choosing where to look (sunny side, shady side or the middle path) before stamping a claim about one side or the whole meadow, where Can't tell yet is a right and free answer; level 3, checking Pip's one-side report ("Most meadow critters have leaves!"), looking on, and fixing the note to a true claim.

## Design notes

Built from [the definition](../definitions/sample-safari.md) with no departure. The judge in `logic.ts` checks each claim over every hidden layout the looked-at windows allow (36 layouts, both mirrors): Yes or No only when all agree, otherwise Can't tell yet. Looking is free and never a miss; a wrong stamp is the miss, and a hint glows the deciding window before a look, the right stamp after one, and a true chip at the fix step. A window is spent once opened, and unused windows come back only after a correct Can't tell yet (level 2, and level 3's second step). No chance or probability words appear. Level 4, *Counted twice* (a friend's report that counts one critter twice where two looks overlap), is [defined](../definitions/sample-safari.md#level-4-counted-twice-school-defined-2026-12-07) and ready to build; other later cases start from the definition's "Open decisions" item 4.
