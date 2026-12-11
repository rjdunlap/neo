# 2026-12-11 — Shadow Play level 9, Shadow pictures (PR #3161)

**Changed:** `shadow-play` gains level 9 (grown-up, order 1, 2, 3, 9, 4, 8, 5; `rulesOf(9)` is 3): five pictures built from ramp, slope and other cut-outs, a 189-board pool matching the [definition](../definitions/shadow-play-pictures.md), and a coming-alive animation (a resize mid-animation hides the figure and returns the still shadow). 86 `shadowpic` voice lines play on device speech; no clips rendered. [Game page](../games/shadow-play.md).

**Ran:** `tsc --noEmit`; `vitest run src/games/shadow-play src/content` (571 passed, including `logic9.test.ts`, 17 tests); `scripts/voice-clips/clips.test.mjs`; format check; ESLint on the game folder; `BROWSER_SUITE=shadowplay SHADOWPLAY_ONLY=9` (a wrong Light and Help counted once, the picture comes alive, one sticker, return); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_LEVELS=9` (6.5 s). Screenshots of all five pictures in `docs/screenshots/shadow-play-9/`.

**Not run:** the full `shadowplay` suite, `npm run build`, and per-picture shots at 390x625 (taken at 390x844).
