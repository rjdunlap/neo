# 2026-12-02 — Life Story Lab level 3 What changed? (PR #2657)

**Changed:** `life-story-lab` level 3 *What changed?* (two snapshots side by side or stacked, tap a change on either picture, Show me, two pairs a round, caterpillar → butterfly first), prek {2,3} and the new school band {3,3}; ten new `life.*` lines on device speech; the how-to card's level-3 steps and finish line.

**Source check:** run before the build through an assistant web search that opened NDSU Extension, UMD Extension, UNR Extension and Monarch Watch pages (Monarch Lab 404, Texas A&M redirected). Results are recorded in the [definition](../definitions/life-story-lab.md#sources-and-species-content); none of the newly allowed facts is used yet.

**Ran:** `npm run typecheck`, `npm run lint`, `npm run format:check`; vitest on `src/games/life-story-lab` (97 tests, including change boxes at least 110 units on both pictures, inside the view and clear of Show me and the handle on every upright and landscape view), `src/games/*.test.ts`, `src/content` and `src/progress` (1,615 passed); `BROWSER_SUITE=lifestorylab` on a dev server (levels 1–2 as before, then level 3 at 390×844 upright: one tap on nothing, wings found on the butterfly, Show me for its shape, the second pair found on the earlier picture, saved 0 misses, 1 hint; portrait screenshot `life-story-lab-3-wings`); `BROWSER_SUITE=fingerdemo FINGER_ONLY=life-story-lab FINGER_LEVELS=3 FINGER_BAND=school` (finished in 8.5 s).

**Not run:** the full `npm test` suite and `npm run build` locally (PR CI runs both; no shared engine or asset files changed); landscape browser play of level 3 (covered by the layout unit tests only).
