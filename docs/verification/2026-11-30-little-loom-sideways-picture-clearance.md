# 2026-11-30 — Little Loom sideways picture clearance (PR #2552)

**Changed:** Moved the full-size sample and target below Help in landscape at levels 4–7. The definition now records the new picture position.
**Ran:** Typecheck, 79 Little Loom tests (including framed picture clearance at 1024 × 768, 844 × 390 and 667 × 375), scoped format/lint, Markdown links and diff. `BROWSER_SUITE=littleloom67 GAME_URL=http://localhost:5192` passed the level 6 and 7 play-throughs and checked the actual target and Help bounds after rotating to 844 × 390. Reviewed the sideways screenshot.
**Not run:** Other browser suites, separate offline play and a separate local production build.
