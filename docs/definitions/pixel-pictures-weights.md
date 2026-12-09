# Bead cups, Pixel Pictures level 15 (definition)

**Built:** level 15 (2026-12-09, PR #3057); to build anything further, read “Open decisions”.

**Defined 2026-12-09 (docs only); built 2026-12-09 (PR #3057).** The study's last named later rung after [Picture Bytes](picture-bytes.md#later-rungs-not-defined-here) (levels 11–12, built) and [Two keys](pixel-pictures-two-keys.md) (level 14, built), from the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#candidates-and-priority): "a later Picture Bytes comparison can offer weights 4/2/1 beside the same three bits, including 000, if it teaches representation instead of reproducing a sum puzzle." It is a level of [Pixel Pictures](../games/pixel-pictures.md), not a new game, and takes the next free level ID, **15**. Levels 1–14 keep their IDs, plans and behaviour; nothing is renumbered.

**Fun action and purpose:** three big cards, flipped between 0 and 1 as at level 11, each with a little cup of beads above it: four beads over the left card, two over the middle one, one over the right one. She writes a row of three squares with the cards, as she already knows how; after a right row the same cards are read with the bead key, and every card that says 1 tips its cup into a jar. Learning goal: the same ones and zeros can be read as a row of squares or as an amount, and with the bead key a card's **place** decides what its 1 is worth: one square at the left is four beads, one square at the right is one bead. A short run at the end lines up all eight card patterns, 000 to 111, beside jars of 0 to 7 beads, so she sees every amount has exactly one pattern. It is exposure to a representation (place value in twos), not arithmetic practice.

**Framing.** As at levels 11–14, the game says "ones and zeros", "cards", "row", "key" and now "beads" and "cups", never *byte*, *bit*, *binary*, *base two*, *code* or *number system*, and never says a real computer counts this way. The bead key is the toy's own.

## Representation, not a sum puzzle (the study's caution, decided first)

The study allows this rung only if it teaches representation. This definition says it does, under four rules the build keeps and the rule tests pin:

1. **She is never asked for a number.** Every target is a row of squares through the familiar fill key (level 11's). No screen, voice line or hint asks "how many beads?", "make five" or "which jar?". A target given as an amount would make her decompose it into 4, 2 and 1, which is the sum puzzle the study rules out.
2. **The amount is shown, never added by her.** The bead reading is a scene-owned run after a right check: the cups tip one at a time, left to right, and the jar counts its own beads. Nothing waits on her for it, and she cannot get it wrong.
3. **The rows are picked to show place, not totals.** Every round has the two one-square rows that differ only in place, `100` (four beads) and `001` (one bead), so the same "one 1" is worth different amounts in different places. The third row has two or three squares.
4. **The end run is a table, not a test.** All eight patterns line up in counting order beside their jars, `000` with an empty jar included, as the study asks; her three rows are marked in their colours. It shows that each amount from 0 to 7 has one pattern and no pattern has two amounts.

If a build finds it needs any number input or a number target to make the level work, it stops and records that here instead of adding one.

## A round

Three rows, like level 11, then the eight-pattern run.

- **Rows.** The three rows are `100`, `001` and one row drawn from `011`, `101`, `110` and `111` (the two-or-three-square rows; `010` is left out so the third row never has one square and the place contrast stays between `100` and `001`). The seed draws the third row, the order of the three rows and each row's colour from the existing `BIT_COLORS`; 4 × 6 = 24 different rounds. `000` is never a target (as at level 11, the cards already say it) but is in the end run.
- **The screen** is level 11's with three cards instead of four: the reference row ("make this row") through the fill key, her own strip (empty until the arrow reads the cards), the three cards starting at `000` for each row, the arrow and the check, and the shelf of finished rows with their digits. Above each card, between her strip and the card, sits its **cup**: a drawn paper cup holding 4, 2 or 1 beads with the numeral on it, drawn, not touched (`eventMode = 'none'`). The key box holds **two keys**, as at level 14: the fill key (`1 → filled square`, `0 → empty square`) lit for writing, and the bead key (`1 → its cup's beads`, `0 → no beads`) paler until the bead run. Beside her strip stands the **jar**, empty, also drawn and not touched.
- **The arrow and the check** work as level 11's, through the fill key, on three cards.
- **The bead run.** After a right check the row stays, the pointer moves to the bead key and the cards are read left to right: a 1 card pulses with its note and its cup tips its beads into the jar; a 0 card's cup gives a brief shake and nothing falls, so a zero visibly does something. The jar settles its beads in a fixed arrangement (4 as a square of four, 2 and 1 beside it) and shows the numeral under it. The pet says the line for that amount (`pixel.weights.jar.N`, one line per amount, no templates). Then the row slides to the shelf with its digits and its jar's numeral, the jar empties and the next row's cards go back to `000`. A card flip during the run ends it at once and moves to the next row; no tap waits on it or on speech.
- **The end run** after the third row: the strips make way for a table of eight lines, `000` to `111` in counting order, each with its three squares, its digits and a small jar with its beads. The lines appear one after another in a short scene-owned run (`000` first, with `pixel.weights.none`), and her three rows' lines are outlined in their colours. The pet says `pixel.weights.table`. Then the existing `finale`: one ordinary sticker through `ctx.finish({ misses, hints })`. No creation is passed: a strip is not a square picture, as at levels 11 and 14, and no storage field is added.

## Accounting and help

As level 11, so the rules stay one set:

- **Never a miss:** flipping a card, pressing the arrow, the bead run, the end run, repeating the instruction, opening the how-to.
- **One miss:** a check whose cards differ from the reference row through the fill key. The first differing card and its reference square wobble once and the pet says level 11's `pixel.bits.differ.fill` or `pixel.bits.differ.empty`. A miss never mentions beads.
- **Hints:** every second failed check on a row is one hint: the first differing card glows; if it is still glowing and unflipped, the hint flips it (`pixel.bits.set`). Help never ends a row: her check does.
- **Adaptation:** the shell rule, with only failed checks as misses. The grown-up text calls the level a first look at a place deciding what a 1 is worth, not mastery.

## Bands and order

- **`school`** becomes `{ min: 3, max: 15, order: [3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 13, 10] }`: level 15 follows the two keys it builds on, before Window Mosaic; level 10 stays last as the free level.
- **`preschool`** and **`prek`** are unchanged; no band, land or land-page change. `entryLevels` keeps `[9]` (rule-tested: school entry still lands on 3).
- **Plans.** `PLANS` gains position 15: `{ mode: 'bitsWeights', size: 4, colors: 1, pictures: 3, name: 'Bead cups: the same ones and zeros make a row of squares or a jar of beads' }`. `size` stays 4 as the other ones-and-zeros plans (it sizes nothing on these levels); the three-card count comes from the mode. Saved levels and pins keep their IDs.

## Rules (`logic.ts`) and rule tests (`logic.test.ts`)

New, beside level 11's helpers: `WEIGHTS = [4, 2, 1]`, `beadsOf(bits)` (the jar's amount: the sum of the weights of the cards that say 1; the game computes it, she never does), `WEIGHT_ROWS` (the four third-row choices), `makeWeightRound(rng)` (three rows with colours) and `beadTable()` (the eight patterns in counting order with their amounts). `firstDiffer`, `bitTouch` and the fill-key decode are reused on three cards; `BIT_COUNT` stays 4 for levels 11–14 and the card count becomes a per-level value (`bitCountFor(level)`, 3 at level 15).

- **One pattern per amount:** `beadsOf` over all eight card states gives 0 to 7, each exactly once; `beadTable()` is in counting order and starts at `000` with 0.
- **Place decides:** `beadsOf(100) = 4`, `beadsOf(010) = 2`, `beadsOf(001) = 1`, and moving a single 1 one place left doubles the amount.
- **Round shape:** every round holds `100`, `001` and one of `WEIGHT_ROWS`; three different patterns; never `000` or `010`; the same seed gives the same round; across seeds all four third rows and all six orders occur.
- **No number targets:** the round's targets are rows of squares only (the type has no amount field), and no `pixel.weights.*` line or how-to step asks a question about beads (a test greps the lines for `how many` and `?`).
- **Check and help:** a check passes only when all three cards agree; help from each of the 8 card states reaches each target in at most three flips and never touches an agreeing card.
- **Ghost finger:** from `000` it flips exactly the cards the row needs, left to right, then the arrow, then the check, and never makes a failing check.
- **Bands and plans:** `levelsInOrder(rangeFor(LEVELS, 'school'))` is the order above; the younger orders, plans 1–14 and the entry level are unchanged; `describeLevel` covers 15.
- **Layout:** `bitsLayout(15, view)` at every view the lands test uses and at the upright views: three cards and two buttons at least 100 units, inside the view, clear of the pet and corner buttons, in left-to-right order; each cup straight above its card and below her strip, the jar clear of both strips and the cards; or `null` rather than shrink a target. The end-run table (eight lines, two columns of four on wide views, one column on upright views if it fits) is drawn, not touched, so it has no size floor, but its squares stay at least 28 units.

## Ghost finger, how-to card, voice and registration

- **Ghost finger** (`autotouch()`): level 11's on three cards, through the real cards and buttons.
- **How-to card** (`howto.ts`, scoped `{ from: 15, to: 15 }`): "Three cards now, each with a cup of beads above it."; "Flip the cards to make the row, press the arrow to see it, then tap the green check. Looking is never counted."; "Then watch the same cards read with the bead key: each card that says 1 tips its cup into the jar." Three steps, under the four-step cap.
- **Voice lines** (`voice.ts`, an unrendered prefix `pixel.weights.*` so the clips test passes without a clip run, no templates): `pixel.weights.row` (the instruction: "Three cards, and a cup of beads over each. Flip the cards to make this row, press the arrow to see it, then tap the check. Then we'll read the same cards with the bead key."), `pixel.weights.jar.1` to `pixel.weights.jar.7` (one per amount, such as "The same cards with the bead key: four beads." and "…: one bead."; the round never makes 0 in the jar, the end run says it), `pixel.weights.place` (said once per round, after the second of `100` and `001`: "One card said one both times, but the place made it four beads or one bead."), `pixel.weights.none` ("No ones, no beads."), `pixel.weights.table` ("Eight ways to set three cards, and every jar is different."). New lines use device speech until a clip run includes them; if `scripts/voice-clips/clips.test.mjs` flags them, slot them as the other unrendered lines are.
- **Registration:** `PixelMode` gains `'bitsWeights'` (played by `bits.ts`), `MISS_LINE` its entry, `LEVELS.school` the order above. No new ID, land, band, hub icon, sticker or `SaveData` field. `coplayHint` gains one sentence: one person sets three cards (or three coins, heads for 1), the other pours that many buttons into a cup using the 4, 2, 1 cups, then swap. The off-screen line is unchanged (the paper decoding card is still the study's slice H9, behind its named review). `node scripts/content-barrels.mjs` and `npm run game-docs` as usual.
- **Couch:** none.

## Overlap

- **Levels 11 and 14** own writing a row through a key; this level reuses their cards, arrow, check, accounting and ghost finger, and adds only the cups, the bead run and the end table. Level 14 is two pictures of the same cards; level 15 is a picture and an amount.
- **Levels 4–6 and Picture Logic** read digits as run lengths (counts of squares); here a card's amount comes from its place, not from a count of squares. Level 15 sits after 14, away from them, and shows no clue margins. `011` (two squares, three beads) and `100` (one square, four beads) are in the pool, so "more squares, more beads" is visibly false.
- **Sum Crates, Lasso Loops and Frog Hop's hundreds** practise sums and tens; none of them asks for a number here, and this level never asks for one.
- **Little Loom levels 6–7** keep their striped-warp guard; nothing here touches the loom.

## Slice and check tier

One build slice, **level 15 *Bead cups***: new rules and a three-card variant of an existing interaction (level 11's cards and buttons) plus the cups, the jar, the bead run and the end table. Files: `src/games/pixel-pictures/logic.ts`, `logic.test.ts`, `bits.ts`, `game.ts` (`MISS_LINE`), `index.ts`, `voice.ts`, `howto.ts`, `docs/games/pixel-pictures.md`, the Pixel Pictures cases of the `woods` browser suite (`WOODS_ONLY=keys` covers 14; add level 15 beside it). Checks: typecheck; the rule tests above with the registry, lands and how-to tests; one filtered browser play of level 15 to its sticker with one failed check and the glow; `fingerdemo` at 15; one upright screenshot at 390 × 844 mid-bead-run and one of the end table. `npm run build` only if shared files change.

Not run in this definition: everything but `node scripts/check-links.mjs` and `git diff --check`.

## Open decisions

Each has a default the build uses.

1. **Is it representation or a sum puzzle?** Default: representation, under the four rules above. The alternative, a "fill the jar" target (make 5 with the cups), is the sum puzzle the study rules out and is not defined.
2. **Where level 15 sits for school.** Default: after 14, before 13. The alternative, after 12, skips the two keys, but level 14's "same cards, other key" run is what makes the bead key read as a second key.
3. **Which rows.** Default: `100` and `001` in every round plus one two-or-three-square row. The alternative, any three of the seven non-empty rows, varies more but can miss the place contrast entirely.
4. **Numerals on the cups and jar.** Default: beads and the numeral together. The alternative, beads only, is gentler on a child who reads numbers slowly, but the end table's 0 to 7 is clearer with numerals.
5. **Review.** The building session checks the spoken lines and the how-to card against the study's cited sources, under the [October 23 rules](../archive/DECISIONS-2026-10-23.md#standing-rules), in place of a named CS educator.
