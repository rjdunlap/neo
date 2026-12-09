# Picnic Pantry, level 4: One dish for both (definition)

**Status:** defined 2026-12-09 ([PR #3066](https://github.com/rjdunlap/neo/pull/3066)); **built 2026-12-09** ([PR #3069](https://github.com/rjdunlap/neo/pull/3069)) as below.

*Game `picnic-pantry` · `school` and `grownup` (`{ 1, 4 }` each) · from [Two wishes](picnic-pantry-wishes.md#open-decisions)' decision 3, its later rung. Levels 1 to 3, their cases, tests and pins stay unchanged; this page names only what level 4 adds or changes, and [the level 3 definition](picnic-pantry-wishes.md) still holds everywhere it is silent.*

**Numbering.** This level is a second step on the study's rung 3 (combine two pictured preferences), not the study's rung 4. The [level 1 definition's What comes next](picnic-pantry.md#what-comes-next) lists rung 4 as "revise one changed pantry item"; that rung, when defined, becomes level 5 or later.

**Fun action and purpose.** The same four friends, two wishes and four dish cards as level 3, with one change: **one dish now keeps both wishes**. It uses both wished ingredients, so placing it lights both hearts at once, and that makes it a tempting first pick. But it draws on the two wished jars, so with most partners the pantry runs short **on a wished jar**. Each case keeps exactly two menus: the dish that keeps both wishes with its one partner, or two one-wish dishes, one for each friend. The learning purpose is **seeing that a condition can be met two ways, and that meeting it the quick way still has to fit the shared supply**. At level 3 the wishes and the pantry pull on different jars; here they meet on the same jars. It is still the study's third pleasure, choosing among feasible plans, and claims nothing about real cooking, food or nutrition.

## Overlap and identity

- **Level 3** forbids a dish that keeps both wishes, so every shortage falls on the unwished jar ([its known pattern](picnic-pantry-wishes.md#the-cases-frozen)). Level 4 keeps every element of level 3's screen, voice and accounting and changes only the cases. The meaningful action is the same, so it extends the game rather than adding a mode.
- **Dietary needs are still not this.** A wish is always a positive "would like something with …", as level 3 sets out.

## The model (`logic.ts`)

- **Level 4 case:** level 3's shape (four dishes, `wishes: readonly [number, number]`, level 1's ingredient trio for each case letter) in a new array **`BOTH_CASES`**. Exactly one dish, the **both-wish dish**, uses both wished ingredients and nothing from the unwished jar; the other three each use one wished ingredient and the unwished one.
- **`casesFor`** gains a `level >= 4` branch returning `BOTH_CASES`; level 3 keeps `WISH_CASES`.
- **Unchanged:** `demand`, `remaining`, `shortages`, `wishKept`, `missedWishes`, `fits`, `pairsOf`, `allocation`, `explain`, `reasonFor`, `makeRound` (the wishers are drawn the same way whenever a case has wishes) and `pantryLayout` with four cards. `wishKept` already counts a dish that uses both wished ingredients as keeping both.
- **`repair`:** unchanged. Every dish is in exactly one menu that fits, so every selection is **at most two edits** from a menu that fits (a wrong pair: put one dish back, then add the dish that completes the menu of the one kept). From an empty blanket both menus are two adds; no dish is in every menu, so level 1's tie-breaks pick by *not laid yet*, then screen order ([decision 2](#open-decisions)).

### The cases (frozen)

Enumerated by a script on 2026-12-09 for each ingredient trio and wish pair, over every set of four dishes (each using two ingredients, 2 to 4 tokens) and every pantry of 2 to 6 per jar. It kept the sets where exactly one dish uses both wished ingredients, each dish alone fits the pantry, exactly two of the six pairs fit, the two menus share no dish and exactly one of them holds the both-wish dish, every other pair fails for exactly one reason, at least one pair with the both-wish dish is short on a wished jar, at least one pair is short on the unwished jar, and the two menus leave different leftovers. That gave 56 sets for each wish pair; the four below were picked for pantries that differ between cases. A second script checked the chosen four for every property in this section and that no dish name repeats one from levels 1 to 3. Costs are in jar order; the both-wish dish is listed first.

| Case | Jars and pantry | Wishes (unwished jar) | Dishes, shapes and costs | The two menus that fit, and what is left | Misses a wish | Short |
| --- | --- | --- | --- | --- | --- | --- |
| **A** | 2 berries, 3 oats, 4 apples | berries, apples (oats) | **Orchard Cups** cup `(1, 0, 2)` · **Apple Crisp** square `(0, 1, 3)` · **Oat Nests** bowl `(0, 2, 1)` · **Berry Rafts** boat `(2, 2, 0)` | Orchard Cups + Oat Nests, 1 berry, 1 oat and 1 apple left · Apple Crisp + Berry Rafts, 1 apple left | Apple Crisp + Oat Nests (no berries) | Orchard Cups + Apple Crisp: 5 apples, the pantry has 4 · Orchard Cups + Berry Rafts: 3 berries, the pantry has 2 · Oat Nests + Berry Rafts: 4 oats, the pantry has 3 |
| **B** | 3 pears, 2 oats, 4 plums | pears, oats (plums) | **Pear Pancakes** stack `(2, 1, 0)` · **Plum Crumble** bowl `(0, 2, 2)` · **Purple Cups** cup `(1, 0, 3)` · **Pear Sails** boat `(2, 0, 1)` | Pear Pancakes + Purple Cups, 1 oat and 1 plum left · Plum Crumble + Pear Sails, 1 pear and 1 plum left | Purple Cups + Pear Sails (no oats) | Pear Pancakes + Plum Crumble: 3 oats, the pantry has 2 · Pear Pancakes + Pear Sails: 4 pears, the pantry has 3 · Plum Crumble + Purple Cups: 5 plums, the pantry has 4 |
| **C** | 4 oranges, 3 oats, 2 bananas | oats, bananas (oranges) | **Banana Bars** square `(0, 2, 1)` · **Orange Bake** bowl `(1, 2, 0)` · **Tropic Boats** boat `(2, 0, 2)` · **Orange Tower** stack `(3, 1, 0)` | Banana Bars + Orange Tower, 1 orange and 1 banana left · Orange Bake + Tropic Boats, 1 orange and 1 oat left | Orange Bake + Orange Tower (no bananas) | Banana Bars + Orange Bake: 4 oats, the pantry has 3 · Banana Bars + Tropic Boats: 3 bananas, the pantry has 2 · Tropic Boats + Orange Tower: 5 oranges, the pantry has 4 |
| **D** | 3 strawberries, 4 oats, 2 lemons | strawberries, lemons (oats) | **Sunrise Cups** cup `(2, 0, 1)` · **Lemon Squares** square `(0, 2, 2)` · **Berry Porridge** bowl `(1, 3, 0)` · **Jam Boats** boat `(2, 1, 0)` | Sunrise Cups + Berry Porridge, 1 oat and 1 lemon left · Lemon Squares + Jam Boats, 1 strawberry and 1 oat left | Berry Porridge + Jam Boats (no lemons) | Sunrise Cups + Lemon Squares: 3 lemons, the pantry has 2 · Sunrise Cups + Jam Boats: 4 strawberries, the pantry has 3 · Lemon Squares + Berry Porridge: 5 oats, the pantry has 4 |

What the four share, and what the tests assert of any level 4 case: exactly one dish uses both wished ingredients and nothing from the unwished jar; each dish alone fits the pantry; **exactly two of the six pairs fit**, they share no dish, and exactly one holds the both-wish dish; the other four pairs each fail for exactly one reason; the two menus leave different leftovers; every pantry count is 2 to 6, every dish costs 2 to 4 tokens and every sum is at most five, inside `NUMBER_WORDS`. No dish is left out of every menu, unlike level 3.

**Known pattern.** All four cases have the same shape. Of the three pairs with the both-wish dish, one fits and two are short, one on each wished jar. Of the three pairs without it, one fits, one misses a wish (the two dishes for the same wish) and one is short on the unwished jar. So a shortage on a wished jar only ever comes with the both-wish dish. The unwished jar is the second in A, the third in B, the first in C and the second in D, and the jars show every shortage before the bell, so the pattern is a regularity to notice rather than a trick. Varying it is [decision 3](#open-decisions).

### Rounds

As level 3: two picnics, two different cases drawn with `ctx.rng` from the four level 4 cases, each with a seeded card order, and a seeded two of the four guests as the wishing friends, the first wishing for the earlier wished jar.

## Level, band and range

| Level | Name (`describeLevel`) | Bands | What is new |
| --- | --- | --- | --- |
| 1 to 3 | As before | school, grown-up | Unchanged |
| 4 | One dish for both | school, grown-up | One dish keeps both wishes; the four cases above |

`LEVELS` becomes `{ school: { min: 1, max: 4 }, grownup: { min: 1, max: 4 } }`. Level 4 reads "One dish for both: one dish can keep both friends' wishes; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up)". Two smooth rounds at level 3 step up to 4 and two struggling rounds step back, as `src/progress/difficulty.ts` does already. Saved levels and pins of 1 to 3 are untouched.

## Screen, controls and speech

Everything is level 3's: the four-card layout, the two wishing friends with live hearts, the bell's outcomes (`pantry.need-two`, `pantry.wish.miss`, `pantry.short` with the real numbers), laid, *Another way?* and Next. With the both-wish dish placed, both hearts show at once; that is the truth of the plan, as at level 3.

- **Speech (`voice.ts`):** no new line. The pet repeats `pantry.wish.instruct` ("Four friends are coming, and two of them have a wish. Pick two dishes that keep both wishes and that the pantry can make."), which is still exactly true, so **no new clip** is needed. A shortage on a wished jar is spoken by `pantry.short` like any other.
- **How-to card (`howto.ts`):** level 3's steps with one added after the dish step, scoped `from: 4`: "One dish may keep both wishes. Look at the jars too." The goal, finish and note keep their wording. Run `node scripts/content-barrels.mjs` after the change.

## Accounting, help and finishing

As level 3, with a shorter path: misses only on a full blanket that does not fit in a picnic's first pass; a hint is one `repair` step named by level 1's lines. With at most two edits, **three hints in a row** (two edits and the bell) always carry a picnic to its finish, and that supported round earns the sticker. *Another way?* is unchanged and unjudged.

## Rule tests (`logic.test.ts`)

Levels 1 to 3's tests stay; level 3's "no dish uses both wished ingredients" check stays scoped to `WISH_CASES`. Level 4 adds:

1. Each frozen level 4 case matches its table row: the two menus that fit and their leftovers, the pair that misses a wish and which wish, the three short pairs and their numbers.
2. The shared properties above hold for all four, including one both-wish dish, one reason per wrong pair, disjoint menus with the both-wish dish in exactly one, and at least one shortage on a wished jar.
3. From every selection of every case, following `repair` reaches `lay` on a menu that fits in at most two edits.
4. `reasonFor` on each wrong pair returns exactly the reason in the table, including a wished jar's shortage.
5. With a menu laid, `repair` from empty leads to the other menu.
6. `makeRound(rng, 4)` gives two different level 4 cases, card orders that are permutations of four dishes, and two different wishing guests.
7. No level 4 dish name repeats a name from levels 1 to 3.

## Ghost finger, sticker and the rest

- **`autotouch()`** at level 4: as level 3, taps a wishing friend, then the cards of the menu `repair` leads to, the bell and Next. It never rings a pair that does not fit.
- **Sticker**, **co-play** and **off-screen** lines hold. Couch, journal and creations: none.

## Build and check tier

New levels on an existing interaction: typecheck, the game's rule tests, `npm test` because the how-to barrel changes (`node scripts/content-barrels.mjs`), **one** filtered browser play of the `pantry` case at level 4 (one bell on a pair short on a wished jar, a hint, *Another way?* to the other menu, both picnics to the finish) and `fingerdemo` at level 4. `npm run build` only if shared files change. No voice clip.

### Expected files

`src/games/picnic-pantry/{logic,logic.test,howto}.ts` (`game.ts` reads the card count and wishes from the case and `index.ts` reads `LEVELS` and `describeLevel` from `logic.ts`, so neither should need a change); the generated barrels; the `pantry` browser case; `docs/games/picnic-pantry.md` and the generated game docs; this page's status line; a verification entry.

## Open decisions

Each has a default the build uses; none blocks the build.

1. **The instruction.** Default: level 3's `pantry.wish.instruct`, unchanged, with the new idea on the how-to card only. Alternative: a level 4 line ("One dish might keep both wishes …") with its own clip, if a playtest shows players never try the both-wish dish.
2. **The first hint from an empty blanket.** Default: level 1's tie-breaks, so it follows screen order between the two menus. Alternative: prefer the menu with the both-wish dish, which would need a new tie-break in `repair`.
3. **The pattern.** Default: accepted at this level (see *Known pattern*). Alternative: a later case set where a pair without the both-wish dish is short on a wished jar too.
