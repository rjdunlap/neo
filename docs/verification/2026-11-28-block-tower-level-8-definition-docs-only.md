# 2026-11-28 — Block Tower level 8 definition (docs only, PR #2409)

**Changed:** new definition `docs/definitions/block-tower-counterweight.md` (level 8, A block behind helps; dive slice 7); the Block Tower dive's slice 7 and level 8 row point at it, Next ten line 740 removed and the build added as 775, and a docs map line.
**Ran:** every number in the definition (the task table both ways, the best reach of one to four blocks and the arrangement counts, the finding that a task one fewer block cannot reach has one standing slot) was enumerated with a copy of the game's `topples` rule in a scratch script; `node scripts/check-links.mjs`, `git diff --check`.
**Not run:** code, unit tests, build and browser checks (nothing built).
