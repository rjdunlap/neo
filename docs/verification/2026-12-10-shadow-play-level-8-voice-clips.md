# 2026-12-10 — Shadow Play level 8 voice clips (PR #3135)

**Changed:** the Kokoro renderer includes `shadowhop.*`. Level 8 gains 14 AAC clips for its opening instruction, hop explanation and twelve rail-and-mark hints. Wrong Light still uses the existing `shadow.check.*` clips. The renderer preserved every previous manifest entry. [Definition](../definitions/shadow-play-switching-lamps.md) and [game page](../games/shadow-play.md) record the voice pass.

**Ran:** `npm run typecheck`, scoped Prettier and ESLint, `vitest run src/games/shadow-play src/content` (464 passed, one skipped), and `vitest run scripts/voice-clips/clips.test.mjs scripts/ready.test.mjs scripts/verification.test.mjs` (14 passed). Verified 14 new AAC files with `afinfo`, all 15 existing rail comparisons in the manifest and on disk, Markdown links and `git diff --check`.

**Not run locally:** full lint, unit tests or build (covered by PR CI), browser and offline suites, or a listening pass. The game rules, controls and spoken wording stayed the same.
