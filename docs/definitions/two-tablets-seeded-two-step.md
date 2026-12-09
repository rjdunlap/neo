# Two Tablets, level 6: *Another fresh tablet* (seeded two-step cases)

**Built 2026-12-09** ([PR #3054](https://github.com/rjdunlap/neo/pull/3054)). **Defined 2026-12-09** (docs only; PR #3047, branch `agy/docs-two-tablets-seeded-two-step`), from the *Two-step cases* item in [A fresh tablet](two-tablets-seeded.md#later)'s *Later* (Next ten line 3529). [Level 5](two-tablets-seeded.md) deals three-step chain cases above level 4; the two-step cases (level 3's step, where one or two groups read from the first tablet alone and the rest read once those are read) are easier than level 4's chain of three, so they sit **between level 3 and level 4** on the grown-up ladder.

To keep existing saved levels and pins valid (`AGENTS.md`), no level is renumbered: the new level takes the next free ID **6**, and `LEVELS.grownup` uses `order` (`{ min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] }`). The scene, layout, controls, accounting, pictures and voice lines do not change. It also settles the one-condition `sharing` change in `readingHint` that ends every loop on the two-step bank while leaving levels 1–5 unchanged.

**What it teaches.** Level 3's step, met again on a fresh tablet each round: find the group (or pair of groups) that already reads one way from the first tablet, and use what it teaches to rule out the traps in the remaining group(s).

## Why level 6 sits between 3 and 4

`src/progress/difficulty.ts` (`levelsInOrder`, `stepLevel`, `nextLevel`, `nextLevelOffer`) already follows `LevelRange.order` when present, and `src/games/registry.test.ts` checks that an `order` has no repeats, starts at `min` (`1`) and ends at `max` (`6`). With `{ min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] }`:

- Saved levels and pins `1..5` keep their meaning (`3` steps up to `6`, `6` steps up to `4`, `4` steps up to `5`, and `5` stays the hardest rung).
- `firstLevel` stays `1`, and `caseFor(level)` stays authored-only (`1..4`).

## What a seeded two-step case is

Every case has levels 3–5's shape (**two first-tablet words and three groups**, each group showing three picture cards) and draws from the same three word families in `FAMILIES` (`quay`, `picnic`, `snow`). A case is built from a skeleton (two first-tablet words and three answers, all different words of one family) and two wrong family words per group. It enters level 6's bank only when all four rules hold:

1. **Every sign is used.** The two first-tablet words and the three answers cover all eight signs (`SIGNS = 8`) between them, so the finish stamps a key she has seen whole.
2. **Every group has a new sign.** Each answer has at least one sign not on the first tablet, so no group can be read back from the first tablet alone.
3. **It reads in two steps with at least two traps.** Let `first` be the groups that read one way from the first tablet alone (`readings(def, group, []) .length === 1`). Then:
   - `1 <= first.length <= 2` (at least one group reads at the start, and at least one group waits);
   - every group not in `first` reads one way once `first` is read (`readings(def, group, first).length === 1`);
   - the total number of traps across the three groups (`sum(readings(def, g, []).length - 1)`) is at least **2**, so the round is never a single one-trap group beside two trap-free groups.
4. **Never an authored skeleton.** Excludes `isLevel4(sk)` (`snowman, handbag | snowball, snowflake, footprint`), keeping level 4's crib-and-answer set untouched right before level 4. Level 3's skeleton (`sunset, cupcake | starfish, pancake, starlight`) never has two traps among `picnic` words, so neither `CASES[3]` nor `CASES[4]` can occur.

### Pool counts

Found 2026-12-09 by a scratch enumeration using `logic.ts`'s own `keys`, `readings`, `readingHint` and `hintTarget` (not committed; the build's `logic6.test.ts` pins every figure).

- **10,848 cases on 23 skeletons** pass all four rules: **294** `quay` cases on 5 skeletons, **4,491** `picnic` cases on 6 skeletons, and **6,063** `snow` cases on 12 skeletons.
- **Unknown signs:** **4** in 1,860 cases and **5** in 8,988 cases.
- **Traps:** **2** in 8,613 cases, **3** in 1,968 cases, and **4** in 267 cases.
- **Structures:** **9,198** cases have one group reading at the start and two waiting on it; **1,650** cases have two groups reading at the start and one waiting with two traps (both wrong cards fit the first tablet alone).

| Cases | First tablet | Answers |
| --- | --- | --- |
| 54 | ladder, table | baby, rider, river |
| 54 | ladder, baby | table, rider, river |
| 78 | table, baby | ladder, rider, river |
| 54 | table, river | ladder, baby, rider |
| 54 | baby, river | ladder, table, rider |
| 1176 | sunset, sunfish | cupcake, starlight, pancake |
| 1176 | sunset, sunlight | cupcake, starfish, pancake |
| 351 | cupcake, pancake | sunset, starfish, starlight |
| 306 | cupcake, pancake | sunset, starfish, sunlight |
| 306 | cupcake, pancake | sunset, sunfish, starlight |
| 1176 | starfish, starlight | sunset, cupcake, pancake |
| 180 | snowman, snowball | snowflake, footprint, handbag |
| 405 | snowman, snowflake | snowball, footprint, handbag |
| 912 | snowman, snowflake | football, footprint, handbag |
| 912 | snowman, snowflake | football, handprint, handbag |
| 250 | snowman, handbag | snowflake, football, footprint |
| 180 | snowball, snowflake | snowman, footprint, handbag |
| 250 | snowflake, handbag | snowman, snowball, footprint |
| 250 | snowflake, handbag | snowman, football, footprint |
| 1176 | football, footprint | snowman, snowflake, handbag |
| 396 | footprint, handbag | snowman, snowball, snowflake |
| 420 | footprint, handbag | snowman, snowflake, football |
| 732 | handprint, handbag | snowman, snowflake, football |

## The one-condition `sharing` change in `readingHint`

Under today's `readingHint`, **1,688** of the 10,848 cases loop in an unlagged walk. The canonical example is crib `table, baby` with groups:

- Group 0: signs `[0, 1]` (`ladder`), candidates `ladder, table, baby` (reads one way from the crib, no crib sign)
- Group 1: signs `[6, 1]` (`rider`), candidates `rider, table, baby` (reads one way from the crib, no crib sign)
- Group 2: signs `[6, 7]` (`river`), candidates `river, ladder, rider` (needs Group 1)

At `at < 0`, Group 0 sees Group 1 shares sign `1` and `readings(def, o, right).length === 1`, so it returns `{ kind: 'other', group: 0, first: 1 }`; Group 1 then sees Group 0 shares sign `1` and returns `{ kind: 'other', group: 1, first: 0 }`, looping forever.

**The fix:** in step 4 (`at < 0`) of `readingHint`, require the `sharing` group to have at least one sign known **from the first tablet**:

```ts
const cribOnly = new Set(cribMap(def).keys());
const sharing = def.groups.findIndex(
  (o, i) =>
    i !== group &&
    !right.has(i) &&
    o.signs.some((s) => g.signs.includes(s)) &&
    readings(def, o, right).length === 1 &&
    o.signs.some((s) => cribOnly.has(s)),
);
```

When neither group has a crib sign, `sharing` is `-1` and Group 0 falls through to dimming a wrong card (`dim`) and then glowing the right card (`crib` with `entry: -1, pos: -1`, `two-tablets.hint.fits`).

**Checked 2026-12-09:**

- **Levels 1–4:** zero differences across every `(group, step, right, dimmed)` combination.
- **Level 5:** zero walk-length changes across all 6,670 three-step cases; every case still finishes.
- **Level 6:** **0 failures across all 266,352 walks** (all 10,848 cases × all 6 group orders × all 4 lag states `-1, 0, 1, 2`); every walk finishes in **7 to 11 presses**, never dims or marks an answer as `used`, and `other` never points at its own group or a read group.

## The seed (`seededTwoStepCase(rng)`)

1. Pick one of the **23 skeletons** uniformly (`seededTwoStepSkeletons()`, ordered by `FAMILIES` then `pairs` then `triples`, matching the table above).
2. Enumerate that skeleton's cases (`skeletonTwoStepCases(sk)`, sharing the per-skeleton `fit[mask][g]` precomputation pattern with `skeletonCases`) and pick one uniformly.
3. Shuffle the three groups into a seeded order (`rng.shuffle([...def.groups])`).

`makeRound` then shuffles the sign shapes and each group's candidates as today; `restart` keeps the dealt case.

## Rules in `logic.ts`

- `TOP` becomes `6`; `LEVELS` becomes `{ grownup: { min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] } }`.
- `caseFor(level)` stays authored-only (clamped to `1..4`).
- `makeRound(level, rng)` clamps `l = Math.max(1, Math.min(TOP, Math.round(level)))`, deals `seededTwoStepCase(rng)` for `l === 6`, `seededCase(rng)` for `l === 5`, and `caseFor(l)` for `1..4`, returning `level: l`.
- `describeLevel(6)`: `"Another fresh tablet: a new message each round; one first reading unlocks the rest"`.
- Export `seededTwoStepSkeletons()` and `skeletonTwoStepCases(sk)` (and share the `fit[mask][g]` helper with `skeletonCases` so no enumeration code is duplicated).
- Export `readsInTwoSteps(def)` for rule tests (`readsAsChain` stays level 5's rule).

## Screen, voice, how-to and ghost finger

- **Layout:** unchanged (`tabletsLayout` already lays out 2 crib words × 3 groups). `upright.test.ts` adds `6` to its `[1, 2, 3, 4, 5]` loop (`defFor` already calls `makeRound` for `level >= 5`).
- **Pictures and voice:** no new art or voice lines; every word, sound and hint line already exists. No clip render is needed.
- **How-to (`howto.ts`):** narrow level 5's step from `{ from: 5 }` to `{ from: 5, to: 5 }` so level 6 does not inherit level 5's chain wording, and add `{ from: 6, to: 6, text: 'A fresh tablet each round, with words you have met. Read the group you can from the first tablet, and it unlocks the rest.' }`.
- **Ghost finger:** `autotouch()` is unchanged.

## Rule tests to add (`logic6.test.ts`)

- **Hint fix & non-regression:** `readingHint` matches levels 1–4 across all `(group, step, right, dimmed)` combinations vs `HINTS_1_2` and levels 3–4 walks; explicit regression test of the `table, baby | ladder, rider, river` loop case finishing cleanly.
- **Bank counts:** `seededTwoStepSkeletons()` has the 23 skeletons of the table in order with exact case counts summing to **10,848** (`294` `quay`, `4,491` `picnic`, `6,063` `snow`); `isLevel4` excluded; unknown signs (`1,860` / `8,988`), traps (`8,613` / `1,968` / `267`) and structures (`9,198` / `1,650`).
- **Rule compliance:** every case passes `readsInTwoSteps(def)`, three cards per group, aligned crib, all eight signs used, every group has a new sign.
- **Hint walks:** sample (e.g. every tenth case) finishes in 7–11 presses with no answer touched by `dim`/`used`.
- **Seeded deal (`seeds 0..999`):** `makeRound(6, rng)` deals from the bank, hits all 23 skeletons, deals `snow` in expected range (515 in 1,000, e.g. `440..600`), and finishes.
- **Ladder & order:** `LEVELS` is `{ grownup: { min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] } }`, `stepLevel`/`nextLevel` advance `3 -> 6 -> 4 -> 5`, `describeLevel(6)` is distinct, `caseFor(6)` clamps to `CASES[4]`.

## Check tier for the build

New level on the existing interaction plus a one-condition `readingHint` change: `npm run typecheck`, all `two-tablets` rule and upright tests (`logic.test.ts`, `logic4.test.ts`, `logic5.test.ts`, `logic6.test.ts`, `upright.test.ts`), `registry.test.ts`, `barrels.test.ts`, `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `twotablets` browser play at level 6 (one trap miss, Show me to the finish), `fingerdemo` at level 6, one upright phone screenshot, and `npm run game-docs`. No `npm run build` unless shared files or assets change. Closeout updates `docs/games/two-tablets.md` (Grows into), adds a verification entry, and marks level 6 on the AR5 row of [the ancient river civilizations study](../deep-dives/subjects/ancient-river-civilizations.md#build-slices-in-order).

## Open decisions

- **Name.** *Another fresh tablet* keeps the parallel with level 5's *A fresh tablet*; the build may adjust the wording if clearer, keeping level ID **6** and `order: [1, 2, 3, 6, 4, 5]`.
