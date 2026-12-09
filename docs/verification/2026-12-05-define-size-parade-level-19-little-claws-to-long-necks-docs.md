# 2026-12-05 — Define Size Parade level 19, Little claws to long necks (docs only)

**Changed:** Docs only: `docs/definitions/size-parade-second-dino-pack.md` (a second dinosaur pack on level 18's scene: Velociraptor 1.8 m, Triceratops 9 m, Edmontosaurus 13 m, Brachiosaurus 22 m, with a one-fifth margin between neighbours), its READY build line (2329) in place of the define line (2279), and pointers in the dinosaur lengths definition, the Size Parade page and deep dive, and deep time D7. No source changed.
**Source check:** each length has two sources opened 2026-12-05 (NHM Dino Directory plus AMNH, Britannica, The Canadian Encyclopedia or Britannica Kids), listed in the definition's table; the margin arithmetic is in the definition. Edmontosaurus's second source gives only a floor ("in excess of 13 m").
**Ran:** `node scripts/check-links.mjs`, `git diff --check` and `npx vitest run scripts/ready.test.mjs` (results in the closeout report).
**Not run:** The full `npm test`, `npm run build` and any game code or browser check (nothing is built).
