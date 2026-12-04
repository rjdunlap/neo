# Adventure Walk, level 6: A longer map (definition)

**Built:** level 6 (2026-12-04). Two departures from this text: `walk.follow` is slotted ("Follow the path to {place}.", it names the next place and plays on device speech, so no Kokoro render), and the tall map's y range is `205 + p.y·(h − 485)` so tile 1 clears Home/help on short upright phones.

**Defined 2026-12-04.** School level 6, *A longer map*, from the [first definition](adventure-walk.md#what-comes-next)'s *What comes next* ("a longer map … would need its own definition"). Level 6 is the next free level ID, so no saved level or pin moves. The [game page](../games/adventure-walk.md) records what levels 1–5 ship; the first definition's model, landmarks, map and accounting are not repeated here.

## Why this rung

Levels 2–3 ask her to follow the friend's spoken way one landmark at a time, on a screen that shows only that landmark. Levels 4–5 add the map, but always three places. This rung puts the friend's calls on a **longer map**: all five landmarks along one winding path, with the way to take at each one tapped **on the map**. She has to hold a short spoken route and find each place it names along the drawn path, and the route arrives in two parts, the way real directions are given ("go this way, this way and this way … now this way and this way").

The learning is level 2–3's (the path words *over, under, through, across, around* as ways of moving past a place) plus following a spoken route along a drawn map. No claim is made about route memory or map skill beyond what play shows: school placement is a design hypothesis for the phone playtest, like the rest of the ladder.

**Depth, not memory load.** Each call names **at most three ways**, the same as level 5's call, and the badge replays the current call at any time for free. The map gets longer; what she has to hold at once does not. A five-way trail call (level 5 with five stops) was considered and rejected for exactly that reason ([open decision 1](#open-decisions)).

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 6 | **A longer map** | school | At each of five places along the map, in path order, which of its two ways the friend called; the calls come as three ways, then two | Reach the picnic |

Bands become school 3–6; toddler, preschool and pre-K are unchanged (`LEVELS.school = { min: 3, max: 6 }`).

## What she does

The whole round is on the map; there are no stop screens and no flags.

1. **The map.** The door at one end, the five landmark tiles in route order along one dotted path, the picnic blanket with the friend at the other end, and the friend's badge top right (level 5's badge). Every tile shows both of its ways side by side, as level 4's tiles do.
2. **The first call.** The companion gives the instruction (`walk.instruct-follow`, built: "Let's walk to {friend}'s picnic! Listen for the way to go."), then the friend calls the first three ways in route order with level 5's built line `walk.call.three` ("Come over the bridge, through the reeds, then under the log!"). As each way is named, its landmark's tile pulses, as at level 5.
3. **Walking it.** She taps a way on the **next tile along the path**. The right way: the companion walks along the path to that tile and through that way (level 4's map walk, about 1.2 s, the way's own sound and the built `walk.went` line, "Over the bridge!"), and leaves footprints on it. Then the next tile is live.
4. **The second call.** When the companion has passed the third tile, it stops on the path and the friend calls the last two ways with the built `walk.call.two` ("Come around the boulder, then across the puddle!"), the two tiles pulsing as named. From then on the badge replays this call.
5. **Arrival.** After the fifth tile the companion walks on to the blanket and sits beside the friend; `walk.arrive` plays, then `ctx.finish({ misses, hints })`. There is no walk home: levels 4 and 5 own the way home.

## Misses, help and what is free

