# 2026-11-28 — Duck Pond level 19, Pairs (PR #2385)

**Changed:** School level 19 adds five even-and-odd questions with pairs formed by taps or arriving already lined up. The picture choices, spoken feedback and pond animation show why the total is even or odd.
**Ran:** Typecheck, scoped Prettier and ESLint, and 787 focused tests with one skipped across Duck Pond rules and layout, game docs, lands and registry.
**Browser:** Playable commit `f4fec7216` (base `96f300a05`), `GAME_URL=http://localhost:5187`, `BROWSER_SUITE=originals ORIGINALS_ONLY=ducks DUCK_LEVELS=19`. Chromium at 390 × 844 played all five questions, verified free bank taps, two misses and one hint, checked one sticker and the saved round after reload, and captured an odd pond in portrait for review.
**Demo:** Same URL, `BROWSER_SUITE=fingerdemo FINGER_ONLY=duck-pond FINGER_LEVELS=19 FINGER_BAND=school`, passed in 27.8 seconds.
**Not run locally:** Full unit suite, production build, broader browser suites and offline.
