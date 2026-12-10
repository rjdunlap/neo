# 2026-12-10 — Crossword couch voice clips (PR #3110)

**Changed:** Crossword's three couch lines are renamed from `cwc.*`: the how-to goal `cwc.how` becomes `couch.how.crossword` in `src/content/voice-script.ts`, and the controller wording `cwc.five` and `cwc.six` become `cw.five.couch` and `cw.six.couch` in the game's `voice.ts`; `COUCH_INFO.crossword` in `src/couch/catalog.ts` points at the new ids. The three lines were rendered with `scripts/voice-clips/render.mjs` (Kokoro, pinned settings: exactly 3 new clips of 3.4, 6.6 and 9.1 s, none removed) and committed with `src/content/voice-clips.json` (7834 entries). The [couch definition](../definitions/crossword-couch.md) and the game page say so.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on the changed files, `node scripts/content-barrels.mjs` (current), vitest on `src/games/crossword`, `src/couch`, `src/content` and `scripts/voice-clips` (648 passed, 1 skipped), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the full `npm test` and `npm run build` (PR CI runs both), browser suites (an id rename and new clips; no screen or rule change; `couchgames` with `COUCH_ONLY=crossword` passed on 2026-12-10 on the same wording). The clips were not listened to on a device.
