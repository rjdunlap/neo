# 2026-12-10 — Truth Bridge level 6 voice clips (PR #3165)

**Changed:** the Kokoro renderer includes `bridgeask.*`. Level 6, *Ask a question*, has 113 slot-free lines (start, blank, reply, same-both-ways, question-hint, wrong-answer and the 84 computed answer hints); many share wording with each other or with earlier clips, so 65 new AAC clips cover all of them (checked: every `bridgeask` text now has a clip file). The renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/truth-bridge.md) and the [definition](../definitions/truth-bridge-ask-a-question.md) say so.

**Ran:** `npm run typecheck`, `npm run format:check`, `vitest run src/games/truth-bridge src/content scripts/voice-clips/clips.test.mjs scripts/ready.test.mjs` (479 passed, one skipped), `vitest run src/audio scripts/voice-clips` (45 passed), `eslint` on `scripts/voice-clips/clips.mjs`, `afinfo` on the 65 new files (1.35 s to 6.25 s), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite, full lint and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
