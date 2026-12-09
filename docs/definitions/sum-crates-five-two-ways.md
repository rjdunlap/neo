# Sum Crates, level 6: Five two ways (definition)

Defined 2026-12-08 from the open item in [Little crates](sum-crates-two-fruit.md#settled-and-open): a pre-K rung between level 5 and level 1 for a player who masters level 5. **Docs only:** no code or device evidence. It extends the built game ([game page](../games/sum-crates.md)) and keeps level 5's big dotted signs, the sign tap, the younger words, the crates, fruit art, placing, read-back, miss and hint accounting, solver, ghost finger and finish unless this page says otherwise.

**Fun action and purpose.** Four or five crates now sit in a step or a zigzag, not a square. As on level 5, every line has two crates, a big sign with that many dots, and fruit 1 to 4. The new part is the sign 5. Every other sign at this level has one pair of fruit (3 is 1 and 2, 4 is 1 and 3, 6 is 2 and 4, 7 is 3 and 4), but 5 can be 1 and 4 or 2 and 3. Only the line that crosses it says which. The learning purpose is **one number made two ways, and a second clue to choose between them**: the next step of K.OA.A.3 after level 5's one pair per sign. No outcome claim beyond that. A person can watch whether she starts to say "five could be two and three, but this one has to be a one, so it's one and four".

## Identity and overlap

Rechecked 2026-12-08 against the catalog, the open PRs and `git log origin/main`: nothing defines or builds a second pre-K Sum Crates level. This stays in Sum Crates rather than a new game because the action, the one-answer rule and the solver are the same; only the board's shapes and its one two-way sign are new. [Fruit Sums](../games/fruit-sums.md) is school and accepts any pair that makes a sign. Here one pair is right, and a crossing line picks it.

## Why fruit 1 to 4, not 5

Level 1's shapes were measured with the built `countSolutions` and `humanSolve` (a throwaway vitest script over `src/games/sum-crates/logic.ts`, not committed). Every connected shape of four or five crates in a 3×3 grid with only two-crate lines was tried: nine distinct shapes after trimming, all with at least two crossing crates.

- **Fruit 1 to 4:** 1,812 fills with no repeat in a line, 1,016 with exactly one answer. The rule-only solver finishes every one of them in at most 7 line eliminations. The signs run 3 to 7, and **5 is the only sign with two pairs**. 672 of the answer-unique boards have a 5.
- **Fruit 1 to 5** (level 1 as built): 6,660 fills, 3,716 with one answer, at most 9 eliminations. The signs run 3 to 9, and 5, 6 and 7 all have two pairs. That is level 1's load. Pairing it with younger words would not make a step between levels 5 and 1.

So the rung keeps level 5's tray of four fruit and adds exactly one new idea, the two-way 5. Level 1 then brings fruit 5, the signs 8 and 9, and three two-way signs.

## What the search found

With `SPECS[6]` as below and the two filters this page sets (at least one 5, no shared sign slot), the built `attempt` was run 40,000 times from seed 777:

- 2,905 boards passed the built gate. **563 passed both filters** (about 1 in 71 tries): 227 were 2×3, 229 were 3×2 and 107 were 3×3. 534 had one 5 and 29 had two.
- **No 2×2 board ever passes.** Fruit 1 to 4 on the full 2×2 leaves 24 answer-unique boards, and none of them has a 5 (the same fact level 5 relies on). So level 6 never shows level 5's square. Every board is a new shape.
- The solver finished each board in 4 to 7 eliminations (165, 309, 33 and 56 boards). A cap of 10 leaves room.
- Over 1,000 seeds (`seed * 5 + 6`), the worst seed needed 522 tries before its first passing board, well inside `makeBoard`'s bounded 6,000.
- **Shared sign slot.** One of the nine shapes (the stair `.XX / XX. / X..`) puts the top row's sign and the left column's sign in the same empty corner. Levels 1 to 4 shift their 50-unit badges off the line's axis, so two signs there never touch. Level 5's 100-unit signs sit centred on the line, so on this shape they would cover each other. The other eight shapes have one sign per slot. Rejecting that one shape costs about one board in five.

Worked example, the fallback board (the answer is shown; the game shows only the signs):

```
 . 1 2      top line: 3
 2 4 .      bottom line: 6     middle column: 5
```

The 5 could be 1 and 4, or 2 and 3. The top line's 3 is 1 and 2, so the top crate of the 5 is a 1 or a 2. The bottom line's 6 is 2 and 4, so its bottom crate is a 2 or a 4. With those, the only way to make 5 is 1 and 4. The 5's top crate is the 1, its bottom crate is the 4, and the two 2s follow. `countSolutions` finds one answer, and the solver finishes in 5 eliminations, settling the 5's crates first.

## Bands and ladder

- **Level ID 6**, the next free stable ID (`SPECS` ends at 5). No saved level or pin is renumbered.
- `prek: { min: 5, max: 6 }`. Pre-K starts at 5. Two smooth rounds step up to 6, and two struggling rounds at 6 step back to 5. The ladder is simply `min..max`, so no `order` is needed.
- **School and grown-up are unchanged** (`{ min: 1, max: 2 }` and `{ min: 3, max: 4 }`). Level 6 is younger than level 1 and does not join school's range.
- **`entryLevels: [5, 6]`.** `landing` sends an entry level outside the band's range to that band's easiest level. Without 6 in the list, a saved 6 carried into school would clamp to school's top (level 2), and in grown-up to level 4. With it, a birthday or a pin lands on level 1 or level 3.
- `SPECS[6]`: `{ rows: 3, cols: 3, crates: [4, 5], maxLine: 2, fruit: 4, cap: 10, twoWay: true, oneSignPerSlot: true }`. Level 1's shapes already have two crossings, so no `crossings` field is needed. `twoWay` requires at least one line whose sign has more than one pair within the tray. `oneSignPerSlot` rejects a board where two lines' signs sit in the same slot. The build names these fields to suit the code, and each one is checked in `attempt` before the solver runs.
- `describeLevel(6)`: "Five two ways: four or five crates in a step or a zigzag, two in every line, fruit 1 to 4, and a 5 that can be made two ways".

## Code traps the build must fix

- **The little levels become a set.** `game.ts` sets `this.little = ctx.level === LITTLE`, and `upright.test.ts` does the same. Export `LITTLE_LEVELS = [5, 6]` (or an `isLittle(level)`) from `logic.ts`, and use it for the big badge, the centred signs, the sign tap, the instruction and the younger lines.
- `describeLevel` falls through to *The big stack* for any level it does not name, so 6 would read as level 4. Give 6 its own case.
- `FALLBACK[6]`: `grid(['#12', '24#'])`, the board above (two rows of three). A rule test checks that it has a 5, one sign per slot, one answer and a finished solve.
- `specOf` and `known` read `SPECS`, so 6 resolves without change. `makeBoard` sends only `level === 4` to `bigStack`, so it is safe too.
- The how-to step `from: 5, to: 5` becomes `from: 5, to: 6`.
- **Signs inside the grid.** On the 3×3 and 2×3 shapes, some signs sit in an empty cell next to crates, not in the margin. The upright test's `targets()` places signs only in the left and top margins. Extend it: for each level 6 shape it checks (at least the 2×3 zigzag and a 3×3 step), place every sign where `game.ts` draws it and check it as a 100-unit target clear of the crates. With 100-unit badges, the measured crate side is 128 to 130 units on every phone view and 130 sideways, so a sign in an empty cell has room.
- `upright.test.ts`: add 6 to both `it.each` lists, with the 100-unit floor and level 5's 120-unit crate minimum.

## The round

- **Board.** `attempt(6, rng)`: a connected shape of four or five crates in a 3×3 grid, every line two crates, fruit 1 to 4 with no repeat in a line, at least one 5, one sign per slot, and kept when the rule-only solver finishes within the cap. The bounded retry, then the fallback, as built.
- **Signs, dots and the sign tap:** as level 5. The 100-unit badge is centred on its line, shows the numeral and its dots (5 is four dots then one), and says "These two make {n}" when tapped, free.
- **Fruit:** the tray holds 1 to 4 with their dots, each at least 100 units. Crates are at least 120 units on every view.
- **Read-back, misses, hints, finish:** as built. A full wrong line shows what it made and says so, free. A repeat wobbles. A full wrong stack is one miss. Two misses bring the glow. Hint counts once per press. One sticker through `ctx.finish({ misses, hints })`, with or without help.

## Words

Level 6 uses level 5's lines (`sumlittle.start`, `sumlittle.sign`, `sumlittle.makes`, `sumlittle.miss`, `sumlittle.hint`), with no "row", "column", "across" or "down". It adds one line:

- `sumlittle.twoways`: "Only one fruit fits the glowing crate. {n} can be {a} and {b}, or {c} and {d}. The other sign says which." It plays when the hint's step line has two pairs within the tray (at level 6, the 5: "5 can be 1 and 4, or 2 and 3"). The pairs come from the sign and the tray, smaller pair first. A step whose line has one pair keeps `sumlittle.hint` ("{n} is {a} and {b}"), which is still the whole reason there.

The new line has number slots, so it stays on device speech like the other slotted `sumlittle` lines. That keeps it out of the clip test, though the `sumlittle` prefix is rendered. If the build makes it slot-free instead (it is always the 5 at this level), it needs a rendered clip in the same PR.

**How-to card.** The level 5 step widens to `from: 5, to: 6`. A level 6 step (`from: 6, to: 6`): "A 5 can be 1 and 4, or 2 and 3. Look at the other sign through the same crate to choose." The note is unchanged.

## Rule tests (`logic.test.ts`)

1. Over a fixed seed set at level 6: four or five crates in at most a 3×3 grid, every line two crates, fruit 1 to 4, no repeat in a line, at least one sign of 5, one sign per slot, exactly one answer by `countSolutions`, the solver done within 10 eliminations, and both a 2×3 (or 3×2) and a 3×3 shape reached.
2. `fallbackBoard(6)` is the board above and passes the same checks. `describeLevel(6)` is its own text, and `makeBoard(6)` never returns a level 4 stack.
3. Band table: pre-K's range is 5 to 6 (`firstLevel` 5, stepping up from 5 reaches 6, stepping down from 6 reaches 5). School's first level is still 1. A saved 6 lands on school's and grown-up's easiest level through `landing` with `entryLevels`.
4. For every hint step of a seeded level 6 board whose line is a 5, the two pairs named add to 5 and one of them contains the step's value.
5. The ghost finger finishes level 6 with no misses and no hints.

## Land

No change. Sum Crates' land is **Lantern Lake**, and level 5 already put the game on the lake's pre-K side: **1 game, the host and the signpost** (3 spots, one page, under `LAND_SPOTS` = 13). School and grown-up are unchanged. Pre-K players also reach it from their home spot.

## Build batch

One build line, after this definition merges: `sum-crates` level 6 *Five two ways* (pre-K, after level 5): `SPECS[6]` with its two filters, the little-level set, `FALLBACK[6]`, the band table and `entryLevels`, the `sumlittle.twoways` line, the how-to steps, the rule and upright tests (including signs inside the grid), then `npm run game-docs`.

## Check tier

New-level tier: typecheck, Sum Crates' rule and upright tests, registry and lands tests, one filtered browser play of level 6 in pre-K (`BROWSER_SUITE=sumcrates`, filtered to it: a sign tap, one wrong full stack, one hint on a 5, the finish), `fingerdemo` at 6, and one 390×844 portrait screenshot. `npm run build` once, for the shared voice line. Whether a pre-K player reads the 5's two ways from the crossing sign is a question for the phone playtest.

## Settled and open

**Settled here:** level ID 6 *Five two ways*; pre-K plays 5 then 6; school and grown-up unchanged; `entryLevels: [5, 6]`; four or five crates on level 1's shapes, fruit 1 to 4, at least one 5 on every board, one sign per slot; level 5's signs, sign tap and words, plus the two-way hint line; Lantern Lake unchanged.

**Open, not blocking:** whether pre-K should later step from 6 into level 1, with level 5's signs and words kept there (a band change, not this slice); a second two-way rung (fruit to 5, where 5, 6 and 7 each have two pairs) if the step from 6 to school's level 1 proves too big in the playtest.
