# Common Ground, level 6: Will it all fit? (definition)

**Defined:** 2026-12-07, docs only. **Built:** 2026-12-07 (PR #2906) in `src/games/common-ground/` (`logic6.ts`, `round6.ts`, `art.ts`, `layout.ts`, `voice.ts`, `howto.ts`, `game.ts`, `logic6.test.ts`, `play6.test.ts`, `layout4.test.ts`); departures are listed under [As built](#as-built). Defined from [Common Ground 5's open decision 4](common-ground-5.md#open-decisions) and the [social-emotional study](../deep-dives/subjects/social-emotional.md#common-ground-first-older-family-case) (deeper session 3: a genuinely infeasible case where showing the conflict and choosing an extra space or a separate scene is a valid ending). Levels 1–5 are unchanged; every new rule sits beside theirs in `src/games/common-ground/`.

**Fun action and purpose:** level 4's three friends and 3 × 3 floor return, and each round one or two friends' cards ask for a little more. Some rounds the room can hold every need; some rounds it cannot. She arranges the easel, drums and reading chair and presses *Visit*, or she presses **Won't fit**. When the room truly cannot hold everyone, the game shows the conflict, and she chooses an ending: **Porch** (an extra space outside) or **Later** (one friend has the room at another time), then picks a friend whose leaving ends the conflict and arranges the other two. The learning purpose is **telling a hard arrangement from an impossible one, and solving an impossible one with one extra resource** (space or time) instead of breaking someone's need. Neither ending is better, and nobody's need is dropped.

## Overlap

Checked against `origin/main` at `e0cd424aa`. Level 1–5's overlap tables stand.

| Game / mode | What it already owns | Why this is different |
| --- | --- | --- |
| Common Ground 4 | Three needs on the 3 × 3 floor, and three *wishes* that cannot all be kept (the clash is shown, never scored) | Wishes are optional. Here *needs* collide, so no arrangement is accepted until one friend moves to the porch or to later |
| Common Ground 5 | Checking guesses before arranging the same floor | Every card is true here; the question is whether the room can hold them all |
| Village Planner, Picnic Pantry | Job prerequisites and resources; menu quantities | Not spatial compatibility, and no "this cannot all fit, add a space or a time" ending |

## The model (`logic.ts`)

Level 6 reuses level 4's floor and rules: `CELLS4 = 9` (cells `0 1 2 / 3 4 5 / 6 7 8`), `DOOR4 = 6`, window row `0–2`, `PIECES4`, `place4`, `lift4`, `walkway`, `pickVisit4`. Nothing is compared in pixels.

**Base needs (every round, as level 4 and 5):** (1) the drawing is by the window (`0–2`); (2) the drums are not orthogonally beside the drawing; (3) the reading chair is not orthogonally beside the drums; (4) the walkway: the door cell is empty and empty cells link it to the window row.

**Extra needs (`Extra6`), each added to one friend's card:**

| Extra | Card | Rule |
| --- | --- | --- |
| `readWindow` | Reader: "by the window too" | reading in `0–2` |
| `drumsWindow` | Drummer: "by the window too" | drums in `0–2` |
| `drawMiddle` | Drawer: "the middle of the window" | drawing at `1` |
| `readMiddle` | Reader: "the middle of the window" | reading at `1` |
| `drumsMiddle` | Drummer: "the middle of the window" | drums at `1` |
| `veryQuiet` | Reader: "not even corner to corner from the drums" | reading and drums not touching, diagonals included |

**Cases (`CASES6`), counted over the 504 ordered placements of three pieces on nine cells:**

| Case | Extras | Fits? | Accepted plans | Plans with one friend out (drawing / drums / reading) |
| --- | --- | --- | --- | --- |
| `F1` | `drawMiddle`, `readWindow` | yes | 4 | — |
| `F2` | `drumsWindow`, `veryQuiet` | yes | 6 | — |
| `F3` | `drawMiddle`, `veryQuiet` | yes | 6 | — |
| `W1` *Everyone at the window* | `readWindow`, `drumsWindow` | no | 0 | 2 / 6 / 2 |
| `W2` *One middle spot* | `drawMiddle`, `readMiddle` | no | 0 | 4 / **0** / 4 |
| `W3` *One middle spot* | `drawMiddle`, `drumsMiddle` | no | 0 | 4 / 7 / **0** |

Every case carries exactly two extras, on two different friends, so the number of cards never tells her whether the room fits. As `[drawing, drums, reading]`, `F1`'s plans are `[1, 7, 0]`, `[1, 7, 2]`, `[1, 8, 0]`, `[1, 8, 2]`; `F2`'s are `[0, 2, 3]`, `[0, 2, 7]`, `[0, 2, 8]`, `[2, 0, 5]`, `[2, 0, 7]`, `[2, 0, 8]`; `F3`'s are `[1, 3, 8]`, `[1, 7, 0]`, `[1, 7, 2]`, `[1, 8, 0]`, `[1, 8, 2]`, `[1, 8, 3]`. A cross-check with level 4: `drawMiddle` alone leaves 9 of its 33 plans (7 that serve only the drawing's wish and 1 each with the drums' or the reading's).

