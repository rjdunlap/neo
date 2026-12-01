# 2026-12-01 — Water Road level 7, The siphon (PR #2611)

**Changed:** `water-road` level 7 *The siphon* ([definition](../definitions/water-road-6-8.md), ancient-mediterranean AM4): a new scene (`siphon.ts`) picked by `create` at level 7, its rules in `logic.ts`, `wr7.*` voice lines, level 7 how-to lines, rule tests in `siphon.test.ts`; school range 3–7. The `waterflow` suite plays only level 7 with `WATER_LEVELS=7`.
**Ran:** `npx tsc --noEmit`; `npx vitest run src/games/water-road` (199 passed, including the new `siphon.test.ts`); `BROWSER_SUITE=waterflow WATER_LEVELS=7` on a 390 × 844 touch phone (short opening one miss, Help one hint, down to just below the header, the second valley lowered far below as a tip with no miss, saved 7 with 1 miss and 1 hint); 2x phone screenshots in [water-road-7](../screenshots/water-road-7/).
**Not run:** `fingerdemo`, the full `npm test`, `npm run build`, sideways browser play.
