# 2026-12-01 — Relay Woods level 10 Keep everyone joined

**Changed:** Relay Woods level 10 (`join.ts` scene, `Joiner` and `joinLayout` in `logic.ts`, `rainCloud`/`rainDrops` in `art.ts`, six voice lines, how-to lines from 10); school band is now 4–10. New `RELAY_PART=join` in `scripts/browser/suites/relay-woods-play.mjs`.
**Ran:** typecheck; relay-woods unit tests (logic, and upright including `joinLayout` on all upright and sideways views, three boards, both mirrors); `BROWSER_SUITE=relaywoods RELAY_PART=join` PASS (an already-joined pair counts nothing, a wrong path one miss, the help hint, the glow path finishes); `BROWSER_SUITE=fingerdemo FINGER_ONLY=relay-woods FINGER_LEVELS=10` PASS (finished in 4.0 s, clean); phone screenshots 390x844 @2x in the project files folder `relay-woods-10/` (start, cut-off, safe); game-reviewer review, findings fixed (spark added, cloud moved clear of the stumps).
**Not run:** full `npm test` (CI runs it), build (CI runs it), a real device.
