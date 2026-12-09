# Two Tablets, level 5: *A fresh tablet* (seeded cases)

**Built:** level 5 (PR #3039); no further level is queued, read “What a seeded case is” to change the bank.

**Defined 2026-12-09** (docs only; branch `claude/define-two-tablets-case-bank`), from the *More cases* item in [level 4's Open decisions](two-tablets-4.md#open-decisions) (Next ten line 3409). Levels 1–4 are four authored cases, so a grown-up who plays often meets the same four messages. Level 5 deals a **fresh tablet each round**: a case picked by the round's seed from a **bank** of cases that the rules below build and the rule tests prove case by case, as [Observatory Files level 6](observatory-files.md#level-6-the-new-file-grownup-seeded-cases) does for sky charts. It takes the next free ID **5** (`LEVELS.grownup` becomes `1..5`; no level is renumbered, and no save field or pin changes). The scene, controls, accounting, hints and finish do not change. Nothing new is drawn or spoken: every case uses the pictures, sounds and voice lines that levels 1–4 already have.

**What it teaches.** Level 4's step, met again with new structures: the line reads only as a **chain of three readings**, and she must find where the chain starts. Which group starts it, which links follow, and which pictures are traps change from round to round.

## What a seeded case is

A case has the shape of levels 3 and 4: **two first-tablet words and three groups**, each group showing three picture cards. It uses the eight sounds and the words of one built case:

| Family | Sounds | Words |
| --- | --- | --- |
| `quay` (levels 1–2) | *lad der ta ble ba by ri ver* | ladder, table, baby, rider, river |
| `picnic` (level 3) | *sun set cup cake star fish light pan* | sunset, cupcake, starfish, sunfish, starlight, sunlight, pancake |
| `snow` (level 4) | *snow man ball foot print hand flake bag* | snowman, snowball, snowflake, football, footprint, handprint, handbag |

As at levels 1–4, sign `i` carries sound `i` in the true key, the first-tablet words are aligned (`signs = WORDS[word]`), and each group's signs spell its answer (`signs = WORDS[answer]`). Which clay shape each sign wears is already shuffled by the seed.

A case is a **skeleton** (the two first-tablet words and the three answers, all different words of one family) and, for each group, **two wrong cards** (any two other words of the family: a first-tablet word, another group's answer or a word not used elsewhere). A case enters the bank only when all of these hold:

1. **Every sign is used.** The two first-tablet words and the three answers cover all eight signs between them, so the finish stamps a key she has seen whole (as at levels 1–4).
2. **Every group has a new sign.** Each answer has at least one sign not on the first tablet, so no group can be read back from the first tablet alone.
3. **It reads only as a chain of three.** The groups can be named A, B and C so that: A reads one way from the first tablet alone; B does not, but reads one way once A is read; C reads one way neither from the first tablet nor once A alone is read, but does once A and B are read. "Reads one way" is `readings(def, group, read).length === 1` in today's `logic.ts`. A follows: the joint reading is unique, and every trap is a miss because it cannot stand with the other groups' readings.
4. **Never an authored case.** The skeleton differs from level 4's (*snowman* and *handbag* on the first tablet, with *snowflake*, *snowball* and *footprint* to read). Level 3's case cannot occur, because its third group waits on its first, not on a chain of two.

**Consequences, not extra rules.** Both B and C have at least one **trap**, a wrong card that fits the first tablet alone (that is why neither reads one way at the start), so every case has two to four traps. A first-tablet word offered as a card is never the answer and never a trap: to fit a group it would need exactly its own signs, and every answer has a new sign. So "skip the pictures from the first tablet" never removes the real decision. This is the same lean levels 1–4 have, and it is harmless.

### Pool counts

Found 2026-12-09 by a scratch enumeration that used `logic.ts`'s own `keys` and `readings` (deleted afterwards). The build's tests pin every figure.

- **69 skeletons** pass rules 1 and 2: 9 in `quay`, 30 in `picnic`, 30 in `snow`.
- **6,670 cases on 18 skeletons** pass all four rules: **1,450** `picnic` cases on 6 skeletons and **5,220** `snow` cases on 12. Rule 4 removes level 4's skeleton and its 250 cases. `quay` has none: its five words fill every case, and none of its cases reads as a chain of three.
- **Unknown signs:** 4 in 2,820 cases and 5 in 3,850, where the two first-tablet words share a sign (*snowman* and *snowflake* share *snow*). **Traps:** 2 in 4,696 cases, 3 in 1,704 and 4 in 270.

| Cases | First tablet | Answers |
| --- | --- | --- |
| 240 | sunset, sunfish | cupcake, starlight, pancake |
| 240 | sunset, sunlight | cupcake, starfish, pancake |
| 230 | cupcake, pancake | sunset, starfish, starlight |
| 250 | cupcake, pancake | sunset, starfish, sunlight |
| 250 | cupcake, pancake | sunset, sunfish, starlight |
| 240 | starfish, starlight | sunset, cupcake, pancake |
| 810 | snowman, snowflake | snowball, footprint, handbag |
| 390 | snowman, snowflake | football, footprint, handbag |
| 390 | snowman, snowflake | football, handprint, handbag |
| 250 | snowman, handbag | snowflake, football, footprint |
| 375 | snowman, handbag | snowflake, football, handprint |
| 250 | snowflake, handbag | snowman, snowball, footprint |
| 250 | snowflake, handbag | snowman, football, footprint |
| 375 | snowflake, handbag | snowman, football, handprint |
| 240 | football, footprint | snowman, snowflake, handbag |
| 720 | footprint, handbag | snowman, snowball, snowflake |
| 600 | footprint, handbag | snowman, snowflake, football |
| 570 | handprint, handbag | snowman, snowflake, football |

### The hints need no change

Today's `readingHint` and `hintTarget` were walked over **every case in all six group orders, unlagged and with each group lagging** (160,080 walks). Every walk finishes. No `dim` or `used` hint ever touches an answer, every glowed card is the answer, and `other` never points at its own group or at a group already read. An unlagged walk takes 7 to 11 presses. As [level 4's page](two-tablets-4.md#hints-show-each-link) notes, lagging walks cannot arise in real play; they are covered anyway.

**Why two-step cases are left out.** Cases where one group waits on one other (level 3's step) would play easier than level 4, which comes before level 5 on the ladder. Also, under today's hint rule, 1,688 of the 18,017 two- or three-step cases with at least two traps loop: two groups that each read one way from the first tablet, share a sign and have no sign known from it point at each other with `other` forever. Adding one condition to the `sharing` choice in `readingHint` (the group pointed at must have a sign known from the first tablet) ends every loop and changes no hint at levels 1–4 for any group, step, set of read groups or set of dimmed cards (checked 2026-12-09). The three-step bank does not need it, so it is recorded under [Later](#later), not required here.

## The seed

`seededCase(rng)` in `logic.ts`, from the round's `ctx.rng`:

1. Pick one of the **18 skeletons** uniformly. Their order is fixed: family `picnic` then `snow`, first-tablet pairs and then answer triples in the order of each family's word list (as in the table). So `snow` comes about two rounds in three, and every skeleton equally often.
2. Enumerate that skeleton's cases (each group's wrong-card pairs in word-list order, at most 3,375 choices) and pick one uniformly. Enumerating one skeleton takes a few milliseconds. The whole bank took about 100 ms in Node on the developer's Mac, which could be a visible first-round pause on a phone, so the build builds one skeleton at a time rather than the whole bank at first use.
3. Shuffle the three groups into a seeded order, so the chain does not always run left to right.

`makeRound` then shuffles the sign shapes and each group's cards exactly as it does today. Start again (`restart`) keeps the same case, as it already keeps the round; a new round is a new seed.

## Rules in `logic.ts`

- `TOP` becomes 5, so `LEVELS` is `grownup: { min: 1, max: 5 }`. `CASES` keeps the four authored cases, and `caseFor` stays authored only (it clamps to `1..4`).
- `makeRound(level, rng)` deals `seededCase(rng)` for level 5 and returns `level: 5`. Levels 1–4 deal exactly as now, with the same rng draws.
- `describeLevel(5)`: `"A fresh tablet: a new message each round from words you have met; it reads only as a chain"`. It is fixed text and never deals a case.
- A small export the tests share, such as `seededSkeletons()` (the 18) and `skeletonCases(skeleton)` (its cases in deal order), keeps the deal and the proofs on one list.
- Nothing else changes: `keys`, `readings`, `judge`, `readingHint`, `usedEvidence`, `chainFirst` and `hintTarget` read the case they are given.

## Screen, voice, how-to and ghost finger

- **Layout.** No change. Every case has levels 3–4's shape (two first-tablet words, three groups), which `tabletsLayout` already lays out. The upright and sideways tests in `upright.test.ts` add level 5 by laying out a few seeded rounds; `targets()` takes the dealt case instead of `caseFor(level)` for level 5.
- **Pictures and voice.** No new picture or line. Every word, sound and hint line already exists (`two-tablets.w.*`, `two-tablets.s.*`, `two-tablets.hint.*`). Two Tablets is not one of the games with pre-rendered clips, so nothing is rendered.
- **How-to** (`howto.ts`): narrow the level 4 step to `to: 4` and add `{ from: 5, text: 'A fresh tablet each round, with words you have met. Find the one group that reads from the first tablet, then follow what each reading teaches you.' }`.
- **Ghost finger.** `autotouch()` is unchanged. It taps the first-tablet signs and reads every group at once, which suits any case.
- **Grown-up card.** The note gains nothing.

## Rule tests to add (`logic5.test.ts`)

- **Counts:** 69 skeletons pass rules 1 and 2 (9, 30, 30 by family); `seededSkeletons()` has the 18 of the table in that order, with the listed case counts, 6,670 in all (1,450 and 5,220); unknown-sign and trap counts as above.
- **Each case meets the rules,** checked with `readings`: every sign used, every group with a new sign, the A, B, C chain of rule 3, and a skeleton different from level 4's.
- **Each case's hint walk** (one unlagged walk in the canonical group order, about 1.2 seconds over the bank) finishes with the guarantees above. The all-orders, all-lagging walk (about 30 seconds) was run once for this page and stays out of CI.
- **Over seeds 0–999,** `makeRound(5, rng)` deals a case from the bank, every skeleton at least once, `snow` between 560 and 760 times, and the dealt round's unlagged walk finishes.
- **The ladder:** `LEVELS` is `grownup 1–5`; `describeLevel(5)` differs from level 4's; `caseFor(5)` is still level 4's case. Every test of levels 1–4 stays unchanged.

## Check tier for the build

A new level on the existing interaction: `npm run typecheck`, the `two-tablets` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `twotablets` browser play at level 5 (one trap miss, Show me to the finish), `fingerdemo` at level 5 and one upright phone screenshot. `npm run build` is not needed, since no shared file or asset changes. The build updates the game's page (Grows into), adds a verification entry, and adds level 5 to the AR5 row of the [ancient river civilizations study](../deep-dives/subjects/ancient-river-civilizations.md#build-slices-in-order).

## Open decisions

- **Name.** *A fresh tablet* says what changes. The build may rename it if a play-through finds a clearer name, keeping level 5.
- **Ladder order.** Level 5 sits above level 4 on a plain `1..5` ladder: its cases are three-step chains like level 4's, with four or five unknown signs. If a play-through finds some skeletons clearly easier, the build may drop them from the bank (and repin the counts) rather than add an `order`.

## Later

- **Two-step cases** (level 3's step) as their own seeded level below level 4, with `order` placing it after level 3, plus the one-condition `sharing` change described above: [defined as level 6, *Another fresh tablet*](two-tablets-seeded-two-step.md) (2026-12-09).
- **New words.** A fourth word family would need new pictures and voice lines, and its own family row and counts here.
