# 2026-12-08 — Row Together level 6, Just enough (PR #2996)

**Changed:** School level 6 (`school: {5,6}`): two crates moored in the channels, an order card and slot row, counting on to the crate that makes the order, four authored trips, wrong-crate correction at the jetty by the pet, help after two misses, how-to card and ghost finger. `ROW_LEVELS` in the `rowtogether` browser suite now takes 6. Screenshots in `docs/screenshots/row-together-6/`.
**Ran:** `npm run typecheck` pass; `npx vitest run src/games/row-together` 105 passed (new level-6 logic block and an upright layout test for the order card, slot row, load tag, crates and arrow at all views); `src/content` howto, game-docs and lands tests 42 passed, 1 skipped; `BROWSER_SUITE=rowtogether ROW_LEVELS=6` PASS (trip 1 wrong crate short, trip 2 wrong crate forced too many, two helped trips past ten, 2 misses and 2 hints, one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=row-together FINGER_LEVELS=6 FINGER_BAND=school` PASS in 45.4 s.
**Not run:** full `npm test`, `npm run build` (no shared files changed), real phone.
**Gotchas:** `sfx.pop` needs an integer step, because a fractional one throws a non-finite AudioParam error.
