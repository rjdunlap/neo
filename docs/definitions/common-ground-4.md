# Common Ground, level 4: Three residents

**Built:** level 4 (grown-up only), on top of [level 3, *Two residents*](common-ground-3.md). Grown-ups now run 3–4; school stays at 1–3. The scene is `src/games/common-ground/round4.ts`, the model is the level 4 section of `logic.ts`, and the layout is `roomLayout4` in `layout.ts`.

## What changes

Three friends share a 3 × 3 room with a window along the top wall and a doorway at the bottom-left cell (6). One draws, one plays drums and one reads. She drags an easel, a drum and an armchair onto the floor and presses *Visit*.

**Needs (all kept to be accepted):**

- the drawing is at the window (top row, cells 0–2);
- the drums are not right beside the drawing (orthogonally; a diagonal is a stated toy rule);
- the drums are not right beside the reading chair (the reader needs it quiet);
- a walkway: the doorway stays clear and there is a path of empty cells from it to the window row, drawn as stepping stones.

**Wishes (never a need):** the drawer would like the middle of the window (1), the drummer the corner by the doorway (3, just above it), and the reader the bright side (5). Any two wishes can be kept together; all three together leave no walkway. That one arrangement (1, 3, 5) is the clash: the cards and doorway pulse together, the voice says all three can't be kept at once, and it is not counted a miss.

Of the 504 placements, 33 keep every need: 19 serve no wish, 7 the drawing's, 1 the drums', 3 the reading's, and 1 each of the three pairs. The tests re-derive those counts and walk hints from all 748 partly placed rooms.

## Misses and hints

A *Visit* that breaks a need stops that friend and pulses their card (or the doorway for the walkway). From the second miss the hint moves one piece toward the accepted plan that keeps most of what she placed; it never names a wish. After an accepted plan the wish stars resolve, and *Try another* (free) and *Keep this plan* appear as at level 3.

## Layout and voice

Three request cards (236 × 150) sit in a row under the Home and help buttons upright, the floor below them (cells 100–140 units) and the tray under the floor, with Visit bottom right and Undo beside it. Sideways the cards stand in a column on the left and the tray on the right. Every target is at least 100 units. The new voice lines (`common-ground.start4`, `ask4.*`, `miss4.*`, `clash4`, `ok4.*`, `finish4`) carry the friends' names, so they use device speech.
