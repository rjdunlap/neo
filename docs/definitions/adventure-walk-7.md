# Adventure Walk, level 7: My trail (definition)

**Defined 2026-12-04, claimed (`agy/adventure-walk-7`, AW7).** School level 7, *My trail*, from the [first definition](adventure-walk.md#what-comes-next)'s *What comes next* ("a fourth trail or a trail she draws herself for the friend to follow would each need their own definition"). This definition picks the drawn trail; the fourth trail is [open decision 1](#open-decisions). Level 7 is the next free level ID, so no saved level or pin moves. The [game page](../games/adventure-walk.md) records what levels 1–6 ship, and [level 6's definition](adventure-walk-6.md) owns the five-place map this level reuses; neither is repeated here.

## Why this rung

Levels 2–6 ask her to follow a route someone else says. This rung turns that around: on level 6's five-place map she **draws the route herself**, choosing one way past each place in path order, and then **hears it as directions**. The friend calls her trail back with the same lines that called routes to her ("Come over the bridge, around the boulder, then through the reeds!"), the tiles pulsing as each way is named, and the pet walks it to the picnic.

The learning is level 1's (the path words *over, under, through, across, around* as ways of moving past a place) plus composing a route as an ordered sequence and hearing that sequence named in path words: the route is hers, the words are the friend's. No claim is made about route planning or direction-giving beyond what play shows; school placement is a design hypothesis for the phone playtest, like the rest of the ladder.

**A new decision, not more to remember.** Nothing has to be held in mind: she draws one way at a time and sees her whole trail on the map while the friend reads it back. This is the depth-before-pressure answer to the rejected five-way call ([open decision 1](#open-decisions)).

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 7 | **My trail** | school | A way past each of five places along the map, in path order (every way is right); she may change a drawn way until the last one is drawn | The friend calls her trail back, the pet walks it to the picnic |

Bands become school 3–7 with `order: [3, 4, 5, 7, 6]` (`LEVELS.school = { min: 3, max: 7, order: [3, 4, 5, 7, 6] }`); toddler, preschool and pre-K are unchanged. Every round of level 7 counts 0 misses and 0 hints, so it is always smooth: placed before level 6, two rounds of drawing on the five-place map step up to level 6, which then asks her to follow calls on the same map. At the top of the order a free level would hold her there for good ([open decision 3](#open-decisions)).

## What she does

The whole round is on level 6's map: the door, five landmark tiles in route order along one dotted path, the picnic blanket with the friend, and the friend's badge top right. Every tile shows both of its ways side by side, each half a tap target.

1. **The instruction.** The companion says the built `walk.instruct-pick` ("Let's walk to {friend}'s picnic! Which way shall we go?"). The first tile is live; the companion stays at the door.
2. **Drawing.** She taps a way on the **next tile along the path**. That half lights, her trail's ribbon (one of level 5's trail styles) runs from the door or the last drawn tile through it, the way's own sound plays and the companion says the built `walk.went` ("Over the bridge!"). The next tile is live.
3. **Changing her mind.** Until the fifth way is drawn, a tap on the **other half of a tile already drawn** moves that tile's way there (light, ribbon, sound and `walk.went` as above); the tiles after it keep their ways. A tap on the drawn half again only replays its sound and word.
4. **The call.** When the fifth way is drawn, the trail is fixed. The friend calls it back in level 6's two parts with the built slotted lines: `walk.call.three` for the first three ways, then `walk.call.two` for the last two, each tile pulsing as its way is named (level 6's call animation). The badge then replays both parts.
5. **The walk.** The companion walks her trail from the door, through each drawn way (level 4's map walk, about 1.2 s a tile, the way's sound, footprints on the ribbon, no words), on to the blanket, and sits beside the friend. `walk.arrive` plays, then `ctx.finish({ misses: 0, hints: 0 })`.

## Misses, help and what is free

- **Nothing is a miss.** Every way at every place is right, as at level 1; a round always finishes with 0 misses and 0 hints.
- **Free taps:** a tile that is neither next nor already drawn (it wiggles, the dotted path to the next tile shimmers once, and the companion says level 6's built, slotted `walk.follow`, "Follow the path to {place}."); the badge (before the call it does nothing but bounce; after it, replays both parts); the companion (bounces and repeats the instruction); the door, the blanket or the background; any tap during the call or the walk.
- **Show a hint** (pause sheet) does level 6's free part only: the shimmer and `walk.follow` to the next tile while drawing, the call again after it. It never glows a way, because no way is the asked one, and it is not counted.
- **Start again** returns to step 1 with every drawn way cleared and the same five landmarks and friend.
- **Assisted ending:** none is needed; any trail finishes.

## The model (`logic.ts`)

Levels 1–6 keep their seeded rounds, layouts and accounting: every change is additive and keyed on the level, and the existing tests stay as they are.

- **The plan:** `{ level: 7, name: 'My trail', calls: false, groups: [[0, 1, 2], [3, 4]], stops: 5, long: true, draw: true }`. `long` keeps level 6's map (`mapLayout(view, 7)` returns level 6's layout); `groups` is the split of the call back; `draw` says she draws the ways and nothing is asked.
- **The route.** `makeRoute(7, rng)` draws all five landmarks in a seeded order, a seeded `first` per tile and the friend, with `asked: null` everywhere (level 1's free route on five stops). `longFair` and the fallback are level 6's and are not used.
- **Drawing.** `WalkState` gains `drawn: (0 | 1 | null)[]` (the way index chosen at each stop). A new pure `drawWay(s, stop, slot)` returns `{ kind: 'drew', stop, way }` for the next tile (and advances `s.stop`), `{ kind: 'redrew', stop, way }` for the other half of a tile already drawn while `s.stop < 5`, `{ kind: 'again', stop }` for a drawn tile's own half, `{ kind: 'follow', next }` for a tile ahead, and `{ kind: 'ignored' }` once all five are drawn. It never changes `misses` or `hints`.
- **The call back.** A pure `drawnRoute(s)` returns the route with each stop's `asked` set to `drawn[i]` once all five are drawn, so level 3 and 6's `callAt`/`groupOf` and the call lines name her ways unchanged; `askHint` returns `'none'` at level 7 before the call (no asked way) and the scene replays the call after it.
- **`describeWalk`** gains level 6's explicit branch (today its last branch answers for level 6 and above) and level 7's "Draw a trail past five places; the friend calls it back".

## Tests, demo, card, voice and registration

- **Rule tests (`logic.test.ts`).** Over 500 seeds at level 7: five different landmarks, every `asked` null; `drawWay` on the next tile records the way and advances; on a tile ahead is `follow`; on the other half of a drawn tile before the fifth moves that way and leaves the others; after the fifth every tap is `ignored`; no `drawWay` result changes `misses` or `hints`; all 32 drawn trails give a `drawnRoute` whose two call parts name exactly her ways in order; start again clears `drawn` and keeps the route. *Unchanged levels:* a fixed seed gives the same round at levels 1–6 as before the change (pin one route per level). *Bands:* `rangeFor(LEVELS, 'school')` plays 3, 4, 5, 7, 6. *Map:* `mapLayout(view, 7)` equals `mapLayout(view, 6)` at every tested view, so level 6's layout and `upright.test.ts` checks cover it; add level 7 to `upright.test.ts`'s targets.
- **Ghost finger.** One half on each tile in path order (alternating sides), then a tap on the other half of the second tile before the fifth to show changing a way, then the fifth.
- **How-to card.** A step `{ from: 7, to: 7 }`: "Tap a way past each place along the path to draw a trail; the friend calls it back." The badge step widens to `{ from: 5, to: 7 }`, and the finish `{ from: 6, to: 7 }` ("The pet sits down at the picnic."). Note `{ from: 7, to: 7 }`: "Every way is right, and a drawn way can be changed until the last place. Nothing is counted. Nobody is asked to move: the pet does the walking." Keep each line within the card's length limit, and run `node scripts/content-barrels.mjs` after the card changes.
- **Voice.** No new line: every line it uses already ships and plays as it does at levels 1–6 (`walk.instruct-pick` and `walk.arrive` from level 1, `walk.went`, the call lines and `walk.follow` from level 6), so the build needs no clip render.
- **Registration.** `PLANS` and `LEVELS` as above; land, region, icon, sticker and skills unchanged; nothing is saved (a kept trail is [open decision 4](#open-decisions)).
- **Co-play.** A grown-up asks "which way will you go at the boulder?" before she taps, then listens to the friend's call with her. Off screen: draw a trail past three things in the room and say it back to her, or let her say it.

## Build slice and check tier

One slice, **AW7**, the new-levels-on-an-existing-interaction tier (ways are tapped on level 6's tiles; the call and the walk are level 6's): typecheck and the game's rule and upright tests; the existing `adventurewalk` browser case extended with one level-7 play (an out-of-order tile, a changed way, the call, the picnic) and one upright phone screenshot of a drawn trail; `fingerdemo` at level 7; `npm run build` only if a shared file changes.

Questions a phone playtest can answer once it is built, which no automated check does: whether she notices she can change a drawn way, whether hearing her own trail called back is a payoff or a wait, and whether two rounds of level 7 are a good way into level 6.

## Open decisions

Each has a default the build uses; none blocks it.

1. **Which rung.** Default: the trail she draws, called back by the friend. Alternative: a fourth trail on the five-place map, level 5's pick-the-called-trail among four ribbons past five places. Picking a trail is one choice before the walk, so the friend would have to name all five ways at once, or split the call around a single choice; level 6 rejected the five-way call ([its open decision 1](adventure-walk-6.md#open-decisions)) and a split call before one pick does not fit how a pick works.
2. **Something to aim for.** Default: none; every trail is right. Alternatives, each a later checked rung: the friend's wish ("I want to stay dry", so no *through the reeds* or *across the puddle*), where several trails are right and she draws one; or the friend walks her trail and goes the other way at one place, and she taps where it went off her trail and the friend tries again.
3. **Where level 7 sits.** Default: school `order: [3, 4, 5, 7, 6]`, a free introduction to the five-place map before level 6 asks her to follow calls on it. Alternative: after level 6 at the top; rejected because a round with nothing counted is always smooth, so she would stay on the free level and never return to level 6 unless a grown-up pins it.
4. **Keeping the trail.** Default: nothing saved. Alternative: offer the drawn trail for the treehouse picture board, which is creations-tier work (a bounded, repaired save slot and its own drawing), as Tangram Town's [Build and keep](tangram-town-build-and-keep.md) is.
5. **Words while drawing.** Default: `walk.went` names each way as she draws it, so the call back repeats words she has just heard. Alternative: draw silently and hear the words only in the call, which makes the call the one place the trail becomes words.
