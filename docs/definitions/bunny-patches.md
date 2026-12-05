# Bunny Patches levels 1–3 (definition)

**Built:** levels 1–3 (PR #1915). The game page records the built 7×7 level 4. The 8×8 [Big meadow par](#big-meadow-par-level-5-grown-up) is defined below. It departs from this page in two places: levels 2 and 3 both use the advanced rule as the human gate, and the 5×5 and 6×6 fallbacks are new boards (see the game page's design notes).

Proposed touch game `bunny-patches`, PP3 of the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md#build-slices-in-order). Defined 2026-11-20 in [PR #1907](https://github.com/rjdunlap/neo/pull/1907), following the [November 17 decision](../archive/DECISIONS-2026-11-17.md#games) (admitted for definition, third in its order). **Docs only:** no code or device evidence. It is the notebook's *Garden Queens* ([IDEAS](../IDEAS.md)) under its default name; Queens is LinkedIn's name and a reference only.

A meadow is cut into coloured patches. Put one bunny in every row, every column and every patch, with no two bunnies touching, not even corner to corner. The learning is elimination: a bunny in one square rules out a whole line, a patch and its neighbours, so the squares that are left show where the next bunny must go. It makes no claim about a school or reasoning outcome; a person can watch whether she starts to say "it can only go here".

## Ladder and sample boards

Squares are drawn A, B, C… by patch below; the game shows patches by colour **plus a pattern** (dots, stripes, checks, clover), never hue alone.

| Level | Band | Board and rule | Example |
| --- | --- | --- | --- |
| 1 *A bunny for every patch* | Pre-K | 4×4, four patches, **one bunny already sitting** (locked, drawn with a small flag). The reach of every bunny is shaded for her. | Rows `AAAB / DAAB / DAAB / DCCC`. With the given bunny at row 1, column 2 (A), two bunny arrangements fit the patches (rows to columns 2 4 1 3 or 3 1 4 2); the given bunny picks the first, and the rest follow. |
| 2 *Rule it out* | School | 5×5, five patches, nothing given. The reach is still shaded. | `ACCBB / ACCBB / CCDDD / EDDDD / EEEED`: the one answer puts bunnies at columns 1, 4, 2, 5, 3 of rows 1–5 (written `03142` counting from 0). |
| 3 *Where is it forced?* | School and grown-up | 6×6, six patches, nothing given, **no shading** (she can switch it on, free). She may leave paw marks ("not here") to keep her own notes. | `ACCCCB / ACCCBB / CCCDBB / CCCDBB / CCCBBE / FFFFBE`: the one answer is `041352`. |

Both the 5×5 and 6×6 boards above were found by a seeded search and checked by brute force to have exactly one solution, and the 4×4 board's two arrangements are checked too (they are the build's audited fallback boards; the generator will balance patch sizes, which these do not). One board per round. `BandLevels`: `prek: 1–1`, `school: 2–3`, `grownup: 3–3`. School's order is 2 then 3 by the usual two smooth rounds. The [study](../deep-dives/subjects/puzzle-pages.md#an-answer-for-every-audience) proposed an 8×8 grown-up rung. Its fitted phone layout and in-game shelf are in [Big meadow par](#big-meadow-par-level-5-grown-up). Co-play: one person names a patch and the other finds its bunny. At a table: a 4×4 grid on paper, with coloured pencils for the patches.

## Screen, scoring and help

- **Placing.** Tap a square to put a bunny there and tap the bunny to take it back (levels 1–2). Level 3 cycles a square: empty, paw mark, bunny, empty, so her notes are free. Marks and bunnies are never judged one by one: placing and removing are exploration. A given bunny is locked and cannot be moved. Tap-down feedback is immediate and a bunny hops in.
- **Reach, the rule made visible.** On levels 1–2 a placed bunny softly tints its row, column, patch and the touching squares, and the covered squares show a faint leaf mark (drawn, not saved, never a try). Two bunnies that already touch or share a row, column or patch **wobble and sit in a ring** (shape as well as colour), at once, free: showing a clash is not a miss. Level 3 shows the reach only if she turns the lamp on (a button, free, off by default and remembered per level).
- **The miss is a full board that is wrong.** When the Nth bunny is placed and the board does not satisfy every rule, that is **one miss** (never more than one for the same board), a boing and a spoken hint that names the first clash ("two bunnies in the same row"). The clashing pair wobbles. The next judging needs a change to the board. A board with a clash that is not yet full costs nothing: she may hold a clash while she works. After two misses the squares that the solver can fill next glow.
- **Hint** is one button, counted once per press through the coach. It names and glows the next forced square by the level's solver steps (below), saying why in one phrase ("this patch has only one square left"); if her board already has a bunny that cannot be in any solution, it points at that bunny first and says to take it back. Hints always lead to the answer.
- **Completion.** The round finishes when the bunnies satisfy every rule: the patches clap, the bunnies hop in a ring, one sticker through `ctx.finish({ misses, hints })`, with or without help. No timer, no streak, no daily puzzle, no par shown in touch play; a time or count is never kept as a goal.
- **Speech:** instruction through `ctx.instruct`: "One bunny in every row, every column and every patch, and no bunnies touching." Level 1 adds "This bunny is already here. Where does the next one go?" Hints and clash lines go through `ctx.say`. No word is read from the board, so there is no reading requirement.

