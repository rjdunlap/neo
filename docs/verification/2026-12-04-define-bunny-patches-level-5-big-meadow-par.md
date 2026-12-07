# 2026-12-04 — Define Bunny Patches level 5, Big meadow par (PR #2813)

**Changed:** [Defined the grown-up 8×8 rung](../definitions/bunny-patches.md#big-meadow-par-level-5-grown-up) with twelve fixed meadows, a hint reference count and an in-game shelf for completed meadows. Replaced READY 2179 with the combined level and shelf build.
**Probed:** the seeded bank prototype checked patch connectivity and sizes, unique answers and solver traces, and eliminated duplicates under rotation, reflection and patch renaming. The twelve selected boards have a reference par of 2 or 3. Across all 3,060 proper subsets of their answers the solver found a next solution square. A layout arithmetic probe over nine screen configurations kept 64–80-unit cells and kept the board and controls clear of the reserved caption and chrome areas.
**Sources:** re-opened the solver's rules documentation and checked the patch, line and touching rules. The meadow data was generated from Bunny Patches' own level-4 bank.
**Ran:** Markdown links, READY listing and whitespace checks.
**Not run locally:** app typecheck, unit tests, build, browser or offline checks for this docs-only slice.
