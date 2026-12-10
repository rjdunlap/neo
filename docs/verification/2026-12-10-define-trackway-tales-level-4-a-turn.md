# 2026-12-10 — Define Trackway Tales level 4, A turn (PR #3097)

**Changed:** new [definition](../definitions/trackway-tales-4.md) of Trackway Tales level 4, *A turn* (refill line `4510`): a two-lane strip where the walker goes out and comes back, four turn cards at landmarks, `L4-near` (the turn in view, one card fits) and `L4-far` (a puddle over the far end, two turns fit, Can't tell). Build line `4540` added; pointers in the game's definition, the deep-time study and the docs map.
**Checked:** a short enumeration prototype of the toy model (lanes, the foot alternation across the turn, puddle columns) gives `accepted(L4-near) = turn-stick` and `accepted(L4-far) = turn-fern, turn-rock`, and each wrong card's first mismatch as the table says; `STRIP_H`, column widths and the upright layout are read from `logic.ts` on `origin/main`, so the four 40-unit rows fit without a layout change.
**Ran:** `node scripts/check-links.mjs`, `git diff --check`, ready/verification/docs-map tests.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
