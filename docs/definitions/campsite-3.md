# Campsite, level 3: A bigger camp (definition)

**Built:** 2026-12-04, on top of levels 1 and 2. Campsite now lists `school` (order 1, 3) and `grownup` (order 1, 3, 2); the bank and `midCamp` are in `src/games/campsite/logic.ts`. Defined 2026-12-04. Builds on [level 1](campsite.md) and reuses [level 2](campsite-2.md)'s rule solver, bank turns and help. Build line: Next ten `2189`.

*Game `campsite` · school and grown-up · the school middle rung that level 1's definition and the game page left open ("a school ladder still needs its own definition").*

## Why this rung

School has one Campsite level today: the authored 4 × 4 camp with three trees, whose hint walks one fixed chain (a zero row, then a touching tent, then a met row). Its next step is level 2's 7 × 7 camp with eight trees, which is grown-up only and a long chain. A school child who solves the opening has nowhere to go. Level 3 is the step between: a camp big enough that the reading changes from "this one board" to "look for a forced line or a forced tree", small enough to hold in mind, with the same three rules and the same help as level 2.

## Bands and order

Level 3 is a new, stable ID placed between the existing two, so nothing is renumbered and saved levels stay where they are:

- `school: { min: 1, max: 3, order: [1, 3] }`: school plays the opening, then the bigger camp.
- `grownup: { min: 1, max: 3, order: [1, 3, 2] }`: a grown-up meets the bigger camp on the way to the big one.

## What you do

A **5 × 5 camp with five trees**, the row and column signs and a five-tent supply. The rules are level 1's: a tent beside each tree (sharing an edge), every sign's count, no two tents touching, even at a corner. Check camp, the misses and the hints work as at level 2: a new full wrong camp is one miss; every second miss brings the hint; Hint shows the next tent to pitch or one to pack up.

## The camps

- **An audited bank** (`MID_CAMPS`, eight camps), each turned or mirrored by the seed with the built `turned`: 64 camps. A seeded search would be fast enough at this size (a scratch probe found good camps in about 13 tries each, a few milliseconds), but a bank keeps every round testable and matches level 2.
- **What a bank camp must be**, each checked by test in all eight turns: 5 × 5 with five trees; exactly one answer (`solveAll`); the rule solver (`solveBig`) finishes it; it has at least one zero row or zero column, so it opens the way level 1 taught; across the bank all three reasons (row, column, tree) occur, and the camp as written uses at least two (a turn can swap rows for columns, so the per-turn check is only that the solver finishes); no two bank camps share a turn.
- **Candidate bank** from the definition's probe (scratch test, deleted; seed `20261204`), every camp and turn passing the checks above (two camps use the tree reason). Rows top first, `T` a tree, `^` its tent, `.` grass:

  ```
  ['^..^.', 'T..TT', '....^', '.T^.T', '....^']
  ['T.^.^', '^.T.T', '.T...', '.^.T^', '.....']
  ['...^.', '^..T.', 'T.^..', '^TT..', '...^T']
  ['.^.^.', '.T.TT', 'T.^T^', '^....', '.....']
  ['.....', '^T.^.', '...T.', 'T.^.^', '^.T.T']
  ['^T..^', '..^TT', '^....', 'T....', '.^T..']
  ['...^T', '.^T..', '.....', 'T.^.^', '^.T.T']
  ['.^TT^', 'T....', '^...T', '.T^.^', '.....']
  ```

  The build reruns the checks as tests; a camp that fails is replaced from the same search, never weakened with `it.fails`.

- **The answer's order** is the solver's, as at level 2, so help follows a reading a person could make.

## Help

Level 2's help as built: `bigHint` takes a tent outside the answer down first (with level 1's reason lines `campsite.pack-*`), otherwise the solver's next tent glows with the row sign, column sign or tree it leans on, and the pet says level 2's reason (`campsite2.hint-row`, `campsite2.hint-col`, `campsite2.hint-tree`). None of those lines names a size, so they fit as they are.

## Screen

Upright, like level 2, the camp starts below the Home and help column and uses the full width: `campLayout(view, 5)` already treats any `n` above 4 that way, which gives 124-unit squares (the cap) on a 390 × 844 phone, about 63 CSS pixels, larger than level 2's. Sideways the squares follow the existing formula. The supply's five tents use level 1's spacing if they fit across the board and level 2's closer spacing otherwise; the build picks by tent count rather than by `big`. The heading reads "A tent beside each tree: five trees".

## Words

Two new lines under their own prefix `campsite3.` (not in the rendered `PREFIXES`, so device speech, as `campsite2.` is):

- `campsite3.start`: "A bigger camp: five trees, the same rules. Pitch one tent beside each tree, match every count, and keep tents apart, even at the corners."
- `campsite3.full`: "All five tents are up. Pack up a tent to move it."

Tents still to pitch reuse the built lines: `campsite.left-1`, `campsite.left-2`, `campsite.left-3` for one to three, `campsite2.left-more` for four or five. The finish is level 1's `campsite.done`. The how-to card adds a level 3 step and finish line, and names no other level.

## Code shape (for the build)

- `logic.ts`: `MID_CAMPS` beside `BIG_CAMPS`; generalise `bigCamp(pick, turn)` to take the bank (or add `midCamp`), and keep level 2's calls unchanged. `LEVELS` as in *Bands and order*; `describeLevel(3)`.
- `game.ts`: choose the camp by level (1 authored, 2 big bank, 3 mid bank) instead of `level >= 2`; the start, full and heading text by level; help and glows as level 2.
- No new art: trees, tents, signs and the glow ring are built.

## Checks

Rule tests: the bank checks above in all eight turns; the solver finishes each with five steps; help reaches the answer from scrambled starts and is null when solved; `LEVELS` order for school and grown-up. Layout tests for `n = 5` at 64 units or more on every upright view and sideways. Browser: `CAMPSITE_LEVELS=3 BROWSER_SUITE=campsite` and the level 3 finger demo; a 390 × 844 phone screenshot at 2x in `docs/screenshots/campsite-3/`.

## Not in this level

A par, a clock or a score; camps larger than 5 × 5 for school; a pre-K opening (counts as constraints need reading signs); new voice clips (device speech until a Mac session renders them, if ever).
