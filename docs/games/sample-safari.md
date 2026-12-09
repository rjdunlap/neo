# Sample Safari

<!-- generated: from src/games/sample-safari; edit the text below the end mark (npm run game-docs) -->

**ID:** `sample-safari` · **Land:** Rainbow Meadow · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** choosing where to look, claims and evidence, most, every and some

| Band | Levels, easiest first |
| --- | --- |
| school | 1–6 |
| grown-up | 3–6 |

| Level | Plays like |
| --- | --- |
| 1 | Look on one side of the meadow, then stamp claims about it yes or no |
| 2 | Choose where to look before stamping a claim about one side or the whole meadow |
| 3 | Check a friend's report against where they looked, then fix the claim |
| 4 | Find the critter a friend's report counted twice, then fix the claim |
| 5 | Check a friend's claim that turns out true, stamping it only once the looks can tell |
| 6 | Check a friend's claim from a look that missed some critters, then look again once the whole side shows |

<!-- end generated -->

**Starts as:** twelve critters hide under leaves in a meadow, half sunny and half shady. At level 1 she lifts the leaves on one side and stamps two claims about it Yes or No ("Most sunny critters have leaves."): a conclusion reaches only as far as where she looked.

**Grows into:** level 2, choosing where to look (sunny side, shady side or the middle path) before stamping a claim about one side or the whole meadow, where Can't tell yet is a right and free answer; level 3, checking Pip's one-side report ("Most meadow critters have leaves!"), looking on, and fixing the note to a true claim.

## Design notes

Built from [the definition](../definitions/sample-safari.md) with no departure. The judge in `logic.ts` checks each claim over every hidden layout the looked-at windows allow (36 layouts, both mirrors): Yes or No only when all agree, otherwise Can't tell yet. Looking is free and never a miss; a wrong stamp is the miss, and a hint glows the deciding window before a look, the right stamp after one, and a true chip at the fix step. A window is spent once opened, and unused windows come back only after a correct Can't tell yet (level 2, and level 3's second step). No chance or probability words appear. Level 4, *Counted twice* (built 2026-12-07, [definition](../definitions/sample-safari.md#level-4-counted-twice-school-defined-2026-12-07)): Pip looked everywhere but counted the path's one critter of Pip's mark twice, so a six-and-six meadow became "most". She stamps Pip's claim No, taps the critter Pip counted twice (at this step only a card tap is an answer, and a wrong card is a miss with its reason: off the path, or the other mark), then picks the true note. Pip's tally is drawn as pictures under the claim (sun: five and one; cloud: one and five; path: +1), and its path group fades once she finds the doubled critter. The 32 cases (two mirrors, two marks, eight layouts) are exactly the layouts whose path holds one critter of Pip's mark; `judge` never reads Pip's tally. Level 5, *A path report that turns out right* (built 2026-12-08, [definition](../definitions/sample-safari.md#level-5-a-path-report-that-turns-out-right-school-defined-2026-12-08)): Pip looked only along the path, saw two leaves and two stars, and says half the meadow critters have leaves. That is true on the cards, but Pip's look cannot tell it: she stamps Can't tell yet, looks on each side in turn (still Can't tell yet after one), then stamps Yes. A wrong stamp's reason names the look ("Pip only looked along the path", "We haven't looked on the shady side yet"), never the claim's truth, so an early Yes is not called wrong because Pip is wrong; there is no fix step. The 40 cases (two mirrors, twenty layouts) are exactly the layouts whose path shows two and two (`pathCases`), and the claim card shows the path beside Pip's paw while its own picture stays the meadow. Level 6, *A window that changes* (built 2026-12-08, [definition](../definitions/sample-safari.md#level-6-a-window-that-changes-school-defined-2026-12-08)): a fallen branch lies across two cards of Pip's side, so Pip saw four critters, all of Pip's mark, and says every critter on that side has it. She stamps Can't tell yet, the wind rolls the branch off the meadow's edge, and Pip's window is offered again with the unused ones; through it the two hidden cards lift, the side's one odd critter shows, and she stamps No. Before that, the path or the other side still can't tell. A wrong stamp's reason names the look (the branch hid two, then the two it hid), never whether Pip is right. The 96 cases (two mirrors, two sides, two branch rows, two covered odd cards, six other-side layouts, `branchCases`) are exactly those where the side's odd card is under the branch; the round's seen set leaves out the covered cards (`covered`) and keeps Pip's four face up (`kept`) once the window is offered again. The branch is a drawing, never a target, and the claim card draws a small branch beside Pip's paw while it lies on the meadow. Grown-up window (built 2026-12-08, [definition](../definitions/sample-safari.md#grown-up-window-defined-2026-12-08)): `grownup` plays levels 3–6 at the same 100-unit layout with the caption on.