- **A miss** is the other way on the next tile. It is level 2–3's miss exactly: `choose` returns `other`, a boing, the companion starts that way and turns back, and the friend says the built `walk.other` ("That's across the stones. Come over the bridge!"). Every such tap counts one miss.
- **Glow.** After two misses at one stop the asked way glows with `walk.hint-glow` and `hints++`, at most once per stop (level 2–3's `step` rule). Show a hint (pause sheet) does the same on the next tile; asked again at that stop, it replays the current call.
- **Free, never a miss:** a tap on any tile that is not next, ahead or behind (the tile wiggles, the dotted path from the companion to the next tile shimmers once, and the companion says the one new line `walk.follow`, "Follow the path to the next place."); a tap on the badge (replays the current call with its pulses); the companion (bounces and repeats the instruction); the door, the blanket or the background; any tap while the companion walks or while a call is being spoken.
- **Accounting.** Five stops, each with its own glow, so a struggling round (at least four misses or two hints) is reachable, and a smooth one (at most one miss, no hints) is a round where she followed both calls. The grown-ups' card says that a tile tapped out of order is never counted.
- **Assisted ending:** taking the glowing way at every stop finishes the round.
- **Start again** returns the companion to the door with every footprint cleared, the same route and the same calls, keeping misses and hints.

## The model (`logic.ts`)

Levels 1–5 keep their seeded rounds and their layouts: every change below is additive or keyed on the level, and the existing rule and layout tests stay as they are.

- **Stops per level.** `STOPS = 3` is used across `logic.ts` and `game.ts` (about 29 places). `Plan` gains `stops` (3 for levels 1–5, 5 for level 6) and `stopsFor(level)` replaces the constant wherever the round's length matters (`startWalk`'s `taken`, `step`'s arrival, `callAt`/`groupOf`, `mapLayout`'s tiles, `mapSpot`'s picnic index, the walker's positions, the drawing loops). Level 4's `stepHome`/`nextHome` and level 5's `Trail`, `TrailSet`, `TRAIL_SETS` (the 192 three-stop sets) and `walk.call.three` stay three-stop and are never used at level 6.
- **The plan:** `{ level: 6, name: 'A longer map', calls: true, groups: [[0, 1, 2], [3, 4]], stops: 5, long: true }`. `groups` is level 3's grouped-call field; `long` says the round is on the map with ways tapped on tiles.
- **The route.** `makeRoute(6, rng)` uses all five landmarks in a seeded order (`shuffle(rng, LANDMARKS).slice(0, stopsFor(level))` keeps the same draw for three stops), a seeded `first` (which way is drawn on the left of the tile) and an asked way at every stop. It retries until **at least three different path words** are asked over the round, **both sides** are asked at least twice, and **each call part names at least two different words**; the existing fallback route stays the safety net. The friend is drawn as now.
- **Stepping.** Level 2–3's `step(s, slot)` and `askHint(s)` are reused unchanged apart from the stop count: `slot` is the half of the next tile she tapped. A new pure `tapTile(s, stop, slot)` returns `step`'s result when `stop` is the next one and `{ kind: 'follow' }` (free) otherwise, so the out-of-order rule is tested in `logic.ts`, not in the scene.
- **The current call.** Level 3's `callAt(route, stop)` (the group a call starts at) and `groupOf(route, stop)` (the group a stop belongs to) already serve grouped calls: at level 6 the second call is due when `callAt(route, s.stop)` is non-null at stop 3, and the badge replays `groupOf(route, s.stop)`. Level 4's `onMap` and `stepHome` stay keyed on `plan.home`, so `askHint` takes its level 2–3 branch at level 6.
- **`describeWalk`** gets an explicit level-5 branch (today its last branch answers for every level from 5 up) and level 6's "Follow the friend's calls along a longer map, five places in two parts".

## The map (`mapLayout(view, 6)`)

Level 6 has one shape per orientation, authored as seven points (door, five tiles, picnic). Tiles are level 4's 260×200, each half (one way, 130×200) a tap target, at least 30 apart. The badge is level 5's 140×140 at the top right; there are no flags, so the bottom row is free.

- **Wide** (landscape, and a tablet turned upright with the axes swapped as at levels 4–5), in a box from x 140 to `view.w − 144` and y 150 to `view.h − 150`: door (0.16, 0); tiles (0, 0.385), (0.392, 0.385), (0.784, 0.385), (1, 1), (0.57, 1); picnic (0.23, 1). The path runs along a row of three below the door, turns down the right side, and comes back along the bottom to the blanket, which sits right of the guide's corner.
- **Tall** (a phone held upright, `isTall`), x `140 + p.x·(view.w − 280)`, y `190 + p.y·(view.h − 470)`: door (0.5, 0); tiles alternating between two columns at (0, 0.15), (1, 0.36), (0, 0.57), (1, 0.78), (0, 1); picnic (0.9, 1.12). The path zigzags down the screen; the fifth tile stays above the guide.

