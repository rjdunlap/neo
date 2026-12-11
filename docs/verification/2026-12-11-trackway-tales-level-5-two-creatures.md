# 2026-12-11 — Trackway Tales level 5, Two creatures (PR #3176)

**Changed:** `trackway-tales` level 5: makers and pair cards in `logic.ts`, two walkers on the mud, size-sorting look, column-half tap cycling, `tracktwo.*` voice lines, `L5-cross` and `L5-hidden`, a `TRACKWAY_ONLY` browser filter, and the school and grown-up ranges.
**Ran:** typecheck; vitest `src/games/trackway-tales` (87+ tests, including the new `logic5.test.ts`), the registry tests and `src/content`; `BROWSER_SUITE=trackwaytales TRACKWAY_ONLY=5` passes; the ghost-finger demo for `trackway-tales` level 5 plays school through in 16.0 s; 2x phone screenshots in [docs/screenshots/trackway-tales-5/](../screenshots/trackway-tales-5/).
**Not run:** the full `trackwaytales` browser suite for levels 1–4 (code paths unchanged); `npm run build` (CI runs it).
