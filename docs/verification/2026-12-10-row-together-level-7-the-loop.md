# 2026-12-10 — Row Together level 7, The loop (PR #3125)

**Changed:** School level 7 adds the willow return, equal apple bunches, four deliveries with zero to two laps each, a carried pass after an extra lap, and one counted hint per helped trip. The how-to demo shows the authored delivery.
**Ran:** Build commit `cbd9131c1` on `ff4f5b64c` passed typecheck, 128 rule and layout tests, 31 how-to and voice tests, scoped ESLint and Prettier, and the diff check. Chromium at `http://localhost:5186` passed `BROWSER_SUITE=rowtogether ROW_LEVELS=7` at 390 × 844, with both miss paths, the carried pass and its repeat line, two hints, rotation, a reviewed portrait screenshot and one sticker. `BROWSER_SUITE=fingerdemo FINGER_ONLY=row-together FINGER_BAND=school FINGER_LEVELS=7` passed in 22.9 s.
**Retry:** The first scripted play tapped the dock before the rotated scene had redrawn. Waiting for the redraw fixed the test. The original four-delivery ghost finger exceeded 75 s. The authored trip now shows the loop within the demo window.
**Not run locally:** Full unit suite, production build, offline suite or broader browser runs.
