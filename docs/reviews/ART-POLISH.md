# Art polish list

The daily art polish task's running list (paper cut-out with crayon outline, [ART-STYLE.md](../ART-STYLE.md)). Each run takes the open item with the most reach, redraws it, and marks it done here. Lane: shared and in-game art only; Home, island places, trails, place pictures, path signs and the map belong to the island-home work.

## Audit 2026-12-02 (25 games at 390 × 844)

Games looked at: animal-snack, block-tower, bubble-pop, bumper-garden, bunny-patches, clock-tower, critter-crossing, dot-link, duck-pond, duckling-parade, ferry-jam, frog-hop, fruit-slice, lemonade-stand, market-stall, monster-munch, photo-safari, pond-conga, puzzle-pals, rhyme-time, robot-path, sea-lift, size-parade, spinner-fair, tile-pairs.

## Open

- **Empty paper-only backgrounds.** Block Tower, Ferry Jam, Robot Path, Bunny Patches and Tile Pairs sit on a bare cream sheet (Block Tower has a lone window); a quiet table, wall or floor scene would read as a place.
- **Flat icon tiles in Tile Pairs.** Star, heart, square, triangle and circle tiles look like emoji or UI icons rather than cut paper pictures.
- **Robot Path's robot.** A plain teal box with dot eyes and an antenna; the most generic character left in the audit.
- **Sea Lift's tower.** A bare pipe with plank ledges and a plain blue water column; few details for a game with a big scene.
- **Text-label buttons in games.** Undo, Hint, Shuffle, Peek (Tile Pairs) and Hint, Start over (Pond Conga) are purple or yellow text slabs with a glyph; a picture on each would read without words.

## Done

- 2026-12-02: **Bare meadow hills** in the shared `Backdrop` (src/art/scenery.ts, about 150 games): the far hills were smooth flat bands. Now each far ridge has little cut-paper bushes and lollipop trees in a darker shade of its own hill colour, standing behind the next ridge; the ground stays clear for play. A game can turn them off with `ridgeTrees: false`. Before/after: [ridge-trees-before-after.png](../screenshots/art-polish-20261202/ridge-trees-before-after.png).
