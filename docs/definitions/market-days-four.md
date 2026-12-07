# Market Days, level 4: Four days (definition)

**Defined 2026-12-07, built 2026-12-07** ([game page](../games/market-days.md); the build changed the hint and the dead-end line, see the game page's design notes). Grown-up level 4, *Four days*, from the [first definition](market-days.md#open-decisions)'s open decision ("a four-day map would be the natural level 4"). Level 4 is the next free level ID; levels 1–3 and the `fair` map are unchanged. Docs only: no code, no save field.

## Why this rung

Levels 1–3 use one map whose minimum is three days, shown by a triangle of towns that are all a day apart. A day's walk includes diagonal steps, so four towns in a square are all a day apart too, and that square needs **four** days. Level 4 brings that square onto a new, larger map. The learning is the same as level 3, one size up: a group of towns that are all neighbours sets the fewest days, and once a few towns are set, each further town is decided by the days its neighbours already hold.

## What the search found (and why level 4 has set towns)

The first definition asked for "its own exhaustive uniqueness" test, meaning one answer up to which banner is which, as `fair` has with three days. An exhaustive search over the 5 × 4 lattice ruled that out. It checked every connected map of 8 to 12 towns in which each town has at least two paths and at least one square of four. **None has a unique four-day answer.** With four days there are always several different partitions. So level 4 cannot be "start from nothing and any legal finish is the answer". It follows level 1's pattern instead: some towns start with their days, and those make the finish unique.

The same search, restricted to maps with exactly one square, spanning all five columns and all four rows, with four towns set and every other town decided by a chain of forced towns, ranked the results by the length of that chain. The map below gives the longest chain (six steps, exactly one forced town at each step). It was picked from the 149 ten-town results.

## The new map, `crossroads` (`logic.ts`)

Ten towns on the same 5 × 4 lattice as `fair`, written as `(x, y)` with indexes 0 to 9:

`(0,0) (1,0) (2,0) (3,0) (1,1) (2,1) (4,1) (2,2) (3,2) (2,3)`

```
y0   0  1  2  3  .
y1   .  4  5  .  6
y2   .  .  7  8  .
y3   .  .  9  .  .
```

The neighbour rule is unchanged (lattice distance squared at most 2), so the pairs are derived, not stored. **Facts pinned by test** (each checked by exhaustive enumeration while writing this definition, the same for all four mirrors):

- **18 neighbour pairs**: 0-1, 0-4, 1-2, 1-4, 1-5, 2-3, 2-4, 2-5, 3-5, 3-6, 4-5, 4-7, 5-7, 5-8, 6-8, 7-8, 7-9, 8-9. Degrees, by index: 2, 4, 4, 3, 5, 6, 2, 4, 4, 2.
- **Exactly one square of four** mutual neighbours: towns 1, 2, 4 and 5 (lattice square at `(1,0)`). Nine triangles. **Three days can never work**; the minimum is 4.
- Proper assignments: 0 with three days, **1,824 with four days**, 95,040 with five.
- **The set towns:** 0, 5, 6 and 9 start with banners 0, 1, 2 and 3 (one of each day, so she sees all four days at once). Exactly **one** completion exists: `[0, 2, 0, 3, 3, 1, 2, 2, 0, 3]` by index.
- **A forced chain:** from the set towns, exactly one town is forced at each step, in the order 8, 7, 4, 1, 2, 3 (town 8 has only one day left first). So the forced-town hint always has an answer and never has to guess.
- **Every wrong move is a dead end at once.** Of the legal placements she could make first, 6 are not the answer, and every one of them leaves the map unfinishable straight away. (Built: only one of the six leaves a town with no day at once; for the other five, `deadAhead` follows the towns with one day left to the town that runs out, and the game glows it with its own line.)

**Seeded variation** is as in levels 1–3: a mirror of the map (left-right, top-bottom, both or neither) and a permutation of the four banner looks. Mirrors keep every count above, including the one completion. The set towns stay set in every mirror.

## The model changes

- `MarketPlan` gains `map` (`FAIR` for levels 1–3, `CROSSROADS` for level 4). `makeRound` mirrors `plan.map` instead of `FAIR`. `PLANS[4] = { map: CROSSROADS, offered: 4, target: 4, preset: [0, 5, 6, 9] }`. The existing `preset.forEach((t, i) => (start[t] = i))` already gives towns 0, 5, 6 and 9 banners 0, 1, 2 and 3, so no new field is needed for their banners. `planFor` clamps at 4.
- **`squares(map)`**: every group of four mutual neighbours (with this rule, a lattice square). `fair` has none; `crossroads` has one.
- **Why?** at level 4 names the square, not a triangle: it glows towns 1, 2, 4 and 5 (in the mirror's indexes) and says `market-days.whyFour`. It counts nothing, as at level 3.
- **Hint** is unchanged: the forced town and its only banner. At level 4 a forced town exists at every step of a correct game. After a wrong placement the solver finds no finish, so the hint takes the existing `stuck` path and glows the town with no day left.
- `offered === target` at level 4, so `tooManyDays` never fires and the "fewer days" line is not used.
- `LEVELS` becomes `{ grownup: { min: 1, max: 4 }, school: { min: 1, max: 2 } }`. `describeLevel(4)`: "Four days: a bigger map with a square of four towns, four towns already set".

## What she sees and does

1. Ten towns, with dotted paths between neighbours, and four towns already flying one banner each: circle, square, triangle and star in the round's looks. The tray shows the same four banners. The pet says the existing instruction, `market-days.start`.
2. She looks for a town whose neighbours already hold three different days. On the unmirrored map that is town 8, joined to three set towns (5, 6 and 9) that hold three different days. She gives it the one day left, the same day as town 0.
3. Each banner she places leaves exactly one more town with one day left. Six placements finish the map.
4. A wrong but legal placement wobbles nothing (it does not clash), but the solver finds no way to finish. The game says "Some town has no day left" and glows that town, as at levels 1–3. Tapping the wrong town clears it, or she can use Undo.
5. **Why?** glows the square of four in the middle top and says "These four are all a day apart, so they need four days."
6. The last right banner makes every flag flutter and the round finishes, as at levels 1–3.

## Accounting, help and finishing

Unchanged from the [first definition](market-days.md#accounting-help-and-finishing): a clash is one miss; a dead end is not a miss; Hint counts one hint each and a second Hint on the same town places its banner; Why?, Undo and Restart are free; `ctx.finish({ misses, hints })` once; one sticker; nothing saved.

## Screen and controls

The map uses the same 5 × 4 lattice as `fair`, and four banners are offered, as at level 3. So `marketLayout(view, 4)` is unchanged and needs no new layout. `upright.test.ts` already records it at every phone view with four banners, and it adds the ten `crossroads` town spots at those views: every town stays at least 100 units, clear of Home, "?", the guide's corner, the tray and the round buttons. Town 0 sits on a corner lattice point (a different corner in each mirror), and no `fair` town ever uses a corner. The test must show it clear of Home and "?" at every upright view and every sideways view (in landscape the map starts at y 150). If it is not clear, the build moves the whole map, not the one town.

## Speech and how-to

- New line under the unrendered `market-days.*` prefix (the game's lines are not in `PREFIXES` in `scripts/voice-clips/clips.mjs`, so no clip is needed): `market-days.whyFour`: "These four are all a day apart, so they need four days."
- **How-to card** (`howto.ts`): add a step `{ text: 'Four towns already have their days, one of each. Look for a town whose neighbours hold three different days: it has one day left.', from: 4 }`. Scope level 3's "Use as few days as you can. Why? shows three towns…" step to `{ from: 3, to: 3 }`. Scope the "only three days are used" finish to `{ from: 3, to: 3 }` and add `{ text: 'The round ends when every town has a day and no two joined towns match.', from: 4 }`.
- **Ghost finger:** `autotouch()` already follows the solver's order, so at level 4 it taps the forced towns in chain order. `fingerdemo` at level 4 proves it.

## Rule tests (`logic.test.ts`)

1. `crossroads` and each of its four mirrors: exactly the 18 pairs above (as a set), the degree multiset, one square (towns 1, 2, 4, 5 unmirrored), nine triangles.
2. Exhaustive counts on each mirror: no proper three-day assignment, 1,824 proper four-day assignments.
3. With level 4's set towns: `solve` finds exactly one completion, equal to the one above (mapped through the mirror).
4. The forced chain: starting from the set towns and repeatedly placing `hintFor`'s forced banner reaches the finish in six steps, and each step has exactly one forced town.
5. Every legal first placement that differs from the answer makes `deadEnd` return a town.
6. `squares(FAIR)` is empty, so level 3's Why? is unchanged. `planFor(4).map` is `CROSSROADS` and levels 1–3 still use `FAIR`.
7. `isDone` at level 4 is true only for the one completion. `tooManyDays` is never true at level 4.

## Check tier and build line

New level on an existing interaction, with a new map and no new layout. Run typecheck, the Market Days unit tests (rules, `upright.test.ts`), the how-to and barrel tests, and `node scripts/content-barrels.mjs` after the voice and how-to change. Then one filtered browser play of level 4 (`BROWSER_SUITE=marketdays`, extended with one wrong placement that hits the dead-end line, one Hint, then the finish), one 390 × 844 upright screenshot, and `fingerdemo` at level 4. `npm run build` only if shared files change.

## Open decisions

Each has a default; none waits on the developer.

1. **Set towns or none.** Default: four set towns, because no four-day map on this lattice has a unique answer from nothing. Alternative: a later "start from nothing" level 5 on `crossroads` where any legal four-day finish wins. It would be easier, not harder, and needs no new test beyond a count.
2. **School.** Default: grown-up only, as level 3 is. The chain is one forced town at a time, which an older school child may manage after levels 1–2; reconsider after a grown-up play.
3. **Five banners.** Not offered. Only four banner looks exist, and a fifth tray spot in landscape would reach the guide's corner. A "fewest days" form of this map would need both.
