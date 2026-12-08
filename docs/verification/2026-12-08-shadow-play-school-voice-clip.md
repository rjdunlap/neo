# 2026-12-08 — Shadow Play school voice clip (PR #2987)

**Changed:** `shadow-play` levels 6–7's opening line is renamed from `shadowschool.start` to `shadow.start.school` in `voice.ts`, `game.ts` and `voice.test.ts`, and the [definition](../definitions/shadow-play-school.md) and [game page](../games/shadow-play.md) say so. The line is slot-free, so it is rendered with `scripts/voice-clips` (Kokoro, locally: exactly 1 new clip, none removed) and committed with `src/content/voice-clips.json`.

**Ran:** `npm run typecheck`, `npx prettier --check` and eslint on `src/games/shadow-play`, `node scripts/content-barrels.mjs` (current), `npm run game-docs`, and vitest on `src/games/shadow-play`, `src/content` and `scripts/voice-clips` (462 tests passed, 1 skipped).

**Not run:** the repository-wide `npm run lint` (PR CI runs it), `npm run build`, the full `npm test`, browser suites (an id rename and one new clip; no screen or rule change) and offline checks. The clip was not listened to on a device.
