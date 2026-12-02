# 2026-12-02 — Define the Story Theater ladder (PR #2654)

**Changed:** docs only. A new [definition](../definitions/story-theater-ladder.md) settles ROADMAP chunk 5's broader Story Theater ladder inside `story-steps`: slice A puts the existing picnic show (level 12) at the top of pre-K's order, `[4, 5, 6, 7, 8, 12]`; slice B adds school level 17, *Which comes first?*, three authored event/action pairs watched in both orders. The story-steps dive slice 8, the chunk 5 row, the IDEAS and FAMILY-EXPERIENCE rows and a new Next ten build line point at it. Grounded in `theater-logic.ts`, `layout.ts`, `voice.ts`, `LEVELS` and the range clamp in `src/progress/difficulty.ts` on `origin/main`.
**Ran:** `node scripts/check-links.mjs`, `git diff --check`.
**Not run:** no code changed, so no typecheck, unit tests, build or browser suites.
