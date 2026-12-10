# Adventure Walk, level 8: The friend's wish (definition)

**Built:** 2026-12-10 (PR [#3138](https://github.com/rjdunlap/neo/pull/3138)); as built, a ruled-out way plays the gentle boing rather than a muffled copy of its own sound, and the six lines use their own `walkwish` prefix (`walkwish.dry`, `walkwish.no-dry`, `walkwish.thanks-dry` and the kite three) until a voice pass renders them.

**Defined 2026-12-10.** School level 8, *The friend's wish*, from [level 7's open decision 2](adventure-walk-7.md#open-decisions) ("the friend's wish … where several trails are right and she draws one", named there as a later checked rung). Level 8 is the next free level ID, so no saved level or pin moves. The [game page](../games/adventure-walk.md) records what levels 1–7 ship; [level 6's definition](adventure-walk-6.md) owns the five-place map and [level 7's](adventure-walk-7.md) owns drawing a trail on it. Neither is repeated here.

## Why this rung

Level 7 lets her draw any trail past the five places: every way is right, nothing is counted. This rung gives the trail **something to aim for**. Before she draws, the friend says a wish ("I want to stay dry!"), and the wish rules out one way at some of the places. She still draws her own trail, and **several trails are right**, but each way she draws has to keep the wish. Then the friend calls her trail back, as at level 7, and thanks her.

The learning is level 1's (the path words *over, under, through, across, around* as ways of moving past a place) plus checking each way against a stated goal, and choosing freely where the goal does not decide. No claim is made about planning or perspective taking beyond what play shows; school placement is a design hypothesis for the phone playtest, like the rest of the ladder.

**A checked choice, not a called route.** Unlike levels 2–6, nobody names the way to take. Unlike level 7, a way can be wrong. The wish is one short sentence, said again on the friend's badge, and shown as a picture the friend holds the whole round, so nothing has to be held in mind.

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 8 | **The friend's wish** | school | A way past each of five places in path order that keeps the friend's wish; at two places one way breaks it, at the other three both ways are right | The friend calls her trail back and thanks her, the pet walks it to the picnic |

Bands become school 3–8 with `order: [3, 4, 5, 7, 6, 8]` (`LEVELS.school = { min: 3, max: 8, order: [3, 4, 5, 7, 6, 8] }`); toddler, preschool and pre-K are unchanged. Level 8 counts misses, so it can sit at the top of the order without holding her there ([open decision 3](#open-decisions)). The game page's `registry.test.ts` upright list already has `adventure-walk`; check `registry.test.ts` for any pinned band range before changing `LEVELS`.

## The wishes

Two wishes, one per round, chosen by seed. Each rules out **one way at each of two places** and leaves both ways at the other three, so every round has 2 × 2 × 2 = **8 right trails of 32**, and at every place at least one way is right. All five landmarks are on the map every round (level 6's route draws all five), so both ruled-out places are always on it.

| Wish | Said before drawing (new line) | Rules out | What the friend holds |
| --- | --- | --- | --- |
| `dry` | `walk.wish.dry`: "I want to stay dry! No splashing, please." | `brook.across` (across the stones) and `puddle.across` (across the puddle): the two ways whose step sound is `splash` | A little paper umbrella |
| `kite` | `walk.wish.kite`: "I've got my big kite! Let's not get it stuck." | `log.under` (under the log) and `reeds.through` (through the reeds): the two ways where a tall kite would catch | A tall paper kite on a short string |

**Departure from the READY line.** The line suggested *stay dry* rules out *through the reeds* and *across the puddle*. The built reeds art is dry (green stalks, no water) and its step sound is `brush`, so a child has no way to see that the reeds are wet; *across the stones* is drawn over the brook and plays `splash`. So *stay dry* rules out the two `splash` ways, and the reeds belong to the kite wish, where the stalks visibly close in. Each ruled-out way is something the tile already shows.

## What she does

The round is level 7's on level 6's map, with the wish added before the first tile and the check on every drawn way.

1. **The wish.** The friend at the blanket holds the wish's picture; the friend's badge (top right) shows the same picture. The companion says the built `walk.instruct-pick`, then the friend says the wish line. The first tile is live.
2. **Drawing.** As level 7: she taps a way on the next tile along the path. A way that **keeps the wish** lights, her ribbon runs through it, its sound plays and the companion says the built `walk.went`. The next tile is live.
3. **A way that breaks the wish (a miss).** The half wiggles and does not light, the ribbon does not move, the way's own sound plays muffled, and the friend says that wish's no-line (new): `walk.wish-no.dry` "Splash! I'd get wet. Another way?" or `walk.wish-no.kite` "Oh no, my kite would get stuck! Another way?". The same tile stays live. Two misses at one tile light the other half (level 2's two-miss glow, counted as a hint, once per tile).
4. **Changing her mind.** As level 7, until the fifth way is drawn she may tap the other half of a tile already drawn. If that half keeps the wish it moves there; if it breaks it, it is the miss in step 3 and the drawn way stays.
5. **The call and the walk.** As level 7: the friend calls her trail back in two parts (`walk.call.three`, `walk.call.two`), the tiles pulsing, then the companion walks it to the blanket. The friend says that wish's thanks line (new): `walk.wish-thanks.dry` "I stayed dry. Thank you!" or `walk.wish-thanks.kite` "My kite made it. Thank you!", then the built `walk.arrive`, then `ctx.finish({ misses, hints })`.

## Misses, help and what is free

- **A miss** is a tap on a way that breaks the wish, on the live tile or on a drawn tile's other half. Nothing else is.
- **Free taps** are level 7's (a tile ahead wiggles with `walk.follow`; a drawn half replays its word; taps during the call or walk), plus **the badge**: before the call it repeats the wish line; after it, the call. The friend at the blanket does the same as the badge.
- **Show a hint** (pause sheet): on a live tile that has a ruled-out way, light the way that keeps the wish (counted, once per tile, shared with the two-miss glow); on a tile where both ways keep it, repeat the wish line (free, nothing glows, because either way is right).
- **Start again** clears every drawn way and keeps the route, friend and wish, keeping misses and hints (as levels 4–5).
- **Assisted ending** is not needed: the glow leaves one way to tap at every place.

## The model (`logic.ts`)

Levels 1–7 keep their seeded rounds, layouts and accounting: every change is additive and keyed on the level.

- **The plan:** `{ level: 8, name: "The friend's wish", calls: false, groups: [[0, 1, 2], [3, 4]], stops: 5, long: true, draw: true, wish: true }`. `mapLayout(view, 8)` returns level 6's layout, as level 7's does.
- **The wishes:** `export const WISHES = { dry: ['brook.across', 'puddle.across'], kite: ['log.under', 'reeds.through'] } as const` (way keys). `Route` gains `wish: WishId | null`; `makeRoute(8, rng)` is level 7's route plus a seeded wish, drawn after level 7's draws so levels 1–7's seeded rounds do not change. `keepsWish(route, way)` is the one check.
- **Drawing.** `drawWay` gains one branch before it records a way: when `route.wish` is set and the tapped way breaks it, `s.misses++`, `s.stopMisses++` (per tile; reset when a new tile is drawn), and it returns `{ kind: 'wish', stop, way, glow }`, where `glow` is true on the second miss at that tile while it is unhinted (then `s.hints++`). A redraw that breaks the wish counts at that tile and leaves `drawn[stop]` as it was. At level 7 nothing changes (`route.wish` is null).
- **Hints.** `askHint` at level 8 before the call: `'glow'` (counted) when the live tile has a ruled-out way and is unhinted, `'repeat'` otherwise; after the call, as level 7.
- **`describeWalk`** gains level 8's "Draw a trail past five places that keeps the friend's wish".

## Tests, demo, card, voice and registration

- **Rule tests (`logic.test.ts`).** Over 500 seeds at level 8: five different landmarks and a wish every round; every wish rules out exactly two ways at two different landmarks, never both ways of one landmark; exactly 8 of the 32 trails keep the wish (enumerate them); a ruled-out tap is a miss and does not advance or record; a second miss at one tile glows the other way once and counts one hint; a redraw to a ruled-out way keeps the drawn way and counts a miss; every right trail finishes with 0 misses and 0 hints; `drawnRoute` call parts name her ways; `askHint` glows only on tiles with a ruled-out way. *Unchanged levels:* a pinned seed per level 1–7 gives the same round as before. *Bands:* `rangeFor(LEVELS, 'school')` plays 3, 4, 5, 7, 6, 8. *Map:* add level 8 to `upright.test.ts`'s targets.
- **Ghost finger.** Tap the ruled-out half on the first tile that has one (the wiggle), then the other half, then one way on each remaining tile, keeping the wish.
- **How-to card.** A step `{ from: 8, to: 8 }`: "The friend says a wish first. Draw a trail that keeps it: at some places only one way does." Widen the badge step to `{ from: 5, to: 8 }` and the finish to `{ from: 6, to: 8 }`. Keep the card within `howto.test.ts`'s `MAX_CARD_CHARS` (each `from: 8` step counts), and run `node scripts/content-barrels.mjs` after the card changes.
- **Voice.** Six new lines, none slotted: `walk.wish.dry`, `walk.wish.kite`, `walk.wish-no.dry`, `walk.wish-no.kite`, `walk.wish-thanks.dry`, `walk.wish-thanks.kite`. They play on device speech until rendered; the build adds a voice-clip READY line (needs a Mac). Check `clips.test.mjs` after adding them.
- **Art.** The umbrella and the kite are small code-drawn paper props in `art.ts` (palette swatches, crayon outline per [ART-STYLE](../ART-STYLE.md)), drawn beside the friend and inside the badge. No tile art changes.
- **Registration.** `PLANS` and `LEVELS` as above; land, region, icon, sticker and skills unchanged; nothing is saved.
- **Co-play.** A grown-up asks "would that way get you wet?" at a place before she taps. Off screen: pick a wish ("no stairs", "stay in the shade") and walk a short way round the room that keeps it.

## Build slice and check tier

One slice, **AW8**, the new-levels-on-an-existing-interaction tier (level 7's drawing on level 6's map, plus one check and two props): typecheck and the game's rule, how-to and upright tests; the existing `adventurewalk` browser case extended with one level-8 play (a ruled-out tap, the two-miss glow, a right trail, the call, the thanks) and one upright phone screenshot showing the friend's prop and a drawn trail; `fingerdemo` at level 8; `npm run build` only if a shared file changes.

Questions a phone playtest can answer once built, which no automated check does: whether she connects the umbrella or kite to the ways it rules out before her first miss, whether *across the stones* reads as wet, and whether the thanks line feels like the point of the round.

## Open decisions

Each has a default the build uses; none blocks it.

1. **Which ways *stay dry* rules out.** Default: the two `splash` ways (*across the stones*, *across the puddle*). Alternative: the READY line's *through the reeds* and *across the puddle*, which needs a water strip drawn at the reeds' foot so wet is visible.
2. **How many wishes.** Default: two (dry, kite), one per round, seeded. Later: more wishes on the same check (for example *no climbing*: *over the log*, *over the boulder*), each needing its own picture and three lines, and a test that it leaves at least two right trails.
3. **Where level 8 sits.** Default: top of school, after level 6, since it counts misses. Alternative: between 7 and 6; rejected because level 6's called route is the easier checked task.
4. **Showing which ways are ruled out after a miss.** Default: nothing stays marked; the two-miss glow lights the right way. Alternative: a small wish picture with a cross stays on a half once it was missed; it may help, but it marks the answer for the rest of the round.
