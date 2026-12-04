# 2026-12-03 — Pet lessons: Little Helpers 5 and Sea Lift 4

**Changed:** pet lessons on Little Helpers level 5 (counting on, with a see-why on a short whistle) and Sea Lift level 4 (how far across the water, split at the water), each with Show me how.
**Ran:** `npm run typecheck`; vitest for both games (new lesson tests), `src/content`, `src/app` and `scripts/voice-clips/clips.test.mjs`; `fingerdemo` `FINGER_ONLY=little-helpers,sea-lift` (pass); a Playwright script at 390 × 844 touch (pre-K and school Little Helpers 5, school Sea Lift 4) watched each lesson play to her turn with no page errors and no miss counted; screenshots in `docs/screenshots/teach-20261203/`.
**Not run:** the games' play suites (`sea-lift`, Little Helpers' batch) and the see-why on a real wrong whistle in a browser (unit-level only by review); the lesson lines are device speech until `helperslesson` and `sealiftlesson` are rendered on the Mac.
