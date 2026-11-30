# 2026-11-30 — All games' Back goes back where it came from

**Changed:** `go.explore` takes a fourth `from` (`ArcadeFrom` in `src/content/arcade.ts`: a ring stop or `'daily'`), and the `explore` origin carries it, so a game played from All games comes back to an Arcade that still knows it. The Arcade's Back goes Home, to the place (Cozy Village's shop) or to Today's six it was opened from, else to Explore's entries as before. Home's cabinet, the village shop and Today's six's All games button pass theirs.
**Ran:** `npm run typecheck`; vitest for `src/app`, `src/content`, `src/creatures`, `src/ui` (a new route test walks the Arcade's Back for each `from`; `goToOrigin` passes it on); `BROWSER_SUITE=world` (Cozy Village → the shop → Back → Cozy Village).
**Not run:** the full `npm test` (CI runs it); `npm run build`.
