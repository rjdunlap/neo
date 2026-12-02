# 2026-12-01 — Workshop Cases levels 1–3 (PR #2628)

**Changed:** new game `workshop-cases` in Lantern Lake: school levels 1–2 and grown-up levels 1–3 from [the definition](../definitions/workshop-cases.md) (inventions slice I4). Rules, the six authored cases, the naive-copy check, passing designs, hints and miss accounting are in `logic.ts`; the layout in `layout.ts`; the scene in `game.ts`, reusing Gadget Bench's cart, socket, track and part drawings. Lines are under `workshopcases.` (device speech, no clip). New `workshopcases` browser suite, run on a touch phone. The grown-up thumb-size test now measures the game (smallest target 100 units, 50.8 CSS pixels).

**Ran:**
- `npm run typecheck`, `npm run lint`, `npm run format:check`.
- Vitest on the game's folder (rule and upright tests, 32), `src/content`, `scripts/voice-clips`, `scripts/browser`, every top-level `src/games` test (registry, lazy, grown-up thumbs) and the other registry-looping tests in `src/app`, `src/progress` and `src/creatures`: all passed. The rule tests check the definition's results tables literally, that every naive copy fails, the passing designs (and two-part minimum at level 3) against an exhaustive enumeration, and that hints reach a passing cart in at most three steps from every cart.
- `BROWSER_SUITE=workshopcases` at 390 × 844 on a touch phone, passed (run twice, the second after the runner fade): school level 1 inspected a prototype, copied it, a free failing Try, a failing Give (one miss), the same Give again (free), Hint installing parts, then the passing Give; grown-up level 3 built a three-part cart and passed with no misses. Screenshots `workshop-cases-1-try` and `workshop-cases-3-built`, both checked by eye.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=workshop-cases`: level 1 (school) finished in 17.8 s and level 3 (grown-up) in 14.4 s.

**Not run:** the full `npm test` and `npm run build` (left to PR CI), `world` and offline (no navigation or persistence change), the sideways layout in a browser (checked only by the upright unit test), and level 2 in the browser (covered by the rule tests and the ghost finger's shared code path).
