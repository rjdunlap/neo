# Jar Clues, Board to 100, level 7 (definition)

**Built:** level 7 (branch `claude/nightly-jar-clues-7`, 2026-12-11); nothing further to build here except its voice clips (a READY line).

**Status:** built 2026-12-11 on branch `claude/nightly-jar-clues-7` (defined 2026-12-10, READY line 4880, docs only, branch `claude/nightly-define-jar-clues-7`) from the [levels 1–4 definition](jar-clues.md#build-batches)'s later proposal "a board to 100 with a jar to match, which needs its own layout check". It is one new grown-up level of `jar-clues`, not a new game. **Where the build departs from this packet:** the 22 new clues are a separate `HUNDRED_CLUES` list, drawn only when `plan.top` is 100, instead of `rangeTop`/`sumTop` plan fields; their lines sit under their own `jarclues7.*` prefix (device speech until the voice pass of 2026-12-11, PR #3166, rendered them as clips), not `jarclues.*`; the plan gained `close` (5, or 8 at level 7); the "On 51 to 100: " lead is spoken only when the page turned by itself; the how-to line says "Fewer than 85" sweeps off 85 to 90 and the whole last row (the "last two rows and 85 to 89" below was wrong); at level 7 the ghost finger uses winding strokes (`snake` in `logic.ts`), and at every level it traces only a stroke's corners, because cell-by-cell strokes over 100 numbers overran the 75 s demo limit.

**Fun action and purpose:** the same jetty at Lantern Lake, with a taller job. The jar now holds a hundred to the brim, and the board is the hundred chart: 1 to 100 in ten rows of ten. Plant a first guess, then five clues arrive one at a time and each one is applied to all hundred numbers ("fewer than 85", "not a multiple of 3", "the digits add to 8"). Two or three numbers stand at the end, well apart, and the jar is judged by eye for the last look. The learning is the levels 1–4 routine on the whole hundred chart: ranges that cut it into runs of rows, odd and even and multiples that fall in its columns and diagonals, and digit sums up to 18 on two-digit numbers.

## Identity, band and placement

- **Level ID 7, `grownup` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 6, 7] } }`. Levels 1–6 keep their rules, looks and lines.
- **No new home, tile or icon.** Jar Clues stays on Lantern Lake; one more level changes no page.
- **Overlap.** No game page on the shelf uses a 1–100 board (a search of `docs/games/` for "hundred chart" and "1–100" found none), so this is the first hundred chart. Level 6 reads a clue off the jar; level 7 has no picture clue and keeps the half mark only as a benchmark (below).

## The board, the jar and the clues

**The board** is 1 to 100, ten across and ten down: a row is a run of ten (1–10, 11–20, … 91–100) and a column is a last digit, as at levels 1–4. 100 sits alone at the end of the last row.

**The count** is a whole number from 6 to 99. 100 is a cell on the board but never the count: a jar full to the brim would need no clues.

**Digits.** The one-digit convention holds (7 is "0 and 7"). **100's digits are 1, 0 and 0**: they add to 1, and its tens and ones digits are both 0, so neither is the bigger one; both digit-order clues rule 100 out. The how-to card says this once, and every explanation that leans on it says it again ("100's digits are 1, 0 and 0, which add to 1.").

**The clues** are level 3's kinds (range, parity, counting by, digit sum, digit order, multiple, not a multiple, special), with two of them extended to the bigger board:

| Kind | Level 7 clues | New lines |
| --- | --- | --- |
| Range | "More than *a*" and "Fewer than *a*", for *a* = 5, 10, … 95 | 16: `more-60` … `more-95`, `fewer-60` … `fewer-95` |
| Digit sum | "The digits add to *s*", for *s* = 3 … 18 | 6: `sum-13` … `sum-18` |
| Parity, counting by, digit order, multiple, not a multiple, special | as at level 3 (their truth over 61–100 follows from the same rules; 64, 81 and 100 are squares; 61, 67, 71, 73, 79, 83, 89 and 97 are primes) | none |

No "ends in" (it leaves level 3's pool for good) and no one-of-two clue. Levels 1–6 never draw the new range or sum clues: each level's plan keeps its own clue ceiling (`rangeTop` 55 and `sumTop` 12 at levels 1–6; 95 and 18 at level 7), so their boards stay unchanged for fixed seeds.

**The jar** is levels 3–6's plain glass, with **brim 100**: the pile stands at `count / 100` of `JAR.h`, by the same pile rule. It carries level 6's **half mark** at `JAR.h / 2` as a quiet benchmark (it stands for 50) and no ten line, since ten in a hundred sits too low to help. No clue reads the mark; it is there so the eye has one reference on a taller scale. The jar's box and size are levels 1–6's.

**The gap.** The last numbers standing are at least **15 apart**. At brim 100 that is at least 33 units of pile height (15 × 220 / 100), the same clearance level 3's gap of 9 gives at brim 60, so the last look is no harder to judge than at levels 3–6.

## Level 7 plan and the generator

| Level | Clues | Kinds | Smallest cut | Gap | Jar | Also required |
| --- | --- | --- | --- | --- | --- | --- |
| 7 · *Board to 100* (grown-up) | 5 | Level 3's, range to 95, digit sum to 18 | 6 | 15 | Plain, half mark as benchmark, brim 100 | None |

Validity is levels 1–4's list with `top` 100, plus: the count is 6 to 99. The generator is the same `drawBoard` loop with the plan's `top`, pool and the count drawn from 6 to 99.

**Settled by simulation** (a scratch JavaScript prototype of the clue table, validity and greedy draw above with the same mulberry32 `Rng`, not committed): over 20,000 draws from seed 20261210, **2,214 boards were kept** (about nine draws per board; the longest run between two kept boards over a second 20,000 draws was 70, well inside a 200-draw test bound), covering **91 of the 94 counts** (11, 12 and 89 never finish validly) and **2,179 different boards**. 1,800 of the kept boards (81%) used at least one of the new clues (a range past 55 or a digit sum past 12). The last clue was a digit sum on 1,756 boards, a multiple on 247, counting by on 135 and a square or prime on 70. About one board in five ends with three numbers; 100 was never among the last numbers. The other settings tried: a smallest cut of 4 kept more boards but let "more than 5" open most of them (a clue that removes five numbers of a hundred); a cut of 8 lost five counts; six clues lost seven counts; a gap of 12 is only 26 units of pile. Examples:

- count 43: *more than 25*, *fewer than 70*, *not a multiple of 4*, *an odd number*, *the digits add to 7* leaves 43 and 61;
- count 66: *more than 15*, *an even number*, *not a multiple of 5*, *fewer than 85*, *the digits add to 12* leaves 48, 66 and 84;
- count 49: *fewer than 75*, *more than 10*, *not a multiple of 3*, *an odd number*, *a square number* leaves 25 and 49;
- count 32: *fewer than 85*, *more than 20*, *the tens digit is bigger*, *an even number*, *the digits add to 5* leaves 32 and 50.

These numbers show the generator is practical; the build's tests check the properties on their own seeds.

## Layout: the full board, and the paged board where it does not fit

Ten rows of at least 64 units do not fit every view with the strip and the button row. The upright measurements (view units, the strip 270 high, the board below it, the button row 90 high, as levels 1–4 lay out):

| View | Room for the board | Ten rows of | Board |
| --- | --- | --- | --- |
| Phone 390 × 844 | 1,106 | 74 (the cap) | **Full** |
| Small 375 × 667 | 810 | 74 (the cap) | **Full** |
| Tall 430 × 932 | 942 | 74 (the cap) | **Full** |
| Captioned small phone (768 × 1,206) | 395 | 39 | Paged |
| Short captioned phone 390 × 625 | 420 | 42 | Paged |
| Sideways phone 625 × 390 and tablet 1024 × 768 | 212 below Home's column | 21 | Paged |

**The full board** (upright, when `(bottom − 380) / 10 ≥ 64`): levels 1–4's upright layout with ten rows in place of six. The cell is `floor(min(74, (w − 20) / 10, (bottom − 380) / 10))`, so 74 units on the 390 × 844 phone (about 38 px, the grown-up target), the board is 740 × 740, and Help and **Next clue** sit beneath it, all above the guide's corner. The jar keeps its 260-unit strip.

**The paged board** (everywhere else): exactly levels 1–4's layout for six rows, upright and sideways, with no new geometry. Rows 1 to 5 of that board show one half of the hundred chart (1–50 or 51–100), and the sixth row holds two **page tabs**, each five cells wide and one cell high: "1–50" and "51–100", with the number still standing on each half beneath its label ("32 left"). Tapping a tab shows that half; the shown tab is raised and carries a drawn outline, so the state never leans on colour. A sweep stays on the half it started on. Every view where levels 1–4 pass passes here, because the cells, tabs and buttons are levels 1–4's boxes.

**Moves that flip the page by themselves:** an explanation or a hint whose number or row is on the other half shows that half first and says so in the caption ("On 51 to 100: …"); the ghost finger taps the tab before it sweeps the other half; the pour fills 1–50, then shows 51–100 and goes on. The last look's cards stand where levels 1–4 put them (over the faded board sideways, by the clue card upright), so they never depend on the page.

**Layout test:** `upright.test.ts` gains level 7 at every view it already checks: on phone, small and tall the full board (100 cells of at least 64 units, apart, in view, clear of Home and the guide, and the jar at least 200 units high); on the captioned, short-phone, sideways and tablet views the paged board (50 cells and the two tabs at least 64 units, and the same buttons). It also checks which form each view takes, as in the table above.

## Play, feedback and credit

Everything in levels 1–4's [Guessing, crossing off, feedback and credit](jar-clues.md#guessing-crossing-off-feedback-and-credit) holds: the free first guess (the ghost finger's is 50), tap and sweep, the **Next clue**/**Last look** checks, one miss per distinct wrong board per clue, the second counted miss bringing one row hint, **Help** any time, the last look as a judgement that is never a miss, the pour and count, one sticker.

- **Explanations** are levels 1–3's, with 100's digits as above: "100 is still standing. Its digits are 1, 0 and 0, which add to 1, not 8." A wrongly crossed number on the other page is named the same way as any other. The explanation never names the count.
- **Hints** light the lowest wrong row, as before. On a board of ten rows a hint walk can take up to ten hints: the rule test walks sampled wrong boards at every clue of sampled level 7 boards and checks that following hints reaches the board that holds in at most ten hints.
- **The reveal** pours into the board's cells as at levels 1–6 (a pebble in each cell up to the count, so it reads as rows of ten), counted by tens and then ones on pentatonic notes; the caption shows the running number. The pet's closing sentence is unchanged; "Close from the start." is said when the first guess was within eight (the same share of the brim as five in sixty).

## Presentation

- **Art:** nothing new but the page tabs (rounded paper tabs in the board's wood frame, crayon outline per [ART-STYLE.md](../ART-STYLE.md)) and the half mark's reuse at brim 100. The pile test gains brim 100: over sampled seeds the pile's top stands within one pebble of `count / 100` of the jar, and the pile heights of any two last numbers differ by at least 30 units.
- **Voice:** 22 new clue lines under the existing `jarclues.*` prefix (`jarclues.clue.more-60` … `more-95`, `fewer-60` … `fewer-95`, `sum-13` … `sum-18`), whole lines with no slots, plus one stage line for a flipped page ("Look at the other half of the board."). They ship on device speech and get a voice-clip line in READY for rendering. `voice.test.ts` gains level 7: every clue a level 7 board can produce has a line.
- **How-to card** (level 7 only; avoid "later", "earlier" and "levels", which `howto.test` forbids): the hundred chart with "fewer than 85" sweeping its last two rows and 85 to 89, and the note "The board runs to 100 and so does the jar. 100's digits are 1, 0 and 0." On a paged view the card also shows the two tabs: "Tap 1–50 or 51–100 to see each half."
- **`describeLevel(7)`:** "Board to 100: a board of 1 to 100 and a jar that holds 100, five clues with ranges up to 95 and digit sums up to 18".

## Wording check (grown-up)

The new words are "hundred chart" (only on the game page) and the tab labels; every clue's wording is levels 1–4's. The level makes no claim about number sense, place value or school results.

## Build slice

**`jar-clues 5`, level 7 *Board to 100*** (grown-up; new level on an existing interaction plus the paged board and its tabs). Plan gains `rangeTop` and `sumTop` (55 and 12 at levels 1–6; 95 and 18 at level 7), and `top: 100`, `across: 10`, `halfMark: true`, `counts` 6–99; `CLUES` grows by the 22 clues above and `drawBoard` filters by the plan's ceilings; the digit helpers learn 100's three digits; `layout()` takes the board's rows and returns the full board or the paged board with its tabs; `LEVELS` and `describeLevel` as above.

**Checks:** typecheck; unit tests for level 7 (over sampled seeds a valid board within 200 draws, five clues, the count 6–99, the last numbers 15 apart, at least 80 of the 94 counts over 5,000 seeds, 100's digit-sum and digit-order truth, explanations for 100, the hint walk in at most ten hints, levels 1–6 boards unchanged for fixed seeds, the pile test at brim 100, voice coverage); the layout test above; one filtered `jarclues` browser play at grown-up level 7 on the short captioned phone (the paged board: flip a page, one wrong check, one Help whose row is on the other half, rotate, finish with one sticker); one 390 × 844 phone screenshot of the full board mid-round and one of the paged board; `fingerdemo` at level 7; a build.

## Source check

Nothing new was opened for this packet. The levels 1–4 sources stand as the [definition](jar-clues.md#source-check) records them. The clue table, the gap, the page tabs and the accounting are game rules; the jar and pebbles are invented. Whether 33 units of pile between the last numbers reads plainly at brim 100 on a phone is for the building session to judge from its screenshot; if it does not, widen the gap from 15 to 18 before building further (check the kept share again). Completing a round shows that the player applied these clues to this board, nothing more.
