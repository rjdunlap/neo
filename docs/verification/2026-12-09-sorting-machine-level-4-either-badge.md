# 2026-12-09 — Sorting Machine level 4, Either badge (PR #3062)

**Changed:** Sorting Machine level 4 Either badge (OR sign, school 1–4, grown-up order 3, 4, 9, 8; new unrendered `smeither.*` voice lines).
**Ran:** typecheck; sorting-machine vitest (89 tests, incl. new level-4 rule tests); filtered browser play `BROWSER_SUITE=sortingmachine SORTING_LEVELS=4` on a 390x844 touch phone (AND fails on the two one-badge friends = 1 miss, Help twice, OR installed, passed [1,2]); fingerdemo `FINGER_ONLY=sorting-machine FINGER_LEVELS=4 FINGER_BAND=school` passed in 8.6 s; screenshots in `docs/screenshots/sorting-machine-4/`.
**Not run:** full `npm test`, build, full browser suite (CI runs `npm test` and build).
