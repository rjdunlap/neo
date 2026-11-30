# 2026-11-30 — Welcome Ways level 8, Two doors one pile (PR #2536)

**Changed:** `welcome-ways` school band now 3–8: level 8, the plaza (two fixed doors, shared trunk, plank pile of 13, over-pile stop, plank-saving hints, `wwplaza.*` device speech, how-to line). Level 9 and the `grownup` registration are not built.
**Ran:** `npm run typecheck`; welcome-ways unit tests (logic with 7 new plaza rule tests, play, upright with level 8 on all upright views), 75 pass; `BROWSER_SUITE=welcomeways WELCOME_ONLY=plaza` passed (small landing stops Bear, over-pile stop, two over-pile Tries give the step hint at the bandstand rise, supported finish with hints 1, misses 0); phone screenshots at 390×844 looked at (not kept in the repo).
**Not run:** `fingerdemo` at level 8, `npm run build`, full `npm test` (CI runs it), level 9.
