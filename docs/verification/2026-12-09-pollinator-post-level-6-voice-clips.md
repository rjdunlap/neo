# 2026-12-09 — Pollinator Post level 6 voice clips (PR #3100)

**Changed:** `pollinator-post` level 6's six lines are renamed from `pollenthree.*` to `pollen.three.*` (`ask`, `bee`, `miss-kind`, `miss-flyon`, `flyon`, `done`) in `voice.ts`, `game.ts` and the level 6 voice test. The four slot-free lines were rendered with `scripts/voice-clips` (Kokoro, locally: exactly 4 new clips, none removed) and committed with `src/content/voice-clips.json`; `bee` and `miss-kind` keep their slots on device speech. The [level 6 definition](../definitions/pollinator-post-6.md), the main definition's status line (which still called level 6 unbuilt) and the game page now say so.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/pollinator-post`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, vitest on `src/games/pollinator-post`, `src/content` and `scripts/voice-clips` (48 files, 488 passed), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the repository-wide `npm run lint` and full `npm test` (PR CI runs both), `npm run build`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device.
