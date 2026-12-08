# 2026-12-08 — Define Water Commissioner level 3, One fountain too high (PR #2938)

**Changed:** Defined Water Commissioner level 3, *One fountain too high* ([definition](../definitions/water-commissioner.md)): a fountain at height 9 above the spring at 8 can never run, so she hangs a dry sign on it and lays the fewest channels. A scratch Python script mirroring `logic.ts` enumerated all 17 slots (2^17 = 131,072 channel subsets): 1,008 working plans, one least plan of 6 channels and exactly 3 stuck plans; a brute-force dry day agrees on all 6,448 plans that wet every reachable outlet; the layout checks pass. Also updated the definition's More cases decision, and replaced the define line in Next ten with the build line (`2759`).
**Ran:** The Python enumeration, layout checks and brute-force dry day (scratch, not kept); links (`node scripts/check-links.mjs`); `git diff --check`.
**Not run:** Typecheck, unit tests and browser play (no code changed).
