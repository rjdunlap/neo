# Mystery Grid (Logic Grid), level 9: Side by side

**Built:** 2026-11-29, grown-up only, on top of [levels 1–8](logic-grid.md). Grown-ups now run 7–9. The rules are in `src/games/logic-grid/logic.ts` (plan 9, the `next` and `between` clue kinds, their solver step and generator); the scene, the sliding L and its upright layout are level 8's, unchanged.

## Why this rung

Grown-ups had two levels, so a grown-up who met Mystery Grid often met the same two kinds of case. A fourth category would not fit an upright phone at 64-unit squares (level 8's 5 × 5 L already slides under a window), so level 9 keeps the board and adds harder **clue kinds** about time instead. The learning step is reasoning from a relation that does not say which way round: level 8's clues always said who came first; level 9's say only *how close* or *on which side*.

## What you do

The same three 5 × 5 blocks in an L (friend × place, friend × time, time × place) with the time row dawn, morning, noon, afternoon, evening, five friends, five places, a basket gone missing, and 7–9 written clues. Besides every level 8 kind except the unaligned pair, each board has at least one of each new kind:

| Kind | Written | What it means | What it rules out alone |
| --- | --- | --- | --- |
| `next` | "Dog and Duck came one right after the other." | Their times are one apart, either way round | Nothing by itself (five times) |
| `between` | "Dog came between Bear and Pig." | Dog came after one of them and before the other, either way round | Dog at dawn and at evening |

The pet opens with `lg.nine` (first `lgnine.intro`): "Some clues say who came right after each other, or between two friends. Mark the grid until one answer is left, then name who has the basket."

## Rules

- `LEVELS.grownup` is `{ min: 7, max: 9 }`; the ladder is `min..max`. Plan 9 is plan 8 with `kinds` `direct, not, either, neither, order, next, between`, `atLeast { next: 1, between: 1 }`, 7–9 clues, some by hat.
- **Generation.** Every true `next` (pairs one time apart, named in random order) and `between` (a friend strictly inside two others, the two named in random order) joins the pool. The board starts from one clue of each new kind, adds pool clues while they cut the answers (the fast counter), then drops each clue the answer no longer needs, never the last of a required kind. A board is kept only when it has one answer, the rule solver finishes it and no clue is spare to that solver (the level 8 gate). About 30 ms a board.
- **The rule solver's new step** (`why: 'next' | 'between'`): with this friend at this time, do the clue's other friends have open times left (each not crossed for them, or their one yes, all different) that make it true? If not, the square is a no. It is what a person does on paper: "if Dog came at noon, Bear and Pig would have to be on either side of noon, but Pig cannot come before noon, so …".
- **Misses and hints** are level 8's: `told` gives `between` its two noes (first and last) and `next` none, so a mark those rule out alone is a miss; Help points at the clue behind its next step and speaks it, then marks.

## Words

New lines first sat under their own prefix `lgnine.`; the 2026-12-09 voice pass moved them to `lg.nine` (a rendered clip), `lg.case.next` and `lg.case.between` (slotted, so device speech). The how-to card adds a level 9 step.

## Checks

`logic.test.ts` level 9 block: the plan; one answer, true clues, the solver finishes with no spare clue, 7–9 clues with a next and a between on 30 seeds; next pairs are one apart and between friends are strictly inside; `decides` equals exactly what each new kind forces alone (by enumeration); every solver step agrees with the answer, both new steps occur, Help finishes from empty and from scrambled marks; same seed, same board, under half a second. Browser: `LOGICGRID_FROM=9 BROWSER_SUITE=logicgrid` and the level 9 finger demo.
