# 2026-12-08 — Jar Clues level 6 voice clips (PR #2981)

**Changed:** `jar-clues` level 6's four lines are renamed from `jarhalf.*` to `jarclues.clue.jar` (the picture clue, shared by both forms), `jarclues.reading.more`, `jarclues.reading.less` and `jarclues.fault.on-mark` in `logic.ts`, `voice.ts`, `half.test.ts` and `voice.test.ts` (which now lists all four), and the [definition](../definitions/jar-clues-picture-clue.md) and [game page](../games/jar-clues.md) say so. All four lines are slot-free, so all four are rendered with `scripts/voice-clips` (Kokoro, locally: exactly 4 new clips, none removed) and committed with `src/content/voice-clips.json`.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/jar-clues`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, and vitest on `src/games/jar-clues`, `src/content` and `scripts/voice-clips` (538 tests passed, 1 skipped).

**Not run:** the repository-wide `npm run lint` (PR CI runs it), `npm run build`, the full `npm test`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device.
