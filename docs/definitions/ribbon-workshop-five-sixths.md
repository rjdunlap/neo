# Ribbon Workshop, Five sixths

**Defined** 2026-12-05; **built** 2026-12-06 ([PR #2868](https://github.com/rjdunlap/neo/pull/2868)). School level 5, from [row 6 of the fractions study](../deep-dives/subjects/fractions.md#first-games-proposed-ladder-ribbon-workshop). [Three halves](ribbon-workshop-three-halves.md) is its prerequisite in the ladder.

Make two ribbons for gifts whose tag says ⅚. She tries a half and a third on the first gift. The second gift has only halves, so she splits one half into three sixths, takes two and leaves one in the tray. The ribbon shows that the two builds reach the same point on the same spool. This practices composing a length from unlike parts and exchanging a piece for smaller pieces of the same total length. [CCSS 3.NF.A.1–3](https://www.thecorestandards.org/Math/Content/3/NF/) grounds the equal-part and visual equivalence models. [CCSS 5.NF.A.1–2](https://www.thecorestandards.org/Math/Content/5/NF/) informs the unlike-denominator extension. The round asks for a visible fit, with no written procedure required.

## Cases and exchanges

Use an integer scale of six ticks per whole in this level. A half is 3, a third is 2 and a sixth is 1. The bench can hold one whole (6), and Check accepts exactly 5. Preserve each piece's label and proportional width until the player explicitly cuts it. There is no automatic conversion or sixth grid.

The two gifts appear in order with fixed stock. The forecast below counts every exact composition, ignoring piece identity and placement order. Each row describes the total stock after those exchanges, across both the tray and the bench.

| Gift | Exchanges so far | Available pieces | All exact compositions |
| --- | --- | --- | --- |
| 1 | None | ½, ⅓, ⅙ × 3 | ½ + ⅓; ½ + ⅙ × 2; ⅓ + ⅙ × 3 |
| 1 | Half | ⅓, ⅙ × 6 | ⅓ + ⅙ × 3; ⅙ × 5 |
| 1 | Third | ½, ⅙ × 5 | ½ + ⅙ × 2; ⅙ × 5 |
| 1 | Half and third | ⅙ × 8 | ⅙ × 5 |
| 2 | None | ½ × 2 | None until an exchange |
| 2 | One half | ½, ⅙ × 3 | ½ + ⅙ × 2 |
| 2 | Both halves | ⅙ × 6 | ⅙ × 5 |

Tap scissors, then a tray half or third to split it into three or two sixths. Show the pieces edge to edge inside the original outline before settling them into their slots. The pet says “Three sixths are as long as that half” or “Two sixths are as long as that third.” The full spool and the tag stay fixed. There is no joining action. Undo reverses one edit as in the existing gift game and restores the original tile for an undone split. A different action or an invalid scissors selection disarms scissors with feedback and leaves the pieces in place. A sixth cannot be split. The bench preserves play order for its ribbon, and the tray may use any stable display order.

## Screen and flow

Keep the tag, bench, spool, scissors, Undo and bow from the gift interaction. Put the spool and assembled ribbon on aligned, proportional rails (for example 600 design units per whole), with the tag endpoint at five-sixths of that width. Put the bow to the side of the bench. Give the spool a **Show sixth marks** toggle with six-stroke icon and spoken feedback. It draws the five interior marks on the spool and faint guides at the same positions below the bench, keeping all piece boundaries visible. It starts off on each gift, stays put during edits and rotation, and does not score as a hint or trigger a split.

A sixth can be too narrow to tap on the rail. Use one grid of full-size tiles for the tray and the matching removable bench pieces, with up to four tiles per row and two rows. Each tile contains the piece's miniature proportional strip and fraction name. A placed tile has a visible “On ribbon” mark and matches its bench segment by colour and position marker. Tap that tile to return its segment. Rail segments themselves are display only. Keep labels and the remaining gap visible on rotation. At the existing upright scale of 768/940, 124-unit square controls yield just over 101 logical units. One layout to probe uses tile columns starting at x = 190, 326, 462 and 598, and a separate control column at x = 774. Where the guide overlaps the tile rows, keep all hit areas to the right of the guide. Check how-to and shell controls along with the densest eight-piece state before accepting the layout.

In the first gift, the guided action taps the half and the third and then the bow. While the gift ties, the pet names the pieces actually used and says that together they reach five sixths. The second starts with two halves in the tray and repeats the same target. If she tries both halves, the extra sixth flashes and the pet names the excess. After the exchange she can compare the marks on request, check the fit and collect the round's single sticker.

## Help and accounting

Placing, returning, splitting, toggling marks, undo and an empty Check are free. A non-empty short or long Check is one miss and gives the usual gentle sound, a gap or excess highlight and a spoken suggestion. A placement beyond the one-whole bench is refused with feedback and no miss. Use the existing gift coach for explicit help and the glow after two misses. Show the bow when exact. Otherwise, use an exact shortest path over place, return and split to choose one next action. Prefer placing an available piece when it advances an equally short solution. If the solution needs an exchange, guide scissors and then the piece as one hint. If it needs a removal, highlight the matching placed tile. Recompute the hint after each edit and keep assistance available through both gifts.

Use spoken labels for the tag, each tile and all controls. The grown-up can line up a half strip and three equal sixth strips off-screen and ask what happens if one sixth is left on the table.

## Build and verification

Keep school order `[1, 2, 3, 4, 5, 6, 7, 8]` and grown-up order `[6, 7, 8]`. Level 5 uses the existing gift action with a distinct scale and tile layout. Keep the other levels on their current scales. The how-to goal is “Make five sixths. Tap pieces to fit the ribbon, or use the scissors to split a piece.” Demonstrate the ordinary fit first, then verify the ghost finger can use scissors on the second gift.

Test the stock table, exact checks and every reachable hint state, multiset and length conservation including Undo, and the school ladder. Run typecheck, targeted unit tests and a filtered `ribbon` touch play plus `fingerdemo` at 5. In the touch play, check the initial absence of sixth marks, one long Check, the requested marks and hint, a cut and Undo, and one sticker after both gifts. Check portrait 390 × 844 and rotation with all eight tiles visible. Keep a portrait capture of the fully split stock with marks off. Build if shared files or assets change. Expected implementation files are under `src/games/ribbon-workshop/`, with the filtered browser case and normal game and verification closeout docs.
