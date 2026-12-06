# Jar Clues, Thirty pebbles: the school form, level 5 (definition)

**Status:** defined 2026-12-06 (docs only, branch `claude/nightly-define-jar-clues-school`); being built on branch `claude/nightly-jar-clues-thirty-pebbles` (claimed 2026-12-06) from the [levels 1–4 definition](jar-clues.md#build-batches)'s later proposal "a school form at the top of `school` with a 1–30 board, two clues and the ten line, which needs its own wording check". Not built yet. It is one new level of `jar-clues`, not a new game.

**Fun action and purpose:** the same jar on the jetty at Lantern Lake, smaller: it holds thirty pebbles to the brim, with the ten line etched a third of the way up. Plant a first guess on a board of the numbers 1 to 30. Two clues arrive one at a time ("fewer than 25", then "it ends in 2"); after each, cross off what it rules out and press **Next clue**. Two or three numbers are left standing, ten apart ("2, 12 and 22"). Look at the jar and choose one, and the jar pours out and is counted by tens. The learning is the grown-up levels' routine at a size a top-of-school player can hold: apply one exact statement to a whole set of numbers, check it, then judge between far-apart amounts by eye against a benchmark (the ten line).

## Identity, band and placement

- **Level ID 5, `school` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 4 } }` and the module's `bands` becomes `['school', 'grownup']`. Grown-ups keep levels 1–4 unchanged; a school player plays level 5 only. A school-only level beside grown-up ones has precedent (Measuring Post: school 1–4, grownup 5–6; Orchard Rows: school 1–9, grownup 10). Level 5 has one rung, so the two-smooth-rounds step has nowhere to go, as in Picnic Pantry level 1.
- **Top of `school`, no gate.** As standing rule S2 says for [Picnic Pantry](picnic-pantry.md) ("older content sits at the top of `school` with a note and no gate"), the grown-ups' page line says "about 10 and up", and nothing hides it.
- **Home stays Lantern Lake.** The land's own comment already covers it: "A grown-up puzzle that opens its smallest levels to school ... keeps this home". Opening `school` puts Jar Clues on Lantern Lake's school side (behind the signpost for younger players), which now holds 13 school games. A full side pages and never shrinks a target, so the build only reruns the lands and paging tests; no capacity decision is owed.
- **Overlap.** Lasso Loops 6–7 stay the school game for a free guess and a count by tens of a meadow; level 5 adds what they don't have: exact clues applied to a board before the judgement. Who Am I? narrows pictures, not numbers. Nothing else at school asks a player to apply a number property to every number on a board.

## The board, the jar and the clues

**The count** is a whole number from 6 to 30. **The board** is 1 to 30 in **six rows of five** (1–5, 6–10, … 26–30), with a wider gap after every second row so each ten reads as a pair of rows, like a ten-frame. Rows of ten would need 1,000 units across at the school band's 100-unit target size, and the upright area is 768 wide; rows of five give 500 to 550. A "row" in hints and sweeps is a row of five; a column holds two last digits (the first column is 1, 6, 11, 16, 21, 26).

**The jar** holds thirty to the brim at this level: the pile's top stands at `count / 30` of the jar's height, and the **ten line** stands at a third. Because the last numbers are at least ten apart, their pile heights differ by a third of the jar, far more than levels 1–4's nine sixtieths. Same glass, pebbles and pile rule as levels 1–4; only the brim's number changes.

**The clues** are a subset of the existing plain clues, so every clue line already has its clip:

| Kind | Clues that can appear | Ids |
| --- | --- | --- |
| Range | "More than *a*" for *a* = 5 … 25, "Fewer than *a*" for *a* = 10 … 25 | `more-5` … `more-25`, `fewer-10` … `fewer-25` |
| Parity | "An odd number", "An even number" | `odd`, `even` |
| Counting by | "You say it counting by fives", "… by tens" | `by-5`, `by-10` |
| Ends in | "It ends in *d*", *d* = 0 … 9 | `ends-0` … `ends-9` |

No digit-sum, digit-order, multiple, prime, square or one-of-two clue, and so no one-digit "0 and 7" convention: "7 ends in 7" needs no convention.

## Level 5 plan and the generator

| Level | Board | Clues | Kinds | Smallest cut | Gap | Jar | Also required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5 · *Thirty pebbles* (school) | 1–30, rows of five | 2 | Range, parity, counting by, ends in | 4 | 10 | Ten line, brim 30 | None |

Validity is levels 1–4's list with the board's top at 30: every clue is true of the count; each clue crosses off at least 4 of the numbers still standing; more than three stand after the first clue, two or three after the second, the count among them; the last numbers are at least 10 apart; no clue twice, at most one "More than" and one "Fewer than". The generator is the same `drawBoard` loop with the plan's top (`count` from 6 to 30, pool filtered by the plan's kinds); the only code change is that `TOP`, the row width and the brim come from the plan instead of constants.

**Settled by enumeration** (a scratch node script with the clue table above, not committed): every pair of clues for every count gives **133 valid boards**, covering **all 25 counts** from 6 to 30. 74 end with two numbers and 59 with three. The first clue is a range clue on 100 boards and a parity clue on 33; the last is an "ends in" clue on 116 and a counting-by clue on 17. The smallest gap among the last numbers is always 10 or more, so the gap of 10 never rejects a board that the cut and the end count allow. Simulating the greedy draw over 20,000 seeded draws kept 15,108 (about 1.3 draws per board) and reached all 133 boards. Examples:

- count 23: *fewer than 25*, *it ends in 3* leaves 3, 13 and 23;
- count 22: *more than 10*, *it ends in 2* leaves 12 and 22;
- count 20: *more than 10*, *you say it counting by tens* leaves 20 and 30;
- count 27: *more than 15*, *it ends in 7* leaves 17 and 27.

That "ends in" finishes most boards is the shape of a 1–30 board: on three tens, a last digit leaves at most three numbers ten apart. It is the right last step here, since it is exactly what the ten line and the rows of ten in the pour show.

## Play, feedback and credit

Everything in levels 1–4's [Guessing, crossing off, feedback and credit](jar-clues.md#guessing-crossing-off-feedback-and-credit) holds unchanged: the free first guess, tap and sweep, **Next clue**/**Last look** checks, one miss per distinct wrong board per clue, the second counted miss bringing one row hint, **Help** any time, the last look as a judgement that is never a miss, the pour and count, one sticker. Following a hint fixes one row of five, so the hint walk reaches a holding board in at most six hints, as before. The ghost finger plants its guess on 15 (half the brim) instead of 30.

## Wording check (school)

Every word a level 5 player can meet, checked against what a child at the top of `school` has met:

| Where | Words | Check |
| --- | --- | --- |
| Clues | "More than 15", "Fewer than 25" | Comparing two-digit numbers is grade 1–2 work (1.NBT.B.3, 2.NBT.A.4). "Fewer" is the pebble word; the explanations use "less than", and both are school words |
| Clues | "An odd number", "An even number" | CCSS 2.OA.C.3: "Determine whether a group of objects (up to 20) has an odd or even number of members" |
| Clues | "You say it counting by fives / tens" | CCSS 2.NBT.A.2: "skip-count by 5s, 10s, and 100s". The clue says it as an action ("you say it"), not as "a multiple of 5" |
| Clues | "It ends in 2" | Reading a numeral's last digit; no place-value term needed |
| Explanations | "23 is odd", "25 is 25 itself, not fewer", "you do not say 23 counting by fives", "it fits every clue so far" | Short sentences with the number shown lit on the board; the note is printed and the fault line spoken |
| Instruction, faults, hints | "Guess, then cross off what each clue rules out", "A number the clue rules out is still standing", "Cross off the lit numbers in this row" | "Rules out" is the one abstract phrase; the ghost finger and the how-to card show a sweep before it is needed. Kept, because changing it would need new clips for every band |
| Never at level 5 | "digits add to", "tens digit", "multiple", "prime", "square", "exactly one of these" | Excluded by the kinds column; a unit test checks that no level 5 board can hold them |

The study names Jar Clues "at school level" for ages 11 to 14; this vocabulary is grade 2's, so the reading load sits well under the top of `school`. What is hard is the method (one statement against a whole board), which is the point.

## Presentation

- **Targets at school are 100 units.** Cells are 100 to 110 square; **Help**, **Next clue** and the last-look cards are at least 100 high (levels 1–4 keep their 90 and 64).
- **Upright** (390 × 844, and 375 × 667 with the caption bubble): the strip (jar left, clue card and note right) as at levels 1–4, the board five across and six down centred beneath it (550 × 660 plus the ten gaps), the button row under it. A layout test at the four upright views asserts 100-unit cells and buttons, the jar's 200 units of height, and everything above the caption bubble. If the small phone cannot fit them, the strip folds the earlier clue into "clue 2 of 2" (at most one earlier clue here) and the cells never shrink.
- **Sideways:** the board on the left, starting right of Home's column and the guide's corner (x ≥ 155), from near the top (it is 600+ tall, so the levels 1–4 start at y 212 does not fit 768); jar, clues and buttons on the right. The layout test checks it at the wide views with `uprightProblems`-style keep-outs.
- **Art:** the existing jar, pebbles and ten line. The board draws a slightly wider gap after rows 2 and 4. No new hub icon.
- **Voice:** no new lines. The level uses existing `jarclues.*` clue, fault, hint and stage lines (all rendered clips), so the build needs no Kokoro render. `voice.test.ts` gains a case that every clue a level 5 board can produce has its line.
- **How-to card** (level 5 only; avoid "later", "earlier" and "levels", which `howto.test` forbids): "The board runs 1 to 30 in rows of five. "Fewer than 25" sweeps off 25 to 30; "it ends in 2" then leaves 2, 12 and 22." Restrict the one-digit "0 and 7" step to levels 1–4.
- **`describeLevel(5)`:** "Thirty pebbles: a board of 1 to 30, two clues about more or fewer, odd and even, counting by fives or tens and last digits, and a ten line on the jar".

## Build slice

**`jar-clues 3`, level 5 *Thirty pebbles*** (school). Plan fields `top` (60 or 30) and `across` (10 or 5) replace the `TOP`, `rowOf`, `colOf` constants; the jar's fill share and ten line take the plan's top; the layout takes the band's minimum target; `bands` and `LEVELS` change as above.

**Checks:** typecheck; unit tests for the level 5 plan (over sampled seeds a valid board within 200 draws, count among the last numbers, gap ≥ 10, only the four kinds, no clue outside the table above; the generator reaches at least 120 of the 133 boards over 5,000 seeds), rows of five in `rowOf`/`numberAt`/`sweepRun`, the hint walk at level 5, the pile test with brim 30, the layout test above, voice coverage, registry and lands paging with `school`; one filtered `jarclues` browser play at school level 5 (one wrong check, one Help, rotate, finish with one sticker); one 390 × 844 phone screenshot mid-round; `fingerdemo` at level 5; a build.

## Source check

Opened 2026-12-06: the Common Core [grade 2 Operations and Algebraic Thinking page](https://www.thecorestandards.org/Math/Content/2/OA/) (2.OA.C.3, quoted above) and [grade 2 Number and Operations in Base Ten page](https://www.thecorestandards.org/Math/Content/2/NBT/) (2.NBT.A.2 "Count within 1000; skip-count by 5s, 10s, and 100s"; 2.NBT.A.4, comparing numbers with >, = and <). 1.NBT.B.3 was opened by the Domino Pond session. The Esti-Mysteries shape and the practice-standards reading of estimation stand as the [levels 1–4 definition](jar-clues.md#source-check) records them. The board, the brim and the clue table are game rules; completing a round shows that the player applied two clues to this board, not anything about estimation in general.
