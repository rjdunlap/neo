# 2026-11-29 — Grown-up levels: Bunny Patches 4 and Word Code 4

**Changed:** Bunny Patches level 4 *The big meadow* (24 audited 7×7 meadows, turned or mirrored into 192; a seventh patch look, teal posts). Word Code level 4 *Six-letter words* (about 290 hand-chosen answers, a 22,000-word six-letter guess list from `word-list` (MIT), opener RETAIN). Both are the grown-up band's second level.
**Ran:** `npm run typecheck`; rule and layout tests for both games (all 192 meadows unique and rule-solvable; every six-letter answer on the guess list and within the solver bound); `BROWSER_SUITE=bunnypatches` (full and `BUNNY_ONLY=upright` through level 4, squares 64+ units); `BROWSER_SUITE=wordcode` (levels 1, 3 and 4, level 4 upright at 390×844). Upright screenshots of both new levels were looked at.
**Not run:** `fingerdemo` at the new levels; `npm run build`.
