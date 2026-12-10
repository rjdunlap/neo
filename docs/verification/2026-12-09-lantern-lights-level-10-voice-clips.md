# 2026-12-09 — Lantern Lights level 10 voice clips (PR #3091)

**Changed:** `lantern-lights` level 10's two lines are renamed from `halflit.three` and `halflit.hint-twice` to `lantern.three` and `lantern.hint-twice` (the ids the [definition](../definitions/lantern-lights-half-lit.md) asked for) in `voice.ts` and `game.ts`. Both were rendered with `scripts/voice-clips` (Kokoro, locally: exactly 2 new clips, none removed) and committed with `src/content/voice-clips.json`. The game page, definition and deep dive no longer say the lines wait for a voice pass.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/lantern-lights`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, vitest on `src/games/lantern-lights`, `src/content` and `scripts/voice-clips` (48 files, 449 passed), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the repository-wide `npm run lint` (ran out of memory on this Mac; PR CI runs it) and full `npm test` (PR CI), `npm run build`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device.
