# 2026-12-03 — Measuring Post level 6: together and left

**Changed:** Measuring Post `grownup` band is now 5–6 ([definition](../definitions/measuring-post-6.md)): a new scene (`together.ts`) and rules (`together-logic.ts`) where three friends each add two amounts written in two units, then take a piece away across the unit; `mp6.*` lines use device speech; how-to step and finish for level 6. The fixture opens `measuringpost` as a touch phone when `MEASURING_LEVELS=6`.
**Ran:** `src/games/measuring-post` tests (`together-logic.test.ts`, `upright.test.ts` for levels 5 and 6); `MEASURING_LEVELS=6 BROWSER_SUITE=measuringpost` at 390 × 844 (two wrong Together pads glow, Help twice on a Left, two clean friends; score 2 misses and 2 hints; screenshots in [measuring-post-6](../screenshots/measuring-post-6/)); `BROWSER_SUITE=fingerdemo` at level 6 was run.
**Not run:** levels 1–5 of the browser suite (their scenes are unchanged); `npm run build`.
