# 2026-12-09 — Silly Scene level 4, Fix it (PR #3009)

**Changed:** Silly Scene gains level 4, *Fix it* (school top): drag or tap-to-place the two wrong-place things to one of three home spots, beside a possible decoy and five fine things, on four backdrops including a new kitchen. Lines use the `sillyfix.*` prefix on device speech. See [the design notes](../games/silly-scene.md#design-notes).
**Ran:** Typecheck. `npx vitest run src/games/silly-scene` (13 pass) and `src/content/howto.test.ts` pass. `BROWSER_SUITE=sillyscene` PASS, extended for level 4: free drop, fine-thing miss, wrong-spot miss with hint, decoy miss, two fixes and the sticker. Phone screenshots (2x) in `docs/screenshots/silly-scene-4/`.
**Not run:** The full unit suite, the other browser suites and real devices.
