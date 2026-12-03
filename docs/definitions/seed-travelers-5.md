# Seed Travelers level 5: A new way to travel (definition)

**Status: built 2026-12-02 (PR #2649)**; departures are on the game's [page](../games/seed-travelers.md). Rung 6 is defined and built as [*Two patches, several plans*](seed-travelers-6.md) (2026-12-02, PR #2660); rung 7 (an evidence mystery) stays as the study records it.

*Game `seed-travelers` · school · defined 2026-12-02 as rung 5 of slice 6 of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order), from the rung 5 row of its [proposed ladder](../deep-dives/subjects/life-science.md#seed-travelers-first-games-proposed-ladder) ("An authored floating-fruit case joins wind/fur; inspect the structure and carrier, then choose a route. Prediction stays free, all seeds can be recovered. A fruit reaching shore is not shown instantly growing. No arbitrary 'all round seeds float' rule"), under the decisions delegated on 2026-10-23 (the study's [decided paragraph](../deep-dives/subjects/life-science.md#decisions-for-the-developer)). It reuses the seeds, helpers, trips, trial board and accounting of [levels 1–3](seed-travelers.md); [level 4](seed-travelers-change-one-thing.md) is unchanged.*

**Fun action and purpose.** A new seed sits on the hill beside the fluffy one and the hooky one: the **corky seed**, round and brown, about the size of the hooky seed. A stream now runs along the front of the scene to a little **island** with its own tray. When she picks the corky seed, a big round close-up pops up above it and shows what is inside its coat: a thick, light, stringy layer full of air pockets under a tough skin. Then she sends seeds across as at level 3, with a third helper, a **water wheel** that sends the stream rippling to the island. In this game the stream carries the corky seed to the island; the wind and the critter leave it on the hill; and the stream leaves the fluffy and hooky seeds at the water's edge. The round asks for two deliveries, pictured on the two trays: the corky seed to the island, and one of the other two seeds to the meadow tray. Learning goal: **some seeds and fruits travel by water, because of a light, air-filled coat** (the study's [anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits): NGSS 2-LS2-2's models of seed movement, Kew's contrasting structures). The hooky seed is round too and does not float in this game, so roundness never decides; the close-up shows the airy coat, and the stay line names it.