- **Why each won't-fit case cannot fit (the conflict the game shows):** `W1`: all three pieces need the window row's three cells, and the walkway needs one of them empty. `W2`: the drawing and the reading chair both need cell `1`. `W3`: the drawing and the drums both need cell `1`.
- **The clash set (`clash6(c)`)**: the friends whose leaving makes the room fit, read from the table: `W1` all three, `W2` drawing and reading, `W3` drawing and drums. In `W2` and `W3` the uninvolved friend leaving changes nothing, so choosing who leaves is a real decision.
- **One friend out (`out`):** the friend on the porch or coming later is not on the floor. Their extra needs and every need that names them (beside, quiet) are dropped; the other needs and the walkway stay. `ACCEPTED6(c, out?)` lists the accepted `[drawing, drums, reading]` plans, with `-1` for the friend out.
- **Seeding (`pickCase6(rng, previous?)`):** a fair coin picks *fits* or *won't fit*, then one case of that kind uniformly, never the same case twice running. `pickVisit4` seeds the cast, the card order and the tint as before.
- **State (`State6`):** `case`, `claimed: 'none' | 'wrong' | 'right'`, `ending: 'porch' | 'later' | null`, `out: Piece4 | null`, and the room.
- **Actions:**
  - `claimWontFit(s)`: in an `F` case, `claimed = 'wrong'`, 1 miss, and the button retires for the round. In a `W` case, `claimed = 'right'` and the conflict is shown.
  - `chooseEnding(s, ending)`: only after `claimed === 'right'`; either ending is accepted, and it can be changed until a friend is out.
  - `sendOut(s, piece)`: only after an ending. A friend in `clash6(c)` leaves: their piece lifts off the floor and walks to the porch (or waves and leaves, for *Later*). A friend outside the clash set is refused with 1 miss, and the clash pulses again.
