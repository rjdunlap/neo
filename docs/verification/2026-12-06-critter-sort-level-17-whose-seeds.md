# 2026-12-06 — Critter Sort level 17, Whose seeds? (PR #2845)

**Changed:** `critter-sort` level 17 for school: sort four little plants by the big plant's leaves and petals, then tap the look-alike whose seed packet shows the big plant (two rounds); rule tests, a packet-check layout test, how-to card and a browser case.
**Ran:** `npm run typecheck`; `npx vitest run src/games/critter-sort src/content` (all pass, 69 critter-sort tests); `BROWSER_SUITE=woods WOODS_ONLY=sort FROM_LEVEL=17 TO_LEVEL=17 npm run test:browser` passed (two wrong drops glow, packet check, two neighbour taps give the hint, rotation keeps the packet check, two rounds, saved 4 misses and 2 hints, sticker); game-reviewer review (clearPackets on destroy fixed); phone screenshots at 390x844 in `docs/screenshots/critter-sort-17/`.
**Not run:** full `npm test`, `npm run build` (no shared files or assets changed). `BROWSER_SUITE=fingerdemo FINGER_ONLY=critter-sort FINGER_LEVELS=17` passed (25.3 s).
