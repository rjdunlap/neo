# 2026-12-03 — Lift Rounds levels 3–4 (PR #2703)

**Changed:** Added three seats for six riders at level 3 and the same-direction boarding and riding rule at level 4. The level 3 pool has 48 cases. Level 4 fades blocked landings and the spoken refusal explains the nearest drop-off. Destination tags have room in the three-seat car.
**Ran:** Typecheck, 126 focused game, registry, lands and how-to tests, scoped ESLint and build. The pool generator reproduced the checked-in cases byte for byte.
**Browser:** `GAME_URL=http://127.0.0.1:5213 BROWSER_SUITE=liftrounds LIFT_ROUNDS_BATCH=2 npm run test:browser` passed at 390 × 844 with touch. Reviewed the level 3 screenshot with three riders aboard. At level 4 the refused ride left state unchanged, repeated Help counted once, and each round awarded one sticker. `BROWSER_SUITE=fingerdemo FINGER_ONLY=lift-rounds FINGER_LEVELS=4 FINGER_BAND=grownup` finished in 21.6 s.
**After merging current main:** Integrated Rhyme Rally #2702, then passed typecheck, 190 focused tests, generated docs, links and diff checks. After integrating Tangram Town #2704, typecheck and another 142 focused tests passed (one skipped), along with links, READY and diff checks. Lift Rounds gameplay was unchanged from the browser-tested commit.
**Not run:** Wider browser suites and offline. The full unit suite runs in PR CI.
