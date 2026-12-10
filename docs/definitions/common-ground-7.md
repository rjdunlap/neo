# Common Ground, level 7: Now by the door (definition)

**Defined:** 2026-12-09, docs only. **Built:** 2026-12-09 (PR #3077): rules, scene, how-to card, ghost finger and a level-7 scripted play. Defined from [Common Ground 2's open decision 1](common-ground-2.md#open-decisions) ("the friend now wants the door instead": the fixture row changes and both pieces may move). Levels 1–6 are unchanged; this level reuses level 2's two-phase round with a different change kind. Building it needs no new piece, floor, land or saved field.

**Fun action and purpose:** she arranges the cushion and basket for one friend and presses *Visit*, exactly as in level 1. The friend walks in, looks round, and says, "Oh, {name}, could my cushion be by the door instead?" (or by the window, when the first request named the door). The room is repaired, not rebuilt: the cushion must move to the other wall's row, and the basket must still be beside it. The learning purpose is **revising a plan when a request changes, and keeping the part of the old plan that still works**: there is always a one-move repair (move only the cushion, next to where the basket already is), and moving both pieces is also fine. Nothing here is a mistake being fixed; the first room was right for the first request.

## Overlap

Checked against `origin/main` at `8b9754693`. Level 1 and 2's tables stand.

| Game / mode | What it already owns | Why this is different |
| --- | --- | --- |
| Common Ground 2 *A request changed* | The basket must move to another side of the cushion; the cushion's place still keeps the first request | Here the *first* request changes (the fixture row), so the cushion must move, and the question becomes which piece can stay. Level 2's repair always moves the basket; level 7's shortest repair never does |
| Ready for Adventure 4 | Repairing a packed bag against a changed card | Not spatial, and the change is a card, not a friend |
| Common Ground 6 | Showing that a room cannot hold every need | Level 7 always fits; nothing is impossible |

## The model (`logic.ts`)

Everything stays on level 1's 2 × 3 floor (`0 1 2 / 3 4 5`), with level 1's pieces (`cushion`, `basket`, optional `plant`), `place` (swap on an occupied cell), `lift`, `beside` and `requestsKept`. Nothing is compared in pixels.

- **Phase 1** is level 1 exactly, with `visit.fixture` (window or door, seeded by `pickVisit` as now).
- **The change:** when the phase-1 Visit is `ok`, the friend's fixture becomes the other one: `moved = other(visit.fixture)` (`'window' ↔ 'door'`). The second request (basket beside cushion) is unchanged. The previewed cushion cell `c0` is recorded for the ghost outline.
- **Judging phase 2:** `check(room, moved)`, level 1's own check with the other fixture. No new verdict code: `cushion` (not by the new fixture), `basket`, `both`, `unplaced`, `ok`. Because the two rows are disjoint, the preview itself is never `ok` after the change, so no `same` code is needed.
- **Counts the tests re-derive:** after the change, the accepted arrangements are level 1's **35** for the new fixture (7 cushion-and-basket pairs, times the plant omitted or on one of 4 free cells), whatever the preview was.
- **The one-move repair:** for every phase-1 `ok` arrangement (35 per fixture), at least one single `place` of the cushion reaches `ok`: if the basket is in the other row (below or above the cushion), the cushion moves to a cell beside the basket in that row or onto the basket's own cell, where `place`'s swap sends the basket to the cushion's old cell, still beside it (2 choices from a corner column, 3 from the middle); if the basket is beside the cushion in the same row, the cushion moves to the cell across from the basket in the other row (1 choice). A plant on that cell swaps into the cushion's old cell, which never changes a verdict. The swap also gives single basket and plant moves that reach `ok`: when the basket is across the rows, dropping it on the cushion's cell sends the cushion to the basket's old cell; when the plant sits on a cushion repair cell, dropping the plant on the cushion's cell sends the cushion there. These are accepted like any other repair. The tests prove the counts exhaustively.
- **`hintAction7(room, moved)`:** one legal move toward `ok`. If the cushion is not in the new row and the basket is on the floor: move the cushion to the first cell in reading order that is in the new row and beside the basket. Otherwise fall back to level 1's `hintAction(room, moved)`. Null once `ok`. From any phase-1 `ok` arrangement it reaches `ok` in exactly one move; from any reachable phase-2 state, in at most three.
- **Undo** reuses level 2's `pushUndo` and `undo`: the stack starts at the preview.
- **Seeding:** nothing new. The change always goes to the other fixture, and `pickVisit` already alternates fixtures across rounds, so she sees both directions (window → door and door → window).

## Bands and level table

| Band | Level IDs | Order | Why |
| --- | --- | --- | --- |
| `school` | `1, 2, 7, 3, 5, 6` | `order: [1, 2, 7, 3, 5, 6]` | A sibling of level 2 (one friend, one changed request) and easier than two residents, so it sits straight after level 2 |
| `grownup` | `3–6` | unchanged | Too simple for the grown-up band, which starts at three |

`LEVELS: BandLevels = { school: { min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] }, grownup: { min: 3, max: 6 } }`. Saved levels and pins for 1–6 are unchanged; `stepLevel(2, 1, LEVELS.school) === 7` and `stepLevel(7, 1, LEVELS.school) === 3`.

`describeLevel(7)`: `'Now by the door: the friend wants the cushion by the other wall, so move what must move and keep what still works'`. `describeLevel` checks `level === 7` before its `>= 6` branch.

### First round

The window, the bunny. She puts the cushion top-left (`0`) and the basket under it (`3`), presses *Visit*, and the bunny walks to the cushion. "Oh, {name}, could my cushion be by the door instead?" The door on the bottom wall glows, the first bubble now shows the cushion by the door, and a dashed outline marks the cushion's old cell. She drags the cushion to `4`, beside the basket, presses *Visit*, and the bunny sits by the door and reads. One sticker.

## Screen and controls

Level 1's `roomLayout` and level 2's phase-2 screen apply unchanged (*Visit*, *Undo* beside it, the ghost outline, the two request bubbles), so `layout.test.ts` already covers every target. Added, drawing only:

- **Both fixtures on the walls.** From the start of a level-7 round the room draws the window on the top wall and the door on the bottom wall (the floor already draws a doormat). The requested one is full colour; the other is drawn in a soft tint, so the change is not a surprise wall appearing.
- **The changed bubble** is the *first* bubble: the cushion with the old fixture crossed out in a soft colour and an arrow to the new fixture. Tapping it replays the change line. Its green tick follows `requestsKept(room, moved).cushion`. The second bubble is untouched.
- **The ghost** is the cushion's old cell (level 2's ghost marks the basket's).
- No new target, no new drag rule; a drop is never wrong.

## Accounting, help and finishing

As level 2: phase 1 is level 1; in phase 2 a Visit that is not `ok` is one miss and names the first unmet part (cushion, then basket); Help or the glow after two misses plays `hintAction7`; a third hint is carried out by the pet. Misses and hints count over both phases through `ctx.finish({ misses, hints })`. The finish is level 2's (the friend reads, one sticker of the final room). Nothing is saved.

## Speech (`voice.ts`)

New lines use the unrendered `common-ground.` prefix and carry `{name}`, so they stay on device speech; the build renders no clips. Nobody blames a placement or a change of mind.

| Moment | Line |
| --- | --- |
| The change, to the door (`ctx.instruct`) | "Oh, {name}, could my cushion be by the door instead?" |
| The change, to the window (`ctx.instruct`) | "Oh, {name}, could my cushion be by the window instead?" |
| Visit with the cushion not by the new fixture | level 1's `common-ground.miss.cushion` with `{fixture}` = the new fixture |
| Visit with the basket not beside | level 1's `common-ground.miss.basket` |
| Revised room `ok`, basket never moved in phase 2 | "You moved just my cushion, and my basket is still beside it. Thank you, {name}!" |
| Revised room `ok`, otherwise | "Now I am by the {fixture}. Thank you, {name}!" |
| Hint, finish | level 1's lines |

Keys: `common-ground.door.change`, `common-ground.window.change`, `common-ground.door.kept`, `common-ground.door.ok`.

## Rule tests (`logic.test.ts`)

1. `other` swaps the fixtures and is its own inverse.
2. For both first fixtures, `check(room, moved)` over all 150 complete arrangements accepts exactly 35, and no phase-1 `ok` arrangement is accepted after the change.
3. For every phase-1 `ok` arrangement of both fixtures (35 each, plants included), some single cushion `place` reaches `ok` (1, 2 or 3 such cells, as counted above), a single basket `place` reaches `ok` exactly when the basket is across the rows from the cushion (onto the cushion's cell), and a single plant `place` reaches `ok` exactly when the plant sits on a cushion repair cell (onto the cushion's cell).
4. `hintAction7` from every phase-1 `ok` arrangement reaches `ok` in exactly one move, and that move is a cushion move; from every reachable phase-2 state it reaches `ok` in at most three moves.
5. `undo` restores the preview when the stack empties (level 2's test, run with level 7's change).
6. `LEVELS`, `describeLevel(7)` and the two `stepLevel` facts above; level 1–6 tests pass unchanged.

## Ghost finger, how-to card and registration

- **How-to card:** a level-7 card in `howto.ts` (respect the 4-step cap; a `to`/`from` split as needed): the changed bubble, the finger dragging only the cushion beside the basket, then *Visit*. The note never names another level.
- **Ghost finger:** `autotouch()` at level 7 plays phase 1 by `hintAction`, then `hintAction7`, then *Visit*. A unit test runs 50 seeds with no miss. `fingerdemo` plays level 7 once.
- **Routing:** `game.ts` sends level 7 to the level 1/2 scene, with `revises` true and a `change: 'side' | 'fixture'` field (`'fixture'` at level 7); whatever routes levels 3–6 to their rounds must not catch 7.
- **Files:** `src/games/common-ground/` (`logic.ts`, `logic.test.ts`, `game.ts`, `art.ts` for the tinted second fixture and the crossed fixture bubble, `voice.ts`, `howto.ts`), `docs/games/common-ground.md` (then `npm run game-docs`), this file's **Built:** line, and a verification entry. No new land, ID, band or saved field.

## Check tier

New level on an existing interaction: `npm run typecheck`, `common-ground` rule tests plus `registry` and `howto`, **one** filtered scripted play at level 7 (a phase-2 Visit with the cushion still by the old fixture, a hint and its move, an Undo, then a kept revision), one portrait phone screenshot of phase 2, and `fingerdemo` at level 7. `npm run build` only if shared files change. Whether a six-to-eight-year-old enjoys spotting that the basket can stay is a person check, not a gate.

## Open decisions

1. **Order in `school`.** Default: right after level 2. If playtests show the fixture change is easier than level 2's side change, swap them by editing `order` only; no saved level is renumbered.
2. **Rewarding the one-move repair.** Default: both repairs are accepted and score the same; only the finishing line notices when the basket stayed. Not scored, so moving both pieces is never a miss.
3. **Both changes at once.** A later rung could change the fixture *and* the side in one request; that needs its own definition.
