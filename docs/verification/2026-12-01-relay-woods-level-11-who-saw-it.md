# 2026-12-01 — Relay Woods level 11 Who saw it?

**Changed:** Relay Woods level 11 (`ask.ts` scene, `Asker`, `askPar`, `bestAsks` and `askLayout` in `logic.ts`, new voice lines with `{friend}` slots and `relay-woods.ask-hint`, how-to lines from 11); new `grownup` band at levels 10–11, school stays 4–10. New `RELAY_PART=ask` in `scripts/browser/suites/relay-woods-play.mjs`.
**Ran:** typecheck; vitest `src/games/relay-woods` (390 tests, including exhaustive ask sequences and the level 11 upright and sideways layout), grownup-thumbs, registry and daily tests; `BROWSER_SUITE=relaywoods RELAY_PART=ask` PASS (receiver tap asks nothing, a certain ask is wasted not a miss, a repeat is free, help glows, four asks finish); `BROWSER_SUITE=fingerdemo FINGER_ONLY=relay-woods FINGER_LEVELS=11 FINGER_BAND=grownup` PASS (finished in 3.2 s, clean); phone screenshots 390x844 @2x in the project files folder `relay-woods-11/`.
**Not run:** `npm run build` and full `npm test` (CI runs both).
