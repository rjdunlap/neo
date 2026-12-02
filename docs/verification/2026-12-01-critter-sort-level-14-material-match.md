# 2026-12-01 — Critter Sort level 14, Material Match (PR #2626)

**Changed:** `critter-sort` level 14 *Material Match* ([definition](../definitions/material-match.md)): matter rules and the `MATTER_THINGS` table in `src/learning/sorting/rules.ts`, `MATTER_PLAN` and `makeThingRound` in `logic.ts`, the shared `src/art/sort-things.ts` (things, `ThingNode` and the four signs; Sink or Float's stone, spoon, feather and marble now draw from it), the stripe board and pick-up test in `game.ts`, voice, how-to and the three band orders.

**Ran:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`; vitest on `src/games/critter-sort` (new Material Match rule tests and level 14 in the upright layout test), `src/games/sink-float`, `scripts/voice-clips/clips.test.mjs`, `src/games/registry.test.ts`, `src/content/lands.test.ts`, `src/content/barrels.test.ts`, `src/content/game-docs.test.ts`. `BROWSER_SUITE=fingerdemo FINGER_ONLY=critter-sort FINGER_LEVELS=14` (preschool) passed. One scripted play of level 14 at the school band on a 390 × 844 touch phone (upright): a free carry back to the grass (no miss), two wrong drops (two misses, one hint glowing a fitting thing), then both rounds to the sticker with no page errors; portrait screenshots of the hint and a carry reviewed.

**Not run:** the full `npm test` (left to PR CI), landscape play of level 14, `world`, offline.
