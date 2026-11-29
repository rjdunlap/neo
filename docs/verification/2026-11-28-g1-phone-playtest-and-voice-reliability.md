## 2026-11-28 — G1: phone playtest and voice-clip reliability

- **Changed:** `src/audio/voice.ts` awaits a waking `AudioContext.resume()` (250 ms cap, turn-guarded) before falling back to device speech; `src/ui/playtest-sheet.ts` auto-saves notes on debounced `input` (300 ms) and flushes on `visibilitychange`/`pagehide` via `bindNoteAutoSave`; `DailyScene` and `GameScene` carry the launched daily `day`, `upright` and `onPhone` context in `Origin` (`dailyOriginContext` in `src/app/origin.ts`). Removed `docs/ready/next/092-g1-phone-playtest-and-voice-clip-reliability.md`.
- **Checks run:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npx vitest run src/audio/voice.test.ts src/audio/voice-word.test.ts src/ui/playtest-sheet.test.ts src/app/origin.test.ts src/content/daily.test.ts` (5 files, 67 tests), `npm run build`, `node scripts/check-links.mjs`, `git diff --check`.
- **Not run locally:** filtered browser suite (full unit/format/lint/build run in PR CI).
