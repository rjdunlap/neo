# Workshop Detective, level 2: the three-note case

**Built:** level 2 (grown-up only), on top of [level 1](workshop-detective.md). Grown-ups now run 1–2. The rules are `src/games/workshop-detective/logic3.ts`, the scene `round3.ts`, the layout `benchLayout3` in `layout.ts`; level 1 is unchanged.

A docs-only definition of a different three-note design (one lever lifted at a time, acorn/leaf/snail and key/button/kite trios) landed the same day in PR #2425. This build supersedes it: here levers move freely, so a player chooses which settings to test, and its queued build line was removed.

## What changes

The bench lamp has **three levers** (shell, feather and leaf, or star, moon and sun) and three notes, each saying its own lever sets the light. The opening records are again all down (dim) and all up (bright), which all three notes fit, and the levers stay latched until that Check passes.

Every other setup splits the notes **one against two**. One lever up alone: bright settles it, dim rules out that one note and leaves two. Two levers up: bright rules out the third note, dim settles it. So a single test can leave two notes that still fit, and a second test has to tell those two apart. That is the new step: a result can narrow a case without deciding it.

A round draws one of twelve looks (two lever trios and six shade colours). As at level 1, the look fixes which note is right, and each note is right in four looks.

## Check, misses and hints

Each note has *fits* and *ruled out*. A Check with every note marked as the records show is right: with all three fitting, the levers unlock; with two left, the pet says which two still fit and the case stays open; with one, the case closes. A wrong Check is a miss, counted once per wrong mark set within a record state (the set of notes still fitting), and names the first wrong mark: the record that rules out a note marked fits, or that a note marked ruled out still fits every record (so far).

Hints, each counted once per step and state: (1) before the opening Check, every note's prediction beside the opening records; (2) then the left lever up alone, with each note's forecast on its card; (3) once a record rules a note out, the first mark that differs from what the records show; (4) with two notes left and the right marks, the first of them up alone, which tells the two apart. A test walks hints from every reachable state to a closed case, and a fresh lamp closes in at most five.

## Layout and voice

Upright: the lamp beside its three levers (each 120 × 150), Try it, the records in two rows of four (160 × 72), three note cards (236 × 84) over their toggles (112 × 66), then Help and Check, all above the caption bubble on the captioned small phone. Sideways: lamp, levers and Try it left; records, notes, toggles and buttons in a right column. Levers and Try it keep 100 units, everything else 64.

The new lines are whole lines under the `lamp3.` prefix (per trio: note readings, setups, forecasts, fits, so far, rules out, the alone-up hints and the two-left lines), plus `lamp3.start`. They use device speech until the Kokoro clips are rendered.
