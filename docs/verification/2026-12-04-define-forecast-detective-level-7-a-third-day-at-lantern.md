# 2026-12-04 — Define Forecast Detective level 7, A third day at Lantern Lake (PR #2811)

**Changed:** Docs only. [A grown-up level 7 definition](../definitions/forecast-detective-7.md) for *A third day at Lantern Lake*: five of eight flaps settle three days under level 6's unchanged rule card. Replaced READY 2169 with build line 2209, and pointed level 6's later note, the docs map and the study backlog at the new definition.
**Probed:** a scratch enumeration (not committed) of 2,916 worlds and 22 day triples; the deciding sets (216 four-flap worlds, where the route decides all); a hint walk from 475,308 states (at most five hints, and restarts close only off-side postcards); and the Check reason counts.
**Ran:** `node scripts/check-links.mjs` and `git diff --check`.
**Not run locally:** app typecheck, unit tests, build, browser or offline checks for this docs-only slice.
