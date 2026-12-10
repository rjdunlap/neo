# 2026-12-10 — Moon Window levels 5–10 voice clips (PR #3144)

**Changed:** the Kokoro renderer includes `moonwindow5.*` to `moonwindow10.*`. Levels 5–10 (Linked views, Notes and the model, Eclipses) gain 41 AAC clips: the instructions, envelopes, right and done lines and the slot-free miss lines. Lines that say an amount, a tag or a note stay on device speech. The renderer kept every earlier manifest entry and deleted no clip. The [game page](../games/moon-window.md) says so, and the three level definitions no longer say these prefixes stay out of the clip list.

**Ran:** `npm run typecheck`, `npm run format:check`, `vitest run src/games/moon-window src/content scripts/voice-clips/clips.test.mjs scripts/ready.test.mjs` (469 passed, one skipped), `eslint` on `scripts/voice-clips/clips.mjs` (the full `npm run lint` ran out of memory on this Mac; PR CI runs it), `afinfo` on the 41 new files (1.58 s and up), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
