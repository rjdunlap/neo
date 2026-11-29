# 2026-11-29 — Lemonade Stand level 8, Cheapest for what you need (PR #2469)

**Changed:** Lemonade Stand adds grown-up level 8. Choose a batch, then compare whole-lot totals for four mornings. Spare lemons join the picnic, and compact phone controls clear the caption. Corrected the captain’s purse top-up to use the morning balance and apply the day’s profit once.
**Ran:** Typecheck, focused rules and layout tests, grown-up target and caption checks, generated game docs, Markdown links and whitespace. At `GAME_URL=http://127.0.0.1:5196`, `BROWSER_SUITE=woods WOODS_ONLY=lemon WOODS_TOUCH=1 FROM_LEVEL=8 TO_LEVEL=8` passed on 390 × 625 Chromium touch with Change, portrait and sideways rotation, caption clearance, spare lemons, two misses, two hints and one sticker. Reviewed the portrait screenshot. `BROWSER_SUITE=fingerdemo FINGER_ONLY=lemonade-stand FINGER_LEVELS=8 FINGER_BAND=grownup` passed in 47.8 s.
**Local caveat:** The existing macOS sticker-art snapshot mismatch reproduced, as recorded in the [G3c checks](2026-11-29-g3c-sweep-47-more-games-gameplay-in-lazy-chunks.md).
**Not run locally:** Production build, standalone offline or wider browser suites.
