# 2026-12-10 — Box Balance level 6, A fourth letter (PR #3140)

**Changed:** Box Balance level 6 on grownup: four letters A–D, a 48-case pool, a board that slides under a finger on the short captioned upright phones, four-seesaw fit sideways and on tablet, how-to note; `BROWSER_SUITE=boxbalance` gained level 6 and a `BOXBALANCE_ONLY=<level>` filter.
**Ran:** typecheck; eslint on the game; vitest on the game, its how-to and game-docs (level-6 pool rules, hint walk, four-seesaw upright block); full `BROWSER_SUITE=boxbalance` (levels 1, 2, 4, 5, 6) passed; level 6 alone passed 4 more runs (one run caught drags measured in screen px, fixed); `BROWSER_SUITE=fingerdemo FINGER_ONLY=box-balance FINGER_LEVELS=6` passed (24.2 s); screenshots in `docs/screenshots/box-balance-6/` (390×844 and two 390×625 captioned).
**Not run:** `npm run build` (CI runs it), full `npm test` (CI), offline.
