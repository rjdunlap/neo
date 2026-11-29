# 2026-11-29 — Block Tower level 9 definition (docs only, PR #2502)

**Changed:** new definition `docs/definitions/block-tower-safe-removal.md` (level 9, Take one away; dive slice 8); the Block Tower dive's slice 8 and level 9 row point at it, the Next ten define line removed and the build added, and a docs map line.
**Ran:** the task table (every removal of S3 and S4, both directions, outcomes, middles and the gap after closing up) was computed with the game's own `topples`, `reached` and `middleFrom` in a scratch vitest file, deleted before committing; the tab clearance was checked the same way with `uprightProblems` on the four upright phone views, the 768 × 1024 minimum, 1024 × 768 and 844 × 390 landscape views, every removal state, both tasks and both directions (no problems); `node scripts/check-links.mjs`, `git diff --check`.
**Not run:** code, unit tests, build and browser checks (nothing built).
