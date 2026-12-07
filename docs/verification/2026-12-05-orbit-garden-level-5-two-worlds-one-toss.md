# 2026-12-05 — Orbit Garden level 5, Two worlds, one toss (PR #2832)

**Changed:** Two shared-toss garden pairs for school and grown-up, with distinct pulls, a shared playback clock, free replays, and a Finish button after all six comparisons.
**Ran:** Typecheck; 104 focused tests for rules, layout and difficulty; game-docs generation. Rules cover all 12 outcomes at both step rates and in both directions, including replay, hint counts and single completion.
**Played:** `GAME_URL=http://127.0.0.1:5195 BROWSER_SUITE=orbitgarden ORBIT_LEVELS=5` on Chromium at 390 × 844. Checked contrasting and matching outcomes, replay, landscape rotation and back, hints (0 misses and 2 hints), one sticker, and the portrait screenshot. An initial run reloaded during a voice edit; the same case passed on retry. School level 5 `fingerdemo` finished in 28.4 s.
**Not run:** Local production build and offline browser suite. The slice uses existing save and speech behavior.
