# 2026-12-11 — Shadow Play level 9 voice clips (PR #3174)

**Changed:** the Kokoro renderer includes `shadowpic.*`. Level 9, *Shadow pictures*, has 86 slot-free lines (the instruction, five picture names, 15 piece sizes, 60 mark hints and five finish lines) with 82 distinct texts, and 82 new AAC clips cover them (1.8 s to 11.4 s by `afinfo`); the clip count went from 8,103 to 8,185, so the renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/shadow-play.md) and the [level 9 definition](../definitions/shadow-play-pictures.md) say so. The [school level 10 definition](../definitions/shadow-play-school-pictures.md) and its READY line now say that its two new `shadowpic` lines need clips in the same PR, since the clip test fails for an unrendered line under a rendered prefix.

**Ran:** `npm run typecheck`, `npm run format:check`, `eslint` on `scripts/voice-clips/clips.mjs`, `vitest run src/games/shadow-play src/content scripts/voice-clips src/audio scripts/ready.test.mjs` (531 passed, one skipped), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite, full lint and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
