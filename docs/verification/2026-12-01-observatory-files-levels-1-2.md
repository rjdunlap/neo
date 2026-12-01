# 2026-12-01 — Observatory Files levels 1–2 (PR #2585)

**Changed:** new game `observatory-files` in Lantern Lake: school level 1 (the worked case) and grown-up levels 1–2 (the worked and open cases) from [the definition](../definitions/observatory-files.md). Rules and both authored cases are in `logic.ts`, the layout in `layout.ts` and the scene in `game.ts`. Lines are under `observatory.` (device speech). There is a new `observatory` browser suite, run on a touch phone, and a Next ten line to define the Season file.

**Ran:**
- `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build`.
- Vitest on the game's folder, `src/content`, `scripts/voice-clips`, and every test that loops over the registry (48 files, 610 tests). These include `grownup-thumbs`, which now records the game's smallest phone target: the turn arrow, 52.8 CSS pixels. The rule tests check the definition's 16-setting table literally, the survivors after each record in both cases, the deciding questions, the free unhelpful question, that two misses open record 2, and that following `hintAction` finishes with no miss. The upright test checks every target at 100 units on the phone, small, tall, captioned and two sideways views.
- `BROWSER_SUITE=observatory` at 390 × 844 on a touch phone, passed. School level 1 ran: free turning and switching, then C claimed (one miss), A while B still fits (free), Show a hint (one hint, Can't tell glowing), Can't tell opening record 2, and A (saved 1 miss, 1 hint). Grown-up level 2 ran: Can't tell (free), the Zigzag question (free), the Ladder question leaving E, and E (saved 0 and 0). It took screenshots `observatory-files-1-hint` and `observatory-files-2-questions`.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=observatory-files FINGER_LEVELS=1,2 FINGER_BAND=grownup`: level 1 finished in 9.7 s and level 2 in 11.6 s.

**Not run:** the full `npm test` (left to PR CI), `world` and offline (no navigation or persistence change), and the sideways layout in a browser (it is checked only by the upright unit test).