**Source check.** No species is named on screen or in speech, as at levels 1–4 ("the corky seed" is a stylized dispersal unit, like the plume and the burr). Water dispersal by buoyant fruits with air-filled or fibrous coats is standard botany (Britannica's [Dispersal by water](https://www.britannica.com/science/seed-plant-reproductive-part/Dispersal-by-water) section, found by search; the page was not opened in this session). The art borrows the look of a buoyant fibrous fruit without drawing a coconut, so no species claim needs review. If a later level names a real species, that session does the source check the 2026-10-23 decision asks for.

**Overlap checked** against `origin/main` at `69dfc39ec` (GAMES.md and IDEAS.md for float, sink, water and stream; the definitions folder). [Sink or Float](../games/sink-float.md) sorts objects by whether they float, but there floating is the answer, not a way a living thing travels, and no seed appears. [Rain Garden](../games/rain-garden.md) owns runoff and storage; this stream is a carrier with one authored trip, never a water puzzle (the study's "must not become a second watershed puzzle"). Seed Travelers level 3 already pairs seeds and helpers, but with two of each, one tray and no inspection. **Identity: a new level of this game**, because the action (pick a seed and a helper, watch the trip) is the same and the new things are a seed, a helper, a second destination and the close-up.

## The model (`logic.ts`)

Additions only; levels 1–4 and their tests are unchanged.

- **A third unit, `corky`,** and **a third carrier, `stream`.** `UNITS` and `CARRIERS` keep their two entries (level 4's `roundFor` picks its question from `CARRIERS`, and its cards come from `otherUnit`), and new constants `ALL_UNITS = ['plume', 'burr', 'corky']` and `ALL_CARRIERS = ['breeze', 'fur', 'stream']` serve level 5. `Unit` and `Carrier` widen; `otherUnit`, `knownTrip` and level 4's code keep their two-value inputs (a type guard, not a behaviour change).
- **The table, in this game:** `travels(unit, carrier)` is true for `plume`+`breeze`, `burr`+`fur` and `corky`+`stream`, false for the other six. That is still the whole model: no weight, current strength, distance or chance.
- **Destinations:** `destination(carrier)` is `'meadow'` for `breeze` and `fur` and `'island'` for `stream`. `Place` gains `'island'`; the existing `'tray'` is the meadow tray. A trip that travels ends at its carrier's destination; one that does not ends on the patch.
- **The request:** a round asks for `corky` at the island and one seeded **meadow seed** (`plume` or `burr`) at the meadow tray. The round is done when both requested seeds are in their asked-for places. The third seed is a free contrast: if she sends it to the meadow it arrives and rests in the meadow tray beside the request, counts nothing, and the round still needs the asked-for seed (the tray's picture keeps showing which seed it asked for).
- **No wrong destination is possible:** the only way to the island is the stream, and the only seed the stream carries is the corky seed, so every arrival is at a tray that can take it. Every seed is always on the patch or in a tray, never lost or duplicated.
- **A level plan** gains `level: 5`, `name: 'A new way to travel'`, `finish: 'all'`, `units: ALL_UNITS`, `carriers: ALL_CARRIERS`; the `level` type widens to `1 | 2 | 3 | 4 | 5`. `done` at level 5 checks the two requests, not "every unit in the tray".
- **A round** (`roundFor` at level 5): the seeded meadow seed, a seeded left-to-right order of the three seeds on the hill (seeds 0–199 must reach every order and both meadow seeds), and a furry critter as now.
- **State:** levels 1–3's `SeedState` with the three units, the trial record (now up to nine pairings), the request, and `inspected`, the set of units whose close-up has been shown (for the ghost finger and the first-pick intro only; it gates nothing).
- **Actions:** level 3's `choose(unit | carrier)` in either order and `trial`, with the destination rule above. A seed already in its asked-for place cannot be chosen again ("It's there already." is not needed: it simply does not lift). The contrast seed resting in the meadow tray can still be chosen; choosing it sends it back to the patch first, as level 1's Replay does, so nothing gets stuck.
- **Hint target:** `hintAction()` is the corky seed until it is on the island, then the stream; then the meadow seed, then its carrier. A chosen unit or carrier that does not help is unchosen by tapping it, as now; the hint target ignores the current choice except to skip a step already chosen correctly.

### Rule tests

1. `travels` holds for exactly the three pairings above at level 5, and levels 1–4's tests still pass unchanged (`travels` over the original two units and carriers gives the same four answers).
2. Every one of the nine pairings from every reachable state terminates with the unit on the patch, the meadow tray or the island; the island only ever holds the corky seed; no unit is duplicated or lost.
3. Both requests are reachable in either order; the round finishes exactly when the corky seed is on the island and the meadow seed is in the meadow tray, whatever the contrast seed is doing.
4. Following `hintAction` from any reachable state finishes in at most four choices (two trips) and never runs a pairing that stays.
5. Accounting is levels 1–3's: no action adds a miss; the free glow after two stays in a row counts nothing; a requested hint counts one hint at most once per delivery (the corky seed's, the meadow seed's) and nothing while a glow is up; hints survive Restart, which puts all three seeds back on the patch and clears the trial board.
6. Seeds 0–199 give a permutation of the three units, a meadow seed of `plume` or `burr` (both occur), and a furry critter; the same seed gives the same round.
7. `planFor(5)` does not alter `planFor(1..4)`; level 4's round still picks only `breeze` or `fur`.
8. Every spoken line the level uses exists in `voice.ts`.

## Level ID and play order

Appended to `PLANS` as **level 5**, *A new way to travel*. If another change takes 5 first, this takes the next free ID and this page's number is read as a name.

| Band | Window | Change |
| --- | --- | --- |
| toddler | 1–2 | none |
| preschool | 1–3 | none |
| prek | 2–4 | none |
| school | **3–5** | max 4 → 5 |

The study marks rung 5 as S. Pre-K stays at 2–4: three seeds, three helpers and two trays is more than a pre-K round should hold. No `grownup` window (the study approves none). No saved level or pin is renumbered.

`describeLevel(5)` (the plan's `name`): "A new way to travel".

## A round, step by step

1. The hill holds three seeds in the seeded order. The bellows, the waiting critter and, new, the water wheel at the head of the stream are ready. Each tray shows a faint picture of the seed it asks for (the island tray always the corky seed; the meadow tray the seeded one). The pet asks (`ctx.instruct`): "A new seed! Can you get the corky seed to the island, and the fluffy seed to the meadow tray?" (or "…the hooky seed…").
2. **The close-up:** the first time in a round that she chooses the corky seed, a round close-up (about 220 across) grows above it for about two and a half seconds and shrinks back: a cut-away of the coat with big air pockets in a light, stringy layer under a tough skin, and the seed in the middle. The pet says "The corky seed. It has a thick, airy coat." Choosing the fluffy or hooky seed the first time shows their close-ups too (plume threads; hooks), with their existing name lines. The close-up is not touchable (`eventMode: 'none'`) and never covers a control's hit area for more than its short show; a choice during it is accepted.
3. Choose a seed and a helper in either order, as at level 3. The trip runs:
   - **corky + stream:** the water wheel turns, a ripple runs down the stream, the corky seed rolls into the water, bobs along the stream on the ripple and is lifted gently onto the island's tray. "The corky seed floated across to the island!" It rests in the tray; it does not sprout or change.
   - **corky + bellows:** the puff rocks it on the hill, as the burr rocks. "It stayed. It's too heavy for the wind."
   - **corky + critter:** it slides off the critter's back, as the plume does. The existing "It slid off. It has no hooks to hold on."
   - **fluffy or hooky + stream:** it rolls to the water's edge, the ripple nudges it, and it rolls back up onto the hill. "It stayed at the edge. It has no airy coat to float." The same line for both, so the hooky seed (round, like the corky seed) shows that roundness is not the reason.
   - **fluffy + bellows, hooky + critter:** levels 1–3's trips and lines, ending in the meadow tray.
4. Each tried pairing fills its cell on the 3×3 trial board (rows the three seeds, columns the bellows, the critter, the water wheel). A cell shows the meadow tray, the island or the hill, by picture alone.
5. When both requested seeds are in place: the existing pentatonic rise and "Both seeds made it! In this game, the stream carries the corky seed." Then `ctx.finish({ misses: 0, hints })`.

No timer, no score, nothing lost: every seed that does not travel is back on the hill, ready again.

## Misses and hints

Levels 1–3's rules, unchanged: **no misses** (every pairing is an experiment; "prediction stays free"); a **free glow after two stays in a row** on `hintAction`'s target, counting nothing; **Show a hint** glows `hintAction`'s target and says "Try this.", counting one hint at most once per delivery. Adaptation is the shell's rule.

## Screen and controls

Two layouts, both from `view` in `resize()`; the build's layout test checks every number below at 1024×768, 1366×768, a wide phone landscape and the 768×1024 upright phone area (the game is already `upright`).

- **Hill and seeds:** level 3's hillock and 140×140 seed squares, three seeds 150 apart. Landscape at x = 260 (seeds at 110, 260, 410; squares x 40–480, y `ground − 140` to `ground`). Upright (narrow, under 900 wide) the gap is 130 at x = 210 (seeds at 80, 210, 340; squares x 10–410), so the critter still fits between the seeds and the meadow tray.
- **Bellows:** unchanged, (120, `ground − 230`).
- **Critter:** waits on the ground between the right seed's square and the meadow tray: landscape x = 600 (circle 490–710); upright x = `(410 + view.w − 120) / 2`, so at 768 wide x = 529 (circle 419–639), clear of the seeds' squares.
- **Meadow tray:** unchanged, `view.w − 220` (landscape) or `view.w − 128` (upright) on the ground. Not a target.
- **Stream and island (new):** a band of water in front of the ground, from x = 320 to the island, its top edge at `ground + 50` and about 110 deep. The island is a small sandy hump at `(view.w − 170, ground + 150)` landscape, `(view.w − 120, ground + 190)` upright, with its own low tray. Neither is a target; tapping the water or the island does nothing.
- **Water wheel (new carrier control):** 150×150, at the stream's head: landscape centre `(420, ground + 150)` (at 1024×768, ground 522: x 345–495, y 597–747, right of the pet's bottom-left square, which ends at x 220, and below the critter's circle, which ends near `ground + 60`); upright centre `(380, ground + 190)` (x 305–455), above the pet's square. On touch-down it turns a quarter turn.
- **Trial board:** 3×3 cells of 76 with a 60-unit row and column header of small pictures (288 square), top centre at y = max(100, `ground − 500`); landscape its left edge at `view.w / 2 − 20` (x 492–780 at 1024 wide), so its bottom (388) clears the seeds' squares, which end at x 480; upright centred, its bottom above the seeds' squares. Not touchable.
- **Input:** ordinary taps through `onTap`, with touch-down feedback. No drags. Trips are scene-owned tweens recomputed from the current layout each frame (the stream trip's path follows the stream's current geometry), so a resize mid-trip keeps the seed on its path. Glows and the close-up set `eventMode: 'none'`; a quick rebuild guards `node.destroyed` before a spring-back tween.

**Art (paper cut-out, crayon outline, [ART-STYLE](../ART-STYLE.md)):** the corky seed is a round tan-brown paper disc with a slightly rougher darker-brown outline and two short stringy fibre marks; its close-up is a half-cut disc showing a cream stringy layer with large rounded air pockets inside a darker skin, the seed a small dark oval at the centre. The stream is a pale blue paper strip with white ripple marks, outlined in a deeper blue; the island a sandy hump with one tuft of grass; the water wheel a wooden paper wheel with four paddles. Nothing relies on colour alone: the corky seed differs from the hooky seed by its smooth outline and fibre marks versus hooks.

## Ghost finger, how-to card and voice

- **Ghost finger (`autotouch`):** chooses the corky seed (the close-up shows) and the bellows (it stays), then follows `hintAction`: the corky seed and the water wheel, then the meadow seed and its helper.
- **How-to card:** one level-scoped block, `from: 5, to: 5`: "Tap a seed to look inside its coat." and "Send the corky seed to the island, and the asked-for seed to the meadow tray." The note gains nothing new (it already says real seeds travel in many ways).
- **Co-play:** one person picks the seed and says how they think it travels; the other picks the helper and runs it; then swap.

### Voice

New lines in `src/games/seed-travelers/voice.ts` under `seedfloat.*` (cloud sessions cannot render Kokoro clips, and `seeds` is a rendered prefix, so these stay on device speech, as `seedtest.*` did; slot each line if the clips test asks), then `node scripts/content-barrels.mjs`:

| ID | Line |
| --- | --- |
| `seedfloat.ask.plume` | A new seed! Can you get the corky seed to the island, and the fluffy seed to the meadow tray? |
| `seedfloat.ask.burr` | A new seed! Can you get the corky seed to the island, and the hooky seed to the meadow tray? |
| `seedfloat.name.corky` | The corky seed. It has a thick, airy coat. |
| `seedfloat.arrived` | The corky seed floated across to the island! |
| `seedfloat.stayed.heavy` | It stayed. It's too heavy for the wind. |
| `seedfloat.stayed.water` | It stayed at the edge. It has no airy coat to float. |
| `seedfloat.done` | Both seeds made it! In this game, the stream carries the corky seed. |

Reused: `seeds.name.plume`, `seeds.name.burr`, `seeds.which.seed`, `seeds.which.helper`, `seeds.arrived.breeze`, `seeds.arrived.fur`, `seeds.stayed.fur`, `seeds.hint`. "Helper", "island" and "meadow tray" are spoken only; the trays' pictures carry the request.

## Build checks

**Tier: new content on an existing interaction** (level 3's choose-and-run with a third seed, helper and destination, plus a non-interactive close-up): `npm run typecheck`; this game's rule tests plus the registry, lands, how-to, barrels and game-docs tests (append the level to any hand-kept order asserts); one filtered scripted play (`BROWSER_SUITE=seeds`, extended: level 5 with corky + bellows staying, the hooky seed + stream staying, one requested hint, then both deliveries; level 3 regression unchanged) and one upright 390×844 screenshot of level 5 with the island delivery and a filled trial board; `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers FINGER_LEVELS=5`. `npm run build` because the voice barrel is shared.

**Expected files:** `src/games/seed-travelers/{logic.ts, logic.test.ts, upright.test.ts, game.ts, art.ts, voice.ts, howto.ts}`, the regenerated content barrels, `scripts/browser-check.mjs` (the `seeds` case); at closeout `docs/games/seed-travelers.md` (`npm run game-docs`), this page's status line, the [levels 1–3](seed-travelers.md) and [level 4](seed-travelers-change-one-thing.md) definitions' status lines, the study's slice 6 row, and a verification entry.
