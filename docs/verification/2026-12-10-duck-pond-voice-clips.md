# 2026-12-10 — Duck Pond voice clips (PR #3143)

**Changed:** the Kokoro renderer includes `duckpeek.*`, `duckcmp.*`, `duckpair.*`, `duckfirst.*` and `ducklesson.*`. Levels 17–20 and the level 8 pet lesson gain 30 AAC clips: the instructions, the few-or-lots and pairing lines, the tap-and-count prompts and the lesson's walk-through. Lines with a number or her name stay on device speech. The renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/duck-pond.md) no longer says levels 17 and 18 stay on device speech.

**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint`, `vitest run src/games/duck-pond src/content scripts/voice-clips/clips.test.mjs scripts/ready.test.mjs scripts/verification.test.mjs` (1163 passed, one skipped), `afinfo` on the 30 new files (1.75 s and up), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
