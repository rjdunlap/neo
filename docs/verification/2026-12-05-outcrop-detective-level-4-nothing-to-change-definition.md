# 2026-12-05 — Outcrop Detective level 4, Nothing to change definition (PR #2839)

**Changed:** Defined [level 4, *Nothing to change*](../definitions/outcrop-detective.md#level-4-nothing-to-change) (grown-up, after level 3) with both rocks crossing under sand in layer B while one rock stops under C and the other cuts C; updated [the docs map](../README.md) and queued the level-4 build.
**Ran:** Enumerated all 120 five-card ribbons in both level-4 states with Node (`fitting` = 1 ribbon each, `whyNot` 100 stack / 17 cut / 2 cover / 0 cross, `hintsToFit` histogram `[1, 10, 35, 50, 24]`), `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** App, unit tests, build, browser and offline suites (docs-only slice).
