# Picnic Pantry, level 2: Batches for six (definition)

**Status:** defined 2026-12-07 ([PR #2912](https://github.com/rjdunlap/neo/pull/2912)); **built 2026-12-07** ([PR #2916](https://github.com/rjdunlap/neo/pull/2916)). As built: places always close up when a batch is put back (level 1 now does the same, so place `k` is always the `k`th batch placed); the ghost finger follows the repair hint, which adds the dish screen order picks first rather than always the doubled dish first; the jars use a 3-by-2 stack only when a pantry count is above four. The six new lines shipped as `pantrybatch.*` on device speech (the clips test wants a clip for every slot-free `pantry.*` line); on 2026-12-07 ([PR #2922](https://github.com/rjdunlap/neo/pull/2922)) they were renamed `pantry.batch.*` and the three slot-free ones got rendered clips.

*Game `picnic-pantry` · `school` and `grownup` (`{ 1, 2 }` each) · from rung 2 of [Picnic Pantry's What comes next](picnic-pantry.md#what-comes-next) and the [cooking study's older ladder](../deep-dives/subjects/cooking-recipes.md#picnic-pantry-first-case-and-older-ladder) ("choose batch counts to reach a visible serving total"). Level 1's cases, rules, tests and pins stay unchanged; this page names only what level 2 adds or changes, and [the level 1 definition](picnic-pantry.md) still holds everywhere it is silent.*

**Fun action and purpose.** Six friends are coming, so the blanket has **three** dish places and six cushions, two under each place. The three dish cards are the level 1 cards, but a card can now be tapped **more than once**: each tap makes one more batch of that dish, and its tokens hop out of the jars as before. The one-of-each menu that level 1 taught her to reach for **never fits** at this level; a menu that fits always makes one dish twice. The learning purpose is **counting batches against a shared supply**: a dish made twice needs twice its tokens, three batches' needs add up jar by jar, and which dish to double is a real choice with more than one right answer. It stays the study's third pleasure, choosing among feasible plans, and claims nothing about real cooking, quantities or nutrition.

## Overlap and identity

- **Pet Kitchen's *Scale every ingredient*** (the study's scaling home) multiplies one recipe by a ratio and checks the measures. Here no recipe is scaled and no ratio appears: a batch is one whole dish card, and the question is which **mix** of whole batches one pantry can cover. Two batches of Swirl are two Swirl places on the blanket, not a bigger Swirl.
- **Level 1** chooses a pair of different dishes. Level 2 keeps the cards, jars, trace, bell, *Another way?* and accounting, and changes only the number of places, the repeat tap and the cases. The meaningful action (pick dishes, watch the jars, ring the bell) is the same, so it extends the game rather than adding one (AGENTS: extend an existing game when the meaningful action is the same).
- **Monster Munch** counts one exact order at a time; **Market Stall** and **Lemonade Stand** keep money and stock. Neither appears here: every picnic starts from its own full pantry.

## The model (`logic.ts`)

- **Level-2 case:** the same shape as a level 1 `Case` (three ingredients in jar order, a pantry count each, three dishes with costs), plus **`batches: 3`**, the number of dish places. A case's dishes and costs are **level 1's own**, so every dish picture, name and cost already exists; only the pantry counts are new. Level 1 cases are `batches: 2` (or the field defaults to 2), and nothing about them changes.
- **Selection:** the ordered list of placed batches, each a dish index, **repeats allowed**, at most `batches` long. Twenty selections up to three batches long exist per case (as multisets: 1 empty, 3 of one, 6 of two, 10 of three).
- **`demand`, `remaining`, `shortages`, `allocation`** keep their level 1 meaning over this list. `allocation` follows **placement position**, not dish identity: the batch placed first is whole, and outlines sit beside the last batch a jar could not cover. (`game.ts` today finds a dish's tokens with `selection.indexOf(dish)`; with repeats it must index by place.)
- **`fits(selection)`:** `selection.length === batches` and nothing is short.
- **`repair(selection)`:** as level 1 (breadth-first over the twenty selections, one `add` or `putBack` or `lay`), with ties broken first by keeping the batches she placed earliest (`putBack` names the most recently placed batch that the target menu does not need), then by a menu she has not laid yet in this case, then by screen order; an `add` prefers a dish in every menu that fits. A batch she placed that the target needs fewer of counts as extra, so putting one of two Swirls back is a single edit.
- **`explain(selection)`:** for a full blanket that does not fit, each short ingredient (one or two, in jar order) with each placed batch's need, their sum and the pantry count.
- **`menuPhrase(selection)`:** the spoken menu, grouping repeats in first-placed order: "Swirl twice and Crunch", "Crunch, Apple Bowl and Swirl", "Plum Cup three times". Never a plural dish name ("two Pear Boats" reads badly).

### The cases (frozen)

Enumerated by a script on 2026-12-07 over every pantry of 2 to 6 per jar for each level 1 dish set; the rule tests repeat the enumeration over the ten full menus of each case. Costs are level 1's, in jar order.

| Case | Pantry (jar order) | Dishes and costs (level 1) | The two menus that fit, and what is left | One of each | Menus short on two jars |
| --- | --- | --- | --- | --- | --- |
| **A** | 2 berries, 2 oats, 6 apples | Swirl `(2, 1, 0)` · Crunch `(0, 1, 2)` · Apple Bowl `(1, 0, 2)` | Crunch twice and Apple Bowl, 1 berry left · Crunch and Apple Bowl twice, 1 oat left | needs 3 berries; the pantry has 2 | Swirl three times; Swirl twice and Crunch |
| **B** | 4 pears, 4 oats, 4 plums | Pear Boats `(2, 1, 0)` · Pear Crumble `(2, 2, 0)` · Plum Cup `(1, 0, 2)` | Pear Boats and Plum Cup twice, 3 oats left · Pear Crumble and Plum Cup twice, 2 oats left | needs 5 pears; the pantry has 4 | Pear Boats and Pear Crumble twice; Pear Crumble three times |
| **C** | 2 oranges, 2 oats, 5 bananas | Sunny Squares `(1, 2, 0)` · Banana Bites `(0, 1, 2)` · Orange Cups `(1, 0, 1)` | Banana Bites twice and Orange Cups, 1 orange left · Banana Bites and Orange Cups twice, 1 oat and 1 banana left | needs 3 oats; the pantry has 2 | Sunny Squares three times; Sunny Squares twice and Orange Cups; Banana Bites three times |
| **D** | 5 strawberries, 3 oats, 2 lemons | Berry Stack `(2, 1, 0)` · Lemon Twists `(1, 0, 2)` · Zesty Oats `(0, 1, 2)` | Berry Stack twice and Lemon Twists, 1 oat left · Berry Stack twice and Zesty Oats, 1 strawberry left | needs 4 lemons; the pantry has 2 | none |

What the four share, and what the tests assert of any level 2 case: each dish alone fits the pantry; **exactly two of the ten full menus fit**; **one of each does not fit**, short on exactly one jar; each menu that fits makes one dish twice and another once (no menu of one dish three times fits); the two menus leave different leftovers; every pantry count is 2 to 6 and every sum is at most six, inside `NUMBER_WORDS`. The cases come in two kinds, two each, so neither becomes a trick: in **A** and **C** both menus use the same two dishes and the choice is which one to double; in **B** and **D** both menus double the same dish and the choice is its partner. The one-of-each shortage is the first jar in A and B, the second in C and the third in D.

### Rounds

As level 1: two picnics, two different cases drawn with `ctx.rng` from the four level 2 cases, each with a seeded card order. Nothing carries between them.

## Level, band and range

| Level | Name (`describeLevel`) | Bands | What is new |
| --- | --- | --- | --- |
| 1 | Two dishes, one pantry | school, grown-up | Unchanged |
| 2 | Batches for six | school, grown-up | Three dish places for six friends; a card can be made more than once; the four cases above |

`LEVELS` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 2 } }`: the grown-up window has been `{ 1, 1 }` since 2026-11-29 (the level 1 page's "school only" default predates it), and both bands step up together so a grown-up is not left at level 1. `describeLevel` becomes level-specific (it ignores its argument today): level 2 reads "Batches for six: make a dish more than once so one pantry covers three dishes (about 9 and up)". Two smooth rounds step up from 1 to 2 and two struggling rounds step back, as `src/progress/difficulty.ts` already does. Saved levels and pins of 1 are untouched.

## Screen and controls

Everything is level 1's except:

- **Three dish places** on a wider blanket, each with **two cushions under it**, so the six seats are visibly three pairs and each batch fills one pair.
- **A card tap always adds one batch** to the first empty place, even of a dish already on the blanket, and the card **never dims**: it shows a small count badge (×2, ×3) while that dish has more than one batch. A second batch of a dish speaks `pantry.batch.times` ("Swirl twice takes four berries and two oats."), the multiplying moment; a first batch speaks `pantry.dish` as at level 1.
- **Putting back is a tap on a placed batch** (level 1 also allowed the dimmed card; a card tap now always adds). It takes that place's batch off, its tokens fly home, the later places slide left to close the gap, and the trace is redrawn true.
- **A full blanket:** a card tap wobbles the card and pulses the three placed batches with `pantry.batch.full`; free.
- **Jars hold up to six tokens** in a 3-by-2 stack inside the existing 140-unit glass (`JAR_SLOTS` grows from four slots to six, and the flight code's `Math.min(3, …)` clamp becomes `slots − 1`).
- **Tokens beside a dish** keep level 1's 50-unit spacing: the dearest dish costs four tokens, a 194-unit row inside a 220-unit place.
- **Layout** (`pantryLayout(w, h, upright, places)`; level 1 calls it with 2 and is unchanged; seats become `2 × places`). Proposed boxes, by center, checked on 2026-12-07 with `uprightProblems` at all four `UPRIGHT_VIEWS` (including the 768 × 1206 captioned view) and at 1024 × 768, 1366 × 768 and 1024 × 900, with every target counted at once (Next and *Another way?* included):
  - **Upright** (on the 768 × 1024 rectangle): jars 160 × 180 at x 200, 360 and 520, y 150; the **bell moves to the shelf's right end**, 150 units at (683, 150); places 230 × 230 at x 139, 384 and 629, y 450, on a blanket about 744 × 400; cushions under the places near y 600 (not targets); cards 236 × 150 at x 128, 384 and 640, y 760; *Another way?* and Next as level 1 (y 940).
  - **Sideways** (on 1024 × 768): jars, cards column, bell, *Another way?* and Next as level 1; places 220 × 230 at x 130, 365 and 600, y 400, on a blanket about 720 wide whose left part sits in the free band between Home (above y 210) and the guide (below y 598); cushions near y 550.
  - The build's layout test runs these same views for both place counts.
- **The trace stays visible and true** at level 2 (decided here, closing level 1's note that hiding it "is an option for rung 2 or later"): this level's new idea is the multiplied need, and the jars showing it is the lesson. A hidden-trace, predict-first rung stays a later proposal.

### Ringing the bell

- **Fewer than three batches:** a soft tick and `pantry.batch.need` ("Six friends need three dishes."), free.
- **A menu that fits:** six friends hop onto the cushions around exactly the three batches she placed (two Swirls are drawn as two Swirls), and the pet says what is left (`pantry.left`, level 1's line).
- **A full blanket that does not fit:** the boing, the short jar or jars and that ingredient's tokens and outlines beside every batch pulse together, and the pet says `pantry.batch.short` with the real numbers ("Swirl, Crunch and Apple Bowl need three berries together. The pantry has two."), or `pantry.batch.short-two` when two jars are short ("Swirl twice and Crunch need four berries and three oats together. The pantry has two and two."). The plan stays editable. **One miss.**

## Accounting, help and finishing

As level 1 (misses only on a full blanket that does not fit in a picnic's first pass; the `missOnRequest` hint cadence; the idle glow after 8 quiet seconds; Show a hint while laid glows Next and counts nothing), with one bound restated: every selection is **at most six edits** from a menu that fits (the deepest is three of one dish whose menus share none of it, three back and three on), so at most seven hints in a row (six edits and the bell) always carry a picnic to its finish, and that supported round earns the sticker. A hint naming a repeated dish glows the most recently placed batch of it (`pantry.hint-back`) or its card (`pantry.hint-add`).

*Another way?* is unchanged and unjudged; two menus are the **same** when they hold the same batches in any order (Crunch, Crunch, Apple Bowl equals Crunch, Apple Bowl, Crunch), which `sameMenu` must compare as multisets, not by `includes`.

## Speech (`voice.ts`)

Level 2's instruction and the lines that name four friends or two dishes get their own ids; every other line is level 1's.

- `pantry.batch.instruct` (repeated by the pet): "Six friends are coming. Pick three dishes the pantry can make. You can make a dish more than once."
- `pantry.batch.need`: "Six friends need three dishes."
- `pantry.batch.full`: "The blanket holds three dishes. Tap one to put it back."
- `pantry.batch.times`: "{dish} {times} takes {cost}." ({times} is "twice" or "three times"; {cost} the multiplied need, "four berries and two oats")
- `pantry.batch.short`: "{menu} need {sum} {ingredient} together. The pantry has {n}."
- `pantry.batch.short-two`: "{menu} need {sum} {ingredient} and {sum2} {ingredient2} together. The pantry has {n} and {n2}."

{menu} comes from `menuPhrase`. The value-word test (no best, better, healthy, waste, wrong, bad, yummy) reads the new lines too. The three slot-free lines (`pantry.batch.instruct`, `.need`, `.full`) play rendered clips; the three with slots play through device speech.

## How-to card (`howto.ts`)

Steps become level-scoped `LevelLine`s: level 1 keeps its three lines; level 2's are "Tap a dish card to make a batch; tap it again to make that dish twice. Each batch takes its tokens from the jars.", "Tap a dish on the blanket to put that batch back. Tap a jar to hear what is left." and level 1's bell line. The goal line gains nothing level-specific ("Choose dishes that one pantry of three jars can cover…" holds for both). The note keeps level 1's wording.

## Rule tests (`logic.test.ts`)

Level 1's tests stay. Level 2 adds:

1. Each frozen level 2 case matches its table row: the two menus that fit, their leftovers, the one-of-each shortage and the menus short on two jars.
2. The shared properties above hold for all four, including the two kinds (A and C share both dishes; B and D share the doubled dish).
3. For all twenty selections of every case, `demand`, `remaining`, `shortages` and `allocation` agree; `allocation` gives the earlier-placed batch its tokens first whatever the dish.
4. From every selection, following `repair` reaches `lay` on a menu that fits in at most six edits, and once it starts adding it adds only batches of its target, so a full blanket it reaches always fits.
5. `explain` on every full menu that does not fit lists one or two jars, with needs that sum to `demand` and the pantry count; `menuPhrase` groups repeats ("Swirl twice and Crunch") for every placement order.
6. `sameMenu` treats menus as multisets; with a menu laid, `repair` from empty leads to the other menu.
7. The layout fits every target at each upright view and the three sideways windows for two and for three places, and places stay on the blanket with `2 × places` seats.
8. Level 1's four cases and every level 1 test are unchanged (`batches` 2).

## Ghost finger, sticker and the rest

- **`autotouch()`** at level 2: taps the doubled dish's card twice when the case's menus share it (B, D) or the first card in both menus twice (A, C), then the partner, the bell and Next. It never rings a menu that does not fit.
- **Sticker:** unchanged (a basket with two of a case's dishes).
- **Co-play** and **off-screen** lines hold at both levels. Couch, journal and creations: none, as level 1.

## Build and check tier

New levels on an existing interaction **plus a changed tap** (a card adds a repeat batch and never puts back): typecheck, the game's rule tests, `npm test` because the how-to and voice barrels change (`node scripts/content-barrels.mjs`), **one** filtered browser play of the `pantry` case at level 2 (one bell on one of each, a hint, *Another way?* to the other menu, both picnics to the finish) with one upright screenshot, and `fingerdemo` at level 2. `npm run build` only if shared files change.

### Expected files

`src/games/picnic-pantry/{logic,logic.test,game,art,voice,howto,index}.ts`; the generated barrels; the `pantry` browser case; `docs/games/picnic-pantry.md` and the generated game docs; this page's status line; a verification entry.

## Open decisions

Each has a default the build uses; none blocks the build.

1. **Six friends only.** Default: every level 2 picnic is three batches. Alternative: a later rung mixes four- and six-friend picnics, or a dish card that serves three, so the serving total itself must be reached by counting (that wants its own definition and layout).
2. **Bell placement upright.** Default: the shelf's right end, so all three places fit across the blanket. Alternative: a narrower bell beside the cards' row, if the playtest finds the shelf corner far from the thumb.
3. **Count badge.** Default: ×2 and ×3 on the card. Alternative: small stacked bowls behind the card, if a badge reads as a price.
