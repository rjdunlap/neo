# 2026-12-07 — Island Bridges level 8: Molecule seas (PR #2911)

**Changed:** Implemented `island-bridges` level 8 (*Molecule seas*, `grownup` only; `school` stays `[5, 1]`, levels `1–7` and couch courses unchanged): `MOLECULE_SEAS` (Glycine `9 × 9`, Maleic acid `9 × 9`, Tartaric acid `11 × 11`) and `LEVEL_ORDER = [5, 1, 2, 6, 7, 3, 4, 8]` in `src/games/island-bridges/logic.ts`; stacked atom-symbol + bond-number island labels, subtle palette element tints (`ATOM_STYLE`) and solved molecule pill banner in `src/games/island-bridges/game.ts`; `bridgesmol.*` voice lines in `src/games/island-bridges/voice.ts` (outside `PREFIXES`); level-8 steps and flat 2D model-limits note in `src/games/island-bridges/howto.ts`; level-8 rule and upright checks in `src/games/island-bridges/logic.test.ts`; filtered level-8 upright phone browser check in `scripts/browser/suites/bridges-touch-play.mjs` and `scripts/browser/fixture.mjs`; docs updated (`docs/games/island-bridges.md`, `README.md`, `docs/GAMES.md`, `docs/ROADMAP.md`, `docs/STUDY-BACKLOG.md`, `docs/definitions/island-bridges-molecule-seas.md`, `docs/deep-dives/subjects/chemistry.md`, `docs/deep-dives/subjects/RECOMMENDATIONS.md`, `docs/VERIFICATION.md`, removed landed `docs/ready/next/2519-island-bridges-level-8-molecule-seas.md`).

**Ran:**
- `npm run typecheck`, `npm run format:check`, `NODE_OPTIONS=--max-old-space-size=8192 npm run lint` (all passed).
- Targeted vitest (`src/games/island-bridges`, `src/content/barrels.test.ts`, `src/content/howto.test.ts`, `src/games/grownup-thumbs.test.ts`, `src/games/registry.test.ts`, `scripts/voice-clips/clips.test.mjs`): 7 files, 129 tests passed.
- `npm run game-docs`: 2 files, 4 passed | 1 skipped.
- Filtered browser play (`BROWSER_SUITE=bridgestouch BRIDGES_ONLY=8` at `390 × 844` with `hasTouch: true` and `VITE_SPEECH=off`): passed (Tartaric acid, stacked labels, Take off toggle, 5 hints to `joined`, solved banner + `bridgesmol.tartaric`, 1 sticker, 0 misses); inspected `bridges-touch-8-atoms-upright.png` and `bridges-touch-8-banner-upright.png`.
- Filtered ghost-finger demo (`BROWSER_SUITE=fingerdemo FINGER_ONLY=island-bridges FINGER_LEVELS=8 FINGER_BAND=grownup`): passed in 11.3s.
- Re-opened PubChem compound property records (`pubchem.ncbi.nlm.nih.gov` REST PUG JSON): CID `750` (Glycine, `C2H5NO2`, `C(C(=O)O)N`), CID `444266` (Maleic Acid, `C4H4O4`, `C(=CC(=O)O)C(=O)O`), CID `875` (`2,3-Dihydroxybutanedioic Acid`, `C4H6O6`) / CID `444305` (L-Tartaric acid, `C4H6O6`, `C(C(C(=O)O)O)(C(=O)O)O`).
- `node scripts/check-links.mjs` and `git diff --check`.

**Not run:** Full 340-file `npm test` locally (runs on GitHub PR CI), `npm run build` (runs on PR CI), `couch` / `world` / `offline` suites, levels 1–7 browser play (untouched).
