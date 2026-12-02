# 2026-12-02 — Define Frog Hop level 21, Two frogs (PR #2635)

**Changed:** [definition](../definitions/frog-hop-two-frogs.md) of Frog Hop level 21, the number-structure study's NS3: two frogs hop from 0 by different sizes along a winding path of pads to 24, and she taps the first pad both will land on, then watches the trails meet. Pairs 2 and 3, 2 and 5, 3 and 4, 4 and 6 (a watch-first round, then four predictions); the product on 4 and 6 is a named "they met sooner" miss. School top (new `order` ending in 21) and grown-up (`[13, 14, 15, 20, 21]`). Build queued in Next ten.
**Checked:** the next free ID against `PLANS` and `LEVELS` on `origin/main` (1–20 built); level 19's two frogs and `furtherNames` slots in `game.ts` and `voice.ts`; the upright and sideways pad sizes in `hopLayout`; the pair set and every first and second meeting worked by hand; Swing Pals 10's `firstMeet` as the nearest overlap; CCSS 6.NS.B.4 as the study opened it.
**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
