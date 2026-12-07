# 2026-12-05 — Photo Safari level 21, Night Garden

**Changed:** Photo Safari level 21, Night Garden (`logic.ts` rules, `night.ts` scene, `howto.ts` card, new `garden.test.ts`); toddler, preschool and pre-K orders end `…, 18, 21`; docs for the level.
**Ran:** typecheck clean; `npx vitest run src/games/photo-safari src/content` passed (`garden.test.ts` added, 401 photo-safari tests); `BROWSER_SUITE=fingerdemo FINGER_ONLY=photo-safari FINGER_LEVELS=21` PASS (toddler, 9.5 s); a scripted 390×844 touch play of level 21 (two misses then the hint glow, rounds 1–4, finish, no page errors), screenshots in `docs/screenshots/photo-safari-night-garden/`. Observed, already present and also on level 18: a synthetic tap on a thing near the top (centre about y 160–200 CSS px) is sometimes ignored the first time and works on retry; not investigated.
**Not run:** build, other browser suites, a real phone, sideways play.
