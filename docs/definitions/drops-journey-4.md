# Drop's Journey, level 4: Many routes (definition)

**Defined 2026-12-04; built 2026-12-04 ([PR #2789](https://github.com/rjdunlap/neo/pull/2789)).** School level 4, *Many routes*, from the [first definition](drops-journey.md#what-comes-next)'s *What comes next* ("count two different routes to the same postcard, the second shown beside the first"). Level 4 is the next free level ID; the [game page](../games/drops-journey.md) records what levels 1–3 ship.

## Why this rung

Level 2 asks for *a* way to the postcard's place, and any way counts. Most children take the shortest one and stop. The first definition's learning purpose already says there is no single right loop, and the how-to card's note says real water "takes many paths"; nothing in play shows it. This rung asks for a **second, different way to the same place**, and then shows both trips side by side.

The learning is **the same water can reach the same place by different paths: it can rain straight into the river, or fall as snow and melt there later, or soak into the hill and seep out** (NGSS [MS-ESS2-4](https://www.nextgenscience.org/pe/ms-ess2-4-earths-systems): water moves through multiple pathways, driven by sunlight and gravity; [2-ESS2-3](https://www.nextgenscience.org/pe/2-ess2-3-earths-systems) for where water is found). The skill is level 2's (read the cards and plan a route) plus a new one: compare a plan with one already made and change something.

## What she does

One round, one postcard, two trips.

1. **The first way.** As at level 2, a friend's postcard asks for the drop at one place. She taps cards until the drop gets there. The postcard friend cheers (`drop.postcard`).
2. **Keep it.** The finished trip's strip lifts into a second strip row, labelled with a small number-one flag (a picture, not a word), and stays there for the rest of the round. The drop jumps back to the start with level 2's page-turn (not a move).
3. **A different way.** The pet says `drop.another`. She builds a second trip to the same postcard. The trip must not be the same as the first one, place for place. A card that cannot lead to a new way is not offered (see [the cards](#the-cards-offered)), so she can never get stuck or finish the same way twice.
4. **Both ways.** When the second trip arrives, the two strips sit one above the other, lined up at the start, so the place where they part is easy to see. The pet says `drop.twoways`, then the leaf appears. Finish once, with `ctx.finish({ misses: 0, hints })`.

*Play my story* replays the first trip, then the second, at double speed, with the pet's long-form lines.

## The model (`logic.ts`)

Nothing in `MOVES`, `CANT`, the heights or the states changes.

- **A route** is the list of places a trip visits, start first. At this level no stay card is offered, and a trip never visits a place twice (below), so a route is a simple path in `MOVES` and two routes are *different* when their place lists differ.
- **`PAIRS_4`** is a new fixed list of six `(start, goal)` postcards, each with at least two simple paths:

  | Start → postcard | Simple paths | What changes between them |
  | --- | --- | --- |
  | sea → river (authored) | 3 | rain on the river; snow on the peak, then melt; rain on the hill, then seep |
  | river → sea | 2 | flow downhill; rise into the cloud, then rain on the sea |
  | snow → river | 3 | melt; rise into the cloud, then rain (or rain on the hill and seep) |
  | snow → sea | 5 | melt and flow; rise and rain; and three longer ones |
  | cloud → sea | 4 | rain on the sea; rain on the river, rain on the hill, or snow, then downhill |
  | ground → sea | 2 | seep, then flow; seep, rise, then rain |

  Pairs whose postcard is the cloud are left out (a postcard from the sky is harder to picture), and so are pairs with only one simple path (sea → snow, sea → ground).
- **`stillOpen(route, goal, first?)`** is true when the route can still reach `goal` by moves to places not yet on it, and, when `first` is given, reach it by a whole route that differs from `first`.
- **`offer4(route, goal, first?)`** returns a move card for every `MOVES` entry from the route's end whose place is not on the route and for which `stillOpen([...route, to], goal, first)` holds, in table order. No stay card, no can't-go card.
- **Round state:** `{ level: 4, start, goal, first: Place[] | null }`. `first` is set when the first trip reaches the goal. `canFinish` is true once the second trip reaches the goal (`first` set and the current trip's end is `goal` with at least one move).
- `maxCards(4)` is 4 (the cloud's four moves when the trip starts there).
- **Hint:** the next card on a **shortest** route that is still open: for the first trip, on any shortest simple path to the goal; for the second, on a shortest simple path that differs from `first`. Followed from any reachable state it arrives at the goal.
- **Variation:** the first round of a session is the authored sea → river; later rounds pick a seeded pair from `PAIRS_4`.

### The cards offered

The filter keeps every offered card a real move (each comes from `MOVES`) and drops only cards that would trap the drop or repeat the first trip. In the authored round's second trip, if the first was sea → cloud → river, the cloud offers the hill's ground and the snow, not the river and not the sea. If the first was sea → cloud → snow → river, the cloud offers the river and the ground, not the snow, because from the snow the only way left would repeat the first trip.

**Probe (2026-12-04, not committed).** A scratch script over the lawful table enumerated every first trip and every second trip `offer4` allows for each pair: no state with the goal unreached had an empty offer, and no second trip equalled its first. The pairs give 3, 2, 3, 5, 4 and 2 first trips, and 6, 2, 6, 20, 12 and 2 first-and-second combinations.

## Misses and help

- **No misses.** Every offered card is a lawful move that keeps a way open, so `misses` is always 0, as at levels 1–2.
- **Show a hint** (pause sheet) points at the hint card and says the card's short process line; one hint per pointed card. The shell's idle repeat of the instruction counts nothing.
- **Assisted ending:** following hints alone finishes both trips.
- **Adaptation:** a round with no hints is smooth. As at levels 1–2 that shows she joined in; the how-to note says so.

## Screen

Level 2's land, cards, postcard, book and leaf, with one addition.

- **The first-way strip** (`layout.firstStrip`): a second strip row the same width as `strip`, 76 units tall, not a target. Held upright it sits directly above `strip`; sideways it sits directly below `strip`. The land gives up that height. Before the first trip arrives the box is empty and draws nothing.
- Each strip starts with the start place's picture, then one picture per stop with its process badge, as now. A simple path has at most five places, so both strips show a whole trip without sliding (`stripRoom` is at least 5 at every view the layout test uses; the test asserts it).
- From the first stop where the two trips part, the second strip's pictures get a thin gold outline, so "where it went a different way" is drawn, not only said.
- Up to four cards: level 2's card row already fits five.

`journeyLayout(view, cardCount)` gains an optional `twoStrips` flag; with it, it returns the same boxes plus `firstStrip`. The layout test runs it at the four views and adds: `firstStrip` inside `view`, clear of every target, the Home button and the guide's corner, and `stripRoom(firstStrip) >= 5` and `stripRoom(strip) >= 5`.

## Words

New device-speech lines in `voice.ts`, each under the caption limit:

- `drop.instruct.4`: "Our friend wants the drop at the {place}. Find a way there."
- `drop.another`: "Now find a different way to the {place}."
- `drop.twoways`: "Two different ways to the {place}! Water can take more than one path."

Level 2's `drop.postcard` and the process lines are reused unchanged. None says water always takes one loop, how long anything takes, or that one way is better.

**Sources.** The one new claim is that water reaches the same place by more than one path. The first definition's sources carry it: the USGS water cycle diagram for schools shows precipitation reaching streams directly, as snowmelt runoff, and as groundwater seepage, and MS-ESS2-4 names multiple pathways. The building session opens the USGS page again and records the check in its verification entry (S1).

**How-to card:** add the step "Get the drop to the postcard's place, then find a different way there" `{ from: 4, to: 4 }`, and the finish "…when the drop reaches the postcard's place a second way" `{ from: 4, to: 4 }`. Widen "No wrong answers here: every picture shown is a real move" to `{ from: 1, to: 2 }` and `{ from: 4, to: 4 }` (or one range if the card's format allows it). No card line names another level.

## Registration

- `PLANS` gains `{ level: 4, name: 'Many routes: two different ways to the same postcard' }`; `planFor` clamps to 4.
- `LEVELS.school` becomes `{ min: 2, max: 4 }`. Pre-K stays `1–2`, preschool `1–1`. No grown-up band.
- `game.ts` treats level 4 as level 2 with `offer4`, the first-way strip and the second trip; no new scene file is needed unless `game.ts` passes about 700 lines, in which case the second-trip handling goes in its own file.
- Ghost finger: `autotouch()` follows the hint card for the first trip, then for the second, then taps the leaf, so `fingerdemo` proves Finish at the top school level.

## Checks for the build

New-level tier: typecheck; the game's `logic.test.ts` (each pair has at least two simple paths; `offer4` is never empty before the goal over every first trip; no second trip equals its first; every offered card is in `MOVES`; hints reach the goal in the shortest open length; the authored round; `canFinish` false after the first trip and true after the second); the upright and layout tests with `firstStrip`; the registry, how-to and caption tests; `fingerdemo` at school level 4 (`FINGER_ONLY=drops-journey FINGER_LEVELS=4`); one scripted browser play at level 4 through both trips to Finish; a 390 × 844 phone screenshot after the second trip with both strips. `npm run build` only if the registry or shared files change beyond the game's folder.

Device and person checks stay open: whether a school-age child looks for a different way on purpose or taps until the cards run out, and whether the gold outline helps her say where the trips part.

## Open decisions

Each has a default the build uses; none waits on the developer (S1, S8).

1. **Hide cards that would repeat the first trip.** Default: hidden, so the level has no misses and never stalls. Alternative: show them greyed with a "same as before" nudge; not chosen, since a card she can't use is a target that does nothing.
2. **Two trips, not three.** Default: two, matching *What comes next*. A third way exists only for four of the six pairs, so it stays out.
3. **School only.** Default: school `2–4`. Pre-K could join after a playtest shows the second trip lands.
