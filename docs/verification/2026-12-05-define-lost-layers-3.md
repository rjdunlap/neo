# 2026-12-05 — Define Lost Layers level 3, A third cliff (docs only)

**Changed:** Docs only: `docs/definitions/lost-layers-3.md` (a creature Gull Cliff never kept, and a pick among three other cliffs where only the one sharing a creature with Gull Cliff and keeping the new one can tie it in), its READY build line (2319) in place of the define line (2269), and pointers in the Lost Layers definition and game page. No source changed. A scratch node enumeration (not committed) checked 96 cases: two alignments before a lay, one after Driftwood Point, and 48/48 stories.
**Ran:** `node scripts/check-links.mjs`, `git diff --check` and `npx vitest run scripts/ready.test.mjs` (results in the closeout report).
**Not run:** The full `npm test`, `npm run build` and any game code or browser check (nothing is built).
