# 2026-12-08 — Pet lessons: River Tablets 2, Paint Mixer 2, Village Vote 1

**Changed:** pet lessons at River Tablets level 2 (one mark for each token), Paint Mixer level 2 (twice as much, plus see-why) and Village Vote level 1 (a tally mark for each paw); phone screenshots in `docs/screenshots/teach-20261208/`.
**Ran:** vitest for the three games, `scripts/voice-clip`, `src/content` and `src/app` (1002 tests, passed); `BROWSER_SUITE=villagevote` passed; `BROWSER_SUITE=fingerdemo` with `FINGER_ONLY=village-vote,river-tablets,paint-mixer` passed; `BROWSER_SUITE=rivertablets` passed levels 1–3 but fails at levels 4–5 (`stampNodes` of undefined, scene back to Explore), identically on unchanged origin/main, so pre-existing and unrelated.
**Not run:** `BROWSER_SUITE=paintmixer` (known headless speech-timing assert at level 4).
