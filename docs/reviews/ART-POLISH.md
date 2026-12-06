# Art polish list

The daily art polish task's running list (paper cut-out with crayon outline, [ART-STYLE.md](../ART-STYLE.md)). Each run takes the open item with the most reach, redraws it, and marks it done here. Lane: shared and in-game art only; Home, island places, trails, place pictures, path signs and the map belong to the island-home work.

## Audit 2026-12-02 (25 games at 390 × 844)

Games looked at: animal-snack, block-tower, bubble-pop, bumper-garden, bunny-patches, clock-tower, critter-crossing, dot-link, duck-pond, duckling-parade, ferry-jam, frog-hop, fruit-slice, lemonade-stand, market-stall, monster-munch, photo-safari, pond-conga, puzzle-pals, rhyme-time, robot-path, sea-lift, size-parade, spinner-fair, tile-pairs.

## Open

- **Empty paper-only backgrounds.** Bunny Patches and Tile Pairs sit on a bare cream sheet; a quiet table, wall or floor scene would read as a place. (Block Tower done 2026-12-04, Ferry Jam 2026-12-05; Robot Path already has a plank floor and rug.)
- **Flat icon tiles in Tile Pairs.** Star, heart, square, triangle and circle tiles look like emoji or UI icons rather than cut paper pictures.
- **Sea Lift's tower.** A bare pipe with plank ledges and a plain blue water column; few details for a game with a big scene.
- **Text-label buttons in games.** Undo, Hint, Shuffle, Peek (Tile Pairs) and Hint, Start over (Pond Conga) are purple or yellow text slabs with a glyph; a picture on each would read without words.

## Done

- 2026-12-05: **Ferry Jam's bare sheet** (new src/games/ferry-jam/sea.ts, all of its levels): the harbor floated on the empty cream ground. Now it sits out in a cut-paper sea with rows of crayon ripples and a strip of sand along the bottom (foam edge, pebbles, a shell); a tall upright phone also gets sky above a horizon with a far island, a red-and-white lighthouse, a cloud and two gulls. The harbor wall has wooden mooring posts on its corners. Scenery only, no tap areas moved. Before/after: [ferry-jam-sea-before-after.png](../screenshots/art-polish-20261205/ferry-jam-sea-before-after.png).
- 2026-12-05: **Robot Path's robot** dropped from the list: on today's main it is already a cut-paper wind-up toy (`robotArt` in src/games/shared.ts: screen face, bolt ears, spring antenna, tread on three wheels), so the 2026-12-02 note was stale.

- 2026-12-04: **Block Tower's bare playroom** (`drawRoom` in src/games/block-tower/art.ts, all of its levels): a cream sheet with one plain window. Now faint wallpaper stripes over a sage panel, rail and skirting board, a plank floor, and a window with a cloud, tied-back curtains and a sprout on the sill (kept on screen on narrow views). A tall upright phone also gets a paper bunting garland and a taped-up crayon drawing, both above the leaning towers' beam. Scenery only, no tap areas moved. Before/after: [playroom-before-after.png](../screenshots/art-polish-20261204/playroom-before-after.png).

- 2026-12-02: **Bare meadow hills** in the shared `Backdrop` (src/art/scenery.ts, about 150 games): the far hills were smooth flat bands. Now each far ridge has little cut-paper bushes and lollipop trees in a darker shade of its own hill colour, standing behind the next ridge; the ground stays clear for play. A game can turn them off with `ridgeTrees: false`. Before/after: [ridge-trees-before-after.png](../screenshots/art-polish-20261202/ridge-trees-before-after.png).