## Generation and the human gate

Seeded rules in `logic.ts` (`ctx.rng`); nothing random in `index.ts`.

- **Boards.** Pick a seeded placement with one bunny per row and column and none touching; grow N connected patches outward from the N bunny squares until the grid is covered (random frontier growth); retry within a bounded budget. Patch sizes stay between 2 and about `2N − 2` so none is a lone square or a huge one (the examples above are rougher than that).
- **Exactly one solution.** An exhaustive solver (row by row with column, patch and touching checks) must find exactly one answer. At level 1 the given bunny must **decide**: the board has more than one arrangement without it and exactly one with it (the 4×4 example). A 4×4 has only two arrangements without a patch rule, so the patches matter at level 1 mainly to make the given bunny count.
- **The human gate.** A rule-only solver must finish the board with no trial and error, or the board is rejected. Levels 1–2 allow: a patch, row or column with one open square takes a bunny there; a bunny rules out its row, column, patch and touching squares. Level 3 adds: if *k* patches have all their squares inside *k* rows (or columns), no other patch may use those rows (columns). The steps this solver takes are the hints and the ghost-finger route.
- **Variety and fallback.** The seeds give different boards for the same level; a bounded retry falls back to the audited boards in the table, so a round always starts.
- **Tests:** exactly one solution on every generated board for a fixed seed set; the human solver finishes each; each patch is connected and holds one answer square; a given bunny at level 1 decides the board; every hint square is right in the solution; a clash is reported for a touching pair, a shared row, a shared column and a shared patch; a full wrong board counts one miss and a repeated judging without an edit counts none.

## Layout, bands and upright

