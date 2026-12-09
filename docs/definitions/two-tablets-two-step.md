# Two Tablets, level 6: *Another new tablet* (seeded two-step cases)

**Defined 2026-12-09, not built** (docs only; branch `claude/define-two-tablets-two-step`), from the *Two-step cases* item in [level 5's Later](two-tablets-seeded.md#later) (Next ten line 3529). Level 3 is one authored case of a step she then leaves behind: levels 4 and 5 read only as a chain of three. Level 6 deals **level 3's step on a fresh tablet each round**, so a grown-up who has met level 3 practises it on new messages before level 4's chain. It takes the next free ID **6** and plays **after level 3** through `order` (`LEVELS.grownup` becomes `{ min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] }`); no level is renumbered, and no save field or pin changes. A saved level 6 steps up to 4 and down to 3. Nothing new is drawn or spoken: every case uses the pictures, sounds and voice lines levels 1–5 already have. One hint rule changes first (below), and it changes no hint at levels 1–5.

**What it teaches.** Level 3's idea, met again with new structures: a reading that is possible on the first tablet can still be wrong for the whole message. Some groups read one way at once; each other group has a trap and reads one way only once one of those is read. Which groups read at once, which wait, and which pictures are the traps change from round to round.

## What a two-step case is

The same shape and building blocks as [level 5's seeded cases](two-tablets-seeded.md#what-a-seeded-case-is): **two first-tablet words and three groups** of three picture cards, from one word family (`quay`, `picnic` or `snow`), with the same alignment (sign `i` carries sound `i`, `signs = WORDS[word]`). A case is a skeleton (two first-tablet words and three answers) plus two wrong cards for each group. A case enters the bank only when:

1. **Every sign is used** (level 5's rule 1).
2. **Every group has a new sign** (level 5's rule 2).
3. **It reads in two steps.** At least one group reads one way from the first tablet alone (the **step-one** groups), at least one does not (the **waiting** groups), and **each waiting group reads one way once a single step-one group is read**. "Reads one way" is `readings(def, group, read).length === 1`, as at level 5. Level 3 has this shape: groups 1 and 2 read at once, and group 3 reads one way once group 1 alone is read.
4. **Never level 3's skeleton.** The skeleton differs from level 3's (*sunset* and *cupcake* on the first tablet, with *starfish*, *pancake* and *starlight* to read), so the authored case and its 1,500 two-step relatives are never dealt.

**Consequences, not extra rules.** Every waiting group has at least one trap, so every case has one to four. A case is never also a level 5 case: a chain of three has one step-one group, and its last group does not read one way once that group alone is read, so rule 3 here and level 5's rule 3 cannot both hold. As at level 5, a first-tablet word offered as a card is never the answer and never a trap.

**Left out.** A case where a waiting group reads one way only once **both** step-one groups are read is in neither bank. It is a two-step case in a looser sense, but it is not level 3's step ("this group waits for that one"), and the hint `other` can point at only one group.

**Level 4's skeleton is allowed.** It has 1,750 two-step cases (different wrong cards from the authored case, which is a chain of three). They play as level 3's step, not level 4's, so dealing them spoils nothing.

### Pool counts

Found 2026-12-09 by a scratch enumeration that used `logic.ts`'s own `allSkeletons`, `keys` and `readings` (deleted afterwards). The build's tests pin every figure.

- Of the **69 skeletons** that pass rules 1 and 2 (9 `quay`, 30 `picnic`, 30 `snow`), **66 have a two-step case** after rule 4: 7 `quay`, 29 `picnic` and 30 `snow`. Two `quay` skeletons have none, and rule 4 removes level 3's.
- **82,358 cases** in all: **954** `quay`, **38,650** `picnic` and **42,754** `snow`.
- **Waiting groups:** one in 72,910 cases, two in 9,448. **Traps:** 1 in 71,661 cases, 2 in 8,462, 3 in 1,968 and 4 in 267. **Unknown signs:** 4 in 65,320 cases and 5 in 17,038.

Skeletons in deal order (family, then first-tablet pair, then answers, in each family's word-list order, as at level 5):

| Cases | Family | First tablet | Answers |
| --- | --- | --- | --- |
| 162 | quay | ladder, table | baby, rider, river |
| 162 | quay | ladder, baby | table, rider, river |
| 108 | quay | ladder, rider | table, baby, river |
| 90 | quay | table, baby | ladder, rider, river |
| 162 | quay | table, river | ladder, baby, rider |
| 162 | quay | baby, river | ladder, table, rider |
| 108 | quay | rider, river | ladder, table, baby |
| 1,500 | picnic | sunset, cupcake | starfish, sunlight, pancake |
| 1,500 | picnic | sunset, cupcake | sunfish, starlight, pancake |
| 1,500 | picnic | sunset, starfish | cupcake, starlight, pancake |
| 1,500 | picnic | sunset, starfish | cupcake, sunlight, pancake |
| 2,040 | picnic | sunset, sunfish | cupcake, starlight, pancake |
| 1,500 | picnic | sunset, starlight | cupcake, starfish, pancake |
| 1,500 | picnic | sunset, starlight | cupcake, sunfish, pancake |
| 2,040 | picnic | sunset, sunlight | cupcake, starfish, pancake |
| 1,500 | picnic | sunset, pancake | cupcake, starfish, starlight |
| 1,500 | picnic | sunset, pancake | cupcake, starfish, sunlight |
| 1,500 | picnic | sunset, pancake | cupcake, sunfish, starlight |
| 1,125 | picnic | cupcake, starfish | sunset, starlight, pancake |
| 1,500 | picnic | cupcake, starfish | sunset, sunlight, pancake |
| 1,125 | picnic | cupcake, sunfish | sunset, starlight, pancake |
| 1,125 | picnic | cupcake, starlight | sunset, starfish, pancake |
| 1,500 | picnic | cupcake, starlight | sunset, sunfish, pancake |
| 1,125 | picnic | cupcake, sunlight | sunset, starfish, pancake |
| 374 | picnic | cupcake, pancake | sunset, starfish, starlight |
| 328 | picnic | cupcake, pancake | sunset, starfish, sunlight |
| 328 | picnic | cupcake, pancake | sunset, sunfish, starlight |
| 2,040 | picnic | starfish, starlight | sunset, cupcake, pancake |
| 1,500 | picnic | starfish, sunlight | sunset, cupcake, pancake |
| 1,125 | picnic | starfish, pancake | sunset, cupcake, starlight |
| 1,500 | picnic | starfish, pancake | sunset, cupcake, sunlight |
| 1,500 | picnic | sunfish, starlight | sunset, cupcake, pancake |
| 1,125 | picnic | sunfish, pancake | sunset, cupcake, starlight |
| 1,125 | picnic | starlight, pancake | sunset, cupcake, starfish |
| 1,500 | picnic | starlight, pancake | sunset, cupcake, sunfish |
| 1,125 | picnic | sunlight, pancake | sunset, cupcake, starfish |
| 1,620 | snow | snowman, snowball | snowflake, footprint, handbag |
| 1,125 | snow | snowman, snowflake | snowball, footprint, handbag |
| 1,155 | snow | snowman, snowflake | football, footprint, handbag |
| 1,155 | snow | snowman, snowflake | football, handprint, handbag |
| 1,125 | snow | snowman, football | snowflake, footprint, handbag |
| 1,500 | snow | snowman, football | snowflake, handprint, handbag |
| 1,500 | snow | snowman, footprint | snowball, snowflake, handbag |
| 1,125 | snow | snowman, footprint | snowflake, football, handbag |
| 1,125 | snow | snowman, handprint | snowflake, football, handbag |
| 1,750 | snow | snowman, handbag | snowball, snowflake, footprint |
| 1,750 | snow | snowman, handbag | snowflake, football, footprint |
| 1,500 | snow | snowman, handbag | snowflake, football, handprint |
| 1,620 | snow | snowball, snowflake | snowman, footprint, handbag |
| 1,500 | snow | snowball, footprint | snowman, snowflake, handbag |
| 1,500 | snow | snowball, handbag | snowman, snowflake, footprint |
| 1,125 | snow | snowflake, football | snowman, footprint, handbag |
| 1,500 | snow | snowflake, football | snowman, handprint, handbag |
| 1,500 | snow | snowflake, footprint | snowman, snowball, handbag |
| 1,125 | snow | snowflake, footprint | snowman, football, handbag |
| 1,125 | snow | snowflake, handprint | snowman, football, handbag |
| 1,750 | snow | snowflake, handbag | snowman, snowball, footprint |
| 1,750 | snow | snowflake, handbag | snowman, football, footprint |
| 1,500 | snow | snowflake, handbag | snowman, football, handprint |
| 2,040 | snow | football, footprint | snowman, snowflake, handbag |
| 1,500 | snow | football, handprint | snowman, snowflake, handbag |
| 1,500 | snow | football, handbag | snowman, snowflake, footprint |
| 1,500 | snow | football, handbag | snowman, snowflake, handprint |
| 1,152 | snow | footprint, handbag | snowman, snowball, snowflake |
| 1,680 | snow | footprint, handbag | snowman, snowflake, football |
| 957 | snow | handprint, handbag | snowman, snowflake, football |

## The hint change, needed first

Today's `readingHint` **loops on 7,147 of the 82,358 cases** (in at least one of the six group orders, unlagged or with a group lagging): two groups that each read one way from the first tablet, share a sign and have no sign known from it point at each other with `other` forever. Most of them (5,523) have one trap; 1,372 have two, 216 three and 36 four. It happens at level 3's step but not in the authored level 3 case or in any level 5 case.

**The change.** In step 4 of `readingHint`, the `sharing` search (a group with no known sign waits for a group it shares a sign with that reads one way) gains one condition: **the group pointed at must have a sign known from the first tablet** (`o.signs.some((s) => cribMap(def).has(s))`). A group that cannot be started from the first tablet is never pointed at, so two such groups can no longer point at each other; the hint falls through to the next branch, which dims a wrong card or glows the answer.

**What it leaves alone,** checked 2026-12-09 with the scratch enumeration:

- **Levels 1–4:** every group, Show me step 0 to 3, set of groups already read and set of dimmed cards (464 states) gives exactly the hint it gives today.
- **Level 5:** all 6,670 cases in all six group orders, unlagged and with each group lagging (160,080 walks), press for press the same hints as today.
- `hints-1-2.fixture.ts`, `logic4.test.ts` and `logic5.test.ts` pin those hints and must pass unchanged.

**With the change, every two-step case finishes.** Every case in all six group orders, unlagged and with each group lagging (1,976,592 walks), finishes; no `dim` or `used` hint touches an answer, every glowed card is the answer, and `other` never points at its own group or at a group already read. An unlagged walk takes 7 to 11 presses.

## The seed

`twoStepCase(rng)` in `logic.ts`, from the round's `ctx.rng`, mirrors level 5's `seededCase`:

1. Pick one of the **66 skeletons** uniformly, from a listed constant in deal order (listed rather than searched, as level 5's `SEEDED` is, so a round enumerates one skeleton; the rule tests prove the list equals the search). `snow` comes about 30 rounds in 66, `picnic` 29 and `quay` 7.
2. Enumerate that skeleton's cases (each group's wrong-card pairs in word-list order, at most 3,375 choices; the largest skeleton keeps 2,040) and pick one uniformly.
3. Shuffle the three groups into a seeded order, so the waiting group is not always last.

`makeRound` then shuffles the sign shapes and each group's cards as it does today. Start again keeps the same case; a new round is a new seed.

## Rules in `logic.ts`

- `TOP` becomes 6, and `LEVELS` is `grownup: { min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] }`. `CASES` keeps the four authored cases and `caseFor` stays authored only (it clamps to `1..4`).
- **Watch the level-5 branches.** `makeRound` today deals `seededCase` for `Math.round(level) >= 5`, and `describeLevel` returns level 5's text for `level >= 5`; both would give level 6 level 5's cases and words. Each needs its own `=== 6` branch first (or a switch on the exact level).
- `makeRound(6, rng)` deals `twoStepCase(rng)` and returns `level: 6`. Levels 1–5 deal exactly as now, with the same rng draws.
- `describeLevel(6)`: `"Another new tablet: a new message each round; one group waits for another before it reads one way"`. Fixed text; it never deals a case.
- Shared exports for the deal and the tests, beside level 5's: `readsInTwoSteps(def)` (rule 3 with `readings`), `twoStepSkeletons()` (the 66) and `twoStepCases(skeleton)` (its cases in deal order, by the same per-skeleton fast path `skeletonCases` uses).
- `readingHint` gains the one condition above. `keys`, `readings`, `judge`, `usedEvidence`, `chainFirst` and `hintTarget` do not change.

## Screen, voice, how-to and ghost finger

- **Layout.** No change: every case has levels 3–5's shape. The upright and sideways tests add level 6 by laying out a few seeded rounds, as they do for level 5.
- **Pictures and voice.** No new picture or line; nothing is rendered.
- **How-to** (`howto.ts`): the level 5 step today has `from: 5` and no `to`, so it would also show at level 6. Give it `to: 5`, and add `{ from: 6, text: 'A fresh tablet each round, with words you have met. Read the groups the first tablet gives away; each one tells you a sign the waiting group needs.' }`. Steps select by level ID, so level 6's card shows its own step even though it plays between 3 and 4.
- **Ghost finger.** `autotouch()` is unchanged; it reads every group at once, which suits any case.
- **Grown-up card.** The note gains nothing.

## Rule tests to add (`logic6.test.ts`)

- **Counts:** the 66 skeletons of the table, in order, with their case counts (82,358 in all: 954, 38,650, 42,754 by family); waiting-group, trap and unknown-sign counts as above; level 3's skeleton is not listed.
- **Each case meets the rules,** checked with `readings` on a sample (one case in twenty, as level 5 samples one in five, because the bank is twelve times larger): every sign used, a new sign in every group, rule 3, not level 3's skeleton, and `readsAsChain` false. The fast path is the same rule.
- **No overlap:** no level 6 case equals a level 5 case, and the authored level 3 and level 4 cases are not in the bank.
- **Hint walks:** one unlagged walk in the listed group order on every fiftieth case, finishing with the guarantees above; plus every case on which today's rule looped in the scratch run's first, listed order, sampled one in ten. The all-orders, all-lagging walk (about ten minutes on eight cores) was run once for this page and stays out of CI.
- **The hint change:** the 464 level 1–4 states give the hints they give today (a small table built before the change, or the existing fixtures), and `logic5.test.ts` passes unchanged.
- **Over seeds 0–999,** `makeRound(6, rng)` deals a bank case, every skeleton at least once (66 of them over 1,000 seeds: about 15 each), `snow` between 370 and 540 times, and every twentieth dealt round's unlagged walk finishes.
- **The ladder:** `LEVELS` is `grownup 1–6` with `order [1, 2, 3, 6, 4, 5]`; `describeLevel(6)` differs from levels 3 and 5; `makeRound(5, …)` still deals a level 5 case; `caseFor(6)` is still level 4's case.

## Check tier for the build

A new level on the existing interaction, plus a one-condition hint change on shared game code: `npm run typecheck`, all `two-tablets` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `twotablets` browser play at level 6 (one trap miss, Show me to the finish), `fingerdemo` at level 6 and one upright phone screenshot. `npm run build` is not needed. The build updates the game's page (Grows into), adds a verification entry, and adds level 6 to the AR5 row of the [ancient river civilizations study](../deep-dives/subjects/ancient-river-civilizations.md#build-slices-in-order).

## Open decisions

- **Name.** *Another new tablet* echoes level 3's *A new tablet*. The build may rename it if a play-through finds a clearer name, keeping ID 6.
- **One-trap weight.** 87% of cases have one trap and one waiting group, as level 3 does. If a play-through finds the level too close to level 3, the build may weight the deal toward cases with two waiting groups (9,448) rather than drop skeletons, and repin the counts.
