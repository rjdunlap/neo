# 2026-12-04 — Campsite level 3, a bigger camp

**Changed:** Campsite gains level 3, a 5 × 5 camp with five trees from an audited bank of eight camps (`MID_CAMPS`, `midCamp`) turned or mirrored by the seed, using level 2's rule-solver Hint. School now plays 1 then 3; grown-up plays 1, 3, 2. `campsite3.` voice lines, level-scoped how-to, and a level 3 branch in `campsite-play.mjs` (default levels now 1,2,3).
**Ran:** `npx vitest run src/games/campsite` (all pass: bank checks in all eight turns, Help from scrambled starts, n = 5 layout upright and sideways); `CAMPSITE_LEVELS=3 BROWSER_SUITE=campsite npm run test:browser` PASS; phone screenshots at 2x in `docs/screenshots/campsite-3/` (start-phone.png, hint-phone.png).
**Not run:** `fingerdemo` at level 3, full `npm test`, `npm run build`.
