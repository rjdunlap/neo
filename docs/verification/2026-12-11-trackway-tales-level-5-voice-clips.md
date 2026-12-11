# 2026-12-11 — Trackway Tales level 5 voice clips (PR #3184)

**Changed:** Trackway Tales' nine level 5 lines are renamed from the unrendered `tracktwo.*` prefix into `trackway-tales.*` (`instruct-two`, `big-feet`, `little-feet`, `look-big`, `look-little`, `fits-two`, `both-fit-two`, `cant-tell-wrong-two`, `fits-cant-tell-two`) in the game's `voice.ts`, and `game.ts` uses the new ids; wording unchanged. `scripts/voice-clips/clips.mjs` already lists `trackway-tales`, so it needed no edit. The nine lines were rendered with `scripts/voice-clips/render.mjs` (Kokoro, pinned settings: exactly 9 new clips of 1.8 to 8.1 s, none removed) and committed with `src/content/voice-clips.json` (8208 entries). The [level 5 definition](../definitions/trackway-tales-5.md#voice-and-how-to) and the [game page](../games/trackway-tales.md) say so.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/trackway-tales`, `node scripts/content-barrels.mjs` (current), vitest on `src/games/trackway-tales`, `src/content` and `scripts/voice-clips` (49 files, 497 passed, 1 skipped), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the full `npm test` and `npm run build` (PR CI runs both), browser suites (an id rename and new clips; no screen or rule change; level 5's play was checked in PR #3176 with the same wording). The clips were not listened to on a device.
