# 2026-12-10 — Crossword couch keyboard top button (PR #3115)

**Changed:** F2 is the top button on the couch Crossword keyboard. It switches clue direction or closes the wheel without writing. The keyboard diagram and the in-round reminder both show F2.

**Ran:** Typecheck and 187 focused tests. On the 1024 × 768 couch how-to, checked the F2 diagram and row against the screenshot. In the level 6 round, checked the reminder, opened the wheel with Enter, closed it with F2 without changing the board, and entered P through the wheel. The filtered suite also plays the round and checks the couch save and Tile Pairs Peek. The local full run found a keyboard label assertion that now accepts F2 and two known macOS sticker snapshot mismatches.

**Not run:** Full couch trip, course and offline browser suites. This change is limited to couch controls and their prompts.
