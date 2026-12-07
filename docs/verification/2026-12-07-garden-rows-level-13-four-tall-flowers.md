# 2026-12-07 — Garden Rows level 13 Four tall flowers (PR #2920)

**Changed:** Garden Rows level 13 (school): the level 11 bee on a 4 by 4 bed with four flower heights; new `bee4.test.ts`, a `GARDEN_ROWS_ONLY=bee4` browser case, and a phone screenshot.
**Ran:** `npm run typecheck`; `npx vitest run src/games/garden-rows` (143 tests, including `bee4.test.ts`: all 576 Latin squares, each board unique and still unique with any clue removed, hint convergence over 65,535 partial beds with no `cross`, clue tables, accounting; layout tests at size 4 on phone, small, tall, captioned, short, small2, sideways, rail, laptop and iPad); `BROWSER_SUITE=gardenrows GARDEN_ROWS_ONLY=bee4` passed at 390×844 upright (clash, wrong bed checked twice for one miss, one hint, revision, sticker, saved `{13, misses 2, hints 1}`); `FINGER_ONLY=garden-rows FINGER_LEVELS=13 FINGER_BAND=school` passed (59.8 s).
**Not run:** build, the full suites, offline.
