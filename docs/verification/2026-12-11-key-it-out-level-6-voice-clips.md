# 2026-12-11 — Key It Out level 6 voice clips (PR #3168)

**Changed:** the Kokoro renderer includes `keyentry.*`. Level 6, *Read the entry*, has 26 slot-free lines (12 "Both have …" leads, 12 "The one with …" lines, "The other one." and "Read the entry."), and 26 new AAC clips cover them (1.6 s to 2.2 s by `afinfo`); the clip count went from 8,077 to 8,103, so the renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/key-it-out.md) and the [definition](../definitions/key-it-out-prose-entry.md) say so; the definition's status line also had its prefix note corrected (it read "not `keyentry.*`" where it meant `key.entry.*`).

**Ran:** `npm run typecheck`, `npm run format:check`, `eslint` on `scripts/voice-clips/clips.mjs`, `vitest run src/games/key-it-out src/content scripts/voice-clips src/audio scripts/ready.test.mjs` (574 passed, one skipped), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite, full lint and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