- **`check6(s)`:** `'unplaced'`, then `'ok'`, or the first unmet need in order `'window'`, `'beside'`, `'quiet'`, `'extra'` (a card's extra need), `'path'`. In a `W` case with nobody out, every full placement fails with a named need, so a *Visit* there is the evidence she gathers before claiming. The friend out is ignored by `'unplaced'` and by the *Visit* dimming (lit once every piece still in the room is down, as at level 5).

## Bands and level table

| Band | Level IDs | Order | Why |
| --- | --- | --- | --- |
| `school` | `1, 2, 3, 5, 6` | `order: [1, 2, 3, 5, 6]` | The study's M row (about 11–14) puts this case at the top of `school`; level 4 stays grown-up only |
| `grownup` | `3–6` | — | After *Guess or ask* |

`LEVELS: BandLevels = { school: { min: 1, max: 6, order: [1, 2, 3, 5, 6] }, grownup: { min: 3, max: 6 } }`. Saved levels and pins for 1–5 are unchanged.

`describeLevel(6)`: `'Will it all fit: arrange the room, or show it cannot hold every need and choose a porch or taking turns'`.

### First round

The seed gives `W2`. The Drawer's card shows the easel at the middle of the window, the Reader's card shows the chair at the middle of the window too, and the Drummer's card is level 4's. She drags the easel to `1`, the drums to `7` and the chair to `2`, and presses *Visit*: the Reader stops short and her card pulses, "Look at my card again" (`'extra'`, free before a claim). She presses **Won't fit**: the middle window cell pulses with both cards, and the pet says one spot cannot hold two. *Porch* and *Later* appear. She taps *Later*, then the Drummer's card: boing, "The drums were never in the middle; the easel and the chair still both need it" (1 miss). She taps the Reader's card; the Reader waves and the chair lifts off the floor. Easel `1` and drums `7` already keep every remaining need, so she presses *Visit* and the Drawer and the Drummer walk in on the stepping stones. Then the scene dims to evening: the two leave and the Reader settles at the middle of the window with a book. One sticker.

## Screen and controls

`roomLayout4(v)` unchanged (cards, 3 × 3 floor, tray, `visit`, `undo`, waiting friends), so level 4's layout test already covers every target at 100 units in both orientations and clear of the pet and the Home and help buttons. Level 6 adds no new target position:

- **Won't fit** (a room outline with a crossed-out fourth chair, `swatch.orange`, radius 56) sits at `l.undo`. Level 4 only draws *Try another* there after an accepted plan (`round4.ts`), and level 5 its *Real need* button in phase 1 (`round5.ts`); level 6 has no wishes, so no *Try another*, and no Undo button either, because dragging and swapping are free.
- After a right claim, **Porch** (a little roofed step, `swatch.green`) takes `l.undo` and **Later** (a moon over the room, `swatch.blue`) takes `l.visit`; *Visit* returns to `l.visit` once a friend is out.
- **Choosing who leaves** is a tap on that friend's card (`CARD4`, 236 × 150), already a target.
- **The porch** is a drawing only, outside the floor's right wall under the waiting friends (`l.wait[2]`), and is never a drop target.
- **The conflict:** `W1` lights the three window cells and draws the stepping stones from the door stopping one cell short; `W2` and `W3` pulse cell `1` with both clashing cards. The pulse is shown, never scored.
- **Extra-need cards** add one small picture under the level 4 need: the piece at a window, at the middle window with a star, or (for `veryQuiet`) the chair and drums with a ring of eight cells between them crossed out.

A layout test case for level 6 asserts that the *Won't fit*, *Porch* and *Later* buttons sit on `l.undo` and `l.visit` and that the porch drawing touches no card, tray piece, button or waiting friend in every view of `layout4.test.ts`.

## Accounting, help and finishing

- **Misses:** *Won't fit* in a case that fits (once per round, then the button retires); sending out a friend outside the clash set; a failed *Visit* after a friend is out (naming the need, reusing `miss4.*` and a new `miss6.extra`).
- **Free:** any *Visit* before a right claim (in a fit case too: testing the room is exploration), dragging and swapping, choosing or changing an ending, and replaying a card.
- **Hints (`hintAction6(s)`)**, from Help or every second miss (`missEvery`), one step each:
  - Fit case: the move toward the accepted plan that keeps the most pieces in place (as `hintAction4`, over `ACCEPTED6(c)`); at most 3 moves.
  - Won't-fit case, not claimed: glow *Won't fit* and the clash cells.
  - Claimed, no ending: glow *Porch* (either is accepted; *Porch* is the default hint).
  - Ending, nobody out: glow the first friend in `visit.order` who is in `clash6(c)`.
  - A friend out: the move toward the nearest plan in `ACCEPTED6(c, out)`; at most 2 moves.
  - So a won't-fit round finishes in at most 5 hinted steps and a fit round in at most 3. On the third hint in a round the pet carries out the hinted step, as at level 5, so every round can finish; assisted rounds record their hints.
- **Finish:** an accepted *Visit* walks the friends in on the stepping stones. With *Porch* the friend out plays on the porch at the same time; with *Later* the scene dims to evening and the friend out uses the room alone at cell `1` (every friend's own needs hold there, and `6–3–0` stays clear). Then `ctx.finish({ misses, hints })`. Nothing is saved.

## Speech (`voice.ts`)

Every new line carries `{name}` so it stays on device speech until a *Better voice* pass; the build slice does not render clips. No line blames a friend for needing something.

| Moment | Line |
| --- | --- |
| Start (`ctx.instruct`) | "{name}, three friends need this room. Make it work, or tap Won't fit if it really cannot hold everyone." |
| Extra `readWindow` / `drumsWindow` | "I need to be by the window too, {name}." |
| Extra `drawMiddle` / `readMiddle` / `drumsMiddle` | "I need the middle of the window, {name}." |
| Extra `veryQuiet` | "I need the drums not even corner to corner from me, {name}." |
| *Won't fit* in a fit case (miss) | "Let me look, {name}. There is a way to fit everyone. Keep trying!" |
| Conflict `W1` | "Everyone needs the window, {name}, and the way in needs a window spot too. It cannot all fit." |
| Conflict `W2` / `W3` | "Two friends need the middle of the window, {name}. One spot cannot hold two." |
| Endings shown | "We can use the porch, or someone can come later, {name}. Which?" |
| Outside the clash set (miss) | "That friend was never in the way, {name}. Who needs the same spot?" |
| Friend out, *Porch* / *Later* | "I'll play on the porch, {name}!" / "I'll come this evening, {name}!" |
| Failed *Visit* on an extra need | "Look at my card again, {name}. I need that spot." |
| Finish, fit / *Porch* / *Later* | "Everyone fit, {name}!" / "The porch made room for everyone, {name}." / "Taking turns made room for everyone, {name}." |

## Rule tests (`logic6.test.ts`)

1. Over all 504 placements, `ACCEPTED6` has 4, 6 and 6 plans for `F1`, `F2` and `F3` and none for `W1`–`W3`; the fit cases' plans are exactly those listed; with one friend out the counts match the table, including 0 for the drums in `W2` and the reading chair in `W3`.
2. `clash6` is exactly the set of friends whose out-count is positive.
3. `check6` names the first unmet need in order and returns `'ok'` exactly on `ACCEPTED6`.
4. `pickCase6` reaches all six cases over seeds, both kinds about equally, and never repeats a case twice running.
5. `claimWontFit` is a miss and retires only in `F` cases; `sendOut` refuses friends outside `clash6` with a miss; endings change freely until someone is out.
6. From every partial room in every case (0–3 pieces placed, any claim, ending and out state reachable by play), following `hintAction6` reaches `'ok'` in at most 3 steps for `F` cases and 5 for `W` cases, and never sends out a friend outside the clash set.
7. `LEVELS` and `describeLevel(6)` as above; `stepLevel(5, 1, LEVELS.school) === 6`; levels 1–5 tests pass unchanged.

## Ghost finger, how-to card and registration

- **How-to card:** a `from: 6` card in `howto.ts`: one fit room arranged and *Visit*, then one `W2` room, *Won't fit*, the middle spot pulsing, *Porch*, the Reader's card, and *Visit*.
- **Ghost finger:** `autotouch()` at level 6 follows `hintAction6`, so it claims only in won't-fit cases and always sends out a clashing friend; a unit test plays 50 seeds with 0 misses. `fingerdemo` plays level 6 once.
- **Files:** `src/games/common-ground/` (`logic.ts`, new `logic6.test.ts`, new `round6.ts`, `game.ts`, `index.ts`, `art.ts`, `voice.ts`, `howto.ts`, `layout4.test.ts`), `docs/games/common-ground.md` (Grows into, then `npm run game-docs`), `node scripts/content-barrels.mjs`, this file's **Built:** line and a verification entry. No new land, ID, band or saved field.

## Check tier

New interaction on an existing game: `npm run typecheck`, `common-ground` rule tests plus `registry` and `lands`, **one** filtered scripted play at level 6 (a free failed *Visit*, a wrong *Won't fit* in a fit case, a right claim, a refused friend, a hint, and a finish by each ending across two rounds), one portrait screenshot, and `fingerdemo` at level 6; `npm run build` only if shared files change. Whether an 11–12-year-old or a grown-up enjoys proving a room impossible is a person check, not a gate.

## Open decisions

1. **School top.** Default: level 6 joins `school` after 5 (the study's M row). If a phone playtest finds the impossible case too abstract for school, drop it to `grownup` only by removing `6` from the school order; no saved level is renumbered.
2. **Free Visits before claiming.** Default: free, because trying the room is how she finds out it cannot fit. Fallback: count failed Visits in fit cases as misses (as level 4) if rounds turn into blind shuffling.
3. **Two endings with the same rule.** *Porch* and *Later* differ only in the scene and the words; both are accepted, by design (the study names both). A later level could make them differ (the porch holds only quiet things, so the drums cannot go out there).
4. **Showing the reason.** Default: the game shows the conflict after a right claim. A harder later rung could ask her to point at the clash (the shared spot) before the endings appear.

## As built

- **Rules file.** The level-6 rules live in a new `logic6.ts` beside `logic.ts` (which only gained the level table), rather than in `logic.ts` itself.
- **Porch position.** Sideways there is no room under the waiting friends, so the porch step sits under the last waiting spot and the friend standing there stands on it; `layout4.test.ts` checks it touches no card, tray piece, button or the other two waiting friends in every view.
- **Card rows.** An extra need is drawn as a second solid row with a plus (the piece, an arrow and the window, or the window with its middle marked); the star is left off, since a star means a wish at level 4. `veryQuiet` shows the chair, a crossed ring and the drums.
- **Extra voice lines.** Level 6 cards speak their own need lines (`need6.*`) because level 4's lines mention wishes; *Pick a friend* (`pick6`) follows the first ending, and non-move hints say `hint6`. Every line carries `{name}`.
- **How-to wording.** The card calls *Later* "the moon (another time)", because the how-to test reserves the word "later" for other levels.
- **Conflict for `W1`.** The three window cells are outlined and stepping stones show on the door cell and the cell above it.
- **Repeats.** "Never the same case twice running" holds within a session (module state); it is not saved.
