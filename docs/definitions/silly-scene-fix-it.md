# Silly Scene level 4: Fix it (definition)

**Built:** level 4 (built 2026-12-08, PR #3009); its twenty `sillyfix.*` lines got Kokoro clips 2026-12-08 ([PR #3019](https://github.com/rjdunlap/neo/pull/3019)).

Level 4 follow-up to [Silly Scene levels 1–3](silly-scene.md) (PP7 of the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md#build-slices-in-order)), defined 2026-12-08 from `origin/main` (`50ce38c0f`). **Docs only:** no code, art or device evidence. One build slice.

In levels 1–3, she taps what could not happen and the picture fixes itself. In level 4 (**Fix it**, school top), she spots the **two** things in the wrong place, grabs each one and **drags it (or taps it, then taps) to where it actually belongs** among **three visible home zones** on the backdrop. She has to decide both *which* things are out of place (even beside a *silly but possible* decoy, as at level 3) and *where* each one belongs. It makes no claim about school, reasoning or everyday-knowledge outcomes beyond checking these pictured scenes; [device and child checks](../DEVICE-CHECKS.md) remain parked.

## Ladder and bands

| Level | Name | Bands | Scene | What she decides |
| --- | --- | --- | --- | --- |
| 4 | *Fix it* | school 4 | 5 `fine` things, **2** `place`-impossible things, and **1** `possible` decoy across 8 slots, plus **3** named home zones | Which two things are in the wrong place, and which zone each belongs in |

- `LEVELS.school` widens from `{ min: 2, max: 3 }` to `{ min: 2, max: 4 }`; `preschool` (`1`) and `prek` (`1–2`) are unchanged; no `order` needed (`2..4` is ascending).
- `describeLevel(4)`: `'Fix it: drag each silly thing to where it belongs'`.
- `BANDS`, registration, home land (**Puzzle Peaks**), `upright: true`, `music: STYLES.quiet`, and levels 1–3's authored scenes, pools and tests are unchanged.

## Backdrops, zones and pools (`logic.ts`)

Level 4 draws from **four** backdrops: **`kitchen`** (new, level 4's authored opening round) plus **`pond`**, **`beach`** and **`farm`**. Levels 1–3 continue to draw from `['pond', 'beach', 'farm']` only so levels 1–3's seed distributions and existing tests stay untouched.

Every level-4 impossible item has `wrong: 'place'` and a non-optional `fix.to: PlaceZone`. Each backdrop defines **three distinct home zones** (`zonesFor(backdrop)`), each a large pictured landing area (`ZONE_TARGET = 130` ≥ 120 logical units), and three `place`-impossible items on distinct slots and distinct home zones:

| Backdrop | Three home zones | Three `place`-impossible items (slot → `fix.to`, spoken reason) | `possible` decoy |
| --- | --- | --- | --- |
| `kitchen` | `table` (plate on table), `sink` (basin with tap), `fridge` (cold fridge) | `loafInSink` (`middleGround` → `table`: *"Bread gets soggy in the sink! Put the loaf on the table."*), `milkOnStove` (`bank` → `fridge`: *"Milk goes bad on a warm stove. Keep it cold in the fridge!"*), `spongeOnTable` (`leftGround` → `sink`: *"A soapy sponge belongs by the sink, not on your dinner plate!"*) | `kitchenCat` (`rightGround`: *"That's silly, but it could happen! A cat can nap on a kitchen mat."*) |
| `pond` | `water` (pond), `tree` (tree branch), `rock` (pondside rock) | `fishTree` (`canopy` → `water`, existing), `owlInPond` (`middleGround` → `tree`: *"An owl perches in a tree, not floating in the pond!"*), `turtleOnCloud` (`high` → `rock`: *"Turtles rest on rocks by the pond, not up on a cloud!"*) | `bunnyPail` (existing) |
| `beach` | `water` (sea), `sand` (sandy shore), `sky` (open breeze) | `cloudCrab` (`high` → `sand`, existing), `fishOnSand` (`leftGround` → `water`: *"This fish needs water to swim, not dry sand!"*), `kiteInSea` (`bank` → `sky`: *"A kite flies up in the sky, not down in the waves!"*) | `dogHat` (existing) |
| `farm` | `mud` (mud puddle), `coop` (barn/coop door), `meadow` (grass pasture) | `pigInTree` (`canopy` → `mud`: *"Pigs stay down in the farmyard mud, not up in a tree!"*), `henOnCloud` (`high` → `coop`: *"Hens stay by the barn and coop, not up on a cloud!"*), `sheepOnCloud` (`leftSky` → `meadow`: *"Sheep walk on the meadow grass, not up on a cloud!"*) | `roofCat` (existing) |

- **New `kitchen` `fine` pool** (drawn into remaining slots, reusing existing `src/art/props.ts` and simple `Graphics`): `sun` outside the window (`leftSky`), `clock` on the wall (`high`), `cupcake` on the shelf (`canopy`), `cookie` (`bank`), `bun` (`middleGround`), `apple` (`rightGround`), `pear` (`rightSky`), with each item's plain `why` line.
- **Authored opening round (`FIRST[3]`):** `kitchen` with `[loafInSink, milkOnStove]` and `kitchenCat` (`possible`), plus five `fine` kitchen items. Seeded rounds pick one of the four backdrops, two of its three `place`-impossible items (distinct slots and distinct zones, giving `C(3,2) = 3` pairs per backdrop, 12 scenes across 4 backdrops), its `possible` decoy, and five non-colliding `fine` items (8 total).
- **Art:** `kitchen` backdrop draws a warm indoor wall, window frame at `leftSky`, table at `table`, sink basin/tap at `sink`, and fridge at `fridge` using `src/art/palette.ts`. New item drawings (`loafInSink`, `milkOnStove`, `spongeOnTable`, `kitchenCat`, `owlInPond`, `turtleOnCloud`, `fishOnSand`, `kiteInSea`, `pigInTree`, `henOnCloud`, `sheepOnCloud`, `clock`, `cupcake`, `cookie`, `bun`, `pear`) compose existing helpers (`src/art/props.ts`, `src/art/animals.ts`, `src/art/critter.ts`, `src/art/scenery.ts`) with minimal new `Graphics` shapes (milk carton, sponge, kite, clock).

## Drag, tap-to-place, accounting and help

Every unfound prop at level 4 uses `draggable` (`src/engine/drag.ts`, `{ lift: 40, tapToPlace: true }`) instead of `onTap`. Levels 1–3 keep `onTap`. All props lift identically so nothing leaks which two props are impossible before a judgment.

1. **While a prop is held or dragged:** all three home zones for the backdrop light with soft dashed target rings (`130 × 130`, shape + dashed border, never colour alone).
2. **Release outside any home zone** (or tapping empty background while held, or switching to another prop): the prop glides back to its slot **free (0 misses)**.
3. **Drop on a home zone** (either by drag-release over a zone's hit box or by a `tapToPlace` tap on a zone while held): judged by pure `dropResult(thing, zone, tried, triedMoves)` in `logic.ts`:
   - **`thing.kind !== 'impossible'` (`fine` or `possible`):** gentle bounce back to its slot, `sfx.boing()`, speak `thing.why`, count **1 miss** via `missOnRequest(this.score)` once per distinct prop before the next fix (`tried`). Repeating the same prop before a fix is free.
   - **`thing.kind === 'impossible'` and `thing.fix.to !== zone` (wrong zone):** gentle bounce back to its slot, `sfx.boing()`, speak `sillyfix.wrongZone` (*"Not there! Try another spot where it belongs."*), count **1 miss** via `missOnRequest(this.score)` once per `(thing, zone)` pair (`triedMoves`) before the next fix.
   - **`thing.kind === 'impossible'` and `thing.fix.to === zone` (right zone):** clear `tried` and `triedMoves`, snap `fix.art` into the zone, place the star/ring on its slot as levels 1–3 do, call `nextRequest(this.score)`, play `sfx.marimba(6 + found.size)`, poke the pet, update the top-right progress circles, and speak `thing.why`.
4. **Hints:** after **two counted misses** before a fix, or on pause-sheet **Show me** (`askForHint`), glow **both** `glowFor(scene, found, xFor)` **and** its target `fix.to` home zone (`hints++` once per unfound item), and speak `sillyfix.hint` (*"Look at the glowing thing, then drag it to the glowing spot!"*).
5. **Finishing:** once both impossible things are fixed in their home zones and speech/animation settle, call `ctx.finish(tally(this.score))` once for one ordinary sticker. Release all `DragHandle`s in `destroy()`.

## Layout, speech, how-to and ghost finger

- **`layout.ts`:** adds `zonesFor(backdrop)` and `zones: Record<PlaceZone, { x: number; y: number }>` (`ZONE_TARGET = 130`). Candidate placement in upright (`768` wide) and landscape (`1024 × 768`) keeps every active zone inside `game.w × game.h`, clear of all 8 `slots` (`120 × 120`), Home/Help (`0..120, 0..234`), Pet (`0..148, h-182..h`), `caption.band`, and the other two active zones (for example, placing `pond`/`beach`/`kitchen` zones in the open bands `(186, 360)`, `(594, 360)` and `(594, low - 154)` or below `caption.band` upright and in the right/bottom open margins sideways). The layout test in `logic.test.ts` checks level 4 across all 7 views and `captionPlace` modes over 100 seeds.
- **Voice lines (`voice.ts`):** `sillyscene` is a rendered-clip prefix in `scripts/voice-clips/clips.mjs` (`clips.test.mjs` requires every `sillyscene.*` text to have a rendered `.m4a` clip). Therefore either render new clips with `scripts/voice-clips/render.mjs` in the build, or place new level-4 lines (`sillyfix.instruct.4`, `sillyfix.hint`, `sillyfix.wrongZone`, and new `sillyfix.why.*` lines; `fishTree`, `cloudCrab`, `bunnyPail`, `dogHat`, `roofCat`, and shared `fine` lines reuse existing `sillyscene.why.*` clips) under `sillyfix.*` on device speech and queue a Better-voice clip pass.
- **How-to card (`howto.ts`):** scope level 1–3 steps (`{ from: 1, to: 1 }`, `{ from: 2, to: 3 }`, `{ from: 3, to: 3 }`, `{ to: 3, text: 'The pet says why each find cannot happen and the picture puts itself right.' }`) and add `{ from: 4, text: 'Drag each silly thing to the spot where it belongs. Some unusual things could really happen.' }`, keeping the total card under 840 characters. Run `node scripts/content-barrels.mjs`.
- **Ghost finger (`autotouch()`):** at level 4, returns `{ drag: { from: prop.node, to: zoneNode } }` (using the next unfound `impossible` prop and its target home-zone container).

## Source check (S1)

Existing `pond`, `beach` and `farm` sources already recorded in [Silly Scene](../../docs/games/silly-scene.md#sources-for-spoken-reasons) support fish swimming/fins, owls perching in trees, turtles resting on land/rocks, crabs walking on shores, chickens on two legs, and farm hogs. Before merging the build, the building session opens and records plain reputable links in `docs/games/silly-scene.md` and its verification entry for:

1. **Milk refrigeration (`milkOnStove`):** USDA FSIS food-storage guidance (keeping perishable milk refrigerated, not warm on a stove).
2. **Bread & dish sponge (`loafInSink`, `spongeOnTable`):** everyday kitchen placement (keeping bread dry on a table and dish sponges at the sink; no health/safety advice claim).
3. **Sheep (`sheepOnCloud`):** an extension or zoo/encyclopedia anchor confirming sheep walk on pasture rather than flying.
4. **Kites (`kiteInSea`):** NASA aerodynamics / kite explanation confirming kites fly in air/wind.

Any line the check cannot support is adjusted or swapped from the backdrop pool.

## Build checks (new-interaction tier)

- `npm run typecheck` and unit tests (`logic.test.ts`: authored level 4 round, 100-seed sweep over all 4 backdrops with 2 `place` items on distinct slots/zones + 1 `possible` + 5 `fine`, `dropResult` outcomes for cancel/fine/possible/wrong-zone/right-zone and miss deduplication, hint targeting `glowFor` + right zone, 7-view `captionPlace` non-overlap for both `slots` and `zones`, plus `barrels.test.ts`, `howto.test.ts`, `registry.test.ts`, `lands.test.ts`, `game-docs.test.ts`).
- `node scripts/content-barrels.mjs` and `npm run game-docs`.
- **One** filtered scripted play (`BROWSER_SUITE=sillyscene`, extended for level 4 at `390 × 844` upright phone): one free cancel drop outside zones, one miss on a `fine` prop, one miss on the `possible` decoy, one wrong-zone drop of an impossible prop (asserting 2-miss glow on both prop and target zone, `hints: 1`), both fixes dragged to their home zones, and finish with 1 sticker.
- One upright portrait screenshot of level 4 mid-round with the three zones visible; `fingerdemo` (`FINGER_ONLY=silly-scene FINGER_LEVELS=4`).
- `npm run build` only if shared files or voice assets change. Expected files: `src/games/silly-scene/{logic.ts,layout.ts,game.ts,art.ts,voice.ts,howto.ts,logic.test.ts}`, browser test extension, `src/content/{howto.ts,voice-script.ts}`, `docs/games/silly-scene.md`, and a verification entry.

## Open decisions

None wait on the developer. Defaults settled here:

1. **`kitchen` at level 4 only:** keeps levels 1–3's authored openings and 3-backdrop seed distributions intact.
2. **All props draggable identically at level 4:** avoids leaking the two impossible items on first touch; empty-space drops remain free (`0` misses).
3. **Temporary `sillyfix.*` prefix if Kokoro isn't run in the build:** matches `rainmyst.*` (`rain-garden` 8) and `tideweek.*` (`tide-tables` 5) so `clips.test.mjs` stays green without blocking the feature slice.
