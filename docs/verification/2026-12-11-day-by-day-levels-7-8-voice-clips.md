# 2026-12-11 — Day by Day levels 7–8 voice clips (PR #3177)

**Changed:** the Kokoro renderer includes `month.*` and `daylight.*`, which only Day by Day uses. Their nine slot-free lines (`month.done` and eight `daylight.` lines: the two questions, the same and different summaries, the counter line, two evidence lines and the finish) got nine new AAC clips, 3.8 s to 17.5 s by `afinfo`. The clip count went from 8,185 to 8,194 and the manifest gained nine entries, so the renderer kept every earlier clip. The lines that carry a month name or a record letter stay on device speech. The [game page](../games/day-by-day.md) says so.

**Ran:** `npm run typecheck`, `npm run format:check`, `eslint` on `scripts/voice-clips/clips.mjs`, `vitest run src/games/day-by-day src/content scripts/voice-clips src/audio` (540 passed, one skipped), Markdown links and `git diff --check`.

**Not run locally:** the full unit suite, full lint (the local run ran out of memory) and build (PR CI covers them), browser and offline suites, and a listening pass. The game's rules, controls and wording are unchanged.
