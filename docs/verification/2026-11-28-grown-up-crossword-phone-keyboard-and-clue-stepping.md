# 2026-11-28 — Grown-up Crossword phone keyboard and clue stepping (PR #2431)

- Upright phones get three centered QWERTY rows above the repeat button. The clue arrows step through Across then Down and preserve typed letters.
- Typecheck and focused Crossword rules, upright layouts and grown-up target audit. Tests cover clue order and wrap, first blank selection, and the 8 × 8 and 5 × 5 layouts on short and captioned views.
- `BROWSER_SUITE=crossword FROM_LEVEL=6 GAME_URL=http://localhost:5327` passed native Chromium touches at 375 × 667 and sideways: clue stepping, QWERTY typing, Backspace, rotation, Help and one sticker. Reviewed `crossword-6-qwerty.png`.
- Scoped formatting and lint, Markdown links and diff checks. Local production build, broader browser suites, offline and a standalone ghost-finger run were outside this slice.
