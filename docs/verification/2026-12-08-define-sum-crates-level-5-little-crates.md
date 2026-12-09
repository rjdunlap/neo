# 2026-12-08 — Define Sum Crates level 5, Little crates (PR #3012)

**Changed:** docs only. [A new definition](../definitions/sum-crates-two-fruit.md) sets Sum Crates level 5, *Little crates*, a pre-K entry: a 2×2 stack of three or four crates, two-fruit lines, fruit 1 to 4, 100-unit signs with dots and a free sign tap, younger voice lines, pre-K order `[5, 1]` with `entryLevels: [5]`, school and grown-up unchanged, and a list of the places in the built code that assume levels end at 4. The [Sum Crates definition](../definitions/sum-crates.md#settled-and-open), the [game page](../games/sum-crates.md) and the puzzle-pages PP5 row point to it, and the pick-list line became a build line (`3339`).

**Ran:** a throwaway enumeration (a temporary vitest file, not committed) over every 2×2 stack of three or four crates with two-crate lines and fruit 1 to 4, using the game's own `linesFrom`, `countSolutions` and `humanSolve`. Three-crate L shapes: 8 of 36 fills per corner have one answer (32 in all), each finished by the rule-only solver in 3 eliminations. Four crates: 24 of 84 have one answer, each finished in at most 4. Every answer-unique board uses only the signs 3, 4, 6 and 7. `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** typecheck, unit tests, build and browser suites: docs only, nothing to run them on.
