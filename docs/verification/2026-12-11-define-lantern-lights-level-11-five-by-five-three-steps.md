# 2026-12-11 — Define Lantern Lights level 11, Five by five, three steps (PR #3181)

**Changed:** new [definition](../definitions/lantern-lights-five-three.md) of Lantern Lights level 11, *Five by five, three steps* (Next ten line `5115`): level 10's three-step lanterns on two 5 by 5 ponds, scramble 6, at least 8, with no new voice, how-to, layout or art. Build line `5155` added to Next ten; the dive's slice list, the Half-lit lanterns definition's *Left for later* and the docs map point to it.
**Checked:** a throwaway test (not committed) ran the game's own `makeStepPond`, `solveSteps` and `namedStepHint` at the plan: 3,000 seeded ponds all have 27 ways, fewest 8–12 (837/1,008/802/296/57), 20 with more than one fewest way, and the hint walk lights every one in exactly its fewest; raw draws keep 88% with a longest dropped run of 3; 65 of 2,000 random boards can be lit. The worked and seeded examples were printed by the same run.
**Ran:** `node scripts/check-links.mjs`, `git diff --check`, ready/verification/docs-map tests.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
