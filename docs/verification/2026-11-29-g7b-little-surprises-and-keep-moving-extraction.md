# 2026-11-29 — G7b Little Surprises and Keep Moving extraction (PR #2500)

**Changed.** `GameScene.ts` delegates its Little Surprises result controls, stop-card row, skips and Keep Moving handoff to `game-mix.ts`. GameScene still owns navigation latching, result speech and input state. Its browser hooks still expose the mix controls and Pause.
**Ran.** Typecheck, scoped lint and format, production build, 54 focused scene and documentation tests, links and diff. Chromium on the G7b code at `229d86c85` passed `BROWSER_SUITE=discovery` with `DISCOVERY_ONLY=mix`, `my-mix` and `keep-moving` at `http://127.0.0.1:5183`, including stop-card skips, custom lineup isolation, the introduced stop handoff and Pause. After integrating the Duck Pond art extraction, typecheck, build, 798 targeted scene, Duck Pond and documentation checks, links and diff passed.
**Local full suite.** 24,145 passed and five skipped. The same two sticker snapshots documented in [G7](2026-11-29-g7-split-gamescene-result-offers.md) failed on the local host in Lemonade Stand and Market Stall.
**Not run.** Other browser filters and standalone offline checks.
