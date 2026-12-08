# 2026-12-08 — Pollinator Post level 4 voice clips (PR #2972)

**Changed:** `pollinator-post` level 4's six lines are renamed from `pollennone.*` to `pollen.none.*` in `voice.ts`, `game.ts`, the level 4 voice test and the [definition](../definitions/pollinator-post.md#how-to-voice-ghost-finger). The three slot-free lines (`pollen.none.miss-flyon`, `pollen.none.key`, `pollen.none.done`) are rendered with `scripts/voice-clips` (Kokoro, locally: exactly 3 new clips, none removed) and committed with `src/content/voice-clips.json`; the three `{kind}` lines stay on device speech.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/pollinator-post`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, and vitest on `src/games/pollinator-post`, `src/content` and `scripts/voice-clips` (456 + 4 tests passed).

**Not run:** the repository-wide `npm run lint` ran out of memory on this Mac (PR CI runs it), `npm run build`, the full `npm test`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device.
