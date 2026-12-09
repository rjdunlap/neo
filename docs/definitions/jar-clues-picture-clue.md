# Jar Clues, Half full?: the picture clue, level 6 (definition)

**Built:** level 6 (PR #2974) and its voice clips (PR #2981); nothing further to build here.

**Status:** defined 2026-12-08 (READY line 2989, docs only, branch `claude/nightly-define-jar-clues-picture-clue`) from the [levels 1–4 definition](jar-clues.md#build-batches)'s later proposal "a clue about the picture itself ("more than half full"), which would make the eye part of the deduction". It is one new grown-up level of `jar-clues`, not a new game. Built in PR #2974 (READY line 3009); see [the game page](../games/jar-clues.md) and [its verification entry](../verification/2026-12-08-jar-clues-level-6-half-full.md).

**Fun action and purpose:** the same jar on the jetty at Lantern Lake, sixty to the brim, with one new mark etched on the glass halfway up. Among the clues comes one that names no number: "Look at the jar. Is it more or less than half full?" The player looks, decides, and crosses off the half of the board the jar rules out (the mark stands for 30, so "more than half full" means more than 30). The other clues are levels 3's plain ones (odd and even, digits, multiples, primes and squares). At the end, two or three numbers stand in the same half of the board, and the jar is judged again for the last look. The learning is the levels 1–4 routine with the eye moved inside the deduction: a picture turned into an exact statement (half of 60 is 30, so above the mark means more than 30) and applied to the whole board like any other clue.

## Identity, band and placement

- **Level ID 6, `grownup` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 6, order: [1, 2, 3, 4, 6] } }`, so grown-ups skip the school level 5 and climb 1, 2, 3, 4, 6. Levels 1–5 keep their rules, looks and lines.
- **No new home, tile or icon.** Jar Clues stays on Lantern Lake; one more level changes no page.
- **Overlap.** Lasso Loops 6–7 ask a free guess against a benchmark jar of ten and never judge it. Here the eye's reading is judged at the check, so it is made easy to read (the clearance below). Measuring Post and Fill and Dump compare heights but never turn a height into a number property. Nothing else on the shelf turns a picture into a clue applied to a board of numbers.

## The jar, the half mark and the picture clue

**The jar** is levels 3–4's plain glass (no ten line), with one **half mark** etched at `JAR.h / 2` (110 of 220 units) across the glass, a little longer than the ten line was and with a small notch at each end so it reads as a mark, not a reflection. It carries no number. The brim is 60, as at levels 1–4.

**The count** is drawn from the numbers at least **8 away from 30**: 6–22 and 38–60 (40 counts). With the pile rule unchanged (its visible surface within about 4 units of `count / 60` of the jar's height), the visible surface then stands at least 25 units (about one and a half pebbles) clear of the half mark, above or below. Counts 23–37 never appear at level 6, so no round asks the player to judge a pile that sits on the mark.

**The picture clue** is a new kind, `picture`, with two hidden forms that the player is never told apart:

| Id | True of | Card and speech (the same for both) |
| --- | --- | --- |
| `jar-more` | 31–60 | "Look at the jar. Is it more or less than half full?" |
| `jar-less` | 1–29 | the same |

The board uses whichever form is true of the count. The card shows a small drawing of the jar's outline with its half mark and no pebbles, so the card itself never gives the answer. 30 is always crossed off by the picture clue (the pile is never on the mark), which the explanations below say plainly the first time it matters.

**The other clues** are level 3's pool: parity, counting by, digit sum, digit order, multiple, not a multiple, special (no range clue, no "ends in", no one-of-two). The picture clue does the range clues' work, so a level 6 board carries no "More than" or "Fewer than" clue at all.

## Level 6 plan and the generator

| Level | Clues | Kinds | Smallest cut | Gap | Jar | Also required |
| --- | --- | --- | --- | --- | --- | --- |
| 6 · *Half full?* (grown-up) | 4 | Level 3's without range, plus picture | 3 | 9 | Plain, half mark, brim 60 | Exactly one picture clue, at any place |

Validity is levels 1–4's list, plus: the count is 6–22 or 38–60; exactly one picture clue; no range clue. The generator is the same `drawBoard` loop with the count drawn from the 40 allowed counts and the plan's pool; the step that lists options refuses a second picture clue, and at the last place refuses any clue but the picture clue if none has come yet.

**Settled by simulation** (a scratch Python prototype of the clue table, validity and greedy draw above, not committed): over 20,000 seeded draws, **3,444 boards were kept** (about 5.8 draws per board, close to levels 1–4's three or four), covering **38 of the 40 counts** (11 and 58 never finish validly) and **1,329 different boards**. The picture clue came first on 1,060 boards, second on 977, third on 1,005 and last on 402, so it is not always the opening sweep. The last numbers were always in the same half as the count (the picture clue guarantees it). Boards ended with two numbers or three. Examples:

- count 51: *look at the jar* (more than half), *an odd number*, *a multiple of 3*, *the digits add to 6* leaves 33 and 51;
- count 46: *look at the jar* (more than half), *the ones digit is bigger*, *not a multiple of 4*, *the digits add to 10* leaves 37 and 46;
- count 18: *look at the jar* (less than half), *not a multiple of 4*, *an even number*, *a multiple of 6* leaves 6 and 18;
- count 16: *an even number*, *look at the jar* (less than half), *a multiple of 4*, *a square number* leaves 4 and 16.

These numbers show the generator is practical; the build's tests check the properties on their own seeds.

## Play, feedback and credit

Everything in levels 1–4's [Guessing, crossing off, feedback and credit](jar-clues.md#guessing-crossing-off-feedback-and-credit) holds: the free first guess, tap and sweep, the **Next clue**/**Last look** checks, one miss per distinct wrong board per clue, the second counted miss bringing one row hint, **Help** any time, the last look as a judgement that is never a miss, the pour and count, one sticker.

**The picture clue at the check.** A board holds when the standing numbers are exactly those every shown clue allows, the picture clue included. Crossing off the wrong half is a miss like any other wrong check: the jar was on screen, the mark is a pile and a half clear, and the check comes only when the player presses **Next clue**. The explanation names the reading, then the lowest wrong number, as levels 1–4 do:

- wrong half standing: "40 is still standing. The pebbles stop below the half mark, so the jar is less than half full: fewer than 30."
- right half crossed off: "34 is crossed off. The pebbles stop above the half mark, so the jar is more than half full, and 34 fits every clue so far."
- 30 itself: "30 is still standing. 30 would put the pebbles right on the half mark, and they stop well above it."

The explanation never names the count, as before. The row hint is unchanged: it lights the wrong numbers of the lowest wrong row and says the working ("The jar is more than half full. In this row 21 to 29 are less than half. Cross them off.").

**The ghost finger** plants its guess on 30, reads the jar from the count's half, and plays on as at levels 1–4.

## Presentation

- **Layout:** levels 3–4's exactly (64-unit cells, ten across, the strip above the board). The picture clue's card is the same size as any clue card; its little jar drawing sits where a clue's text would start, with the sentence beside it. No layout constant changes.
- **Art:** the half mark (an etched line with end notches, the glass's own outline colour) and the card's small jar outline, both Pixi `Graphics` in palette colours. A unit test checks, over sampled seeds and every allowed count, that the pile's visible surface (every surface pebble's top) stands at least 20 units from the half mark on the count's side.
- **Voice:** new lines under the existing `jarclues.*` prefix, whole lines with no slots, rendered as clips: the clue line ("Look at the jar. Is it more or less than half full?"), two reading lines for faults and hints ("The jar is more than half full." "The jar is less than half full."), and one fault line for 30 ("That number would put the pebbles right on the half mark."). `voice.test.ts` gains the level 6 clue and its fault and hint lines. The caption carries the numbers, as at levels 1–4. Level 6 first shipped these as `jarhalf.*` on device speech; the voice pass of 2026-12-08 named them `jarclues.clue.jar`, `jarclues.reading.more`, `jarclues.reading.less` and `jarclues.fault.on-mark` and rendered all four clips.
- **How-to card** (level 6 only; avoid "later", "earlier" and "levels", which `howto.test` forbids): the jar with its half mark beside a board whose top three rows are swept off, and the note "The jar holds 60 to the brim, so the half mark stands for 30. Above it means more than 30, below it fewer than 30."
- **`describeLevel(6)`:** "Half full?: four clues, one of them read from the jar itself, more or less than half full, with no more-than or fewer-than clues".

## Wording check (grown-up)

The new words are "half full", "half mark" and "more or less than": everyday words, and half of 60 is said outright on the how-to card. No new number term appears. The level makes no claim about estimation skill.

## Build slice

**`jar-clues 4`, level 6 *Half full?*** (grown-up; new level on an existing interaction, plus the half mark's art and the card's jar drawing). Plan gains `counts` (the allowed counts; levels 1–5 keep 6 to top) and `halfMark: boolean`; a new `picture` clue kind with its two forms; `allowedBeside`, `valid` and `drawBoard` as above; the explanation and hint text for the picture clue; `LEVELS` and `describeLevel` as above.

**Checks:** typecheck; unit tests for level 6 (over sampled seeds a valid board within 200 draws, exactly one picture clue and no range clue, the count 6–22 or 38–60, the last numbers in the count's half and at least 9 apart, the generator reaching at least 30 of the 40 counts over 5,000 seeds), the picture clue's truth table (30 false for both forms), the explanations for the wrong half and for 30, the hint walk at level 6 in at most six hints, the pile clearance test above, voice coverage, levels 1–5 boards unchanged for fixed seeds; one filtered `jarclues` browser play at grown-up level 6 (one check with the wrong half crossed off, one Help, rotate, finish with one sticker); one 390 × 844 phone screenshot with the picture clue's card showing; `fingerdemo` at level 6; a build.

## Source check

Nothing new was opened for this packet. The levels 1–4 sources stand as the [definition](jar-clues.md#source-check) records them (the Esti-Mysteries shape, the practice standards' reading of estimation as a check on reasonableness). The half mark, the clearance, the clue table and the accounting are game rules; the jar and pebbles are invented. Whether 25 units of clearance reads plainly on a phone is for the building session to judge from its screenshot; if it does not, widen the clearance from 8 to 10 (counts 6–20 and 40–60) before building further. Completing a round shows that the player read this jar and applied these clues to this board, nothing more.
