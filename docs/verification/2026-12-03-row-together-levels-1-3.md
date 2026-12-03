# 2026-12-03 — Row Together levels 1–3 (PR #2714)

**Changed:** [Row Together](../games/row-together.md) brings tap-anywhere rowing, a shared oar with pet fallback, and steering to a side jetty to Bubble Beach.
**Ran:** Gameplay checkpoint `613e86627`: typecheck, scoped lint, build, and 124 focused assertions across seven unit files. The 38 rule and layout tests cover 1,500 seeded trips, pet handback and captioned views.
**Played:** `GAME_URL=http://127.0.0.1:5296 BROWSER_SUITE=rowtogether npm run test:browser` passed in native Chromium touch at 390 × 844. Covered empty-space taps, watching, paired strokes, pet fallback, two missed docks and two glows, a sideways turn, two direct docks, and one sticker per round. Reviewed the level 3 portrait with 101.6 CSS-pixel pads.
**Demo:** `BROWSER_SUITE=fingerdemo FINGER_ONLY=row-together` passed levels 1 and 3 in 13.1 s and 31.5 s before the last delivery-art and miss-feedback refinements.
**Not run:** Broader browser suites or standalone offline play.
