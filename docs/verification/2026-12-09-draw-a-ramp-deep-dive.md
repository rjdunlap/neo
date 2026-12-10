# 2026-12-09 — Draw a Ramp deep dive (PR #3098)

**Changed:** a docs-only deep dive for `draw-a-ramp` ([dive](../deep-dives/draw-a-ramp.md)), picked because every Next ten line was claimed or excluded (Key It Out's definition is in Codex's draft #2852; Crossword is in #3093; Logic Grid had commits two hours earlier; Sorting Machine and Pollinator Post were the two latest merges), Queued held nothing eligible, and Draw a Ramp was built from a definition (2026-11-27) with no plan past level 3. It plans four slices: more layouts for levels 1–3 (to Next ten, 4540), then level 4 *Two marbles*, level 5 *Up and over* and a toddler opening, level 6 *Tip the slide* (Queued, in order). The tracker row, the IDEAS candidate row, the chunk 27 row in the roadmap (which still said the build was claimed) and two stale "defined" mentions in the physics plan now say levels 1–3 are built and link the dive.

**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs`, `git diff --check`, `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs`.

**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed). The references' links were not re-fetched this session.
