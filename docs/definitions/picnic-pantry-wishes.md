# Picnic Pantry, level 3: Two wishes (definition)

**Status:** defined 2026-12-08 ([PR #2985](https://github.com/rjdunlap/neo/pull/2985)); **built 2026-12-08** ([PR #2989](https://github.com/rjdunlap/neo/pull/2989)) as below, with two build choices: `explain` keeps its level 1 shape and a new `reasonFor` gives the single reason (a missed wish or a shortage), and the slot-free instruction first shipped as `pantrywish.instruct` on device speech; it was renamed to `pantry.wish.instruct` and its clip rendered 2026-12-08 ([PR #3000](https://github.com/rjdunlap/neo/pull/3000)).

*Game `picnic-pantry` · `school` and `grownup` (`{ 1, 3 }` each) · from rung 3 of [Picnic Pantry's What comes next](picnic-pantry.md#what-comes-next) and the [cooking study's older ladder](../deep-dives/subjects/cooking-recipes.md#picnic-pantry-first-case-and-older-ladder) ("combine two explicit pictured guest preferences while preserving alternatives"). Levels 1 and 2, their cases, tests and pins stay unchanged; this page names only what level 3 adds or changes, and [the level 1 definition](picnic-pantry.md) still holds everywhere it is silent.*

**Fun action and purpose.** Four friends are coming again, and two of them have a wish: each one sits beside the blanket with a thought bubble holding one ingredient ("Bear would like something with oats"). There are now **four** dish cards, and each card carries exactly one of the two wished ingredients, so no single dish can keep both wishes. She picks two different dishes as at level 1, the jars show the trace as before, and the bell lays the picnic only when both wishes are kept **and** the pantry covers both dishes. The learning purpose is **combining two conditions with a shared supply while keeping alternatives**: one wish alone allows several menus, two wishes need one dish for each, and the pantry then rules out one of them, yet two menus always remain. It is still the study's third pleasure, choosing among feasible plans, and claims nothing about real cooking, food or nutrition.

## Overlap and identity

- **Level 1** chooses two of three dishes against the pantry alone; **level 2** multiplies batches. Level 3 keeps level 1's two places, distinct dishes, trace, bell, *Another way?* and accounting, and adds one card and one kind of condition. The meaningful action (pick dishes, watch the jars, ring the bell) is the same, so it extends the game (AGENTS: extend an existing game when the meaningful action is the same).
- **Monster Munch** fills a stated order exactly; here a wish is met by **any** dish that uses the ingredient, in any amount, and nothing is counted to a target.
- **Logic games with clues** (Truth Bridge, Jar Clues) combine statements to find one answer. Here the conditions never narrow to one: every case keeps **two** menus, and the second is welcomed by *Another way?* as at level 1.
- **Dietary needs are not this.** A wish is always a positive "would like something with …". No friend "can't have", "doesn't eat", is allergic to or avoids anything, and nothing at any level codes a dietary need as a puzzle constraint without the separate review the study names ([anchors and evidence limits](../deep-dives/subjects/cooking-recipes.md#anchors-opened-and-evidence-limits)).

## The model (`logic.ts`)

- **Level-3 case:** level 1's shape with **four dishes** (`dishes` becomes `readonly Dish[]`, three at levels 1–2, four here) and **`wishes: readonly [number, number]`**, the two wished jars in jar order. The third jar is the **unwished jar**. The jars keep each case's level 1 ingredient trio, so every token and jar picture already exists; the dishes are new (names, shapes and costs below), drawn by `dishArt` from their shape and cost like every existing dish.
- **Selection:** as level 1, two different dishes at most, in placement order. A case has eleven selections: empty, four singles, six pairs. `PAIRS` becomes the pairs over the case's dish count (`pairsOf(c)`: three for three dishes, six for four); `fullMenus` uses it.
- **`demand`, `remaining`, `shortages`, `allocation`** keep their level 1 meaning.
- **`wishKept(c, sel, w)`:** true when some placed dish's cost for jar `wishes[w]` is above zero. **`missedWishes(c, sel)`** lists the wishes no placed dish keeps.
- **`fits(c, sel)`:** level 1's rule (both places filled, nothing short) and, when the case has wishes, `missedWishes` is empty. Every menu that fits is accepted; leftovers are not scored.
- **`repair`:** level 1's breadth-first search over the eleven selections with level 1's tie-breaks (keep the dish placed earlier, prefer a menu not laid yet in this case, then screen order; an `add` prefers the dish in every menu that fits). Every selection is **at most three edits** from a menu that fits: the deepest is the dish that is in no menu that fits, alone on the blanket (put it back, add the shared dish, add a partner).
- **`explain(c, sel)`** on a full blanket that does not fit returns **exactly one reason** in every frozen case: either `{ wish: w }` (neither dish uses that wished ingredient) or level 1's single shortage.

### The cases (frozen)

Enumerated by a script on 2026-12-08 over every set of four dishes (each using two ingredients, 2 to 4 tokens) and every pantry of 2 to 6 per jar, keeping cases where exactly two pairs fit, every other pair fails for exactly one reason, both wishes and the pantry each rule out a pair, and no dish uses both wished ingredients; the rule tests repeat the check over each case's six pairs. Costs are in jar order.

| Case | Jars and pantry | Wishes (unwished jar) | Dishes, shapes and costs | The two menus that fit, and what is left | Misses a wish | Short |
| --- | --- | --- | --- | --- | --- | --- |
| **A** | 3 berries, 2 oats, 4 apples | berries, oats (apples) | **Apple Nests** bowl `(0, 1, 1)` · **Apple Tower** stack `(0, 1, 3)` · **Rosy Cups** cup `(1, 0, 2)` · **Berry Boats** boat `(2, 0, 2)` | Apple Nests + Rosy Cups, 2 berries, 1 oat and 1 apple left · Apple Nests + Berry Boats, 1 berry, 1 oat and 1 apple left | Apple Nests + Apple Tower (no berries) · Rosy Cups + Berry Boats (no oats) | Apple Tower + Rosy Cups, Apple Tower + Berry Boats: 5 apples, the pantry has 4 |
| **B** | 4 pears, 2 oats, 3 plums | oats, plums (pears) | **Pear Bites** square `(1, 1, 0)` · **Plum Boats** boat `(2, 0, 1)` · **Plum Bowl** bowl `(2, 0, 2)` · **Pear Tower** stack `(3, 1, 0)` | Pear Bites + Plum Boats, 1 pear, 1 oat and 2 plums left · Pear Bites + Plum Bowl, 1 pear, 1 oat and 1 plum left | Pear Bites + Pear Tower (no plums) · Plum Boats + Plum Bowl (no oats) | Plum Boats + Pear Tower, Plum Bowl + Pear Tower: 5 pears, the pantry has 4 |
| **C** | 2 oranges, 4 oats, 3 bananas | oranges, bananas (oats) | **Banana Squares** square `(0, 2, 1)` · **Banana Stack** stack `(0, 2, 2)` · **Orange Drops** cup `(1, 1, 0)` · **Sunny Crumble** bowl `(1, 3, 0)` | Banana Squares + Orange Drops, 1 orange, 1 oat and 2 bananas left · Banana Stack + Orange Drops, 1 orange, 1 oat and 1 banana left | Banana Squares + Banana Stack (no oranges) · Orange Drops + Sunny Crumble (no bananas) | Banana Squares + Sunny Crumble, Banana Stack + Sunny Crumble: 5 oats, the pantry has 4 |
| **D** | 4 strawberries, 3 oats, 2 lemons | oats, lemons (strawberries) | **Lemon Cups** cup `(1, 0, 1)` · **Berry Squares** square `(2, 1, 0)` · **Berry Crumble** bowl `(2, 2, 0)` · **Lemon Boats** boat `(3, 0, 1)` | Lemon Cups + Berry Squares, 1 strawberry, 2 oats and 1 lemon left · Lemon Cups + Berry Crumble, 1 strawberry, 1 oat and 1 lemon left | Lemon Cups + Lemon Boats (no oats) · Berry Squares + Berry Crumble (no lemons) | Berry Squares + Lemon Boats, Berry Crumble + Lemon Boats: 5 strawberries, the pantry has 4 |

What the four share, and what the tests assert of any level 3 case: each dish alone fits the pantry; each dish uses exactly one wished ingredient, two dishes per wish; **exactly two of the six pairs fit**, and they share one dish; the two pairs made of one wish's dishes each miss the other wish and fit the pantry; the other two pairs keep both wishes and are short on the unwished jar only; the two menus leave different leftovers; every pantry count is 2 to 6, every dish costs 2 to 4 tokens and every sum is at most six, inside `NUMBER_WORDS`. In every case one dish (Apple Tower, Pear Tower, Sunny Crumble, Lemon Boats) is in no menu that fits.

**Known pattern.** With no dish keeping both wishes and a single reason per wrong pair, the shortage always falls on the unwished jar. The unwished jar is the third in A, the first in B and D and the second in C, so no screen position works as a trick, and the jars show the shortage before the bell anyway. A later rung can break the pattern ([decision 3](#open-decisions)).

### Rounds

As level 1: two picnics, two different cases drawn with `ctx.rng` from the four level 3 cases, each with a seeded card order (24 orders of four). The two wishing friends are a seeded choice of two of the four guests (`GUESTS`' first four: cat, duck, bear, bunny), the first wishing for the earlier wished jar. Nothing carries between picnics.

## Level, band and range

| Level | Name (`describeLevel`) | Bands | What is new |
| --- | --- | --- | --- |
| 1 | Two dishes, one pantry | school, grown-up | Unchanged |
| 2 | Batches for six | school, grown-up | Unchanged |
| 3 | Two wishes | school, grown-up | Four dish cards, two friends' wishes, the four cases above |

`LEVELS` becomes `{ school: { min: 1, max: 3 }, grownup: { min: 1, max: 3 } }`. Level 3 reads "Two wishes: two friends each wish for a fruit or oats; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up)". Two smooth rounds at level 2 step up to 3, two struggling rounds step back, as `src/progress/difficulty.ts` does already. Saved levels and pins of 1 and 2 are untouched.

Level 3 follows level 2 in the ladder although it returns to two places: it adds a second kind of condition, which is the harder idea, and it does not need repeats.

## Screen and controls

Everything is level 1's except:

- **Four dish cards.** A tap places a dish as at level 1; the card dims while its dish is placed, and a tap on a placed dish or its dimmed card puts it back. A tap on a third card with both places full is level 1's free wobble.
- **Two wishing friends** wait beside the blanket from the start, each a guest critter with a thought bubble holding one token picture (the wished ingredient's own shape, so colour is never the only cue). A tap on a friend speaks the wish (`pantry.wish.friend`); it is never a wrong answer. **A kept wish shows:** while a placed dish uses the wished ingredient, a small heart sits on the bubble; it goes when that dish goes back. Like the jars, it is the truth of the plan, not a verdict, and nothing turns red or sounds before the bell ([decision 2](#open-decisions)).
- **Laid:** the two wishing friends hop to their cushions with the other two, the bubbles turn to hearts, and the pet says what is left (`pantry.left`, level 1's line).
- **Layout** (`pantryLayout(w, h, upright, places, cards)`; levels 1 and 2 call it unchanged). Proposed boxes, by center, checked on 2026-12-08 with `uprightProblems` at all four `UPRIGHT_VIEWS` (including the 768 × 1206 captioned view) and at 1024 × 768, 1366 × 768 and 1024 × 900, with every target counted at once (wishing friends, Next and *Another way?* included):
  - **Upright** (on the 768 × 1024 rectangle): jars as level 2 (160 × 180 at x 200, 360 and 520, y 150) with the **bell at the shelf's right end** (150 units at (683, 150)); the blanket and two places as level 1 (places 220 × 230 at x 185 and 415, y 455); the **wishing friends** 140 × 140 at (680, 380) and (680, 540), right of the blanket; **four cards in two rows of two**, 340 × 130 at x 192 and 576, y 700 and 840; *Another way?* and Next as level 1 but lower, at y 965 (they were at y 940, where the second row of cards now ends at 905).
  - **Sideways** (on 1024 × 768): jars, blanket and places as level 1; **four cards** 236 × 130 in the right column at y 95, 235, 375 and 515; the **bell** 140 units at (885, 675), below them; the **wishing friends** 130 × 130 at (85, 320) and (85, 490), in the free band left of the blanket between Home (above y 210) and the guide (below y 598); *Another way?* and Next as level 1.
  - **Cards keep their layout:** `cardArt` draws for 236 × 150 with the picture at the left and the name in the 132-unit strip right of it (widened by the [2026-12-08 phone check](../device-checks/2026-12-08.md), which found long names squeezed to 9.5 px upright). Level 3 keeps that arrangement: upright cards are wider (340), so the name strip can grow and stay over 10 px; sideways cards are 20 units shorter (130), which the picture, name, token row and cushions fit (they span about 118 units). A single upright row of four (180 wide each) also passes the target check but would squeeze the names again, so it is not used. The build's layout test runs these views for levels 1, 2 and 3.

### Ringing the bell

- **Fewer than two dishes:** level 1's soft tick and `pantry.need-two`, free.
- **A menu that fits:** laid, as above.
- **A pair that misses a wish:** the boing, the friend's bubble and both placed dishes bounce, and the pet says `pantry.wish.miss` ("Bear would like something with oats. Rosy Cups and Berry Boats have no oats."). The plan stays editable. **One miss.**
- **A pair that is short:** level 1's boing, pulse and `pantry.short` with the real numbers. **One miss.**

## Accounting, help and finishing

As level 1: misses only on a full blanket that does not fit in a picnic's first pass; the `missOnRequest` hint cadence; the idle glow after 8 quiet seconds counts as a hint; *Show a hint* while laid glows Next and counts nothing. A hint is one `repair` step named by level 1's lines (`pantry.hint-back`, `pantry.hint-add`, `pantry.hint-lay`). With at most three edits, four hints in a row (three edits and the bell) always carry a picnic to its finish, and that supported round earns the sticker. *Another way?* is unchanged and unjudged; a pair that misses a wish there gets the wish explanation, counted as nothing.

## Speech (`voice.ts`)

Level 1's lines hold (four friends, two dishes). Level 3 adds three, under `pantry.wish.*`:

- `pantry.wish.instruct` (repeated by the pet): "Four friends are coming, and two of them have a wish. Pick two dishes that keep both wishes and that the pantry can make."
- `pantry.wish.friend`: "{friend} would like something with {ingredient}."
- `pantry.wish.miss`: "{friend} would like something with {ingredient}. {first} and {second} have no {ingredient}."

{friend} is the guest's spoken name ("Bear", "Bunny"); {ingredient} the many-form word (`INGREDIENT_WORDS`). The value-word test (no best, better, healthy, waste, wrong, bad, yummy) reads the new lines, and also checks that no `pantry.wish.*` line says can't, allergic, avoid or never. **Clips:** `pantry.wish.instruct` is the one slot-free line; the voice-clips test wants a rendered clip for every slot-free `pantry.*` line, so the build renders it, or, if its session cannot run the voice script, ships the line under a temporary id outside `pantry.*` (`pantrywish.instruct`) on device speech and queues a rename-and-render line, as level 2 did ([PR #2922](https://github.com/rjdunlap/neo/pull/2922)). The two slotted lines play through device speech.

## How-to card (`howto.ts`)

Level 3's `LevelLine`s: "Two friends have a wish. Tap a friend to hear it.", "Tap two dishes. Each wish needs a dish with that fruit or oats, and the jars must cover both." and level 1's bell line. The goal and note keep their wording.

## Rule tests (`logic.test.ts`)

Levels 1 and 2's tests stay. Level 3 adds:

1. Each frozen level 3 case matches its table row: the two menus that fit and their leftovers, the two pairs that miss a wish and which wish, the two short pairs and their numbers.
2. The shared properties above hold for all four, including one reason per wrong pair, no dish with both wished ingredients and the dish in no menu that fits.
3. For all eleven selections of every case, `demand`, `remaining`, `shortages`, `missedWishes` and `fits` agree.
4. From every selection, following `repair` reaches `lay` on a menu that fits in at most three edits.
5. `explain` on each wrong pair returns exactly the reason in the table.
6. With a menu laid, `repair` from empty leads to the other menu.
7. The layout fits every target at each upright view and the three sideways windows for levels 1, 2 and 3; places stay on the blanket.
8. `makeRound(rng, 3)` gives two different level 3 cases, card orders that are permutations of four dishes, and two different wishing guests.
9. Levels 1 and 2's cases and tests are unchanged.

## Ghost finger, sticker and the rest

- **`autotouch()`** at level 3: taps a wishing friend, then the shared dish's card, a partner, the bell and Next. It never rings a pair that does not fit.
- **Sticker** (a basket with two of a case's dishes), **co-play** and **off-screen** lines hold. A co-play variant for level 3 is optional: "One of you makes a wish; the other finds two dishes that keep it."
- Couch, journal and creations: none, as level 1.

## Build and check tier

New levels on an existing interaction **plus a new element** (wishing friends and a fourth card): typecheck, the game's rule tests, `npm test` because the how-to and voice barrels change (`node scripts/content-barrels.mjs`), **one** filtered browser play of the `pantry` case at level 3 (one bell on a pair that misses a wish, one on a short pair, a hint, *Another way?* to the other menu, both picnics to the finish) with one upright screenshot, and `fingerdemo` at level 3. `npm run build` only if shared files change.

### Expected files

`src/games/picnic-pantry/{logic,logic.test,game,art,voice,howto,index}.ts`; the generated barrels; the `pantry` browser case; `docs/games/picnic-pantry.md` and the generated game docs; this page's status line; a verification entry.

## Open decisions

Each has a default the build uses; none blocks the build.

1. **Who wishes.** Default: a seeded two of the four guests each picnic. Alternative: the companion always wishes first, if a playtest shows a pet's wish is easier to remember.
2. **The kept-wish heart.** Default: shown live, like the jars, so nothing is hidden at this level. Alternative: shown only after the bell, if playtests find the hearts turn the puzzle into lighting both up without looking at the jars.
3. **The unwished-jar pattern.** Default: accepted at this level (see *Known pattern*). The later rung is [level 4, *One dish for both*](picnic-pantry-both.md), defined 2026-12-09: one dish keeps both wishes, so a shortage can fall on a wished jar and a single dish can be the right first pick.
4. **Upright cards.** Default: two rows of two, 340 × 130, with Next and *Another way?* lowered to y 965. Alternative: one row of four if a playtest finds two rows hard to scan, which needs the card redrawn with the name under the picture so it stays over 10 px.