Ships `upright: true` and a pure `layout.ts` (layout is a function of `view`, level and screen, per the [upright batches](phone-portrait.md#game-batches)), with a per-level test over the landscape view (1024 × 768) and the upright views (768 × 1024 to 768 × 1700). Squares are at least 100 units: the 4×4 is 400 wide, the 5×5 500 and the 6×6 600, so each fits an upright 768 view with room for the buttons (hint, lamp on level 3). The whole board stays visible and clear of the pet and the corner buttons. A `grownup` level 3 uses the same squares (the band minimum is 64; a larger square is allowed). The test records the smallest target in [`grownup-thumbs.test.ts`](../../src/games/grownup-thumbs.test.ts) for the grown-up band's level.

## Land and sources

**Home land: Puzzle Peaks**, which holds Domino Pond, Mossy Path and Secret Code, with `prek` its lowest band here and the signpost for older players. At this definition Puzzle Peaks lists 17 registered games; the build session counts the pages on every band with the lands test (`landLayout` returns null rather than shrink a target) and, if a side would need more than the existing paging allows, applies the [catalog-overflow decision](../IDEAS.md): a new fitting land, never smaller targets. Lantern Lake is the fallback only for a school-and-older game and cannot hold the pre-K level, so an overflow is a land decision, not a quiet move.

Sources: the rules follow Star Battle and LinkedIn's Queens, written here as one bunny per row, column and patch with no two touching, with a rules check against a [documented no-backtracking solver](https://mspiegel.github.io/queens-without-backtracking/QUEENS.html) as the model for the human gate. The learning purpose is stated as elimination only; no outcome claim.

## Overlap

- **Mossy Path** finds a way on a board and **Domino Pond** lays stones to a count; neither asks her to rule squares out. **Secret Code** and **Logic Grid** also use elimination, over colours and clue cards, not squares and lines.
- **Sudoku-style games** are not on the island; this game does not turn into one (no numbers, no reading).
- **Garden Rows** (flowers in rows) is a different rule and stays separate.

## Build checks

Start from the [new-game scaffold](../NEW-GAME.md) (`--band prek` for the lowest band). Rule tests above, the human solver over a seeded sweep, and the layout test per level and view. Typecheck and unit tests; **one** filtered scripted play of level 1 and of level 3 (one wrong full board, one hint) and one portrait screenshot of each band; `fingerdemo` at level 1 (the ghost finger places the next forced bunny); `npm run build` once for the shared voice lines and the land change. Say which checks were not run. Expected files: `src/games/bunny-patches/` (`index.ts`, `logic.ts`, `layout.ts`, `voice.ts`, `howto.ts`, tests), `src/content/lands.ts`, generated barrels, the thumb table, a browser-check case, `docs/games/bunny-patches.md`.

## Settled and open

**Settled here:** `bunny-patches`; levels 1 (pre-K 4×4, one given), 2 (school 5×5) and 3 (school and grown-up 6×6 with paw marks and the lamp off); a wrong full board is the one miss and clashes are shown for free; a human-solver gate over a unique solution; Puzzle Peaks; upright from the first slice.

**Open, not blocking:** larger grown-up rungs beyond [the 8×8](#big-meadow-par-level-5-grown-up); whether the lamp helps or hides the learning (a playtest answers it); a younger 3×3 opening; more patch art.

## Big meadow par (level 5, grown-up)

**Status:** defined 2026-12-04. One touch round in Puzzle Peaks, with a finished-meadow shelf inside the level. Add level 5 after *The big meadow* with `grownup: { min: 3, max: 5 }`. Levels 1–4 keep their order and rules. Put one bunny in each of eight rows, columns and patches with no two touching. Make deductions with paw marks, turn on the reach Lamp if wanted, and compare the hints used with the board's reference tally.

### First meadow and the bank

The first visit opens Meadow 01. All 12 meadow layouts below are original, frozen and ready to audit into level data. Each row in the table reads left to right from the top. The answer gives the **one-based column in each row**, from top to bottom. Keep the displayed orientation for each ID, so a replay and its tally refer to the same puzzle. Use eight visibly different patterns with palette colors. Reuse the seven built looks and add a red diamond pattern.

| Meadow | Patch rows (A–H) | Answer | Hint par |
| --- | --- | --- | --- |
| 01 | `EEEEECCB / FEEEECBB / FFHDDDBA / FFHHDDDA / FFFFDDDA / GFFGGDAA / GGGGGDAA / GGGGGDAA` | `64735281` | 2 |
| 02 | `BBBFFFFF / BBHHHFFF / BBEEHFFF / BBBEEEEE / BBBEEEEG / BDDDEGGG / AADDDGGG / ACCDDGGG` | `75268413` | 3 |
| 03 | `GFDDCCCC / GFDDCCCC / FFDDCCCC / FEBBCAAA / EEBBAAAA / EEEBBABH / EEEBBABH / EEEBBBBH` | `14257386` | 3 |
| 04 | `AAAAAAAC / BAAAAAAC / BHHHHHHC / BBBBCCCC / BBBBCCED / FFBBCEED / FFBFFFGD / FFFFFFGG` | `41358627` | 2 |
| 05 | `BBBBBFFF / BBBBCFFF / BBBCCCCC / AAACCCCC / HAACDDDD / HAAAADDD / HAADDDDG / HADDDEEG` | `37425186` | 3 |
| 06 | `CEEEEFGG / CCEEEFFD / CCEEEEFD / CCHAEEDD / CHHABBDD / CAAABBBB / AAAABBBB / AAAABBBB` | `86473152` | 2 |
| 07 | `EEEECBHA / EEECCBHA / EFFFCHHA / FFAACAAA / FFDAAAAA / GFDDADDD / GGDDDDDD / GGGGGGGG` | `63758241` | 3 |
| 08 | `AAAAABBB / AHHHHBBB / ACCCBBBE / ACCCCDDE / AACCCDDE / AFCFFFGE / AFFFFFGG / AFFFFFGG` | `13526847` | 2 |
| 09 | `HCAABBBB / HCCCBBDD / HCBBBBDD / CCBBBBDD / CEDDDDDF / CEEGDDFF / CEEGDFFF / EEEGGFFF` | `41627385` | 2 |
| 10 | `CCCCDDFG / HBBCDDFG / HBBCCDFF / HABBBEFF / HAABBEEF / HABBBEEE / HAABBEEE / HAAAEEEE` | `58471362` | 2 |
| 11 | `AAAAAAAB / AAAAABAB / ACCCDBBB / CCCDDBBB / CCEDDDDD / CCEGDDHF / CCGGGDHF / HHHHHHHH` | `16253847` | 2 |
| 12 | `BBBBCCAA / BBBBECAA / BBBBECCC / BDDDECCC / BDDEEECF / HDDDEECF / HDDDEGGG / HDDDGGGG` | `73624815` | 2 |

For the opening on Meadow 01, patches C and E are confined to rows 1–2. Those two rows belong to those patches, so cross out B's cells there. The one remaining B square is row 3, column 7. That bunny is the first hint. In the how-to, use the outlines and spoken explanation to show the reserved lines and the remaining square, then start the live meadow empty. The finger demo should use the actual next deduction or the existing answer route and can complete the round.

The bank comes from a seeded offline prototype that started with 12 different level-4 source meadows, inserted a row and column and grew an eighth patch. Every accepted board has 64 squares, eight edge-connected patches of 2–14 squares, one exhaustive solution and a complete trace of deductions using the built advanced human solver. The prototype checked for duplicate boards under reflections, rotations and renamed patches when selecting candidates. Use the checked-in table as authored data so a phone only reads a board. The solver rules and connectivity model follow [Queens Without Backtracking](https://mspiegel.github.io/queens-without-backtracking/QUEENS.html). Boards, presentation and scoring are original to Bunny Patches.

### The hint comparison

- **Fixed reference.** Run the built advanced rule solver from the empty board. It places single candidates in patch, row, column order, with ascending IDs and squares, and preserves its eliminations between placements. Each time it has no immediate single, count one reference hint if applying the advanced rule produces the next forced placement. Several eliminations without a placement between them count together. Keep the existing search order (rows before columns, ascending patch-subset mask, first subset that removes cells). The build verifies the frozen par against this trace. On 01 the stalls are before placements 1 and 3, so par is 2.
- **Round tally.** Show “Hints 0 · par 2” on Meadow 01. Count a manual hint or an automatic glow once when shown, using the same coach count as `ctx.finish`. A repeated request that repeats the glow counts once for that press. An ordinary clash ring and its explanation, the how-to, Lamp and paw marks are free. A press helps remove a misplaced bunny first or explains the next forced square with the current bunnies in place. Paw marks are the player's notes and do not restrict the solver. If advances in the solver made that square single, include the line or patch outline that accounts for the elimination. Keep the existing two-miss glow and show the count as soon as it appears.
- **Completion.** Every solved board gets one sticker. The result and shelf show the number of hints used and the fixed par, including for a round that goes above par. Fewer is possible because a player can spot the same deductions on their own. A hint stays available throughout play.

### Finished meadows

After the first clearance, the level opens with **Next meadow**, which starts the earliest unfinished numbered board, and the **Finished meadows** shelf, which lists only completed boards. Once all 12 are finished, the shelf is the opening and every meadow is replayable. Each card shows a small patterned preview, its meadow number, best hint count and par. Use at most four cards per page, in number order, with large Previous and Next controls when there is a neighbouring page. A card opens the same board from empty with the tally at zero. Use the shell's normal leaving and replay routes. The first numbered board and the shelf are part of the existing touch game and use its current map entry.

Keep a level-scoped record per profile keyed by immutable meadow ID. Save only the best completed hint count, from 0 through 9,999, with 9,999 displayed as “9,999+”. The absence of a record means unplayed. Replaying and tying or using more help keeps the earlier best. Record the result through the shell in the same write as the finished round and sticker, using the existing save, backup and restore paths. Repair missing records to an empty shelf, and discard unknown IDs and invalid values at load. Leaving an unfinished board discards that attempt. Playing the how-to demo never files a meadow. Completion stays independent of the tally and a finished card never expires.

### Layout and build checks

On an upright phone, fit the whole 8 × 8 board beside the Home and help column with cells at least 64 logical units. On compact portrait views use a high board and place Lamp and Hint below the caption bubble. A 390 × 844 view has room for 80-unit cells with the caption strip. In landscape reserve 512 units to the right for the board and put the tally and controls to the left. On narrow landscape screens cap this level's caption bubble at 464 units so it fits the left column below the controls. Keep the ordinary caption strip or rail where the view has room. Use `view` and check the 64-unit minimum independently for the board and shelf controls, with test cases for the compact portrait bubble, portrait strip and landscape rail and bubble.

Build the board, par and shelf together as one slice. Audit all 12 solutions, connected patch sizes, deduplication and reference counts in unit tests. From each proper subset of each solution, a hint must point to a remaining solution square; when a wrong bunny is present, the first hint removes it. Test shelf order, first completion, replay improvement and ties, save repair, profile isolation, backup/restore and the demo path. Use the shell/save tier because the shelf persists: typecheck, unit tests, build, a filtered `bunnypatches` scenario through the normal level-5 entry with an incorrect full board, a hint, a completion, a shelf replay and a portrait screenshot; run the level-5 finger demo and offline save/restore. Keep existing levels covered by unchanged evidence.
