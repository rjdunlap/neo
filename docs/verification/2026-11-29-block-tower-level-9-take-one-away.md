# 2026-11-29 — Block Tower level 9 Take one away (PR #2509)

- School level 9 removes one block from each of two rope-held towers and checks balance and star reach. Replay and undo support revision, and the hint glows when Try again restores the tower.
- On gameplay commit `9e2bf0f72`, typecheck, scoped ESLint and formatting, and 394 focused tests passed (one skipped). Tests cover both directions, all removals, 200 seeds, replay and hints, 100-unit targets, and portrait caption clearance.
- `BROWSER_SUITE=shortlist SHORTLIST_ONLY=tower FROM_LEVEL=9 TO_LEVEL=9` at `http://127.0.0.1:5199/` used native Chromium touch at 390 × 625 and 625 × 390. It checked early release, swaps and undo to the original tower, an alternative S3 solution, S4 shortfall and tumble, free replay, rotation, and one sticker with 0 misses and 1 hint. Portrait capture `block-tower-9-hint-portrait.png`.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=block-tower FINGER_LEVELS=9 FINGER_BAND=school` passed in 12.3 s. Generated game docs, Markdown links and whitespace passed.
- No separate local production build, broader browser suite or offline play.
