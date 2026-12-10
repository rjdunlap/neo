# 2026-12-09 — Pollinator Post level 5 voice clips (PR #3084)

**Changed:** `pollinator-post` level 5's five lines are renamed from `pollenguess.*` to `pollen.guess.*` (`ask`, `set`, `hint`, `same`, `other`) in `voice.ts`, `game.ts`, the level 5 voice test and the [definition](../definitions/pollinator-post-5.md). All five are slot-free and were rendered with `scripts/voice-clips` (Kokoro, locally: exactly 5 new clips, none removed) and committed with `src/content/voice-clips.json`. The game page and the main definition's status line no longer say level 5 is unbuilt or on device speech. A Next ten line asks for the last named later rung's packet (level 6, three kinds at once).

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/pollinator-post`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, vitest on `src/games/pollinator-post`, `src/content` and `scripts/voice-clips`, `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the repository-wide `npm run lint` and full `npm test` (PR CI runs both), `npm run build`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device.
