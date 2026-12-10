# 2026-12-10 — Draw a Ramp voice clips (PR #3139)

**Changed:** the Kokoro renderer includes `draw-a-ramp.*`. Levels 1–6 gain 24 AAC clips: the intro, the six level instructions (level 6's *Tip the slide down!*), level 6's `tip-down` and `tip-hint`, and every stroke, roll, hint and pop line. The spoken title (`game.draw-a-ramp`) names her, so it stays on device speech. The renderer kept every earlier manifest entry and deleted no clip. [Game page](../games/draw-a-ramp.md) records the voice pass.

**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint` (the first attempt ran Node out of memory; it passed with an 8 GB heap), `vitest run src/games/draw-a-ramp src/content scripts/voice-clips/clips.test.mjs scripts/ready.test.mjs scripts/verification.test.mjs` (452 passed, one skipped), `afinfo` on the 24 new files (1.7 s and up), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
