# 2026-12-06 — Shadow Play level 5, A second lamp (PR #2861)

**Changed:** Added `shadow-play` level 5 (*A second lamp*, grown-up): two lamps, a dark core with a hatched pale half-shadow, 17,928 boards, `shadowtwo.*` voice lines (unrendered).
**Ran:** `npm run typecheck`; `npx vitest run src/games/shadow-play src/content/howto.test.ts src/content/game-docs.test.ts scripts/voice-clips/clips.test.mjs src/games/upright-catch-up.test.ts` (153 passed, 1 skipped); `BROWSER_SUITE=shadowplay` (now levels 1–5, passed); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_LEVELS=5` (passed, 6.6 s).
**Played:** phone screenshots at 390×844 in `docs/screenshots/shadow-play-5/` (start, wrong light, lit) and one sideways lit frame.
**Not run:** the full test suite, other browser suites.
