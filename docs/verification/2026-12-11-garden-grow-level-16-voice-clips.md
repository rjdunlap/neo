# 2026-12-11 — Garden Grow level 16 voice clips (PR #3178)

**Changed:** the Kokoro renderer includes `growagain.*`, which only Garden Grow's level 16 (*Plant it again*) uses. Its five slot-free lines (the sun, water and red-pot questions, the grow prompt and the tie line) got five new AAC clips, 3.1 s to 5.8 s by `afinfo`. The clip count went from 8,194 to 8,199 and the manifest gained five entries, so the renderer kept every earlier clip. The lines that name a row, a count or a pot color stay on device speech. The [game page](../games/garden-grow.md) says so.

**Ran:** `npm run typecheck`, `npm run format:check`, `eslint` on `scripts/voice-clips/clips.mjs` and the game's `voice.ts`, `vitest run src/games/garden-grow src/content scripts/voice-clips src/audio` (489 passed, one skipped), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
