# Moon Window, levels 9–10: Eclipses (definition)

Defined 2026-12-01 as slice 4 of the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order) ([deeper models](../deep-dives/subjects/astronomy.md#deeper-models-what-each-extension-must-state)), following [Moon Window 7–8](moon-window-evidence.md) (built 2026-11-30, PR #2584). Levels 1–8 draw no Earth-shadow wedge and are unchanged; Earth's shadow appears only from level 9. **Built 2026-12-01 ([PR #2601](https://github.com/rjdunlap/neo/pull/2601)).**

**IDs and placement.** Takes the next free IDs **9** (*Shadow or phase?*) and **10** (*Why not every month?*). Per the [2026-10-23 decision](../deep-dives/subjects/astronomy.md#decisions-for-the-developer), these sit at the top of **`school`** (ages 9–12, no middle band, no `grownup` entry). `LEVELS.school` becomes `{ min: 5, max: 10, order: [5, 6, 7, 8, 9, 10] }`; all other bands and `entryLevels` are unchanged.

**Fun action and purpose.** Level 9: Earth's shadow stretches away from the Sun on the orbit picture; she moves the Moon round its path to match a crescent, a darkened reddish full Moon, and a solar-alignment model card, seeing that phases come from viewing angle outside Earth's shadow while a lunar eclipse needs Earth directly between Sun and Moon at full. Level 10: an edge-on view adds the Moon's tilted path (exaggerated and labelled); she visits the four seasons around the Sun to see when the full Moon lines up with Earth's shadow and when it passes above or below. Learning purpose: **separating Moon phases from Earth's shadow and explaining eclipses with an Earth–Sun–Moon alignment model** ([NGSS MS-ESS1-1](https://www.nextgenscience.org/pe/ms-ess1-1-earths-place-universe)). A right answer proves it in this model only.

## Astronomy source check (2026-12-01)

Under the October 23 standing rules, wording and geometry are checked against the sources opened in the [astronomy study](../deep-dives/subjects/astronomy.md#anchors-opened-at-their-source): [NGSS MS-ESS1-1](https://www.nextgenscience.org/pe/ms-ess1-1-earths-place-universe) and [NASA: Eclipse types](https://science.nasa.gov/eclipses/types/).

| Source says | The toy |
| --- | --- |
| Eclipses happen "only occasionally, because the Moon doesn't orbit in the exact same plane" | Level 10 adds an edge-on view showing the Moon's tilted path keeping a fixed tilt direction in space around the year, so full Moons pass through Earth's shadow only at two opposite points of the year |
| "Lunar eclipses occur at the full moon phase" (Earth directly between Sun and Moon) | Level 9 draws Earth's shadow opposite the Sun across stop 4; only stop 4 shows a darkened, copper-red full Moon; stops 1–3 and 5–7 are outside the shadow and show ordinary lit fractions |
| A solar eclipse needs the Moon directly between Sun and Earth | Level 9 includes one solar-alignment model card (stop 0, small Moon shadow dot toward Earth) shown **only as an orbit-diagram arrangement**: no sky scene, no Sun-in-the-sky picture |
| NASA viewing-safety guidance (eclipse glasses, pinhole projection) | **No viewing advice, sky scene, equipment or outdoor instruction is drafted or spoken** |

The building session verifies the exact wording against those pages and keeps the astronomy study's open educator-reading note without claiming an educator reviewed it.

## Level 9, *Shadow or phase?* (`mode: 'eclipse'`)

**What she sees.** The level 6 orbit picture (Earth in the middle, sunlight arrows from the right `+x`, dashed path with all eight stops `k = 0..7`), **plus** an Earth-shadow wedge stretching leftward from Earth across stop `4` (`theta = 180°`). Below: the sky window (`240 × 240`), a **record card** (`200 × 200`), and **Check** (`140 × 140`).

**Model and accepted arrangements (`logic.ts`).**

- `EclipseTarget` is `{ kind: 'phase'; amount: 'slice' | 'half' | 'most' } | { kind: 'lunar' } | { kind: 'solar' }`.
- `eclipseView(k, target)` returns:
  - `'none'` at `k = 0`,
  - `'lunar'` (darkened copper-red full disk) at `k = 4`,
  - `amountOf(k)` (`slice`, `half`, `most`) at `k = 1, 2, 3, 5, 6, 7`.
- **No sky scene for solar alignment:** on `{ kind: 'solar' }` boards, the sky window stays covered with a shutter (`showView(null)`), and the record card shows the orbit-arrangement icon (Moon between Sun and Earth with a tiny shadow dot reaching Earth). Moving to `k = 0` on a phase or lunar board still shows night sky only (`'none'`), never the Sun.
- **Accepted stops (`matchingStops(target)`):**
  - `'phase'` (`slice` → `[1, 7]`; `half` → `[2, 6]`; `most` → `[3, 5]`) — both mirror stops fit because the record asks for a side-free amount outside Earth's shadow, matching levels 7–8.
  - `'lunar'` → `[4]` (only stop 4, inside Earth's shadow wedge).
  - `'solar'` → `[0]` (only stop 0, between Sun and Earth).
- **Round:** three boards (`ECLIPSE_BOARDS = 3`): one `'phase'`, one `'lunar'`, one `'solar'`.
- **Authored first round:**
  - Board 1: `{ kind: 'phase', amount: 'slice' }`, Moon starts at `3` (so she starts outside the shadow and sees it is a lit-amount change, not a shadow bite).
  - Board 2: `{ kind: 'lunar' }`, Moon starts at `2`.
  - Board 3: `{ kind: 'solar' }`, Moon starts at `6`.
- **Seeded rounds:** Board 1 picks `amount` from `['slice', 'half', 'most']`, starting at any stop not in `matchingStops` and not `4`; Board 2 (`lunar`) starts at a stop in `{1, 2, 3, 5, 6, 7}`; Board 3 (`solar`) starts at a stop in `{1, 2, 3, 5, 6, 7}`.
- **`eclipseHint(board, pos)`:** returns the stop in `matchingStops(board.target)` with the shortest counterclockwise `pathTo(pos, s)` (tie-breaking on lowest stop index).

**Free actions, misses, hints and finish.**

- Tapping any stop glides the Moon counterclockwise (`pathTo`), updating the live window on Boards 1–2 (and keeping the window shuttered on Board 3). Tapping Earth, Sun or the record card replays `moonwindow6.sun`, `"Earth's shadow always points away from the Sun."`, or the board's ask. All free (`0` misses).
- **Check** while at a non-matching stop counts **1 miss** per distinct wrong stop per board (`checked.has(pos)` prevents double counting):
  - At `pos === 4` when wanting `'phase'`: `"Here Earth blocks the sunlight, making a dark red full Moon — not {want}."`
  - At `pos !== 4` when wanting `'lunar'`: `"Out here the Moon is not in Earth's shadow. Move it behind Earth."`
  - At `pos !== 0` when wanting `'solar'`: `"Here the Moon's small shadow misses Earth. Put the Moon between the Sun and Earth."`
  - At any other wrong phase stop when wanting `'phase'`: `"From here it has {has}. Move until the Moon has {want}."`
- After **2 misses** on a board, the matching stop from `eclipseHint` glows and counts **1 hint** (several open stops remain, so the glow is real help, matching level 7). Show a hint before 2 misses does the same; at most 1 hint per board.
- After Board 3, the shadow/alignment glows once and `ctx.finish({ misses, hints })`.

## Level 10, *Why not every month?* (`mode: 'tilt'`)

**What she sees.** Two linked views:

1. **Year view (around the Sun):** the Sun in the middle, Earth's yearly orbit ring with **four season stops** `y = 0..3` (`0` right `+x`, `1` top `-y`, `2` left `-x`, `3` bottom `+y`). Each stop is a `120 × 120` tap target. The Earth piece sits on the current stop `y` with a small Moon ring and Earth's shadow pointing radially away from the Sun. Stops marked by the player wear a copper-red shadow ring.
2. **Edge-on view (labelled exaggerated tilt):** a wide view (`480 × 230`) showing the Sun-Earth plane (horizontal dashed line), Earth, Earth's shadow band extending behind Earth along that horizontal plane, the **tilted Moon path** through Earth drawn at an exaggerated **22°** tilt, and the **full Moon** at the opposite-Sun end of the tilted path.
   - **Required visible label on the edge-on frame:** `"Tilt shown bigger than real"` (plain caption inside the edge-on frame, and spoken on tap: *"In real life the Moon's path tilts only a little. We draw it tilted more so you can see it."*).

**Model and accepted arrangements (`logic.ts`).**

- Two fixed-in-space node orientations `TiltNodes = 'horizontal' | 'vertical'`:
  - At season stop `y ∈ {0, 1, 2, 3}` (`φ = y × π/2`), the full Moon's vertical offset from the Sun–Earth plane (in units of tilt amplitude) is:
    - `'horizontal'` (`nodes along y = 0, 2`): `fullMoonZ(y, 'horizontal') = sin(φ)` → `0` at `y = 0, 2`; `+1` (above) at `y = 1`; `-1` (below) at `y = 3`.
    - `'vertical'` (`nodes along y = 1, 3`): `fullMoonZ(y, 'vertical') = -cos(φ)` → `-1` (below) at `y = 0`; `0` at `y = 1, 3`; `+1` (above) at `y = 2`.
  - **`linesUp(y, nodes)`:** `Math.abs(fullMoonZ(y, nodes)) < 1e-6`.
  - **`matchingYearStops(nodes)`:** `[0, 2]` for `'horizontal'`, `[1, 3]` for `'vertical'`.
- **Two controls below the edge-on view:**
  - **Mark (`In shadow`) toggle** (`180 × 140`): adds or removes the current stop `y` from the player's marked set `marked`. Free.
  - **Check** (`140 × 140`): tests whether `marked` equals `matchingYearStops(nodes)` (order-independent set equality).
- **Round:** two boards (`TILT_BOARDS = 2`), using opposite orientations (`horizontal` and `vertical`) so memorizing `"top and bottom"` never works.
- **Authored first round:** Board 1 `'horizontal'`, Earth starts at `y = 1` (above the shadow); Board 2 `'vertical'`, Earth starts at `y = 0` (below the shadow). Seeded rounds pick one orientation first and the other second, starting Earth at one of its two off-shadow stops.
- **`tiltHint(board, cur, marked)`:** if an extra wrong stop is marked, targets `{ kind: 'visit', y }` then `{ kind: 'toggle' }` to unmark it; else if a matching stop is unmarked, targets `{ kind: 'visit', y }` then `{ kind: 'toggle' }` to mark it; else `{ kind: 'check' }`.

**Free actions, misses, hints and finish.**

- Tapping any year stop `0..3` moves Earth there, updates the edge-on view live, and speaks: `"Here the full Moon goes right into Earth's shadow."` / `"Here the full Moon passes above Earth's shadow."` / `"Here the full Moon passes below Earth's shadow."` Tapping Mark or the edge-on frame is free.
- **Check** while `marked` differs from `matchingYearStops(nodes)` counts **1 miss** per distinct sorted marked set (`checked.has(key)`):
  - If a marked stop misses the shadow (`fullMoonZ !== 0`), Earth moves to that wrong marked stop so the edge-on view shows it passing above/below, and the pet says `"Look edge-on: here the full Moon passes above/below Earth's shadow."`
  - If all marked stops line up (`0` or `1` marked), the pet says `"You need both places around the year where the full Moon lines up with Earth's shadow."`
- After **2 misses** on a board, `tiltHint` glows its target (stop to visit, Mark, or Check) and counts **1 hint** (or Show a hint before that; at most 1 hint per board).
- After Board 2, both eclipse positions glow in turn and `ctx.finish({ misses, hints })`.

## Words (`voice.ts`)

New prefixes `moonwindow9.` and `moonwindow10.`. **Keep both prefixes out of `PREFIXES` in `scripts/voice-clips/clips.mjs`** so device speech carries them and CI needs no new rendered audio clips. (Built note, 2026-12-10: once the levels shipped, these prefixes joined `PREFIXES` and their slot-free lines were rendered as clips.)

- `moonwindow9.instruct`: `["Move the Moon to match the picture. Watch Earth's shadow!"]`
- `moonwindow9.instruct.solar`: `['Only the path picture is used here: put the Moon where its small shadow hits Earth.']`
- `moonwindow9.shadow`: `["Earth's shadow always points away from the Sun."]`
- `moonwindow9.miss.phase`: `['From here it has {has}. Move until the Moon has {want}.']`
- `moonwindow9.miss.inshadow`: `["Here Earth blocks the sunlight, making a dark red full Moon, not {want}."]`,
- `moonwindow9.miss.lunar`: `["Out here the Moon is not in Earth's shadow. Move it behind Earth."]`
- `moonwindow9.miss.solar`: `["Here the Moon's small shadow misses Earth. Put the Moon between the Sun and Earth."]`
- `moonwindow9.right`: `['Yes! The path and the view match.']`
- `moonwindow9.done`: `["You told shadows and phases apart!"]`
- `moonwindow10.instruct`: `['Visit each stop around the year, mark both places where the full Moon lines up with Earth’s shadow, then Check.']`
- `moonwindow10.in`: `["Here the full Moon goes right into Earth's shadow."]`
- `moonwindow10.above`: `["Here the full Moon passes above Earth's shadow."]`
- `moonwindow10.below`: `["Here the full Moon passes below Earth's shadow."]`
- `moonwindow10.tilt`: `["In real life the Moon's path tilts only a little. We draw it tilted more so you can see it."]`
- `moonwindow10.miss.above`: `["Look edge-on: here the full Moon passes above Earth's shadow."]`
- `moonwindow10.miss.below`: `["Look edge-on: here the full Moon passes below Earth's shadow."]`
- `moonwindow10.miss.count`: `['Mark both places around the year where the full Moon lines up with Earth’s shadow.']`
- `moonwindow10.right`: `['Both eclipse places found!']`
- `moonwindow10.done`: `['That is why eclipses only happen at two parts of the year!']`

Allowed: Sun, Earth, shadow, tilt, year, lined up. No viewing advice, eclipse glasses, pinhole viewers, sky-watching times or real dates.

## Screen (`logic.ts`)

Upright first (`768 × 1024` design area and `768 × 1660` upright phone), then sideways (`1024 × 768`). `windowLayout(view, level)` validates every box through `checked(view, level, L)`, returning `null` rather than shrinking.

- **Level 9** reuses level 6's `OrbitLayout` geometry (`ORBIT_R = 170`, `STOP_HIT = 120`, `EARTH_HIT = 110`, `ORBIT_WINDOW = 240`, `REQUEST = 200`, `CHECK = 140`; the Earth-shadow wedge is drawn on `picture` left of Earth without overlapping `stops[4]`'s hit test).
- **Level 10 (`TiltLayout`):**
  - Upright (`768 × 1024`, `down = Math.max(0, (view.h - 1024) * 0.4)`): year center `{ x: ox + 384, y: 255 + down }`, `YEAR_R = 150`, four `120 × 120` stops, Sun `110 × 110`; edge-on frame `{ x: ox + 250, y: 490 + down, w: 480, h: 230 }` (clears `PET` `x <= 230` at every height); `mark` `{ x: ox + 270, y: 745 + down, w: 180, h: 140 }`, `check` `{ x: ox + 490, y: 745 + down, w: 140, h: 140 }`.
  - Sideways (`1024 × 768`): year center `{ x: ox + 250, y: 310 }`, `YEAR_R = 150`; edge-on frame `{ x: ox + 500, y: 140, w: 480, h: 250 }`; `mark` `{ x: ox + 550, y: 430, w: 180, h: 140 }`, `check` `{ x: ox + 770, y: 430, w: 140, h: 140 }`.
- All targets are `>= 110` logical units (`>= 100` rule) and clear `CORNER` (`120 × 120`) and `PET` (`230 × 230`) at every view in `lands.test.ts` and `upright.test.ts`.

## Rule tests (`logic.test.ts`), how-to, ghost finger and check tier

- **Level 9, over all 8 stops and 300 seeded rounds:** `matchingStops` agrees with brute-force check over `k = 0..7` (`[1,7]`, `[2,6]`, `[3,5]`, `[4]`, `[0]`); Board 3 (`solar`) never matches `k !== 0` and has `window` shuttered; `eclipseHint` reaches a matching stop in finite steps; `EclipseRound` deduplicates misses per wrong stop, triggers glow + 1 hint after 2 misses, and ignores moves.
- **Level 10, over all 16 subsets of `{0,1,2,3}` and both node orientations:** `matchingYearStops('horizontal')` is `[0, 2]` and `'vertical'` is `[1, 3]` from `fullMoonZ`; opposite orientations appear in every round; `TiltRound` deduplicates misses per sorted mark set, triggers 1 hint after 2 misses, and following `tiltHint` finishes with 0 misses and 0 hints.
- **Layout:** `windowLayout(view, 9)` and `windowLayout(view, 10)` non-null with no overlaps and clear corners across landscape, portrait, phone and notch views.
- **How-to (`howto.ts`):** `{ from: 9, to: 9 }` (*"Move the Moon around Earth: phases happen outside Earth's shadow, and a lunar eclipse happens inside it."*) and `{ from: 10, to: 10 }` (*"Visit each stop around the year to see the tilted path edge-on, mark both stops in Earth's shadow, then Check."*), plus note `{ from: 10, to: 10 }` (*"The tilt is drawn bigger than real life so it is easy to see; no viewing advice or real dates are used."*).
- **`describeLevel`:** `9`: `"Shadow or phase?: tell Moon phases apart from Earth's shadow, three boards"`; `10`: `"Why not every month?: find which two stops around the year line up the tilted Moon path with Earth's shadow, two rounds"`.
- **Ghost finger (`autotouch()`):** level 9 taps the matching stop then Check; level 10 follows `tiltHint()` to visit, mark both eclipse stops and Check.
- **Co-play (school):** one person moves the Moon or year stop, the other predicts whether the Moon is in or clear of Earth's shadow before looking.
- **Build check tier:** new interaction on an existing game: `npm run typecheck`, `moon-window` rule tests, `upright.test.ts`, `barrels.test.ts`, `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered scripted play at level 9 (one wrong Check) and level 10 (one wrong Check, one hint), `fingerdemo` at 9 and 10, and one upright phone screenshot of each level. `npm run build` only if shared non-game files change.
