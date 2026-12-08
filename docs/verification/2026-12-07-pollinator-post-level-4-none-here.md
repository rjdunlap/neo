# 2026-12-07 — Pollinator Post level 4, None here (PR #2960)

**Changed:** `pollinator-post` level 4, *None here*, at the top of `school` (`LEVELS.school` 2–4): three patches of three flowers, one or two with no flower of the bee's kind; a fourth kind, `heart`, dealt only at level 4; a *came from* tag by the perch; a leaf-arrow **fly on** button at the hive spot; a four-entry key; three patch leaves; six new `pollen.*` lines (slotted, so device speech); how-to steps; the ghost finger; and a level 4 run in the `pollinator` browser case. On a short upright phone the perch, tag and leaf arrow move up, clear of the caption bubble.
**Ran:**
- `npm run typecheck`, `npm run format:check` and `npm run lint` passed.
- Targeted vitest (`src/games/pollinator-post` and `src/content`): 453 tests, all passing after `npm run game-docs`. The new level 4 rule tests cover the definition's tests 1–7: the deal for seeds 0–199; that no wrong stop, in any order, ever helps a flower or changes which flower can be helped; patch endings; misses kept across Start again; one hint request per patch reaching the answer; and a fingerprint of levels 1–3's deals over seeds 0–199, recorded on main before the change, proving they deal exactly as before. The upright test adds level 4 on every phone view and landscape.
- `BROWSER_SUITE=pollinator` passed on a 390 × 844 touch phone: levels 1–3 as before, then level 4 with one wrong flower, one fly on beside a partner (the bee stayed), fly on in a none-here patch, the partner taps and the fourth sticker. A none-here screenshot was checked by eye.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=pollinator-post FINGER_LEVELS=4` finished in 8.7 s.

**Claims:** no new biology. Level 4 rests on `c4` (pollen from a different kind of flower does not help) and `c3`'s "can help", as checked for levels 1–3 in the [source check](2026-11-30-pollinator-post-levels-1-3.md) (Colorado State's Native Bee Watch field guide, p. 7, and the USDA Forest Service pollinator guide, pp. 5–6).

**Not run:** `npm run build` and the full `npm test` (no shared engine or shell code changed; PR CI runs both), the offline checks, and voice clips (`pollen.*` is not a rendered prefix).