**Probe (2026-12-04, not committed).** A scratch script placed these points with 260×200 tiles, the 120×130 door, the 250×130 picnic and the 140×140 badge at 1024×768, the landscape phone (1662×768), 1024×1365, and the upright phone, small, captioned and short views (768×1662, 768×1366, 768×1206, 768×1231): everything inside the view, no overlaps, tiles at least 30 apart, the home button (110×110 top left) and the guide's corner (160×170 bottom left) clear. It did not check the walker's tap area, the footprint lanes or the notch view: the layout test below does, and the build may move points to pass it.

## Tests, demo, card, voice and registration

- **Rule tests (`logic.test.ts`).** Over 500 seeds at level 6: five different landmarks; at least three words, both sides at least twice, two words in each call part; `tapTile` on a tile that is not next is `follow` and changes no count; `step` on the wrong half is a miss and the second miss at one stop glows once; following the glow at every stop arrives with `hints` equal to the glows; the second call is due exactly when the third stop is passed; start again keeps the route and the counts. *Unchanged levels:* a fixed seed gives the same round at levels 1–5 as before the change (pin one route per level). *Map:* `mapLayout(view, 6)` at the existing four views plus `upright.test.ts`'s phone views: tiles 260×200, both halves at least 100 each way, tiles 30 apart, the walker's tap area at least 120 at every position, the badge, door, picnic, home button and guide's corner clear, everything inside `view`.
- **Upright.** Level 6 joins `upright.test.ts`'s targets (both halves of every tile and the badge), because the phone is the device it will be played on first.
- **Ghost finger.** The badge once (the replay), then the asked way's half on each next tile, a pause at the second call.
- **How-to card.** A step `{ from: 6, to: 6 }`: "Listen to the friend's three ways, then tap each place's way along the path; two more ways come halfway". The badge step widens to include level 6. Finish at 6: "The pet sits down at the picnic." Note `{ from: 6, to: 6 }`: "A place tapped out of order is never counted; after two wrong ways at one place the right one glows, which counts as a hint." Run `node scripts/content-barrels.mjs` after the card and voice change.
- **Voice.** One new line, `walk.follow` ("Follow the path to the next place."). Everything else is built: `walk.instruct-follow`, `walk.call.three`, `walk.call.two`, `walk.went`, `walk.other`, `walk.hint-glow`, `walk.arrive`.
- **Registration.** `PLANS` and `LEVELS` as above; land, region, icon, sticker and skills unchanged; nothing is saved by the game.
- **Co-play.** A grown-up traces the path with a finger from the companion to the next place while she listens, then she taps.

## Build slice and check tier

One slice, **AW6**, the new-interaction tier (ways are tapped on map tiles, and a second call arrives mid-walk): typecheck and unit tests; the existing `adventurewalk` browser case extended with one level-6 play (a tile tapped out of order, a wrong way, a requested hint, the second call, the picnic); one upright phone screenshot of the level-6 map; `fingerdemo` at level 6; `npm run build` only if a shared file changes.

Questions a phone playtest can answer once it is built, which no automated check does: whether the next place is found on a five-place map without the shimmer, and whether a 130-wide half tile is easy to hit on a phone held upright.

## Open decisions

Each has a default the build uses; none blocks it.

1. **Shape of the rung.** Default: the friend's calls on a longer map, ways tapped on tiles, at most three ways per call. Alternative: level 5's trails with five stops; rejected because the call would name five ways at once.
2. **Five places or four.** Default: five, the longest map the phone layout holds, with every path word at least once in most rounds; rounds differ in the order of the landmarks, the ways asked and their sides. Alternative: four of the five, which varies which landmark is left out and splits the call two and two.
3. **The split.** Default: three ways, then two. Alternative: two, then three, which makes the harder part come last.
4. **Out-of-order taps.** Default: free, with a shimmer along the path and `walk.follow`. Alternative: counted as a miss, as level 4 counts a tile that is not next; rejected here because level 6's decision is the way, and the call already names the place.
5. **The way home.** Default: none; the round ends at the picnic. Alternative: a level-4 walk home on the five-place map, which would be a separate rung.
