# Frog Hop, level 21 *Two frogs* (definition)

*Game `frog-hop` · level 21 · top of `school` and `grownup` (about 9 and up) · defined 2026-12-02 on `claude/define-frog-hop-two-frogs` · [number-structure study](../deep-dives/subjects/number-structure.md#build-slices-in-order) NS3, handed to the [Frog Hop dive](../deep-dives/frog-hop.md#build-slices-in-order) slice 14. Docs only; the build is its line in Next ten.*

**Fun action and purpose.** Two frogs sit on the bank at 0: the green frog hops 3 pads at a time, the orange frog 4. Each takes its first hop on its own (green to 3, orange to 4) and waits. She taps the pad where she thinks they will **first land together**, then watches both frogs hop on, counting, until they meet. The learning goal is **common multiples and the least of them** (6.NS.B.4: the least common multiple of two whole numbers up to 12), reached the way children first do it, by listing each frog's landings and looking for the first shared one. The pair 4 and 6 meets on 12, not 24, so "just multiply" is visibly not the rule.

**Overlap checked.** Level 19 *Who is further along?* already puts two frogs on the line (its green and orange frogs and their name slots are reused here) but compares two places; nothing in Frog Hop hops two strides at once. Level 13 *Hop by tens* and level 20 *Hops of a hundred* hop one stride. Bubble Pop 14 and Little Helpers skip count one sequence. Orchard Rows 4–6 (NS1) are factors and primes in rows, not two sequences meeting. Monster Munch 14 (NS2) is remainders. The study's NS5 square tiles (greatest common factor) stays a sketch.

## Level ID and play order

`mode: 'two-frogs'`, appended to `PLANS` as **level 21** (the next free ID; if another level takes 21 first, this takes the next free ID and this page's number is read as a name): `{ mode: 'two-frogs', top: 24, questions: 4, name: 'Two frogs: two frogs hop by two numbers from 0; tap the first pad both land on (the least common multiple)' }`.

- `LEVELS.school` becomes `{ min: 3, max: 21, order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21] }`: the school ladder unchanged, then 21 at its top. 16 to 20 stay out of school as today (the younger bands' entries and the grown-ups' level 20).
- `LEVELS.grownup` becomes `{ min: 13, max: 21, order: [13, 14, 15, 20, 21] }`.
- No `entryLevels` change. `describeLevel` reads the plan name. Not a couch level (no `control()` mapping, so the couch catalog skips it).
- `two-frogs` joins `HopMode`; `answerOf` and `answerSlot` gain its case (the meeting pad), so the ghost finger and any future bot read one rule.

## A round, step by step

1. **The pond, folded into rows.** The line 0–24 is too long for one row of 104-unit pads, so it folds into rows that read like text, with a small reed bridge at each row's end: **landscape** three rows of 9, 9 and 7 (0–8, 9–17, 18–24) at the usual 104 pitch; **upright** five rows of 5 (0–4 … 20–24) at the 140 horizontal pitch upright already uses. Every pad shows its numeral. Row pitch 140 landscape; upright 132, with each pad's tap box 104 wide and 128 tall so rows never overlap (above the 100-unit floor). The rows hang up from the bottom edge above the guide's corner, as the other upright levels do, and a layout test checks the fit (below).
2. **The sign** shows the two frog faces, each with its hop size written beside it as a numeral on a little arc ("3" by the green frog, "4" by the orange). Which colour gets which hop size is seeded per question, as level 19 seeds its names.
3. **First hops.** Both frogs leave the bank together and each takes one hop, saying its landing ("three", "four"); each landing leaves a small dot of the frog's colour under the pad's numeral. The pet says: "The green frog hops 3 at a time and the orange frog hops 4. Where will they first land together?"
4. **Trying is free.** Tapping a frog's face on the sign makes that frog hop once more along its own stride, saying the landing and leaving a dot, so she can list its landings herself (the listing method is the learning, not a shortcut). A frog that would hop past 24 wobbles on its pad instead. A frog tap is never a miss or a hint.
5. **Her answer** is a tap on a pad. Touch-down lifts the pad at once and a ring marks it. Then the frogs hop on from where they stand, both together, one hop each per beat (0.5 s), counting aloud and dotting, **until the earlier of** her pad and their first meeting:
   - **Right** (the first meeting pad): both land on it; the pad blooms; the pet says "Both land on 12! Three, six, nine, twelve, and four, eight, twelve." (each frog's landings read from its dots). Next question.
   - **One frog lands there**: they stop at her pad; the one frog stands on it, the other has hopped past or stops short. "The green frog lands on 9, but the orange frog hops from 8 to 12." One miss; the frogs stay where they stopped, their dots stay, and she taps again.
   - **Neither lands there**: they stop at the last landings before her pad. "Neither frog lands on 10." One miss; as above.
   - **Past the first meeting** (her pad is beyond it, for example 24 for 3 and 4, a common multiple but not the first): the frogs stop together on the meeting pad, which glows. "They meet on 12 first!" One miss and one hint (the answer was shown), counted through `hintCharge` as a shown answer; she taps the glowing pad to finish the question.
6. After the fourth question the round ends as every round does.

A pad she already tapped wrong replays its line and is free (not a second miss). Pad 0 is the bank, where both frogs started: a tap there is free and gets "They both start on 0. Where do they land together next?"

## Questions (`logic.ts`)

`HopQuestion` gains `strides: [number, number]` (green, orange) for this mode; `target` is the meeting pad and `start` is 0.

- **The pair pool** (hop sizes 2 to 8, neither dividing the other, least common multiple at most 24, so the meeting is always on the line and strictly past both first hops): (2, 3) → 6, (2, 5) → 10, (2, 7) → 14, (3, 4) → 12, (3, 5) → 15, (3, 7) → 21, (3, 8) → 24, (4, 5) → 20, (4, 6) → 12, (6, 8) → 24. A pair where one size divides the other ((2, 4), (3, 6)) is left out: the meeting would be the bigger frog's first hop, with nothing to look for.
- The **first question is authored**: 3 and 4, meeting on 12.
- The other three are seeded from the pool: one from the **coprime easy** set {(2, 3), (2, 5), (3, 5), (2, 7)}, one from the **shared-factor** set {(4, 6), (6, 8)} (where the meeting is less than the product), one from the rest; all four pairs distinct, the order of the last three shuffled, no two consecutive questions with the same meeting pad, and the green/orange assignment seeded.
- Pure helpers: `lcm(a, b)`, `landings(stride, top)` (a frog's pads, ascending, to `top`), `firstMeeting(q)`, `stopFor(q, tapped, positions)` (where each frog stops after a tap: its last landing at or below `min(tapped, firstMeeting)`), and `twoFrogsKind(q, tapped)` returning `'meet' | 'one' | 'neither' | 'past' | 'bank'`. Nothing is compared in pixels.

## Misses, hints and accounting

- **A miss** is a tap of kind `one`, `neither` or `past`, once per pad (a repeat is free). Frog taps, bank taps and repeats cost nothing.
- **Two misses** in a question, or **Show a hint** from the pause sheet: each frog's remaining landings appear ahead as faint dots of its colour up to 24, pads holding both colours get a ring, and the first ring glows; the pet says "Look for a pad with both colours." Charged through the existing `hintCharge(wrongs, glowing, helped)`, one hint per question at most (a `past` tap that already showed the meeting counts as that question's hint).
- A question answered with no miss and no hint is independent, whatever number of frog taps she used. Assisted completion earns the sticker as always, not mastery. Two smooth rounds step up (nowhere: the top of both windows); two struggling rounds step down to 15 in school or 20 in the grown-up window.

## Voice, how-to and bot

- **Voice** (`voice.ts`, name and number slots, device speech until a render run; no clip has to be rendered): `hop.two` "The {a} frog hops {x} at a time and the {b} frog hops {y}. Where will they first land together?"; `hop.two.yay` "Both land on {n}!" followed by the landings read as numerals; `hop.two.one` "The {a} frog lands on {n}, but the {b} frog hops from {m} to {k}."; `hop.two.none` "Neither frog lands on {n}."; `hop.two.past` "They meet on {m} first!"; `hop.two.bank` "They both start on 0. Where do they land together next?"; `hop.two.hint` "Look for a pad with both colours." Numerals 1–24 use the existing numeral speech path.
- **Words.** "First land together" in speech; *common multiple* and *least common multiple* only in `describeLevel` and the grown-ups' page.
- **How-to** (`howto.ts`): a `{ from: 21 }` entry, "Two frogs hop by different numbers. Tap a frog to see where it lands next, then tap the first pad both frogs land on." The current top open entry is bounded to end below 21 (keeping 16–20's own entries as they are).
- **Bot** (`autotouch` and `fingerdemo`): taps the green frog's face until it is one hop short of the meeting, then the meeting pad (`answerSlot` for `two-frogs`), so the demonstration shows the listing; at most 11 taps a question (stride 2 to 24), four questions, well inside the 75-second demo budget.

## Screen and controls

The frogs are level 19's two frogs at the same size, standing on their pads; they are not themselves tap targets, so every tap on a pad (with or without a frog on it) is an answer. The **hop buttons are the two frog faces on the sign**, each at least 120 by 120 units with its hop size beside it, side by side at the sign's centre; touch-down presses the face at once. Dots are `Graphics` per landing, tracked and destroyed with the question. No cards, so the guide keeps its corner.

## Rule tests

- The pool is exactly the ten pairs above: sizes 2–8, neither divides the other, `lcm ≤ 24`, and `lcm > max(a, b)`.
- `firstMeeting` equals `lcm`, and is in both `landings` lists, and no smaller positive pad is.
- First question is 3 and 4 → 12. Every seeded round: four distinct pairs, one coprime easy pair, one shared-factor pair, no repeated meeting on consecutive questions, all meetings ≤ 24.
- `twoFrogsKind` is defined for every pad 0–24 of every pair; exactly one pad is `meet`; every common multiple above the meeting is `past`; `one` and `neither` match the landings lists.
- `stopFor` never moves a frog backwards or past the meeting, and a frog's stop is always one of its landings (or 0).
- Layout at four views (landscape and upright, phone and tablet): 25 pad boxes, none overlapping, each at least 100 by 100 after scaling, all inside the view and clear of the guide's corner, the sign and its two 120-unit faces clear of the top row.

## Check tier

New interaction (a folded line and two strides): typecheck, the rule tests, **one** filtered scripted play of level 21 upright (first question, one wrong pad, one hint), `fingerdemo` at 21, one portrait phone screenshot; `npm run build` only if shared files change. No couch run, no offline run.

## Open decisions and defaults

1. **Band.** Default: top of school (about 9 and up, as Monster Munch 14) and the grown-up window after 20. Alternative: grown-up only. Default stands.
2. **The past-the-meeting tap.** Default: one miss and the shown answer counts as the question's hint. Alternative: not a miss, since it is a common multiple. Default stands: the question asks for the first meeting.
3. **Free frog taps.** Default: unlimited, never charged; listing landings is the method. Alternative: hide them after the first hop. Default stands.
