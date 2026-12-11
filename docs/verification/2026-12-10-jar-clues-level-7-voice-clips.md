# 2026-12-10 — Jar Clues level 7 voice clips (PR #3166)

**Changed:** the Kokoro renderer includes `jarclues7.*`. Level 7, *Board to 100*, has 23 slot-free lines (the 22 range and digit-sum clues and the line for a page the game turns by itself), and 23 new AAC clips cover them (1.7 s to 2.5 s by `afinfo`); the clip count went from 8,054 to 8,077, so the renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/jar-clues.md) and the [definition](../definitions/jar-clues-board-to-100.md) say so.

**Ran:** `npm run typecheck`, `npm run format:check`, `eslint` on `scripts/voice-clips/clips.mjs`, `vitest run src/games/jar-clues src/content scripts/voice-clips src/audio scripts/ready.test.mjs` (629 passed, one skipped), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite, full lint and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
