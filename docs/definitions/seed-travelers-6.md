# Seed Travelers level 6: Two patches, several plans (definition)

**Status: built 2026-12-02 (PR #2660); see the [game page](../games/seed-travelers.md).** Rung 7, *What would tell us?*, is [defined](seed-travelers-7.md) (2026-12-06) on three of this map's paths.

*Game `seed-travelers` · school · defined 2026-12-02 as rung 6 of slice 6 of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order), from the rung 6 row of its [proposed ladder](../deep-dives/subjects/life-science.md#seed-travelers-first-games-proposed-ladder) ("Two arrivals request different units; choose compatible carriers and transfer points on a small visible graph. Plan edits, runs and resets are free; any feasible completed plan wins. Help identifies one useful relocation from a real solution, including undo if needed"), under the decisions delegated on 2026-10-23 (the study's [decided paragraph](../deep-dives/subjects/life-science.md#decisions-for-the-developer)). It reuses the three seeds, the three helpers and the seed–helper table of [level 5](seed-travelers-5.md) unchanged; levels [1–3](seed-travelers.md), [4](seed-travelers-change-one-thing.md) and 5 are unchanged.*

**Fun action and purpose.** The hill holds the fluffy, hooky and corky seeds. Below it is a little map: two **stops** (a tree **stump** and a stream **bank**) and two **patches** (a **garden** and the **island**), joined by paths. Each path shows the helpers that work along it, as small pictures: a puff of wind, a pawprint trail, a ripple of water. The garden asks for the fluffy or the hooky seed; the island asks for the corky seed. She plans each asked-for seed's trip by tapping the seed and then the stops it will pass and the patch it ends at; a dotted trail draws as she plans. Then she taps **Go** and watches the seeds travel leg by leg. A seed moves along a path only if one of that path's helpers carries it (level 5's table: the wind carries the fluffy seed, the critter the hooky seed, the stream the corky seed); otherwise it stays where that path starts. Learning goal: **use a known model to plan several steps ahead** (each seed travels only with a helper that suits its shape), and see that **more than one plan can work** (the study's [anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits): NGSS 2-LS2-2's models of seed movement, K-2-ETS1's comparing solutions). The difficulty comes from the map, not from new biology: the short path may have the wrong helper, and a seed sometimes needs a stop in between.

**Source check.** No new species, structure or helper: the table is level 5's, which [its packet](seed-travelers-5.md) checked. The map is a toy planning board; nothing says real seeds pass stumps or banks, and the done line says "in this game".

**Overlap checked** against `origin/main` at `77233d85d` (GAMES.md and IDEAS.md for route, path, plan and map; the definitions folder). [Mail Carrier](../games/mail-carrier.md) reads a map to deliver letters to numbered houses, where the route is a way of getting to a number, not a test of a rule. [Water Road](../games/water-road.md) and [Drop's Journey](../games/drops-journey.md) route water itself. Seed Travelers level 5 already sends seeds with helpers to two trays, but each trip is one step and the helper is chosen directly. **Identity: a new level of this game**, because the meaning (a seed travels only with a helper that suits it) is the same and the new thing is planning several steps over a fixed map before running them.

## The model (`logic.ts`)

Additions only; levels 1–5 and their tests are unchanged. `travels`, `carrierFor`, `ALL_UNITS` and `ALL_CARRIERS` are reused as they are; nothing widens the table.

- **Places:** `Stop = 'stump' | 'bank'`, `Patch = 'garden' | 'island'`, `Node = 'hill' | Stop | Patch`. A seed at level 6 is always at exactly one `Node`.
- **A path** is `{ from: Node; to: Node; helpers: Carrier[] }`, one way only (drawn with a small arrowhead). A seed crosses a path when some helper on it `travels` for that seed.
- **Two frozen boards** (`MAPS`, authored, never generated). Both have the same six paths between the same places; only the helpers differ:

| Path | Board A | Board B |
| --- | --- | --- |
| hill → stump | wind, critter | critter |
| hill → bank | critter, stream | wind, stream |
| stump → bank | wind | critter |
| stump → garden | wind, critter | critter |
| bank → garden | wind, critter | wind, critter |
| bank → island | stream | stream |

- **A plan** is a route per seed: a list of `Node`s after the hill, each joined to the one before by a path. A route is **complete** when it ends at a patch. Routes stay inside the map: a stop or patch can be added only if a path leads to it from the route's last place, so no seed is ever sent outside the state space.
- **The request:** the island always asks for the corky seed (only the stream reaches it); the garden asks for a seeded **garden seed**, `plume` or `burr`. The round is done when the corky seed is on the island and the garden seed is in the garden, after any run, whatever the third seed did. Any route that gets them there wins; nothing compares her plan to a stored answer.
- **Enumerated plans** (checked by a throwaway script for this packet; the build turns it into rule test 2). Each board has five complete routes from the hill. A route works for a seed when every path on it has that seed's helper:

| Board | Fluffy to garden | Hooky to garden | Corky to island | Complete plans for a round |
| --- | --- | --- | --- | --- |
| A | stump → garden; stump → bank → garden | stump → garden; bank → garden | bank → island | 2 with the fluffy seed, 2 with the hooky seed |
| B | bank → garden | stump → garden; stump → bank → garden | bank → island | 1 with the fluffy seed, 2 with the hooky seed |

  No route takes the fluffy or hooky seed to the island, and none takes the corky seed to the garden, so the island only ever holds the corky seed. Every round is solvable; the shortest complete plan is four legs. The traps are real but fair: on board A the hooky seed sent stump → bank stops at the stump (that path has only wind); on board B the fluffy seed cannot leave the hill by the stump path (only the critter walks it), and the hooky seed cannot go by the bank (wind and water only).
- **A round** (`roundFor` at level 6): a seeded board (`'A'` or `'B'`), a seeded garden seed, a seeded left-to-right order of the three seeds on the hill, and a furry critter as now. Seeds 0–199 must reach both boards, both garden seeds and every order.
- **State** (`PlanState`, its own class beside level 4's `TestState`, since the actions differ from `SeedState`'s): the board, the request, `place` per seed, `route` per seed (all three seeds may have one; the third is a free contrast), `selected` (a seed or none), the run in progress, `delivered` (asked-for seeds that reached their patch, which stay there and whose routes lock), and levels 1–3's help fields.
- **Actions:**
  - `tapSeed(u)`: selects that seed for planning (tapping the selected seed again deselects it). A delivered seed does not lift.
  - `tapPlace(n)` for a stop or patch, with a seed selected: if `n` is the last place of the seed's route, remove it (**undo**, one step); else if a path leads from the route's last place (or the hill) to `n`, append it; else nothing changes and the outcome is `not-joined`. A route that already ends at a patch takes no more steps until its patch is removed.
  - `go()`: allowed when some seed with a route is on the hill and not running. Runs each seed with a non-empty route, one after another in hill order. Each leg crosses if the path has a helper for that seed; the first leg that does not ends that seed's run where the leg starts (the hill or a stop). A seed that ends in its asked-for patch is delivered. Every other seed (stopped at a stop, or in the garden when the garden asked for the other seed) goes back to the hill when the run ends, so nothing is stuck; its route stays drawn for editing.
  - `restart()`: every seed back on the hill, every route and delivery cleared; hints already counted stay.
- **Hint target** (`hintAction`): the first asked-for seed not yet delivered whose route is not a working complete route (garden seed first, then the corky seed). If it is not selected, the target is that seed. If its route is the start of some working route (in the table's order), the target is that route's next place. Otherwise the target is the route's last place, to take it off (**undo**). When every undelivered asked-for seed has a working complete route, the target is Go.

### Rule tests

1. `MAPS` holds the table above exactly, and `travels` over the three seeds and helpers gives level 5's nine answers (levels 1–5's tests pass unchanged).
2. Enumeration: for each board, the complete routes and the working routes per seed and patch match the plan table; every request on every board has at least one complete plan; no route takes a non-corky seed to the island.
3. Route edits: from every reachable route, `tapPlace` only appends a place joined by a path, removes only the last place, and never extends a complete route; a `not-joined` tap changes nothing.
4. Runs: for every reachable plan, every seed ends at a `Node`, each seed exactly once; a seed stops exactly at the first path without its helper; asked-for seeds in their patch are delivered and stay; every other seed is back on the hill after the run; the island never holds a seed other than the corky seed.
5. The round is done exactly when both asked-for seeds are delivered, whatever the third seed's route.
6. Following `hintAction` (selecting, adding, undoing, Go) from every reachable plan on both boards finishes the round with at most two seed picks, five place taps per asked-for seed (adds and undos together) and one Go (the packet's script checked every route start on both boards for both requests; five is the worst case).
7. Accounting as below: no action adds a miss; the free glow counts nothing; a requested hint counts one hint at most once per asked-for seed and nothing while a glow is up; hints survive `restart`.
8. Seeds 0–199 reach both boards, both garden seeds and every hill order; the same seed gives the same round. `planFor(6)` and `roundFor` at 6 do not alter levels 1–5's plans or rounds.
9. Every spoken line the level uses exists in `voice.ts`.

## Level ID and play order

Appended to `PLANS` as **level 6**, *Two patches, several plans* (`finish: 'all'`, units and carriers all three); the `level` type widens to include 6. If another change takes 6 first, this takes the next free ID and this page's number is read as a name.

| Band | Window | Change |
| --- | --- | --- |
| toddler | 1–2 | none |
| preschool | 1–3 | none |
| prek | 2–4 | none |
| school | **3–6** | max 5 → 6 |

The study marks rung 6 as school and upper; it approves no middle band and no `grownup` window, so this adds none. No saved level or pin is renumbered. `describeLevel(6)` (the plan's `name`): "Two patches, several plans".

## A round, step by step

1. The hill shows three seeds in the seeded order; the map shows the two stops, the two patches and the six paths with their helper pictures. Each patch shows a faint picture of the seed it asks for. The pet asks (`ctx.instruct`): "Plan the trips! The garden wants the fluffy seed, and the island wants the corky seed." (or "…the hooky seed…").
2. She taps a seed: it lifts and glows, and the first time in a round the pet says "Tap the stops it will pass, then the patch." Each seed's first pick says its name line, as at level 5 (the corky seed's close-up is not repeated here).
3. She taps a stop or patch joined to the trail's end: the trail draws on to it as a dotted line, with a small picture of that seed at each place it passes (so two seeds' trails are told apart by picture, not colour). Tapping the trail's last place takes it back off. Tapping a place not joined to the trail's end wiggles the places that are joined and the pet says "Pick a place joined to the last one." (once per round; after that only the wiggle). She can switch seeds at any time; each keeps its trail.
4. When both asked-for seeds have trails to a patch, the pet says "Tap Go to send them!" (once). **Go** works earlier too: she can test one trail at a time.
5. **The run:** each planned seed goes in hill order, leg by leg, along its trail. Wind: it floats in an arc to the next place. Critter: the round's critter walks the path with the seed on its back. Stream: it bobs along a strip of water. A leg with no suitable helper: the seed wobbles where it is and the pet says "It stayed here. No helper on this path can carry it." On arrival at an asked-for patch: "The fluffy seed got to the garden!" (or hooky), or level 5's "The corky seed floated across to the island!". The third seed, or the other land seed, arriving in the garden: "It got there, but the garden asked for the other seed." After the run, every seed not delivered hops back up the hill; its trail stays for editing.
6. When both asked-for seeds are delivered: the existing pentatonic rise and "Both seeds made it! In this game, each path needs a helper that suits the seed." Then `ctx.finish({ misses: 0, hints })`.

No timer, no score, nothing lost: every run is a test, every seed comes back, and any plan that works wins.

## Misses and hints

- **No misses.** Plan edits, `not-joined` taps, runs that stop, a seed sent to the wrong patch and Restart are all free (the study: "plan edits, runs and resets are free").
- **Free glow:** after two runs in a row that deliver no new asked-for seed, `hintAction`'s target glows on its own; it counts nothing.
- **Show a hint:** glows `hintAction`'s target. When the target is a place to add or a seed to pick: "Try this." (`seeds.hint`). When it is the trail's last place to take off: "Take this one off." Either counts one hint at most once per asked-for seed (the garden seed's, the corky seed's), never while a glow is up, and survives Restart. Adaptation is the shell's rule.

## Screen and controls

Its own layout function, `planLayout(view)`, beside level 4's `testLayout`, from `view` in `resize()`. The map runs top to bottom: the hill on top, the two stops in the middle row, the two patches in the bottom row, the garden under the stump and the island under the bank. The paths are straight lines; with no path from the stump to the island, no two paths cross. The build's layout test checks every number below at 1024×768, 1366×768, a wide phone landscape and the 768×1024 upright phone area (the game is already `upright`): all targets at least 100, none overlapping another target, the pet's bottom-left square (x up to 220, y from the bottom 220 up), or the shell's top controls.

| Thing | Upright 768×1024 | Sideways 1024×768 |
| --- | --- | --- |
| Seeds on the hill (140 squares, targets) | centres x 234, 384, 534, y 180 (squares y 110–250) | centres x 362, 512, 662, y 170 (squares y 100–240) |
| Stump, bank (150 circles, targets) | (230, 450), (538, 450) | (338, 384), (686, 384) |
| Garden, island (160 circles, targets) | (230, 696), (538, 696) (y 616–776, clear of the pet's square, which starts at y 804) | (338, 610), (686, 610) (x 258–418, clear of the pet's square, which ends at x 220) |
| Go (150×120, target) | (384, 880), x 309–459 | (900, 610), x 825–975 |
| Helper pictures (56, not targets) | along each path at 40% of its length, or 30% and 55% for two helpers | the same |

Positions scale from these as fractions of `view` (the stops at 30% and 70% of the width upright, a third and two thirds sideways; rows at about 18%, 44% and 68% of the height upright, 22%, 50% and 79% sideways). Paths start at the hill's bottom centre. A path's arrowhead and helper pictures are drawn, not touchable (`eventMode: 'none'`). **Input:** ordinary taps through `onTap`, with touch-down feedback; no drags. A run is a chain of scene-owned tweens recomputed from the current layout each frame, so a resize mid-run keeps each seed on its path; taps other than Restart and the hint are ignored while a run plays.

**Art (paper cut-out, crayon outline, [ART-STYLE](../ART-STYLE.md)):** the stump is a short cut log with rings on top; the bank a curved strip of sand by a pale blue stream mark; the garden a dark soil bed with two small sprouts at its edge (not growing from the delivered seed); the island level 5's sandy hump. Land paths are dashed brown lines; the hill → bank and bank → island paths are drawn on a strip of water (the stream), with the land path beside it where the board also has wind or a critter there. Helper pictures reuse level 5's: a small bellows puff, a pawprint, the water wheel's ripple. A delivered seed rests in its patch; it does not sprout.

## Ghost finger, how-to card and voice

- **Ghost finger (`autotouch`):** taps the corky seed, the bank and the island; then the garden seed and the first complete garden route that does not work for it on this board (there always is one: board A, the fluffy seed by the bank, the hooky seed by the stump and bank; board B, the fluffy seed by the stump, the hooky seed by the bank), and Go, to show a seed stopping. Then it follows `hintAction` (taking places off, then the working route) and Go.
- **How-to card:** one level-scoped block, `from: 6, to: 6`: "Tap a seed, then the stops it will pass and the patch." / "Each path's pictures show which helpers work there." / "Tap Go to send them. Tap the last place again to take it off." The note gains nothing new.
- **Co-play:** one person traces a trail with a finger on the screen and says which helper will carry the seed on each path; the other taps it in and presses Go; then swap.

### Voice

New lines in `src/games/seed-travelers/voice.ts` under `seedplan.*` (their own prefix, not the rendered `seeds` prefix, so they stay on device speech until clips are made, as `seedtest.*` and `seedfloat.*` did; slot each line if the clips test asks), then `node scripts/content-barrels.mjs`:

| ID | Line |
| --- | --- |
| `seedplan.ask.plume` | Plan the trips! The garden wants the fluffy seed, and the island wants the corky seed. |
| `seedplan.ask.burr` | Plan the trips! The garden wants the hooky seed, and the island wants the corky seed. |
| `seedplan.route` | Tap the stops it will pass, then the patch. |
| `seedplan.joined` | Pick a place joined to the last one. |
| `seedplan.go` | Tap Go to send them! |
| `seedplan.stayed` | It stayed here. No helper on this path can carry it. |
| `seedplan.arrived.plume` | The fluffy seed got to the garden! |
| `seedplan.arrived.burr` | The hooky seed got to the garden! |
| `seedplan.other` | It got there, but the garden asked for the other seed. |
| `seedplan.undo` | Take this one off. |
| `seedplan.done` | Both seeds made it! In this game, each path needs a helper that suits the seed. |

Reused: `seeds.name.plume`, `seeds.name.burr`, `seedfloat.name.corky`, `seedfloat.arrived`, `seeds.hint`. "Stump", "bank", "garden" and "island" are spoken only in these lines; the map's pictures carry the request.

## Build checks

**Tier: a new interaction** (planning a multi-step route by tapping places, then running it; level 3's choose-and-go is a single step): `npm run typecheck`; this game's rule tests plus the registry, lands, how-to, barrels and game-docs tests (append the level to any hand-kept order asserts); one filtered scripted play (`BROWSER_SUITE=seeds`, extended: level 6 on a seed giving each board once if cheap, otherwise board A, with one run that stops at a stop, one `not-joined` tap, one requested hint that is an undo, then a working plan; level 5 regression unchanged) and one upright 390×844 screenshot of level 6 with both trails drawn; `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers FINGER_LEVELS=6`. `npm run build` because the voice barrel is shared.

**Expected files:** `src/games/seed-travelers/{logic.ts, logic.test.ts, upright.test.ts, game.ts, art.ts, voice.ts, howto.ts}` (a separate `plan.ts` for `PlanState` and `planLayout` if `logic.ts` would pass about 900 lines), the regenerated content barrels, the `seeds` browser suite; at closeout `docs/games/seed-travelers.md` (`npm run game-docs`), this page's status line, the level 5 definition's status line, the study's slice 6 row, and a verification entry.
