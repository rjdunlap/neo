# 2026-12-10 — Key It Out level 5 voice clip (PR #3118)

**Changed:** Key It Out's level 5 pair-stamping line is renamed from `keypair.stamped` to `key.stamped-pair` in `src/games/key-it-out/voice.ts` (so the clip renderer, which takes only the game's `key.*` lines, picks it up), and `game.ts` speaks the new id. The line ("Two right. The warden stamps them.") was rendered with `scripts/voice-clips/render.mjs` (Kokoro, pinned settings: exactly 1 new clip of 2.6 s, none removed) and committed with `src/content/voice-clips.json` (7865 entries). The game page says so.

**Ran:** `npm run typecheck`, `npm run format:check`, eslint on `src/games/key-it-out` (the whole-`src` lint ran out of memory on this Mac, as a local-only limit; PR CI lints everything), `node scripts/content-barrels.mjs` (current), vitest on `src/games/key-it-out`, `src/content`, `src/audio` and `scripts/voice-clips` (550 passed, 1 skipped), `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** the full `npm test` and `npm run build` (PR CI runs both), browser suites (an id rename and one new clip; no screen or rule change; `keyitout5` passed earlier on 2026-12-10). The clip was not listened to on a device.
