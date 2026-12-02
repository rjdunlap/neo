# Water Road, levels 6–8 (definition)

**Built:** levels 6–8 (PR #2608, PR #2611, PR #2616); nothing left to build here (AM5, The Water Commissioner, is a [separate Lantern Lake puzzle](water-commissioner.md), not level 9).

Defined 2026-12-01 as slice AM4 (level 6 built 2026-12-01 in [PR #2608](https://github.com/rjdunlap/neo/pull/2608); level 7 built 2026-12-01 in [PR #2611](https://github.com/rjdunlap/neo/pull/2611); level 8 built 2026-12-01 in [PR #2616](https://github.com/rjdunlap/neo/pull/2616)) of the [ancient-mediterranean study](../deep-dives/subjects/ancient-mediterranean.md#build-slices-in-order), extending [Water Road, levels 1–5](water-road.md) (built in PR #1022 and PR #1043). Levels 1–5 are unchanged and never renumbered; existing pins stay valid.

**IDs and placement.** Takes the next free IDs **6** (*Round the hill or through it*), **7** (*The siphon*), and **8** (*The fountains first*). Per the [October 23 standing decisions](../archive/DECISIONS-2026-10-23.md#standing-rules) (S2), levels 6–8 sit at the top of **`school`** (level 6 about 9 and up, levels 7–8 about 10 and up; no new band, no gate). `LEVELS.school` becomes `{ min: 3, max: 8 }`; `toddler`, `preschool`, and `prek` ranges stay unchanged. Level 9 (*The Water Commissioner*) stays a separate grown-up Lantern Lake puzzle (AM5), not here. Build scope: one batch (`water-road 3`) builds levels 6–8 together (or splits 6 from 7–8 only if a build session needs smaller batches).

**Fun action and purpose.** Three aqueduct problems where gravity and water pressure set the rules:
- **Level 6 (*Round the hill or through it*):** a hill stands between the spring and the town. Switch between a gentle five-stretch contour road round the hill and a straight two-stretch tunnel with a rock cascade step, read each route's stretch count and fall budget, set its piers, and open the spring so water runs downhill all the way.
- **Level 7 (*The siphon*):** a deep valley too wide for arches. Water plunges from a fixed header tank down a sealed pipe and climbs the far slope toward an adjustable receiving tank; open the spring and see that water can only reach a receiving tank strictly lower than the header (and setting it far lower wastes fall without failing).
- **Level 8 (*The fountains first*):** inside the town's distribution tank, set the outlet heights for **Fountains**, **Baths**, and **Houses** so that on a dry day only the public fountains run, while on a full day every outlet runs.

## Overlap, boundaries, and reuse

- **Rain Garden** owns water soaking into or stored in soil: Water Road's water remains inside stone channels, sealed pipes, and a masonry distribution basin.
- **Welcome Ways** owns ramps and doors judged by who can pass: every height here is judged by gravity flow, siphon head, or civic outlet order.
- **Seesaw Balance / Fill and Dump:** level 7 is one physical height comparison (`receiving < header`) on an inverted siphon, never a balance beam or arithmetic equation; level 8 orders outlet heights across two water marks, never measuring jug capacities.
- **Reuse:** `onTap` (`src/engine/input.ts`), Helper House's scene-owned step player for water travel and pooling, `anchorLine` and `UPRIGHT_FOOT` in `src/games/water-road/layout.ts`, `nearestFalling` / `falls` / `firstStuck` in `src/games/water-road/logic.ts` (extended for 4-pier and tunnel contour roads), `STYLES.stickers`, and pentatonic steps from `src/audio/notes.ts`. No new engine, save field, or render texture.

## Aqueduct source check (2026-12-01)

Under October 23 standing rule S1, factual claims and mechanics are checked against the sources opened in the [ancient-mediterranean study](../deep-dives/subjects/ancient-mediterranean.md#anchors-and-evidence-limits) and Vitruvius/Frontinus primary-text summaries:

| Source says | The toy |
| --- | --- |
| [Roman aqueduct](https://en.wikipedia.org/wiki/Roman_aqueduct): water moved "by gravity alone"; most conduits ran 0.5–1 m below ground following contours, while tunnels cut straight through hills when contours were long or steep | Level 6 contrasts a gentle 5-stretch contour road around the hill against a 2-stretch tunnel with a steep drop-shaft step; either working downhill road succeeds |
| [Roman aqueduct](https://en.wikipedia.org/wiki/Roman_aqueduct): inverted siphons crossed deep valleys with a header tank, pressurized pipes down and up, and a receiving tank "slightly lower than the start" | Level 7 models a fixed header tank, a sealed U-pipe across a deep valley, and an adjustable receiving tank (`receiving < header` to arrive; far lower triggers a non-miss note about wasted fall) |
| Vitruvius (*De Architectura* VIII.6) and Frontinus (*De Aquaeductu*), summarized in [Roman aqueduct](https://en.wikipedia.org/wiki/Roman_aqueduct): *castella* fed "public fountains … then public baths, then fee-paying private users" | Level 8 sets heights on three outlets (Fountains, Baths, Houses) so dry-day supply feeds public fountains first and full-day supply feeds all three; *castellum* and Roman names stay on the grown-up card only |

**Real-history boundaries kept:** child-facing text uses island wording (*"long ago, by the middle sea"*) and functional names (*header tank*, *receiving tank*, *fountains*, *baths*, *houses*), with no rulers, dates, armies, or claims about who invented aqueducts.

## Level 6, *Round the hill or through it* (`mode: 'contour'`)

- **Plan (`CONTOUR_CASES = 2`, heights `0..7`, `MAX_CONTOUR_STEP = 7`).**
  - Each case has fixed `spring` and `fountain` (`spring - fountain >= 5`) and two selectable routes sharing them:
    - **`round` (Round the hill):** 5 stretches (`spring -> p0 -> p1 -> p2 -> p3 -> fountain`), 4 interior piers `piers` (`length === 4`), minimum fall needed = `5` steps.
    - **`tunnel` (Through the hill):** 2 adjustable stretches (`spring -> p0 -> sill`) followed by a fixed cascade drop (`sill -> fountain`), 1 interior pier `p0` (`length === 1`), where `fountain < sill < spring`. Minimum fall needed = `2 + (sill - fountain)`.
  - **Authored and seeded contrast (neither road always uses less fall):**
    - **Case 1:** `spring = 6, fountain = 1` (`budget = 5`), `sill = 3` (`fountain + 2`). Here `round` needs `5` fall across `5` stretches (unique solution `[5, 4, 3, 2]`), while `tunnel` needs `4` fall (`2 + 2`) across `2` stretches (`p0 ∈ {4, 5}`). `tunnel` is shorter in stretches (`2 < 5`) AND uses less fall (`4 < 5`).
    - **Case 2:** `spring = 7, fountain = 1` (`budget = 6`), `sill = 5` (`fountain + 4`). Here `round` needs `5` fall across `5` stretches (`5` valid settings: four of the heights `2..6`; corrected 2026-12-01 from 15), while `tunnel` needs `6` fall (`2 + 4`) across `2` stretches (`p0 = 6`). `tunnel` has fewer stretches (`2 < 5`), while `round` uses less fall (`5 < 6`).
    - Seeded rounds vary whether Case 1 or Case 2 comes first (and `spring`/`fountain` shifted by `+1` within `0..7` when `budget = 5` so `spring = 7, fountain = 2` also appears) and seed each route's broken initial piers (one pier humped `>= prev` or dipped `<= next` so neither route starts already solved).
- **Display of both costs:** each route tab shows both its stretch count and its minimum fall needed (e.g., `Round: 5 stretches · 5 fall` vs `Tunnel: 2 stretches · 4 fall` or `6 fall`), and the hill displays the available `spring - fountain` fall budget on the tick scale.
- **Flow and accounting:**
  - Switching between `round` and `tunnel` (`chooseRoute`) keeps each route's pier state for that case and is **free** (`0` misses).
  - Pressing pier up/down arrows (clamped to `0..7`) is **free** (`0` misses).
  - **Open the spring (`openContour`):** checks `falls` on the active route (`[spring, ...roundPiers, fountain]` for `round`; `[spring, tunnelPier, sill]` for `tunnel`, since `sill > fountain` always cascades down). Either route is accepted!
    - If `falls`: water flows across the chosen route, the fountain splashes, and the case advances (or finishes after Case 2).
    - If not `falls`: water pools at `firstStuck`, the stuck stretch glows blue, the pet explains (`wr6.went-up` or `wr6.stood-still`), pier heights stay unchanged, and `misses++` (1 miss).
- **Hint (`contourHint`):** runs `nearestFalling` on the **active route**, glowing the pier and arrow to press (never forcing a route switch, since both routes always have a valid setting). Counts at most `1` hint per case (after 2 misses or Help).
- **Invariants:** both `round` and `tunnel` always have at least one valid setting in `0..7`; across the two cases of every round, `tunnel` has fewer stretches (`2 < 5`), `tunnel` needs less fall in one case (`4 < 5`) and `round` needs less fall in the other (`5 < 6`); `contourHint` strictly decreases `pressesLeft` to `0` on either route from any state.

## Level 7, *The siphon* (`mode: 'siphon'`)

- **Plan (`SIPHON_CASES = 2`, heights `0..8`, `MAX_SIPHON_STEP = 8`).**
  - Fixed `header` (`4..7`), adjustable `receiving` (`0..8`), deep valley floor at `0` with a sealed U-pipe descending from `header` to `0` and climbing to `receiving`.
  - **Case 1:** seeded `header ∈ {5, 6}`, `receiving` starts at `header + 1` or `header + 2` (clearly above `header`).
  - **Case 2:** seeded `header ∈ {4, 5, 6, 7}`, `receiving` starts at `header` (equal to `header`, testing the strict `<` boundary).
- **Rule and flow:**
  - `reachesSiphon(header, receiving) = receiving < header` (one height comparison).
  - `wastedFall(header, receiving) = receiving < header - 2`.
  - Pressing up/down arrows on the receiving tank (clamped `0..8`) is **free** (`0` misses).
  - **Open the spring (`openSiphon`):**
    - If `receiving >= header`: water plunges down the valley and climbs the far pipe up to `header`, stopping short of `receiving`. Counts **1 miss**, and the pet speaks `wr7.miss.high` naming both heights (`{receiving}`, `{header}`).
    - If `receiving < header`: water reaches the receiving tank and advances to Case 2 (or finishes after Case 2). If `wastedFall`, the pet says `wr7.low` (saving fall tip, **0 misses**); otherwise `wr7.just-right`.
- **Hint (`siphonHint`):** returns `{ dir: -1 }` whenever `receiving >= header`, else `null`. After 2 misses or Help (at most `1` hint per case), the down arrow glows until `receiving < header`, then Open glows.

## Level 8, *The fountains first* (`mode: 'fountains'`)

- **Plan (`FOUNTAIN_DAYS = 2`, outlet heights `1..5`, `MIN_OUTLET = 1`, `MAX_OUTLET = 5`).**
  - Three outlets side by side in the town's tank wall: `fountains`, `baths`, `houses`, each adjustable in `1..5`.
  - Both water marks (`dry` and `full`) are drawn on the tank wall with clear labels (`Dry day`, `Full day`).
  - **Day 1 (`dry = 2, full = 4`):** starts at `{ fountains: 2, baths: 1, houses: 2 }` (baths and houses steal dry-day water; `8` valid triples: `fountains ∈ {1, 2}`, `baths ∈ {3, 4}`, `houses ∈ {3, 4}`).
  - **Day 2 (`dry = 1, full = 3`):** starts at `{ fountains: 3, baths: 1, houses: 4 }` (fountains too high for dry day, baths too low, houses too high for full day; `4` valid triples: `fountains = 1`, `baths ∈ {2, 3}`, `houses ∈ {2, 3}`).
  - Note: in seeded play, Day 1 and Day 2 may swap order or vary initial broken settings while keeping distinct `(dry, full)` thresholds.
- **Rule and flow:**
  - `runsAt(height, supply) = supply >= height`.
  - `fountainsFirst(day, outlets)` is true iff:
    1. On dry day (`day.dry`): `runsAt(outlets.fountains, day.dry)` AND `!runsAt(outlets.baths, day.dry)` AND `!runsAt(outlets.houses, day.dry)`.
    2. On full day (`day.full`): `runsAt(outlets.fountains, day.full)` AND `runsAt(outlets.baths, day.full)` AND `runsAt(outlets.houses, day.full)`.
  - **Any valid ordering that gives fountains first is accepted** (`baths < houses`, `baths === houses`, and `baths > houses` are all valid when both conditions hold).
  - Raising or lowering any outlet (`1..5`) is **free** (`0` misses).
  - **Open the spring (`openFountains`):**
    - Day 1 animates filling to `day.dry` (showing which outlets run on a dry day), then pulses to `day.full` if any outlet is above `day.full`; Day 2 animates filling to `day.full` after checking `day.dry`.
    - If `fountainsFirst` holds: advances to Day 2 (or finishes after Day 2).
    - Otherwise counts **1 miss** and explains the first problem:
      - `baths <= day.dry` or `houses <= day.dry` → `wr8.miss.bath` (*"On a dry day, baths and houses must wait so the public fountains stay flowing. Raise the outlet that ran too early!"*)
      - `fountains > day.dry` → `wr8.miss.fountain` (*"The fountains got no water on the dry day! Lower the fountains outlet."*)
      - `baths > day.full` or `houses > day.full` → `wr8.miss.full` (*"Even on a full day, an outlet above the top mark stays dry. Lower it below the full mark."*)
- **Hint (`fountainsHint`):** checks in order:
  1. `baths <= day.dry` → `{ outlet: 'baths', dir: 1 }` (raises the outlet that is too low)
  2. `houses <= day.dry` → `{ outlet: 'houses', dir: 1 }` (raises the outlet that is too low)
  3. `fountains > day.dry` → `{ outlet: 'fountains', dir: -1 }`
  4. `baths > day.full` → `{ outlet: 'baths', dir: -1 }`
  5. `houses > day.full` → `{ outlet: 'houses', dir: -1 }`
  - After 2 misses or Help (at most `1` hint per day), the hinted arrow glows.

## Words (`voice.ts`)

Use new prefixes `wr6.`, `wr7.`, and `wr8.` **outside `PREFIXES` in `scripts/voice-clips/clips.mjs`** so device speech handles them and CI needs no new rendered audio clips. *(Level 6 as built reuses the level-4 lines with the same words, `wr.went-up`, `wr.stood-still` and `wr.glow-pier`, instead of `wr6.went-up`, `wr6.stood-still` and `wr6.glow`, and adds `wr6.round` and `wr6.tunnel`, spoken when she switches roads, naming each road's least fall.)*

- `wr6.instruct`: `['Choose round the hill or straight through the tunnel, set the piers downhill, then open the spring.']`
- `wr6.history`: `['Long ago, by the middle sea, builders dug tunnels straight through rock or wound channels gently round a hill.']`
- `wr6.went-up`: `['It went up here, so the water stopped.']`
- `wr6.stood-still`: `['Flat here, so the water stood still.']`
- `wr6.pass`: `['Downhill all the way to the town!']`
- `wr6.glow`: `['The arrow to press is glowing. Then open the spring.']`
- `wr7.instruct`: `['Set the receiving tank lower than the header tank, then open the spring.']`
- `wr7.history`: `['To cross a deep valley without tall arches, water dropped through a sealed pipe and climbed the other side.']`
- `wr7.miss.high`: `['The receiving tank is at {receiving}, and the header tank is at {header}. Water cannot climb higher than where it started!']`
- `wr7.just-right`: `['Right across the deep valley, without wasting fall!']`
- `wr7.low`: `['It reached the tank! Setting it just below the header saves fall for the town.']`
- `wr7.glow`: `['Lower the receiving tank with the glowing arrow, then open the spring.']`
- `wr8.instruct`: `['Set the outlets so only fountains run on a dry day, and everything runs on a full day.']`
- `wr8.history`: `['At the town tank, public fountains drank first so everyone had water even when the spring ran low.']`
- `wr8.miss.bath`: `['On a dry day, baths and houses must wait so the public fountains run first. Raise the outlet that ran too early!']`
- `wr8.miss.fountain`: `['The fountains got nothing on a dry day! Lower the fountains outlet.']`
- `wr8.miss.full`: `['Even on a full day, an outlet above the top mark stays dry. Lower it below the full mark.']`
- `wr8.pass`: `['Fountains first on a dry day, and water for everyone when the spring is full!']`
- `wr8.glow`: `['Adjust the glowing outlet arrow, then open the spring.']`

## Screen and upright layout (`layout.ts`)

Extend `waterLayout` (or add `aqueductLayout(level, v)`) validating every target `>= MIN_TARGET` (`100`), inside the view, non-overlapping, and clear of `HOME_CORNER` (`130 × 215`), `PET_CORNER` (`160 × 170`), and `UPRIGHT_FOOT` (`200`) on `UPRIGHT_VIEWS` (`390×844`, `375×667`, `430×932`, `768×1206` captioned, `768×1231` short) and `1024×768` landscape, returning `null` rather than shrinking a target:

- **Level 6 (`contour`):**
  - Upright (`768` wide, `STEP = 26`, hill top `>= 210` below Home): `ground` from `anchorLine(v, 0.45, 0.50, 358)`; 4 pier columns on `round` across `len = 560` (`x0 = 104`, interior piers at `216, 328, 440, 552` — `112` apart so `100 × 100` up/down arrows at `ground + 20` and `ground + 132` never overlap; `tunnel` places its single pier column centered at `cx = 384`). Bottom control row at `ground + 248` (`h <= 110`, ending `<= v.h - 200`): `routeRound` (`x = 84, w = 200, h = 100`), `routeTunnel` (`x = 300, w = 200, h = 100`), `open` (`x = 524, w = 160, h = 110`).
  - Sideways (`1024 × 768`, `STEP = 28`): `routeRound` (`x = 180, y = 20, w = 240, h = 100`) and `routeTunnel` (`x = 450, y = 20, w = 240, h = 100`) clear of Home; `ground = 390`; piers across `len = 720` (`144` apart, `104 × 100` arrows at `414` and `526`); `open` (`cx - 80, y = 640, w = 160, h = 110`).
- **Level 7 (`siphon`):**
  - Header tank left of center (`x = cx - 220` upright / `cx - 280` sideways), U-pipe dipping to valley floor `ground`, receiving tank right of center (`x = cx + 160` upright / `cx + 220` sideways) with `up` (`110 × 100`) and `down` (`110 × 100`) arrows stacked below the receiving tank, and `open` (`160 × 110`) to the right of `PET_CORNER` (`x >= 180`).
- **Level 8 (`fountains`):**
  - Centered *castellum* tank across the upper half (`w = 500` upright, `w = 560` sideways) showing `dry` and `full` water lines and three outlet spouts at `cx - 180`, `cx`, `cx + 180` (`180` apart); each outlet has `up` (`110 × 100`) and `down` (`110 × 100`) arrows below `ground`, with `open` (`160 × 110`) centered below the middle column (clear of `PET_CORNER` and `UPRIGHT_FOOT`).

## Rule tests (`logic.test.ts` / `water.test.ts` / `upright.test.ts`), how-to, ghost finger, and check tier

- **Level 6 rule tests (300 seeds):** both `round` and `tunnel` always have `fallingSettings(...).length >= 1`; across Case 1 and Case 2 neither road uses strictly less fall in both cases (`tunnel` uses less fall in one case, `round` uses less fall in the other, while `tunnel` always has fewer stretches `2 < 5`); `contourHint` strictly decreases `pressesLeft` to `0` from random reachable states on both routes; switching routes and pressing arrows never count misses; pooling counts `1` miss and hints cap at `1` per case.
- **Level 7 rule tests (300 seeds):** `reachesSiphon` is true iff `receiving < header`; `wastedFall` never causes a miss or blocks completion; `openSiphon` when `receiving >= header` counts `1` miss and `siphonHint` returns `{ dir: -1 }`; Case 2 always tests the `receiving === header` boundary.
- **Level 8 rule tests (exhaustive over all `5^3 = 125` triples):** `fountainsFirst` accepts every triple with `fountains <= dry`, `dry < baths <= full`, and `dry < houses <= full` (`8` triples on Day 1, `4` triples on Day 2, regardless of whether `baths <= houses` or `baths > houses`); from **every** one of the `125` triples, repeatedly applying `fountainsHint` strictly reduces steps to a valid triple and finishes with `0` additional misses; initial Day 1 hint raises a low outlet (`dir: 1`).
- **Layout tests:** `aqueductLayout` / `waterLayout` non-null, all targets `>= 100`, `0` overlaps, clear of `HOME_CORNER`, `PET_CORNER`, and `UPRIGHT_FOOT` across sideways (`1024×768`) and all `UPRIGHT_VIEWS` + `short` (`375×601`).
- **How-to card (`src/games/water-road/howto.ts`):**
  - Steps `{ from: 6, to: 6 }`: *"Switch between going round the hill or straight through the tunnel, set the piers downhill, then open the spring."*
  - `{ from: 7, to: 7 }`: *"Set the receiving tank lower than the header tank across the deep valley, then open the spring."*
  - `{ from: 8, to: 8 }`: *"Set the outlets so only public fountains run on a dry day and everything runs on a full day, then open the spring."*
  - Finish `{ from: 6, to: 8 }`: *"The water reaches the town and its fountains run, twice."*
  - Note `{ from: 6, to: 8 }`: *"Switching routes and moving piers, tanks or outlets is never counted; only opening the spring when water stops, falls short or feeds a bath before a fountain is one miss (two light a glow, one hint). Roman aqueducts followed gentle contours or cut tunnels through hills, crossed deep valleys in sealed inverted siphons, and divided water in a distribution tank (castellum) so public fountains ran first, then baths, then private houses."*
- **`describeLevel` (`planFor`):**
  - `6`: *"Round the hill or through it (school): pick a contour road or tunnel, set its piers downhill, and open the spring (two cases)"*
  - `7`: *"The siphon (school, about 10 and up): set the receiving tank lower than the header across a deep valley, then open the spring (two cases)"*
  - `8`: *"The fountains first (school, about 10 and up): set fountain, bath and house outlets for dry and full days, then open the spring (two days)"*
- **Ghost finger (`autotouch()`):** level 6 follows `contourHint()` on the active route then taps Open; level 7 lowers the receiving tank until `receiving < header` then taps Open; level 8 follows `fountainsHint()` then taps Open.
- **Check tier for the build:** new interaction on an existing game: `npm run typecheck`, `water-road` rule tests (`logic.test.ts`, `water.test.ts`, `upright.test.ts`), `barrels.test.ts`, `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `browser-check.mjs` play of levels 6, 7, and 8 (each with one miss and one hint), `fingerdemo` at levels 6–8, and one upright phone screenshot of each new level.
