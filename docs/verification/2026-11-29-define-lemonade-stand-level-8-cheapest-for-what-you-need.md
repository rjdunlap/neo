# 2026-11-29 — Define Lemonade Stand level 8, Cheapest for what you need (PR #2458)

**Changed:** Defined the grown-up rung where boats sell whole lots: the batch is chosen first, then the boat cheapest for that many lemons; spare lemons go to the picnic and do not carry. Replaced the Next ten definition line with its build and pointed dive slice 7 and READY's grown-up rungs line at the definition.
**Ran:** Enumerated every lot pair up to 12 lemons and 8 shells against the pool rules (no tie at 2, 4 or 6 lemons, the cheaper cost at most a shell a lemon, the better-rate boat winning one batch and losing another), and simulated 20,000 four-day weeks with the game's demand rules: every day keeps a batch that does not lose shells, and 59 % of first draws pass both week guards. Ran the Markdown link check and `git diff --check`.
**Not run:** Local typecheck, unit tests, build and browser play for this docs-only change.
