# Sum Crates, level 5: Little crates (definition)

Defined 2026-12-08 from the open item in the [Sum Crates definition](sum-crates.md#settled-and-open) ("a younger opening with two-fruit lines and counters"), PP5 of the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md#build-slices-in-order). **Built** 2026-12-08 in [PR #3018](https://github.com/rjdunlap/neo/pull/3018) as described here, except the how-to note line (the card test forbids level talk in a note; the level 5 step carries it) and the voice keys, which are `sumlittle.*` rather than `sum-crates.little-*` so they stayed on device speech until their clips were rendered; the one slot-free line, `sumlittle.start`, plays as a Kokoro clip since 2026-12-08 ([PR #3024](https://github.com/rjdunlap/neo/pull/3024)), and the four lines with a number slot stay on device speech. It extends the built game ([game page](../games/sum-crates.md)) and keeps its crates, fruit art, placing, read-back, miss and hint accounting, solver, ghost finger and finish unless this page says otherwise.

**Fun action and purpose.** Three or four crates sit in a little 2×2 stack, with a big sign at the start of each line showing a number and that many dots. She taps a crate, then a fruit (1 to 4, each with its dots), and every line of two crates has to make its sign with two different fruit. The learning purpose is **one number as two parts** (3 is 1 and 2; 7 is 3 and 4), the pre-K end of K.OA.A.3, plus a first look at a crate that belongs to two lines. No outcome claim beyond that. A person can watch whether she starts to say "four is one and three, and the one goes here because the other line needs it".

## Identity and overlap

Rechecked 2026-12-08 against the catalog and `git log origin/main`: no pre-K round asks her to fill two crossing lines to their sums. [Fruit Sums](../games/fruit-sums.md) is school and makes one sum with any pair that works; [Pile Match](../games/pile-match.md) and [Number Trails](../games/number-trails.md) count without crossing lines; [Domino Pond](../games/domino-pond.md) adds spots onto patches. This stays in Sum Crates because the action (tap a crate, then a fruit, until every line makes its sign), the one-answer rule and the solver are the same; only the board, the signs and the words get smaller.

## What the search found

Every 2×2 stack of three or four crates with two-crate lines and fruit 1 to 4 was checked with the built `countSolutions` and `humanSolve` (a throwaway vitest script over `src/games/sum-crates/logic.ts`, not committed):

- **Three crates (an L, one crate in both lines):** 36 fills per corner with no repeat in a line, 8 with exactly one answer, 32 over the four corners. The rule-only solver finishes every one in 3 line eliminations.
- **Four crates (the full 2×2, every crate in two lines):** 84 fills with no repeat in a line, 24 with exactly one answer. The rule-only solver finishes every one in at most 4 eliminations.
- **Every answer-unique board uses only the signs 3, 4, 6 and 7**, the sums that one pair of fruit makes (1+2, 1+3, 2+4, 3+4). A 5 (1+4 or 2+3) always leaves two answers at this size. So at this level each sign names its pair, and the crossing only decides which end each fruit goes in. A younger player never needs to choose between two pairs.
- Examples (the answer is shown; the game shows only the signs):
  - `1 2 / 3 #`: across 3 (row one), down 4 (column one). 3 is 1 and 2 and 4 is 1 and 3, so the shared crate is the 1. The other two follow.
  - `1 2 / 3 4`: across 3 and 7, down 4 and 6. 3 and 4 share the 1 in the corner. 7 and 6 share the 4. The rest follow.

## Bands and ladder

- **Level ID 5**, the next free stable ID (`SPECS` ends at 4). No saved level or pin is renumbered.
- `prek: { min: 5, max: 5 }`. Pre-K plays only level 5, the same one-level pattern grown-ups had at level 3 before level 4. It does not step up to level 1: level 1 keeps its row-and-column words, 50-unit signs with no dots, no sign tap and fruit to 5, which this level exists to avoid. A rung between them is left open below.
- **School is unchanged** (`{ min: 1, max: 2 }`). The READY line said pre-K *or* early school. Putting 5 first in school's order would start every new school player on a three-crate board, two rounds below the level 1 they already manage. A school player who struggles at level 1 stays at 1, which is already two-crate lines.
- `entryLevels: [5]` on the module. A saved 5 carried into school or grown-up (a birthday, a pin) starts that band at its easiest level, not "above the top". The grown-up range is unchanged.
- `bands: ['prek', 'school', 'grownup']`. The scaffold's upright stub and the thumbs table are unaffected, since level 5's targets are larger than level 1's.
- `SPECS[5]`: `{ rows: 2, cols: 2, crates: [3, 4], maxLine: 2, fruit: 4, cap: 6, crossings: 1 }`. The cap leaves room above the measured 4.
- `describeLevel(5)`: "Little crates: three or four crates, two in every line, fruit 1 to 4, a dot on the sign for every one".

## Code traps the build must fix

These are places where the built code assumes the level IDs end at 4:

- `specOf` clamps to 1..4, so 5 would read as level 4's spec. Clamp to the IDs in `SPECS` instead.
- `makeBoard` sends `level >= 4` to `bigStack`. Make that `level === 4`.
- `describeLevel` falls through to *The big stack* for anything above 3. Give level 5 its own case.
- `fallbackBoard` clamps to 1..4. Add `FALLBACK[5]`, the four-crate board `1 2 / 3 4`.
- `attempt` rejects a shape with fewer than two crates in two lines, which rules out every three-crate L. Read the minimum from a new `crossings` field: 2 by default, 1 at level 5.
- The how-to steps `from: 3` and `from: 4` would apply to level 5. Give them `to: 4` as well.
- `upright.test.ts` treats `level >= 3` as the 64-unit grown-up floor. Use a per-level floor: 100 at 1, 2 and 5; 64 at 3 and 4. Add 5 to both `it.each` lists.

## The round

- **Board.** `attempt(5, rng)`: a three- or four-crate shape on the 2×2 grid, fruit 1 to 4 with no repeat in a line, signs read off the fruit, kept when the rule-only solver finishes within the cap. That solver finishing implies one answer, as the gated path already relies on. About a quarter of fills pass, so the existing bounded retry is plenty; the fallback is the board above.
- **Signs with dots.** At level 5 a sign is a 100-unit badge (`BADGE` per level; 50 elsewhere). It shows the numeral with that many dots under it, in rows of up to four (7 is four then three). The 2×2 stack leaves room for the larger margin: the layout test checks it at every view.
- **Tap a sign to hear it**, free, at level 5 only, where the badge is a 100-unit target clear of the crates: "These two make {n}." The other levels keep their 50-unit badges and no sign tap (the built reason stands: there, a larger hit area would take taps from the crates beside it).
- **Fruit.** The tray holds 1 to 4, each with its dots (`fruit()` with `dots`, as built), at least 100 units. Crates are at least 120 units on every view at this level, since the stack is at most 2×2.
- **Read-back, misses, hints, finish:** as built. A full line that is wrong shows its made number and says so, free; a repeat wobbles; a full wrong stack is one miss; two misses bring the glow; Hint counts once per press; one sticker through `ctx.finish({ misses, hints })`, with or without help.

## Words for a younger player

Level 5 uses its own lines with no "row", "column", "across" or "down". New keys in `voice.ts` (each under 180 characters; device speech until a Better voice line adds clips; the slot-free instruction got its clip in [PR #3024](https://github.com/rjdunlap/neo/pull/3024)):

- `sum-crates.little-start` (through `ctx.instruct`): "Put two different fruit in each line, so they make the number on its sign."
- `sum-crates.little-sign`: "These two make {n}."
- `sum-crates.little-makes`: "These make {m}. We need {n}."
- `sum-crates.little-miss`: "Look at the {n}. It needs two different fruit that make {n}."
- `sum-crates.little-hint`: "Only one fruit fits the glowing crate. {n} is {a} and {b}." The step's line gives `{n}`, and the solution gives `{a}` and `{b}` (smaller first). Every level 5 sign has exactly one pair, so this is always the whole reason.
- The repeat, take-back and done lines are short enough to share as built.

**How-to card.** A level-5-only step (`from: 5, to: 5`): "Each sign shows its number with dots. Tap a sign to hear it. Put two different fruit in its line that make that number." The crossing step becomes `from: 3, to: 4`. The note gains: "On level 5, the little crates, every sign has only one pair of fruit that makes it."

## Rule tests (`logic.test.ts`)

1. Over a fixed seed set at level 5: three or four crates, a 2×2 or smaller grid, every line two crates, fruit 1 to 4, no repeat in a line, exactly one answer by `countSolutions`, the rule-only solver done within 6 eliminations, every sign in {3, 4, 6, 7}, and both shapes reachable.
2. `specOf(5)`, `fallbackBoard(5)` and `describeLevel(5)` are level 5's own; `makeBoard(5)` never returns a level 4 stack.
3. Band table: pre-K's range is 5 only (`firstLevel` 5, stepping either way stays at 5); school's first level is still 1 and does not list 5; a saved 5 lands on school's and grown-up's easiest level through `landing` with `entryLevels`.
4. The hint pair for every step of a seeded level 5 board adds to its line's sign and contains the step's value.
5. The ghost finger (`autotouch` over the solver's steps) finishes level 5 with no misses and no hints.

## Land

Sum Crates' land is **Lantern Lake** (`LANDS`; the module's `region: 'counting-cove'` is its subject for Wonder Woods, not its land). Lantern Lake lists no game for pre-K or younger today, so with this level its pre-K side shows **1 game, the host and the signpost** (3 spots, one page, under `LAND_SPOTS` = 13). Its school and grown-up sides are unchanged, since Sum Crates is already on them. Pre-K players also reach it from their home spot, which lists every game for their age and younger. The lands tests confirm the counts at the build. Moving the game to a pre-K land is not part of this slice. If the phone playtest finds pre-K players never reach Lake games, that is a land decision for its own line, as [Word Code's pre-K opening](word-code.md#settled-and-open) will face too.

## Build batch

One build line, after this definition merges: `sum-crates` level 5 *Little crates* (pre-K entry): `SPECS[5]` with `crossings`, the code traps above, the per-level badge and sign tap, voice lines, how-to steps, band table and `entryLevels`, rule and upright tests, then `npm run game-docs`.

## Check tier

New-level tier, as AGENTS.md sets it: typecheck, Sum Crates' rule and upright tests, registry and lands tests, one filtered browser play of level 5 in pre-K (`BROWSER_SUITE=sumcrates`, filtered to 5: a sign tap, one wrong full stack, one hint, the finish), `fingerdemo` at 5, and one 390×844 portrait screenshot. `npm run build` once for the shared voice lines. A child's reaction, real speech, and whether the dots help or crowd the numeral are left to the phone playtest.

## Settled and open

**Settled here:** level ID 5 *Little crates*; pre-K only, playing level 5 alone; school and grown-up unchanged; `entryLevels: [5]`; a 2×2 stack of three or four crates, fruit 1 to 4, signs 3, 4, 6 or 7; 100-unit signs with dots and a free sign tap at this level only; younger words without row, column, across or down; Lantern Lake as the land.

**Open, not blocking:** a pre-K rung between 5 and level 1 for a player who masters 5 ([defined](sum-crates-five-two-ways.md) 2026-12-08 and built 2026-12-09 as level 6, *Five two ways*, PR #3040: level 1's shapes with fruit 1 to 4 and always a 5, the one sign with two pairs); whether the sign tap should come to the older levels if a later layout gives their badges room; the earlier open items in [Sum Crates](sum-crates.md#settled-and-open) stay as they were.
