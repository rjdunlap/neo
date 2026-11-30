# 2026-11-30 — Food Web Workshop level 4: source check for the one-bird pairing (PR #2554)

**Changed:** The [level 4 packet](../definitions/food-web-workshop-4.md) (PR #2553) now records a source check for its one new claim: cases A and B put the caterpillar and the snail on the same bird. Also fixed stale status lines in the ecosystems recommendations row (it still said the levels 1–3 build waited on the records review) and the study backlog, and added the packet to the docs map. This PR began as a duplicate definition of the same level, written in parallel; it was cut back to these follow-ups once PR #2553 merged.

**Ran:** Source check (song thrush eats snails and caterpillars: Woodland Trust and Discover Wildlife, read as search summaries). Markdown link checker, `git diff --check`, and the docs-map, ready and verification script tests.

**Not run locally:** Typecheck, units, build or browser suites (docs-only tier).
