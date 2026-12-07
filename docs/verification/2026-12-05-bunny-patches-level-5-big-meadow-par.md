# 2026-12-05 — Bunny Patches level 5, Big meadow par (PR #2825)

**Changed:** Big meadow par adds twelve fixed 8×8 Bunny Patches boards, a reference hint count and a per-profile finished-meadow shelf. The round, best count and sticker save together.
**Ran:** Source commit `123a92c88`. Typecheck and production build, formatting, lint, and 220 focused tests covering the boards, layout, save repair, profile isolation, how-to and clip manifest. The build contains four new Kokoro clips. The result speaks the count through device speech because the line has slots.
**Ran:** `GAME_URL=http://127.0.0.1:5197 BROWSER_SUITE=bunnypatches BUNNY_ONLY=par` on Chromium touch at 390×625 and 390×844, rotated to 625×390. The first hint showed the two reserved rows, one full board was wrong, and replay improved the same board from two hints to zero. Each finish earned one sticker. Portrait board and shelf screenshots were reviewed. `fingerdemo` at grown-up level 5 finished in 29.1 s.
**Ran:** `GAME_URL=http://127.0.0.1:4197 OFFLINE_SUITE=meadows` exercised production backup, reset, file restore and reload from the grown-ups’ page. Markdown links and diff checks passed.
**Not run:** Wider browser suites. The earlier local full-unit run hit the known macOS sticker-art mismatches in Lemonade Stand and Market Stall. Exact-head CI is the full-suite gate.
