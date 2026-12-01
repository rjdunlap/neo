# 2026-12-01 — Sample Safari levels 1–3 (PR #2569)

**Changed:** new game `sample-safari` (school levels 1–3, Rainbow Meadow): judge over all 36 layouts, three levels, how-to card, art, voice.
**Ran (2026-12-01):** `npm run typecheck` clean; `npx vitest run src/games/sample-safari`, 47 tests (judge vs enumeration table for all layouts × claims × window sets in both mirrors, brute-force cross-check, hint bounds, accounting; layout upright phone/small/tall/captioned/iPad and sideways landscape/phone/notch/wide); `BROWSER_SUITE=samplesafari` (level 1 one wrong stamp and one hint, 1/1; level 3 at 390×844 upright: Pip's claim Can't tell yet free, the path still can't tell, other side No, a false note then a true one, 1/0); `BROWSER_SUITE=fingerdemo FINGER_ONLY=sample-safari` at levels 1 and 3; four 390×844 2x phone screenshots.
**Not run:** `npm run build` (CI runs it); world, offline and couch suites.
