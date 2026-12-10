# Jar Clues, Board to 100: level 7 (definition)

**Status:** defined 2026-12-10 (READY line 4880, docs only, branch `claude/define-jar-clues-7`) from the [levels 1–4 definition](jar-clues.md#build-batches)'s later proposal "a board to 100 with a jar to match, which needs its own layout check". It is one new grown-up level of `jar-clues`, not a new game. Build slice `jar-clues 5` below.

**Fun action and purpose:** the same jar on the jetty at Lantern Lake, now filled from a bigger sack: it holds a hundred pebbles to the brim. Plant a first guess on a board of the numbers 1 to 100, ten rows of ten. Five clues arrive one at a time; after each, cross off what it rules out and press **Next clue**. Two or three numbers are left standing, at least fifteen apart. Look at the jar and choose one, and the jar pours out and is counted. The learning is levels 1–4's routine on the whole hundred square: range clues now reach into the upper rows ("more than 70"), and digit sums run as high as 18 ("the digits add to 16" leaves 79, 88 and 97 in a diagonal), so applying one clue means scanning a board that no longer fits in a glance. The judgement at the end is the same size by eye as level 3's.

## Identity, band and placement

- **Level ID 7, `grownup` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 6, 7] } }`, so grown-ups climb 1, 2, 3, 4, 6, 7. Levels 1–6 keep their rules, looks, lines and seeded boards.
- **No new home, tile or icon.** Jar Clues stays on Lantern Lake; one more level changes no page.
- **Overlap.** No other game on the shelf has a hundred square to which number-property clues are applied. Lasso Loops' estimation levels stay with a free guess and loops of ten. Levels 1–4 cover the same clue kinds on 1–60; what level 7 adds is the scale: the upper rows, digit sums past 12 and a jar whose brim stands for 100.

## The board, the jar and 100's digits

**The count** is a whole number from 6 to 100. **The board** is 1 to 100 in ten rows of ten (1–10, 11–20 … 91–100); a column is a last digit, as on the 1–60 board.

**100's digits.** 100 is the one three-digit number on any Jar Clues board, and it is a cell whether or not the count reaches it, so every digit clue has to say what it does with it. Its digits are 1, 0 and 0: they add to 1, and its tens and ones digits are both 0, so neither "the ones digit is bigger" nor "the tens digit is bigger" is true of it. The code changes with this: `tens(n)` becomes `Math.floor(n / 10) % 10` (today it gives 10 for 100) and `digitSum` adds every digit. Both give the same answers as now for every number up to 60. The explanations say it outright: "100's digits are 1, 0 and 0, which add to 1." and "100's tens and ones digits are both 0, so neither is the bigger one." The one-digit convention (7 is "0 and 7") is unchanged.

**The jar** is levels 3–4's plain glass (no ten line, no half mark), with the brim standing for 100: the pile's top is at `count / 100` of the jar's height (`fillShare(count, 100)`), and the pile rule, pebbles and sizes are unchanged. The last numbers standing are at least **15** apart. At this brim, 15 is 15 hundredths of the jar's 220 units, about 33 units, which is exactly level 3's gap of 9 at a brim of 60 (9 sixtieths of 220, also about 33 units). So the last look asks the eye for the same separation level 3 already ships, about two pebbles' height.

**The clues** are level 3's pool (range, parity, counting by, digit sum, digit order, multiple, not a multiple, special; no "ends in", no one-of-two, no picture clue), widened for the hundred square:

| Kind | Level 7's clues | New at level 7 |
| --- | --- | --- |
| Range | "More than *a*" and "Fewer than *a*" for *a* = 5, 10 … 95 (38 clues) | *a* = 60 … 95: 16 clues, `more-60` … `more-95`, `fewer-60` … `fewer-95` |
| Digit sum | "The digits add to *s*" for *s* = 3 … 18 (16 clues) | *s* = 13 … 18: 6 clues, `sum-13` … `sum-18` |
| Parity, counting by, digit order, multiple, not a multiple, special | As at level 3 | None |

That is 22 new plain clues, each with its own whole spoken line and no slots, and 81 plain clues in all.

**The new clues belong to level 7 only.** The pool is built by kind, and `sum-13` and `sum-14` are true of 49, 58 and 59, so without a limit they would enter levels 2, 3, 4 and 6; the new range clues would likewise join `EITHERS` and change level 4's one-of-two clues. The plan therefore gains two fields, `rangeTo` (55 at levels 1–6, 95 at level 7) and `sumTo` (12 at levels 1–6, 18 at level 7), and `drawBoard` and `valid` drop any range clue past `rangeTo` and any digit sum past `sumTo`. `EITHERS` is built from the range clues up to 55 only and stays at 248. A unit test checks that fixed seeds draw byte-identical boards at levels 1–6 before and after the change.

## Level 7 plan and the generator

| Level | Board | Clues | Kinds | Smallest cut | Gap | Jar | Also required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 7 · *Board to 100* (grown-up) | 1–100, rows of ten | 5 | Level 3's, ranges to 95, digit sums to 18 | 3 | 15 | Plain, brim 100 | At least one multiple, not-a-multiple or special clue |

Validity is levels 1–4's list with the board's top at 100 and the plan's limits: every clue is true of the count; each clue crosses off at least 3 of the numbers still standing; more than three stand before the last clue and two or three after it, the count among them; the last numbers are at least 15 apart; no clue twice, at most one "More than" and one "Fewer than"; at least one multiple, not-a-multiple or special clue. The generator is the same `drawBoard` loop with the plan's top, limits and count range.

**Settled by simulation** (a scratch node script with this clue table, validity rule and greedy draw, seeded with a 32-bit mixing generator; not committed): over 20,000 draws, **3,363 boards were kept** (about 5.9 draws per board, against levels 1–4's three or four and level 6's 5.8), covering **93 of the 95 counts** (11 and 89 never finish validly) and **3,320 different boards**. A second seed gave 3,357, 93 counts and 3,304 boards. 2,563 boards ended with two numbers and 800 with three. The first clue was a range clue on about three boards in four; the last was a digit sum on 2,061, a multiple on 651, counting by on 264 and a special clue on 165. A new range clue (60–95) appeared on 2,554 boards and a new digit sum (13–18) on 368.

Two alternatives were tried and set aside:
- **Digit sums only to 12** (reusing every existing clip but the range ones) left 12 of the 95 counts unreachable, among them 59, 67–69, 79, 86, 87, 94, 95 and 97, so the top rows would seldom hold the count.
- **Four clues** worked as well (92 counts, 2,909 boards), but five keeps level 7 a step beyond level 3's four on a board two-thirds larger, and matches level 4's length.

Examples (from the simulation):

- count 73: *more than 45*, *fewer than 95*, *not a multiple of 5*, *the digits add to 10*, *an odd number* leaves 73 and 91;
- count 97: *more than 35*, *not a multiple of 4*, *not a multiple of 3*, *a prime number*, *the digits add to 16* leaves 79 and 97;
- count 94: *more than 10*, *not a multiple of 3*, *an even number*, *the tens digit is bigger than the ones digit*, *the digits add to 13* leaves 76 and 94;
- count 45: *more than 10*, *fewer than 95*, *an odd number*, *a multiple of 3*, *you say it counting by fives* leaves 15, 45 and 75.

The build's tests check the properties below on their own seeds; these figures show that the generator is practical, not rule-test totals.

## Play, feedback and credit

Everything in levels 1–4's [Guessing, crossing off, feedback and credit](jar-clues.md#guessing-crossing-off-feedback-and-credit) holds: the free first guess, tap and sweep, the **Next clue**/**Last look** checks, one miss per distinct wrong board per clue, the second counted miss bringing one row hint, **Help** any time, the last look as a judgement that is never a miss, the pour and count, one sticker. The explanations take the lowest wrong number, as before, and never name the count; for 100 they use the sentences above.

- **The hint walk** fixes one row of ten per hint, and the board has ten rows, so following hints reaches a holding board in **at most ten hints** (six on the 1–60 board).
- **The ghost finger** plants its guess on 50 (`botGuess` is already half the top) and plays on as at levels 1–4.
- **The reveal** pours into the tray in rows of ten, up to ten rows, and counts by tens and then by ones as before; the caption and the tray carry the number.

## Presentation

**The 390 × 844 phone holds the whole board.** Upright on the 390 × 844 phone (the 768 × 1,502 game view with the caption strip, and 768 × 1,662 without it), the strip of jar, clue card and note stays at the top as at levels 1–4 (to 270), and the board of ten rows sits beneath it with the button row under that. Ten rows at the largest cell, 74 units, take 740: 278 + 740 + 12 + 90 = 1,120, inside the 1,326 units above the caption strip. The same holds on the 375 × 667 and tall screens without a caption bubble (1,190 and 1,322 units). Every number cell is 74 units, well above the grown-up 64.

**Shorter captioned phones show the board in two halves.** On the captioned small phone (768 × 1,206, caption bubble from 781) and the 390 × 625 browser-play view (bubble from 806), the space under the strip and above the bubble is about 500 units. Ten rows at 64 need 640, so the whole board cannot fit at the grown-up minimum, and AGENTS allows a grown-up board that cannot fit to zoom or scroll, never to shrink. The precedent is Word Search's sliding grid (a window over a grid too big for it, with the hint scrolling its ringed letter into view). Here a free drag would fight the sweep, so the board shows **one half at a time**, rows 1–50 or rows 51–100, five rows of ten at up to 74 units (370 tall: 278 + 370 + 12 + 90 = 750, inside 775). A **half switch** in the button row, between **Help** and **Next clue**, flips it. The switch is labelled with the other half's numbers ("51 to 100"), with a small two-block picture whose shown half is filled, so the switch does not lean on colour. The rules for the switch:

- The switch is a free move, like crossing off: it is never a miss or a hint and is never refused.
- A sweep stays inside the half on screen; it stops at the half's edge.
- The check judges the whole board, both halves. If the lowest wrong number is on the hidden half, the board flips to that half before lighting it; a hint does the same with its row.
- A new clue leaves the board on the half it was showing.
- The last look's cards stand in the clue card's place as at levels 1–4, so the halves never hide them.
- The ghost finger taps the switch when its next stroke is on the other half.

Which views use the halves is not hard-coded by name: the layout uses the whole board whenever the strip, ten rows at 64 and the button row fit above the caption, and the halves otherwise. The layout test asserts which mode each view gets (the whole board at the three upright screens and the 390 × 844 phone, halves at the captioned small phone and the 390 × 625 view), so a change to the caption that moves a view is caught.

**Sideways** (the board on the left, the jar, the clues and the buttons on the right). Level 6's board starts at y 212, below Home's column, and ten rows cannot fit under it in the 768-unit height, so level 7 starts the board near the top, right of Home's column and the guide's corner (x ≥ 155), centred in the height, as level 5's school board does. On a phone held sideways (1,362 × 768 and 1,231 × 768) the cells are 74 units and the right panel keeps its 256 units or more. On the 1,024 × 768 tablet, 64-unit cells leave the panel 207 units wide (155 + 640 + 12 = 807 to 1,014), which still holds the 200-unit jar, the clue card, the note and the buttons one above the other. The board never drops below 64 to widen the panel.

**The layout test** (`upright.test.ts`, extended with level 7's targets) checks at every view in its list: every visible number cell at least 64 units, apart, in view and clear of Home and the guide; the clue card, **Help**, **Next clue** and (where shown) the half switch at least 64 units; the jar keeping at least 200 units of height upright; the two or three last-look cards at least 64 units; and the whole-board or halves mode named above. `cellBox` and `numberAt` work on the half shown, and a unit test checks that `numberAt` at every visible cell's centre returns that cell's number in both halves.

- **Art:** no new art beyond the half switch's two-block picture. The board draws ten rows instead of six; the jar, pebbles and tray are unchanged.
- **Voice:** the 22 new clue lines under the existing prefix, whole lines with no slots: `jarclues.clue.more-60` … `jarclues.clue.more-95`, `jarclues.clue.fewer-60` … `jarclues.clue.fewer-95` ("More than 60." … "Fewer than 95.") and `jarclues.clue.sum-13` … `jarclues.clue.sum-18` ("The digits add to 13." …). The build ships them on device speech; a follow-up voice pass renders the clips, as level 6's did (PR #2981). The fault, hint and stage lines are unchanged; 100's digit sentences are in the caption, and the spoken fault line is the existing one. `voice.test.ts` gains a case that every clue a level 7 board can produce has a line.
- **How-to card** (level 7 only; avoid "later", "earlier" and "levels", which `howto.test` forbids): the hundred square with "more than 70" sweeping off the first seven rows, and the note "The board runs 1 to 100, and the jar holds 100 to the brim. 100's digits are 1, 0 and 0." The one-digit "0 and 7" line stays for levels 1–4.
- **`describeLevel(7)`:** "Board to 100: five clues on a board of 1 to 100 and a jar that holds a hundred, at least one about multiples, primes or squares".

## Wording check (grown-up)

No new kind of clue and no new number term: "more than 85" and "the digits add to 16" are the existing sentences with larger numbers. The one new idea is a three-digit number's digits, which the how-to card and every explanation that touches 100 say outright. The half switch's label is two numbers ("51 to 100"). The level makes no claim about estimation or number sense.

## Build slice

**`jar-clues 5`, level 7 *Board to 100*** (grown-up; new level on an existing interaction, plus the halves layout). Plan gains `rangeTo` and `sumTo`; `top` becomes 100 and `rows` 10 at level 7 (the layout's `Grid` takes its rows from the plan instead of the constant 6); `tens` and `digitSum` handle 100; the 22 new clues and their explanations; the halves mode in `layout.ts` with the half switch, `cellBox` and `numberAt` on the half shown, and the flip at a check or hint; the sideways board near the top; `LEVELS` and `describeLevel` as above.

**Checks:** typecheck; unit tests for level 7 (over sampled seeds a valid board within 200 draws, the count among the last numbers, the gap at least 15, at least one multiple, not-a-multiple or special clue, no clue outside the table, the generator reaching at least 80 of the 95 counts over 5,000 seeds), the truth and explanations of the digit clues at 100 and of `sum-13` … `sum-18`, levels 1–6 boards byte-identical for fixed seeds and `EITHERS` still 248, the hint walk at level 7 in at most ten hints across both halves, the pile test with brim 100, the layout test above with its modes, voice coverage; one filtered `jarclues` browser play at grown-up level 7 at 390 × 625 (so the halves show: one wrong check whose lowest wrong number is on the hidden half, one Help, the switch, rotate, finish with one sticker); one 390 × 844 phone screenshot of the whole board mid-round; `fingerdemo` at level 7; a build.

**Follow-up:** a voice pass for the 22 new clue lines (`jarclues.clue.more-60` … `more-95`, `fewer-60` … `fewer-95`, `sum-13` … `sum-18`), needing a Mac, after the build merges.

## Source check

Nothing new was opened for this packet. The levels 1–4 sources stand as the [definition](jar-clues.md#source-check) records them (the Esti-Mysteries shape, the practice standards' reading of estimation as a check on reasonableness). The hundred square, the brim, the gap, the halves and the clue table are game rules; the jar and pebbles are invented. Whether 15 in 100 reads as plainly as level 3's 9 in 60 on a phone is for the building session to judge from its screenshot: the pile heights differ by the same 33 units, but more pebbles may make the surface busier. If it does not read plainly, widen the gap to 18 before building further. Completing a round shows that the player applied these clues to this board and judged this jar, nothing more.
