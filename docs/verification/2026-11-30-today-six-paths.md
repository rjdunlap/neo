# 2026-11-30 — Next door: the paths point to today's six

**Changed:** The path toward the place of the next unplayed of today's six hangs a card with that game's picture under its board (`PathSign.markToday`; `nextSixPlace` in `src/app/daily-six.ts`; `wayTo` in `src/content/paths.ts`, the shorter way round the ring). Home and every place at the root mark theirs when they open. A unit test checks `wayTo` always takes at most half the ring; the world browser suite checks that Rainbow Meadow marks exactly the path `wayTo` gives, or none.
**Ran:** `npm run typecheck`; vitest for `src/content`, `src/creatures`, `src/ui`, `src/app`; `BROWSER_SUITE=world`; phone (390 × 844, touch) and laptop (1280 × 800) screenshots of Home and Rainbow Meadow, looked at.
**Not run:** the full `npm test` (CI runs it); `npm run build`.
