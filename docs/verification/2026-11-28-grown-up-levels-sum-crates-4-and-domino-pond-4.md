# 2026-11-28 — Grown-up levels: Sum Crates 4 and Domino Pond 4

**Changed:** Sum Crates level 4 *The big stack* (20 audited 13–14 crate stacks, turned or mirrored by seed; the gated generator runs the rule-only solver before the exhaustive count). Domino Pond level 4 *Rows and columns* (3×4 pond, six stones, a sign on every row and column, one answer, pruned `solve`). Both are the grown-up band's second level.
**Ran:** `npm run typecheck`; rule and layout tests for both games (89 passed); `BROWSER_SUITE=sumcrates` (full, plus `SUMCRATES_ONLY=upright` with level 4 at 390×844: crates 64+ units); `BROWSER_SUITE=dominopond` (levels 1, 3 and 4; level 4 upright with a wrong full pond checked, one miss, then the answer). Screenshots looked at for both new levels upright.
**Not run:** `fingerdemo` at the new levels (both bots read the same hint as before; the domino bot now reads `solve` on level 4); `npm run build` (no shared files or assets changed).
