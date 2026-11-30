# 2026-11-30 — Next door: the folded paper map

**Changed:** A location's Back at the root shows a folded paper map of the island with a pin in the place she is (`foldedMap`, `mapBackArt` in `src/art/folded-map.ts`), in place of Places' flowers. Home gets the same map, pinned at Home, as a corner button beside Players (`YARD_MAP`, `HOME_NAMES.map`), opening the island map; the upright yard's kite moved right to 360 to keep clear of it. A layout test keeps the map's name clear of Players' and of the kite.
**Ran:** `npm run typecheck`; vitest for `src/content`, `src/creatures`, `src/ui`, `src/app`; `BROWSER_SUITE=world`; phone (390 × 844, touch) and laptop (1280 × 800) screenshots of Home, Rainbow Meadow and the island map, looked at.
**Not run:** the full `npm test` (CI runs it); `npm run build`.
