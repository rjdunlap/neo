# 2026-12-06 — Harbor Orders level 5, Three mornings

**Changed:** school-only level 5 (LEVELS school 5–5, grownup 1–4, `givenMornings`, generator row, fallback board, 100-unit layout, how-to steps, `describeLevel(5)`); no new voice lines.
**Ran:** `npm run typecheck`; `npx vitest run src` (710 files pass); harbor-orders unit tests (level-5 rules, layout, voice); `BROWSER_SUITE=harbororders` (plays a school level 5 round: short send, Help, rotation, finish, sticker) pass; fingerdemo `FINGER_ONLY=harbor-orders FINGER_LEVELS=5` pass (11.8 s); phone screenshots in `docs/screenshots/harbor-orders-5/` (390×844, 2x).
**Not run:** `npm run build` (CI runs it); other browser suites.
