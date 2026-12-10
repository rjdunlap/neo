# 2026-12-09 — Sorting Machine level 5 voice clips (PR #3094)

**Changed:** `sorting-machine` level 5's twenty lines are renamed from `smnot.*` to `sm.not.*` in `voice.ts` and `game.ts` (the `sm` prefix is one the clip renderer takes), keeping their text. They were rendered with `scripts/voice-clips` (Kokoro, locally: 19 new clips, since one line's text already had a clip; none removed) and committed with `src/content/voice-clips.json`. The game page and the [definition](../definitions/sorting-machine-5.md) no longer say the lines wait for a voice pass.

**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint` (the first run ran out of memory; it passed with `NODE_OPTIONS=--max-old-space-size=8192`), vitest on `src/games/sorting-machine`, `src/content` and `scripts/voice-clips` (515 passed, 1 skipped), `node scripts/check-links.mjs` and `git diff --check`. The two keys `game.ts` builds at run time (`sm.not.<kind>.<property>`, `sm.not.part-<value>`) were checked by hand against `voice.ts`.

**Not run:** full `npm test` (PR CI), `npm run build`, browser suites (an id rename and new clips; no screen or rule change) and offline checks. The clips were not listened to on a device; their lengths (3.2–12 s) match the lines.
