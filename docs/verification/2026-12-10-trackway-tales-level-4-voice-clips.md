# 2026-12-10 — Trackway Tales level 4 voice clips (PR #3116)

**Changed:** Trackway Tales' six level 4 lines are renamed from the unrendered `trackturn.*` prefix into `trackway-tales.*` (`instruct-turn`, `back-row`, `fits-turn`, `both-fit-turn`, `cant-tell-wrong-turn`, `fits-cant-tell-turn`) in the game's `voice.ts`, and `game.ts` uses the new ids; wording unchanged. The six lines were rendered with `scripts/voice-clips/render.mjs` (Kokoro, pinned settings: exactly 6 new clips of 3.6 to 6.4 s, none removed) and committed with `src/content/voice-clips.json` (7840 entries). The [level 4 definition](../definitions/trackway-tales-4.md#voice-and-how-to) says so.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/trackway-tales`, `node scripts/content-barrels.mjs` (current), vitest on `src/games/trackway-tales`, `src/content` and `scripts/voice-clips` (48 files, 477 passed, 1 skipped; clip tests 5 passed), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the full `npm test` and `npm run build` (PR CI runs both), browser suites (an id rename and new clips; no screen or rule change; level 4's phone suite passed on 2026-12-10 with the same wording). The clips were not listened to on a device.
