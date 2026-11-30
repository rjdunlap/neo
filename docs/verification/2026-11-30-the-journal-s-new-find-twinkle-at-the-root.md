# 2026-11-30 — The journal's new-find twinkle at the root (PR #2543)

**Changed:** Creature play's books (`PlayScene`) and the library's Journal card (`LibraryScene`) now show a tracked `Sparkle(24)` while `store.journalHasNew` is true (`journal.seen` behind `journal.found.length`), matching the island treehouse's retired journal button. Added unit tests in `src/app/scenes/journal-twinkle.test.ts` and assertions in `scripts/browser/suites/journal-play.mjs` checking that both twinkle while unseen finds exist and stop twinkling once the journal is opened (including across reload).
**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint`, `npx vitest run src/app/scenes/journal-twinkle.test.ts src/app/nav-meaning.test.ts src/content/journal.test.ts` (3 files, 26 tests passed), `BROWSER_SUITE=journal npm run test:browser` (`VITE_SPEECH=off`, port 5481, 1 check passed).
**Not run:** `npm run build` and the full `npm test` suite (existing-feature bug-fix tier; PR CI runs both).
