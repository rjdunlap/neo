# 2026-12-06 — Define Truth Bridge school opening (PR #2860)

**Changed:** wrote [Truth Bridge school opening definition](../definitions/truth-bridge-school.md) (opening levels 1–2 to `school`, about 10 and up, with wording check across the 25 reachable sentences and 100-unit upright/sideways layout check, no new voice lines); updated [Truth Bridge definition](../definitions/truth-bridge.md), [philosophy-reasoning study](../deep-dives/subjects/philosophy-reasoning.md), [study backlog](../STUDY-BACKLOG.md), [roadmap](../ROADMAP.md) and [docs map](../README.md); removed READY line 2279 and queued build slice `truth-bridge 3` as READY line 2309.
**Ran:** `node scripts/check-links.mjs` and `git -C /Users/robert/.gemini/antigravity/worktrees/neo/agy-docs-truth-bridge-school diff --check`.
**Not run:** typecheck, unit tests, `npm run build` and browser suites (docs-only slice; CI runs format, lint, unit tests and build on PR merge).
