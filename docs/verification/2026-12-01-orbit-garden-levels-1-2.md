# 2026-12-01 — Orbit Garden levels 1–2 (PR #2586)

**Changed:** new game `orbit-garden` in Tinker Lab, `school` and `grownup` levels 1–2, from [the definition](../definitions/orbit-garden.md). The path model, seeded gardens and hoop judging are in `logic.ts`, the layout in `layout.ts`, the scene in `game.ts`. Lines are under `orbit-garden.` (device speech; the title carries a name slot so it stays off the rendered clips). There is a new `orbitgarden` browser suite on a touch phone and a Next ten line to define level 3. Ownership fix: the phone's weekly Today's six deal now prefers a new land over a new kind among the freshest games, after this game's arrival made one late-week grown-up deal hold three Tinker Lab games.

**Ran:**
- `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build`.
- Vitest on the game's folder (rule tests at 2000 and 4000 steps per circle: endings, formula accuracy, energy drift, mirroring, margins, the return to the basket, and every seeded garden having exactly one finishing toss that the hint names; the upright test on every upright and two sideways views), `src/content`, `src/app`, the registry-wide tests and `scripts/voice-clips` (all passing). A first full local `npx vitest run` showed `lemonade-stand` and `market-stall` sticker snapshot mismatches that the branch does not touch; PR CI's full run decides them.
- `BROWSER_SUITE=orbitgarden` at 390 × 844 on a touch phone, passed: level 1 soft (lands, a flower) and hard (leaves), both free, then middle finishes (saved 0 and 0); level 2 a loop that misses the first hoop (free), Show a hint twice (one hint, the target glowing), then all three hoops (saved 0 and 1). Screenshots `orbit-garden-1-upright` and `orbit-garden-2-upright`.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=orbit-garden`: level 1 (school) finished in 10.9 s, level 2 (grownup) in 16.6 s.
- `BROWSER_SUITE=discovery DISCOVERY_ONLY=daily` failed at the preview sheet's card states (`null` for six `upcoming`), and failed the same way with `origin/main`'s `daily.ts`, so it predates this change; not investigated further here.

**Not run:** `world` and offline (no navigation or persistence change), and the sideways layout in a browser (checked only by the upright unit test).
