# 2026-12-08 — Stamp Studio level 17, Which foot made this print? (PR #3003)

**Changed:** Stamp Studio level 17 for preschool (`whose.ts`, `logic.ts`): a waiting print, three makers (duck foot, cat paw, rain boot), the chosen maker presses its print beside it, a second miss on one print glows the right button with a clue line, four prints, nothing kept.
**Ran:** `npm run typecheck` pass; `vitest src/games/stamp-studio` 156 pass (new `whose.test.ts` covers the definition's 8 rule tests); howto, voice-clips, voice and game-docs tests pass; `BROWSER_SUITE=creative CREATIVE_ONLY=stamps STAMP_LEVELS=17` pass (upright phone: first-try match, wrong maker, free repeat, second wrong maker with glow and one hint, finish scored [2,1]); `BROWSER_SUITE=fingerdemo FINGER_ONLY=stamp-studio FINGER_LEVELS=17 FINGER_BAND=preschool` pass in 9.4 s; 390x844 @2x screenshot `docs/screenshots/stamp-studio-17/which-foot-miss-phone.png`.
**Not run:** build (no shared files changed), the full test suite, a real phone.
**Gotcha:** on a 768-wide upright view `spread(3, 185, w-180, 135)` gave a 14.3 gap between 120-wide buttons; `whoseButtonXs` uses left edge 180.
