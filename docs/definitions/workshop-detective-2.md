# Workshop Detective, level 2: The three-note case (definition)

Defined 2026-11-28 on branch `claude/define-workshop-detective-2`, [PR #2425](https://github.com/rjdunlap/neo/pull/2425), from the first of the [level 1 definition](workshop-detective.md)'s later proposals: a three-note case, where one test can rule out one note but leave two standing. Game `workshop-detective`, `grownup` band. **Docs only:** no code, level, voice line or art exists yet. Level 1 is unchanged, and every name, table and count below is separate from its own; new exports sit beside level 1's in `logic.ts` and `layout.ts`.

**How the READY line is read.** The line asks for "three notes to test, at most one change a test". With three notes that can each be the true one and a lamp that is only bright or dim, no design can promise that a test rules out at most one note: lifting the true note's lever on its own rules out the other two at once. So "one change a test" is read in this repository's own words for the practice (Ramp Race's *One Change* and the study's *Two Tries, One Change*): **each test changes one lever** from the all-down setting. A first test therefore decides the case outright in one look in three, and the build's tests enumerate both paths.

## What you do

A wider lamp from the lamplighter's bench has **three levers**, each up or down. Two cards record what it did: all three down, dim; all three up, bright. Three notes each give an explanation, one for each lever: *the acorn lever sets the light*, *the leaf lever sets the light*, *the snail lever sets the light*. One of them is right.

As in level 1, first decide what the two records can show: all three notes fit them, so mark all three **fits** and Check. Then the levers unlock. This bench takes **one change at a time**: lifting a lever drops any other lever back down, so every test is all down with one lever up. Press **Try it** as often as you like. A dim lamp rules out only the lifted lever's note and leaves two standing; a bright lamp rules out the other two. Mark the notes again and Check: the case closes when exactly the one note that fits every record is marked fits.

The learning is the step past level 1: a result can rule out one explanation without deciding between the rest, and the next test must be chosen between the explanations still standing. Re-lifting a lever whose note is already ruled out, or trying all down, repeats a record and adds nothing.

| Level | Name (`describeLevel`) | What it is |
| --- | --- | --- |
| 1 | *Two notes, one bench lamp: find the test that tells them apart* | Unchanged |
| 2 | *Three notes, one lever at a time: rule them out one by one* | This definition |

`LEVELS` becomes `{ grownup: { min: 1, max: 2 } }`; the ladder is simply `min..max`, so no `order`. Level 1's two smooth rounds step up to level 2 by the usual rule, which is what makes the game's second rung reachable from Today's six. Use the classic round contract: level progress and one sticker. Nothing is saved between rounds.

## The invented lamp, level 2

The level-1 tag stays ("A made-up lamp. It follows its own rule."), and a second tag line speaks the bench's rule: "One lever at a time on this bench."

**New pictures, so no level-2 lamp reads as a level-1 lamp.** Level 2 draws its own two **lever trios**: *acorn, leaf, snail* and *key, button, kite*. None of level 1's shell, feather, star or moon appears, the lamp stands on a wider three-slot base, and no picture suggests a real cause of light (no sun, flame, star, moon, wire or battery). A player who saw a shell lever decide a blue level-1 lamp is never contradicted at level 2.

**The look fixes the rule.** The round draws, with `ctx.rng`, a *look*: a trio (2), a rotation of the trio along the bench (3: which of its levers sits on the left, the others following in the trio's order) and a shade from level 1's four colours (4), **24 looks** in all. Write the shade's index as *s* (blue 0, pink 1, green 2, orange 3) and the rotation as *r* (0 to 2). The true lever is the one at screen position `(r + s) mod 3` (left 0, middle 1, right 2). Then:

- **each screen position** holds the true lever in 8 of the 24 looks (4 of each trio's 12);
- **each lever of a trio** is the true one in 4 of that trio's 12 looks;
- a lamp that looks the same always follows the same rule.

An enumeration test checks all three. The pet opens with "A new lamp from the bench."

## The case

Write the trio's levers as *P*, *Q* and *R* (its first, second and third pictures), each 0 (down) or 1 (up). Each note says the lamp is **bright exactly when its lever is up**. The lamp's result for a setup is the true note's prediction; nothing is random after the round is drawn.

**The setups.** Two are opening records only, and the bench offers four:

| Setup | P note | Q note | R note | Where it comes from |
| --- | --- | --- | --- | --- |
| All down | dim | dim | dim | Opening record 1, and the bench with no lever lifted (a repeat) |
| All up | bright | bright | bright | Opening record 2 (the bench cannot set it) |
| P up, the others down | bright | dim | dim | A test |
| Q up, the others down | dim | bright | dim | A test |
| R up, the others down | dim | dim | bright | A test |

**Why this opening.** It is level 1's property kept for three notes: all down and all up are the only pair of setups that every note fits, so the opening cannot decide anything before the player tests.

**What a test does.** Lifting lever *X* and trying it:

- if *X*'s note is true, the lamp is **bright**, and the two other notes (which said dim) are ruled out: the case is **decided** in one test;
- otherwise the lamp is **dim**, and only *X*'s note (which said bright) is ruled out: the case is **narrowed**, with two notes still standing;
- from narrowed, lifting either standing lever decides the case, whatever the lamp does.

So every look closes in at most two tests, and for every look exactly one of the three first tests decides at once. Lifting a ruled-out lever again, or trying all down, repeats a record.

**The record state** is the set of notes that fit every record so far, shown by the records on screen:

- **undecided:** all three fit (only the opening records);
- **narrowed:** two fit (one dim test);
- **decided:** one fits (a bright test, or two dim tests).

The state only shrinks. Misses are keyed on this set (for example `PQR`, `QR`, `R`), not on the setups tried.

## Marks, the Check and every answer

Each note card carries level 1's two toggles, **fits** and **ruled out**, both unset at the start, with the same tapping rule. With any note unmarked, Check pulses the unmarked cards and says "Mark all three notes first.", free.

**The right marks** for a state are *fits* for each note in the set and *ruled out* for the rest. There are eight complete mark sets; the verdict for any of them in any state is mechanical:

| Marks | Undecided | Narrowed | Decided |
| --- | --- | --- | --- |
| The right marks | Right, the levers unlock: "Right: all three notes fit both records. Lift a lever to test one." | Right, the case stays open: "Right: two notes still fit. Lift a lever to tell them apart." | Right, the case closes: "[True note] fits every record." then "This record rules out the [note]." for each other note |
| Any other complete set | Miss | Miss | Miss |

**What a miss says.** Go through the notes **left to right on the bench** and explain every wrongly marked one, in that order:

- **marked fits, but ruled out:** ring the note and the first record that rules it out: "Record [n] rules out the [note]: [setup], [result]. The [note] says [its prediction]."
- **marked ruled out, but fits:** ring the note: "The [note] fits every record so far." (in the decided state, "The [note] fits every record.").

Speech plays the lines for each wrong note in sequence; the caption carries the whole working with the record numbers in it, as at level 1. The right Check in the narrowed state is **optional**: it asks "what can these records show now?" without latching anything, and testing again without it is never wrong. The marks stay as they were after each test, so a player who marked all three fits must change them once a note is ruled out.

**The opening Check comes first,** as at level 1: the levers are latched until the right Check in the undecided state, and a tap on a latched lever wiggles the latch and says "Check the notes first.", free.

## Trying setups, feedback and credit

- **Setting the levers.** Tap a lever to lift it; any other lifted lever drops back down with it, so at most one lever is ever up. Tap the lifted lever to drop it. Levers click on touch-down. The lamp shows a "?" until **Try it**, and the lifted lever stays up after a try.
- **Try it.** The lamp glows bright or dim with level 1's soft pentatonic notes, and the setup becomes a record card. A repeated setup lights its existing card and the pet says "Same setup, same light. A repeat adds nothing new." There are at most **five cards**: the two opening records and three tests.
- **Free moves.** Lifting and dropping levers, any try (repeats included), tapping a record or note card to hear it, setting and clearing marks, an incomplete Check and a right Check in any state are free. Before the opening Check only the levers are latched; after it nothing is refused and there is no limit on tries.
- **Misses.** A miss is counted only at a complete Check whose marks are wrong: **one per distinct wrong mark set within a record state** (the fitting set above). The same wrong marks again in the same state replay the explanation, free. A round passes through at most three states, each with seven wrong mark sets, so it counts **at most 21 misses**; a test that changes the state can make the same marks count once more there, because they are now a different wrong answer, and a repeat never changes the state.
- **Hints.** As at level 1: the second counted miss gives one assisted hint, and **Help** asks for one at any time. Each new hint counts once; repeating the current hint with no change replays it, free.
- **Predictions are not shown by default.** Each note card shows its rule as a picture (its lever up, then a bright lamp). The hints show what each note predicts.

**The hint walk.** Each hint is for the first unmet step, with a fixed choice so a replayed hint never moves:

1. **Undecided, the opening Check not yet passed:** light both opening records: "All down." "Every note says dim." "All up." "Every note says bright." "All three notes fit." The player marks.
2. **Undecided, the opening Check passed:** glow the **leftmost** lever in its up position: "Lift the [left] lever." "The [left] note says bright." "The other two say dim." "Try it."
3. **Narrowed:** ring the dim record and the note it rules out, and glow the **leftmost lever whose note still fits**: "This record rules out the [out note]." "Lift the [Y] lever." "The [Y] note says bright." "The [Z] note says dim." "Try it." This hint is given in the narrowed state whatever the marks are: the test is the step that is left, and the marks are corrected after it.
4. **Decided, marks wrong or unset:** ring each ruled-out note with the first record that rules it out and say "This record rules out the [note]." for each, left to right, then "The [true note] fits every record." The player marks and checks.

Help in the decided state with the right marks already set says "These marks fit the records. Check them.", free. Following the hints closes the case from the start in **at most four hints** (three when the first test is bright), and from any reachable state in at most four. No hint names the true note before a record shows it: hint 3 names the lever to lift, not the note that is right.

**Completion.** The case closes on the right Check in the decided state. The pet says the closing line, the lamp glows and the game finishes once through the normal shell with the round's misses and hints. One sticker, with help or without.

## Play and presentation

Everything not named here is as at level 1 (state that does not lean on colour, reading, captions and the guide, art in Pixi `Graphics` with palette colours, existing sounds, the land's music). Add the two trios' carved pictures and the wider three-slot base. A lifted lever is drawn by its angle, as at level 1.

**Upright phone, the arithmetic.** At 390 × 625 with captions and the active guide the design area is 768 wide and the caption begins at about 781 units, so everything sits above that (level 1's `benchLayout` for the same fixture). Boxes are by their top and bottom; *cx* is 384. On a taller phone, spread the rows downward as level 1 does.

| Row | Boxes | Range (units) |
| --- | --- | --- |
| Lamp and Try it | The lamp with its tag, 170 × 160, centred at *cx* − 150; **Try it**, 260 × 100, centred at *cx* + 170 | 20–180 (Try it 50–150) |
| Levers | Three levers, 130 × 140 each, centred at *cx* − 220, *cx* and *cx* + 220 | 195–335 |
| Status line | One line at size 24 | 345–375 |
| Bench | Up to five record cards, 140 × 90, centred 150 apart (*cx* − 300 to *cx* + 300; outer edges 14 and 754) | 385–475 |
| Notes | Three note cards, 240 × 90, centred at *cx* − 250, *cx* and *cx* + 250 (edges 14 and 754) | 487–577 |
| Toggles | Under each note, fits and ruled out, 114 × 68 each, centred 60 either side of the note (234 of its 240 units) | 587–655 |
| Help and Check | Help 230 × 72 at *cx* − 150, Check 290 × 72 at *cx* + 150 | 670–742 |

That leaves 39 units above the caption. The levers and Try it keep 100 because they are the main action (each lever at least 100 × 140, as at level 1); every other target is at least 64. A record card shows three small lever pictures and its lamp; a note card shows its picture rule and a short caption. If the layout test cannot be met, the building session drops the printed text from the note cards first (the picture rule and speech stay), then shortens the lamp to no less than 160 units; it never shrinks a target.

**Sideways, the arithmetic.** In the 1024 × 768 area the caption covers the left 640 units below 343, so the lamp, levers and Try it stay above it on the left and the rest goes in a right column from 648 to 1020:

| Part | Boxes | Range (units) |
| --- | --- | --- |
| Lamp | 150 × 160 at x 35–185 | y 20–180 |
| Try it | 200 × 100 at x 10–210 | y 200–300 |
| Levers | Three, 120 × 140, at x 210–330, 350–470 and 490–610 | y 60–200 |
| Bench | Up to five record cards, 112 × 90, in two rows of up to three (3 × 112 + 2 × 12 = 360) | y 15–105 and 113–203 |
| Notes | Three rows: a note card 196 × 76 (x 648–844) with its two toggles, 80 × 76 each, at x 852–932 and 938–1018 | y 215–291, 299–375, 383–459 |
| Help and Check | 170 × 90 each, at x 648–818 and 838–1008 | y 475–565 |
| Status line | Size 22 in the right column | y 585–615 |

A layout test checks every target's size and that nothing overlaps the caption or each other in both fixtures, as level 1's `upright.test.ts` does.

**Voice.** Whole lines with no slots, written once for each trio where they name a lever, played in sequence as above:

- **Per trio (two trios), 24 lines each, 48 in all:** the three note readings ("The acorn note: when the acorn lever is up, the lamp is bright."); the three one-up setup names ("Acorn up, the others down."); the six predictions ("The acorn note says bright." and dim, for each note); "The [note] fits every record so far." and "The [note] fits every record." for each note (six); "This record rules out the [note]." for each note (three); and "Lift the [lever] lever." for each lever (three).
- **Shared, 11 new lines:** "All down." "All up." "Every note says dim." "Every note says bright." "All three notes fit." "The other two say dim." "Try it." "Right: all three notes fit both records. Lift a lever to test one." "Right: two notes still fit. Lift a lever to tell them apart." "Mark all three notes first." "One lever at a time on this bench."
- **Reused from level 1:** "Bright." "Dim." "A new lamp from the bench." "A made-up lamp. It follows its own rule." "Check the notes first." "Same setup, same light. A repeat adds nothing new." "These marks fit the records. Check them."

The instruction is `ctx.instruct`: "One note is right. Lift one lever at a time, and mark what the records show." A unit test checks that every verdict, explanation and hint the case can produce, for both trios and every true lever, has its lines. New lines fall back to device speech until a voice batch renders their clips.

**How-to card, level 2.** The tagged three-lever lamp and its two opening records, all three notes marked fits, then one lever lifted with a "?" lamp, then the lamp dim and that note crossed with the other two still ticked. The ghost finger marks all three fits, taps Check, lifts the hint-2 lever, taps Try it and, following the hint walk, finishes the case (one or two tests, then the right marks and Check).

**Solo and co-play.** Solo play has everything on screen. With two grown-ups, or a grown-up and an older child, one lifts a lever and, before Try it, the other says what each of the three notes predicts; swap at the next lamp. The game sets no `coplayHint` (it is for the early bands). **Off-screen:** none, as at level 1.

**Grown-ups' wording** (the level's line on the grown-ups' page): "Change one lever at a time and say which explanations each result rules out." No claim about scientific thinking in general, attention or school results.

## Identity and overlap

Level 1's overlap table stands; this rung adds no variable to hold fixed, no lever interaction and no new mechanism.

- **Secret Code** (`secret-code`) narrows a hidden code from feedback. Here the explanations are a closed, printed set of three, and the player marks each one as fits or ruled out rather than guessing an answer.
- **Logic Grid** (`logic-grid`) eliminates candidates from given clues. Here the player makes the evidence by choosing which lever to lift.
- **Ramp Race** *One Change* (levels 4–7) repairs a real comparison so one thing differs. This rung borrows only the words "one change"; it has no ramp, distance or real model, and Ramp Race's levels do not refer to it.
- **Not here:** a two-lever test (the bench never sets one), an interaction between levers (still a later proposal, checked against Sorting Machine first), a par or count of tries, a timer, saved lamps or a typed answer.

## Build batch

1. **`workshop-detective 2`, level 2,** at the new-interaction tier (three-lever one-at-a-time levers and three-note marks).

   **Checks:** typecheck and unit tests, which cover:
   - the look draw: 24 looks, the true lever at position `(r + s) mod 3`, each position true in 8 looks and each trio lever in 4 of its trio's 12, identical looks always giving the same true note, and no level-1 picture in either trio;
   - the truth table: for every look, each setup's result is the true note's prediction, the opening records fit all three notes, a one-up test rules out exactly two notes when its lever is true and exactly one otherwise, exactly one of the three first tests decides at once, every two distinct one-up tests decide, and repeats add no card;
   - the levers: lifting one drops any other, and no try is possible before the opening Check passes;
   - the verdicts: all eight complete mark sets in every reachable state give the verdict and explanations above, in left-to-right order, and only the right decided marks close the case;
   - miss counting: one per distinct wrong mark set per fitting set, a re-Check free, an incomplete or right Check free, at most 21 in a round, and lever moves, tries, repeats and card taps never changing misses or hints;
   - the hint walk: from every reachable state, following hints closes the case in at most four hints (three when the first test is bright), each hint's choice is fixed, and no hint names the true note before the decided state;
   - voice coverage for both trios and every true lever, the level-2 layout test in both fixtures, the how-to card, and registry, lands and game-docs freshness.

   **Model wording:** under the inquiry study's decision 4, the building session checks the new tag line, instruction, narrowed line and grown-ups' wording against the study's recorded sources (UC Berkeley Understanding Science on how evidence can rule out some ideas and leave others standing) and records the check in its verification entry.

   **Browser:** one filtered `workshopdetective` play at level 2 at 390 × 625 with captions, on a seed whose leftmost lever is not the true one so the narrowed state appears: Check the opening with one note ruled out (one miss), pass the opening Check, try all down (a repeat: no miss, no card), lift the leftmost lever and try it (dim), Check with all three still fits (a second miss and the assisted hint), follow the hint, then mark correctly and finish with one sticker. One upright screenshot of the bench with four record cards, and `fingerdemo` at level 2. `npm run build` only if shared files or assets change.

Later proposals stay as level 1 lists them, each needing its own definition: a case with an interaction between the levers, a scoped-claim step ("in this lamp" against "in every lamp") and a case no available test can settle.

## Source check

Nothing new was opened for this packet. The study's recorded sources for Q6 stand: UC Berkeley's Understanding Science pages say a test result can rule out some hypotheses, support one over others or be inconclusive, and that tests compare what each idea predicts; that is the narrowed state here. The lamp, the trios and the accounting are invented game rules, so no fact about the lamp needs a source. Closing a case shows that the player read what each result ruled out for this lamp; it is not evidence about inquiry skill in general.
