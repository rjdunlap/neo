# 2026-12-09 — Word Code level 5, Three pictures (PR #3020)

**Changed:** Word Code level 5, the pre-K entry (three pictures, spoken tray letters, picture tap spells its word, only an absent-letter miss): logic, layout, voice, how-to, rule tests, upright test, the `wordcode` browser suite's level-5 section and screenshots in `docs/screenshots/word-code-5/`.
**Ran:** `tsc`; `npx vitest run src/games/word-code src/content/howto.test.ts src/content/lands.test.ts src/content/game-docs.test.ts` (pass); `BROWSER_SUITE=wordcode` (pass); `BROWSER_SUITE=fingerdemo FINGER_ONLY=word-code FINGER_LEVELS=5 FINGER_BAND=prek` (pass, 6.2 s).
**Not run:** the full vitest run; real phone or device speech.
