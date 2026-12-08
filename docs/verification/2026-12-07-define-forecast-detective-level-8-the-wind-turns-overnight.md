# 2026-12-07 — Define Forecast Detective level 8, The wind turns overnight (PR #2925)

**Changed:** Docs only. [A grown-up level 8 definition](../definitions/forecast-detective-8.md): two wind vanes (tonight, tomorrow night) replace level 6's "same wind" rule, five of seven flaps settle two days. Replaced READY 2659 (the Define line) with its build line, and pointed level 6's later note, the game page and the docs map at the new definition.
**Probed:** a scratch enumeration (not committed) of 648 worlds and 10 day pairs; the deciding sets (144 four-flap worlds, route decides all, deciding-five counts); a hint walk from all 64,152 states with up to four flaps open (at most five hints, restarts close only off-route postcards); the Check reasons over 120 sampled worlds (each reason occurs, the verdict is total, joint exclusions are only rain with snow); and the authored case's table.
**Ran:** `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** app typecheck, unit tests, build, browser or offline checks for this docs-only slice.
