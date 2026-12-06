# Orbit Garden: the first path toy (definition)

**Built:** levels 1–5 ([game](../games/orbit-garden.md), [PR #2832](https://github.com/rjdunlap/neo/pull/2832) for level 5). To build level 6, read [*A second starting height*](#level-6-a-second-starting-height-school-grown-up).

Defined 2026-11-30 as slice 6 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order). The study asked for one fixed body, three authored launch choices, reversible trials, a finite trajectory, an exact finish, the solver and its tolerances, and the difference from Planet Hop. This packet records the model, the level ladder and the checks for each rung.

**Fun action and purpose:** the pet stands on a floating basket above a tiny round garden world and tosses a seed pod sideways: a soft, a middle or a hard toss. The pod's trail stays drawn. Too soft and it curves down and lands, and a flower grows where it touched. Too hard and it sails off past the edge. Just right and it goes all the way round and drops back into the basket. The learning: the pull points at the middle of the world, and how fast you go sideways decides whether you fall in, go round, or get away. A softer toss dips closer on the far side.

## Its own game, not a Bouncy Launch level

AGENTS: extend an existing game when the meaningful action is the same. The nearest is [Planet Hop](planet-hop.md), Bouncy Launch's level 12.

| | Planet Hop | Orbit Garden |
| --- | --- | --- |
| The pull | Straight down, the same everywhere; a stated factor (half or twice the island's) | Toward the centre of the world, weaker farther out (inverse square) |
| The variable | The world (light or heavy planet); the push is fixed and shown | The sideways speed of one toss; the world is fixed |
| The model | `reach(pull) / gravity`, a drawn arc; nothing is simulated | A fixed-step simulation of the path, precomputed in `logic.ts` and played back |
| The outcome | Lands past or before a flag | Lands, goes round and comes back, or leaves; a loop's shape on the far side |
| The view | Side-on, ground along the bottom | From above the world's pole: the whole world in the middle of the screen |

The view, the model and the question are all different, and the study's ladder (marker loops, comparing paths, two constraints) has no room in Bouncy Launch's side-on strip. `ball.ts` is constant downward gravity for Peg Garden and is not used. **Verdict: a new game.**

**Placement**, from the 2026-10-23 decision in the [space study](../deep-dives/subjects/space.md#decisions-for-the-developer) (Orbit Garden goes at the top of `school` and as `grownup` cases): bands **`school`** levels 1–2 and **`grownup`** levels 1–2, home **Tinker Lab**, the science land that already holds Moon Window and Bouncy Launch. Tinker Lab pages rather than shrinks. No new band, land or save field. ID `orbit-garden` (unused on 2026-11-30).

## The model (`logic.ts`)

Model units for levels 1–4:

- **The world:** a fixed disk at the origin, radius **R = 0.25**, pull strength **GM = 1**. The pod feels acceleration `−(x, y) / r³`. Nothing else moves; the world does not spin.
- **The start:** the pod at **(0, 1)**, straight above the world, moving sideways at speed **v** (+x, or −x in a mirrored case). Model y points up; drawing flips it (`screenY = cy − y·scale`), so +x is clockwise on screen.
- **The garden edge:** a circle of radius **1.4**. The screen scale fits that circle in the play area.
- **The tosses:** soft **0.45**, middle **1.0**, hard **1.6** (level 1); dip **0.75**, middle-dip **0.87**, round **1.0** (level 2). With GM = 1 and r = 1, the speed for a circle is 1.

**Exact paths** (θ is the angle swept from the start, either direction): with angular momentum `h = v` and eccentricity `e = |v² − 1|`, every path is

`r(θ) = v² / (1 + (v² − 1) cos θ)`.

| Toss | v | Energy `v²/2 − 1` | What the formula says | Outcome |
| --- | --- | --- | --- | --- |
| Soft | 0.45 | −0.899 | Closest approach 0.113, inside R | Lands at θ = 76.2° |
| Middle / round | 1.0 | −0.5 | A circle, r = 1 | Goes round, back to the basket |
| Hard | 1.6 | +0.28 (unbound) | Reaches 1.4 at θ = 57.9°; never returns (asymptote at 129.9°) | Leaves the garden |
| Dip | 0.75 | −0.719 | Far side (θ = 180°) at 0.391; 0.461 at 120° and 240° | Goes round |
| Middle-dip | 0.87 | −0.622 | Far side 0.609; 0.675 at 120° and 240° | Goes round |

For tosses under 1, the start is the farthest point and the far side is the closest, `v² / (2 − v²)`. The hard toss's energy is positive, so "it won't come back" is true of the model, not only of the screen.

**The solver:** velocity Verlet (leapfrog) with a fixed step **dt = 2π / 2000** (2000 steps per circle) and a fixed limit of **3000 steps** (one and a half circles). `flight(v, dir)` is a pure function that returns the whole trail and its ending; the scene only plays it back. Nothing is integrated per frame, there is no random number in it, and it is not a general many-body engine. The flight ends at the first of:

1. **Landed:** `r ≤ R`.
2. **Away:** `r ≥ 1.4`.
3. **Round:** the swept angle reaches 2π. The crossing is interpolated between the two steps, so the pod lands exactly back in the basket.
4. **The step limit**, which no authored toss reaches (the longest, the circle, ends at 2000 steps).

**Hoops** (level 2): a hoop sits at angle `θh` and radius `rh` with half-width **0.08**. A trail **passes** the hoop when, at the interpolated crossing of `θh`, `|r − rh| ≤ 0.08`. Each hoop's `rh` is the target toss's own `r(θh)`, computed in `logic.ts` from the formula, never typed in.

**What the sweep showed** (2026-11-30, a scratch script of this solver at 1000, 2000 and 4000 steps per circle): every toss has the same ending at all three steps. The far-side radii match the formula to 1e-4 at 2000 and 4000 steps. The soft toss lands at 77–78°, and the hard toss leaves at 58°. The loops' return misses by less than 0.007 before interpolation. The build turns these into rule tests (below).

## Level 1, *Round and round* (`school`, `grownup`)

One garden. The three tosses are soft, middle and hard, always in that order, left to right (or top to bottom). The hoop sits on the circle (`rh = 1`) at a seeded `θh` of 90°, 180° or 270°, and the direction is seeded (clockwise or counterclockwise, hoop angle mirrored with it).

| Toss | Ending | Hoop |
| --- | --- | --- |
| Soft | Lands at 76° (a flower grows there) | Not reached (76° < 90°) |
| Middle | Round, back to the basket | Passes at any of the three angles |
| Hard | Away at 58° | Not reached |

Exactly one toss finishes. She sees, in at most three tosses, all three things a sideways push can do.

## Level 2, *Dip to the hoop* (`school`, `grownup`)

Three gardens in one round. The tosses are dip, middle-dip and round, in speed order; every one goes round and comes back. Each garden's hoop belongs to one toss, each toss once per round in seeded order, at a seeded `θh` of 120°, 180° or 240°:

| `θh` | Dip (0.75) | Middle-dip (0.87) | Round (1.0) | Nearest other trail to any hoop |
| --- | --- | --- | --- | --- |
| 120° or 240° | 0.461 | 0.675 | 1.000 | 0.214 away |
| 180° | 0.391 | 0.609 | 1.000 | 0.218 away |

Every gap is more than 0.16 (two half-widths), so exactly one toss passes each hoop. Trails stay drawn, faintly, for the whole round. From the second garden on she can read the answer from the trails she already made: a hoop inside a trail wants a softer toss, outside one a harder toss.

## Level 3, *Two hoops, one trail* (`school`, `grownup`)

Defined 2026-12-01, the first of the *Later* items: two constraints on one toss. Built 2026-12-01 ([PR #2599](https://github.com/rjdunlap/neo/pull/2599)).

**Why four tosses.** The trails never cross: the radius at a fixed angle, `v² / (1 + (v² − 1) cos θ)`, has derivative `(1 − cos θ) / D² ≥ 0` in `v²`, so at every angle a faster toss is never closer in. A hoop therefore passes a run of neighbouring speeds, and two hoops pass the overlap of two runs, which is also a run. With three buttons, one finisher and each hoop passing two tosses, the finisher is always the middle button, which is level 1's answer again; and a hoop that passes the target alone makes the other hoop do nothing. So level 3 has **four** tosses, and the finisher is the second or the third button, seeded.

**The tosses** (all go round and come back; level 3's own `TOSSES` entry, speed order): **0.80, 0.87, 0.94, 1.00**. The 0.87 and 1.00 tosses are level 2's middle-dip and round. The closest approach is 0.471 for the softest (`v² / (2 − v²)`, well clear of R = 0.25); the fastest is the circle, so nothing nears the edge.

**The hoops.** Each garden has two hoops on one trail: a **near** hoop at a seeded 105° or 120° and a **far** hoop at a seeded 240° or 255° (120° to 150° apart, one in each half of the turn). Each hoop straddles two neighbouring trails: its centre `rh` is the mean of those two tosses' formula radii at its angle, computed in `logic.ts`, never typed in, and its half-width is **0.14** (a level 3 field: level 2's built 0.08 is untouched). The finisher is the toss the two hoops share:

| Finisher | One hoop passes | The other passes |
| --- | --- | --- |
| 2nd (0.87) | 1st and 2nd | 2nd and 3rd |
| 3rd (0.94) | 2nd and 3rd | 3rd and 4th |

Which pair is near and which far is seeded, so there are four kinds of garden. **A round is two gardens**, one with each finisher, in seeded order; the direction is one per round, as in level 2.

**Radii and margins** (formula values; the 2000-step solver matches them within 2e-5 at every hoop angle, in both directions, and drift is under 2e-5):

| Angle | 0.80 | 0.87 | 0.94 | 1.00 | Hoop over 1st–2nd | over 2nd–3rd | over 3rd–4th |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 105°, 255° | 0.586 | 0.712 | 0.858 | 1.000 | centre 0.649, margin 0.069 | 0.785, 0.060 | 0.929, 0.069 |
| 120°, 240° | 0.542 | 0.675 | 0.835 | 1.000 | 0.609, 0.074 | 0.755, 0.060 | 0.918, 0.058 |

A margin is the smaller of how far the two passing trails sit inside the hoop's edge and how far the nearest other trail sits outside it. The worst is **0.058** model units, about 14 logical units (7 CSS pixels) at the upright phone's scale of 246 units per model unit; neighbouring trails are at least 0.127 apart (about 31 units). A sweep of four-toss menus (2026-12-01, half-widths 0.08, 0.10, 0.12 and 0.14) found margins of about half the half-width at best; 0.14 with these four speeds was the widest that keeps the circle in the menu.

**The screen.** Four toss buttons of **130** units at a pitch of 150, level 3 only (levels 1–2 keep 150): upright in a row below the garden, centred right of the guide's corner as now; sideways in a column. A scratch check of `uprightProblems` at the 100-unit floor found no problem at every upright view, the 768 × 1024 minimum and both sideways views. The marks are one to four swooshes, each with its own trail colour (a fourth colour from `palette.ts`). The definition's "the buttons never shrink" reads, for level 3, "the buttons never scale with the view". A hoop is drawn as a gate across the trail band, about 69 units wide on the phone.

**Free tries and words.** `judge` answers `through` only when both hoops pass. Because the trails never cross, a toss that misses is inside every hoop it misses, or wide of every hoop it misses, never one of each, so one line always points one way. Each is `ctx.say`, no boing, `misses` 0:

- Through one hoop, inside the other: "Through one hoop, but inside the other. A harder toss stays wider."
- Through one hoop, wide of the other: "Through one hoop, but wide of the other. A softer toss dips closer."
- Inside both: "Inside both hoops. Try a harder toss." Wide of both: "Wide of both hoops. Try a softer toss."
- The instruction for level 3: "Toss the pod so one trail goes through both hoops." The hint (pause sheet, at most one per garden) glows the finisher and says "This toss goes through both hoops."

Trails from the first garden stay faint into the second, so she can read the second garden's finisher from them.

**Registration and help.** `LEVELS` becomes `school: { min: 1, max: 3 }`, `grownup: { min: 1, max: 3 }`; `describeLevel` 3 "Two hoops, one trail: find the toss that goes through both". A how-to card line for level 3; `autotouch()` at level 3 tosses the first button (a free try), then the finisher. No save, land or band change.

**Rule tests** (`logic.test.ts`), added to the existing ones:

- The four level 3 tosses go round at 2000 and 4000 steps, with drift under 1e-3, and the closest approach above 0.45.
- Monotonic trails: at every hoop angle the four solver radii rise with speed.
- Every seeded level 3 garden (both directions, both finishers, both pair placements, every angle) has exactly one toss passing both hoops, it is the 2nd or 3rd button, each hoop passes exactly two tosses, and the hint names the finisher.
- Margins: every hoop's passing trails at least 0.05 inside its edge and every other trail at least 0.05 outside, at 2000 and 4000 steps.
- Each level 3 round has one garden per finisher; two seeds give different orders or angles.
- The free-try direction: for every non-finisher, its misses are all inside or all wide, and the spoken line matches.
- `upright.test.ts`: the four 130-unit buttons pass `uprightProblems(…, 100)` at every upright and sideways view and stay clear of the garden's edge.

**Check tier for the build:** a new interaction on an existing game (four buttons, two hoops): typecheck, unit tests, one filtered scripted play of level 3 (a free wrong toss, one hint), one upright phone screenshot, `fingerdemo` at 3; `npm run build` is not needed unless shared files change.

## Level 4, *Speed slider* (`grownup`)

This **`grownup`-only** rung uses a continuous toss-speed slider with a stated tolerance band in place of the preset buttons. The game stays in Tinker Lab. One same-game build batch: the model and tests, the slider layout/art/playback, then voice, how-to card, ghost finger and play.

**Fun action and purpose:** instead of tapping one of three or four preset toss buttons, the player dials in a launch speed `v` (`0.50` to `1.50` in `0.01` steps) on a slider, nudges by `0.01` with `−` / `+` if wanted, and presses **Toss**. Every speed across `0.50..1.50` runs the exact same velocity Verlet solver (`flightSpeed(v, dir)`). Below `0.64`, the pod falls onto the world and grows a flower; from `0.64` to `1.08`, it loops all the way round and returns to the basket — dipping close below `1.00`, holding the circle at `1.00`, and swinging **wider** than `1.00` for `1.01..1.08`; from `1.09` up, it leaves the garden past `EDGE_R = 1.4` (`v >= √2 ≈ 1.414` is unbound). The player reads previous trails and brackets the hoop's gate into its passing speed band. No fuel, countdowns, timers or extra bodies.

### The model (`logic.ts`)

Levels 1–3 keep their `TOSSES` buttons unchanged. Level 4 adds continuous slider constants and helpers using the same Verlet integrator:

- **Constants:**
  - `V_MIN = 0.50`, `V_MAX = 1.50`, `V_STEP = 0.01` (101 discrete slider speeds, rounded to integer hundredths `Math.round(v * 100) / 100`), `V_START = 0.60`.
  - **`HOOP_HALF_4 = 0.06`** (model units in radius, tighter than levels 1–2's `0.08` and level 3's `0.14`).
- **Solver (`flightSpeed(v, dir, stepsPerCircle = STEPS_PER_CIRCLE)`):** runs the existing velocity Verlet loop (`WORLD_R = 0.25`, `EDGE_R = 1.4`, `dt = 2π / stepsPerCircle`, limit `1.5 * stepsPerCircle`) for any speed `v`, memoised by `${Math.round(v * 100)}:${dir}:${stepsPerCircle}`. `flight(toss, dir, stepsPerCircle)` delegates to `flightSpeed(SPEED[toss], dir, stepsPerCircle)` so the loop is never duplicated.
- **Verification across `0.50..1.50` at 2000 and 4000 steps** (scratch run 2026-12-04):
  - `0.50..0.63` → `'landed'` (`r <= 0.25`); `0.64..1.08` → `'round'` (far-side `r(180°)` spans `0.2575` at `0.64` to `1.3992` at `1.08`); `1.09..1.50` → `'away'` (`r >= 1.4`).
  - Zero `'limit'` endings and identical endings at 2000 and 4000 steps for all 101 speeds; energy drift `< 1e-3` everywhere.
- **Tolerance band & judgement:**
  - `judgeSpeed(garden, v, dir)` runs `flightSpeed(v, dir)`; returns `f.ending` if `!== 'round'`, else `passHoop(f, garden.hoops[0])` (`'through' | 'inside' | 'wide'`).
  - `speedBand(hoop, dir = 1)` scans all 101 discrete speeds in `[V_MIN, V_MAX]` and returns `{ min, max, speeds }` where `f.ending === 'round'` and `passHoop(f, hoop) === 'through'`. Because `r(θ)` is strictly increasing in `v` for bound orbits, the passing speeds always form one contiguous interval `[min, max]`.
  - `hintSpeed(garden)` returns `garden.targetSpeed` (always inside `speedBand(garden.hoops[0])`).
- **Targets and stated tolerance bands (`HOOP_HALF_4 = 0.06`):**

  | Regime | Target speeds | Angles | Hoop `rh` range | Passing speed band width |
  | --- | --- | --- | --- | --- |
  | Deep dip | `0.72`, `0.78` | `120°..240°` | `0.350..0.509` | `7–9` steps (`[0.68..0.76]`, `[0.75..0.81]`) |
  | Gentle dip | `0.85`, `0.92` | `120°..240°` | `0.566..0.786` | `5–6` steps (`[0.82..0.87]`, `[0.90..0.94]`) |
  | Circle / wide | `1.00`, `1.04` | `120°..240°` | `1.000..1.178` | `3–4` steps (`[0.98..1.01]` / `[0.99..1.01]`, `[1.03..1.05]`) |

  Checked across all 30 `(targetV, angle)` pairs (`[0.72, 0.78, 0.85, 0.92, 1.00, 1.04]` × `[120°, 150°, 180°, 210°, 240°]`): `radiusAt` matches `formulaR` within `2e-5`, and the passing `[min..max]` set is identical at 2000 and 4000 steps. The three regimes' passing bands are disjoint (`<= 0.81`, `0.82..0.94`, `>= 0.98`), so a garden's previous winning speed never sits inside the next garden's band.
- **Round structure (`makeRound(4, rng)`):**
  - One seeded `dir` (`1 | -1`) per round.
  - **Three gardens** per round: one picked from each regime (`[0.72, 0.78]`, `[0.85, 0.92]`, `[1.00, 1.04]`) in seeded order (`rng.shuffle`), at three **distinct** seeded angles drawn from `[120°, 150°, 180°, 210°, 240°]`. Each hoop has `{ theta, r: formulaR(targetSpeed, theta), half: HOOP_HALF_4 }`.

### Controls, screen and trails (`layout.ts`, `art.ts`, `game.ts`)

- **Controls:**
  - **Speed slider:** `88 × 88` handle moved with `draggable(..., { lift: 0, ... })` constrained to the track, plus `onTap` along the track to jump directly to any `0.01` step. Non-interactive tick marks at `0.50`, `0.75`, `1.00`, `1.25`, `1.50` and a crisp numeric speed readout pill (`0.xx`, plus `±0.06 hoop` badge).
  - **`−` and `+` nudge buttons (`84 × 84`):** step the slider by `∓0.01` so thumb lift never spoils a precise `1.00` or `1.04` setting.
  - **`Toss` button (`180 × 104`):** launches the seed pod at the current slider speed (`v`).
  - Garden 0 starts at `V_START = 0.60`; gardens 1–2 keep the player's last speed so they adjust directly from the faint trails already on screen.
- **Layout (`sliderLayout(view)`):** every target is at least `84` logical units (well over `grownup`'s `64`-unit floor and `42.7` CSS px on a `390 × 844` phone), clear of `Home and help` (`0..115, 0..210`), `the guide` (`0..150, h - 170..h`), and the garden circle (`EDGE_R * scale >= 280 > 200` on all views):
  - **Upright (`view.h > view.w`):** horizontal slider at `sliderY = view.h - 230` (`x0 = 84` to `x1 = view.w - 84`, `600` units wide on `768` = `6.0` units per `0.01` step); bottom action row at `rowY = view.h - 76` right of the guide (`−` at `x = 212`, `Toss` at `(170 + view.w - 24) / 2 = 457`, `+` at `view.w - 66`); garden centred in `top = 40` to `bottom = sliderY - 94` (`radius = 330` on `768 × 1024`, `364` on taller phones).
  - **Sideways (`view.w >= view.h`):** right control column (`sliderX = view.w - 152`), vertical slider from `y = 420` (`0.50`) to `y = 100` (`1.50`), readout pill above at `y = 42`, `−` and `+` at `(sliderX ± 60, 524)`, `Toss` at `(sliderX, 656)`; garden left (`left = 130`, `right = view.w - 300`, `radius = 297` on `1024 × 768`).
- **Trails:** keep up to the **4** most recent live trails in the current garden (cycling four distinct palette swatches; the latest at `0.9` alpha, older ones at `0.45`, destroying trails older than 4). On finishing a garden, its winning trail moves to `faint` (`0.35` alpha) for comparison in the next garden.

### Free tries, hints, words and registration

- **Free tries and hints (`misses` always `0`, at most 1 hint per garden):**
  - Any toss outside the hoop gets no boing and no miss (`misses = 0`), and plays the existing directional line (`orbit-garden.landed`, `orbit-garden.away`, `orbit-garden.inside`, `orbit-garden.wide`).
  - `Show a hint` glows the exact passing `[band.min, band.max]` segment on the slider track (drawn from `speedBand(here.hoops[0], plan.dir)`), counts at most once per garden, and says `orbit-garden.hint.4`.
- **Voice (`voice.ts`, `orbit-garden.*` device speech):**
  - `orbit-garden.start.4`: `"Slide to pick a toss speed, then press Toss to send the pod through the hoop."`
  - `orbit-garden.next.4`: `"A new hoop! Adjust the speed and toss again."`
  - `orbit-garden.hint.4`: `"Try a speed inside the glowing band on the slider."`
- **Registration & help (`index.ts`, `howto.ts`, `game.ts`):**
  - `LEVELS` becomes `{ school: { min: 1, max: 3 }, grownup: { min: 1, max: 4 } }`. `describeLevel(4)`: `"Speed slider: dial in a toss speed that sweeps through the hoop"`.
  - `howto.ts`: level 3's step gets `to: 3`; add `{ from: 4, text: 'Slide or nudge − / + to pick a speed, then tap Toss. The hoop gate is ±0.06 wide.' }`, level 4 finish `{ from: 4, text: 'The round ends after the third hoop.' }`, and note `{ from: 4, text: 'Every toss is a free try, never a mistake. Show a hint glows the passing speed band on the slider.' }`.
  - `autotouch()` at level 4: on garden 0, if no toss has been made yet at `V_START = 0.60`, taps `Toss` once (a free landed try), then moves the slider to `hintSpeed(here)` (tapping the track / nudging) and taps `Toss`; on gardens 1–2, moves to `hintSpeed(here)` and taps `Toss`. `showMove()` taps `Toss` when already in `speedBand`, else moves to `hintSpeed(here)`.
- **Rule & layout tests (`logic.test.ts`, `upright.test.ts`, `grownup-thumbs.test.ts`):**
  - All 101 speeds `0.50..1.50` have identical endings (`landed` for `0.50..0.63`, `round` for `0.64..1.08`, `away` for `1.09..1.50`) at 2000 and 4000 steps, zero `'limit'`, energy drift `< 1e-3`.
  - For every `(targetV, angle)` in the 3 regimes × 5 angles: `speedBand` is contiguous, matches at 2000 and 4000 steps, has width `>= 3` ticks, and contains `targetV`.
  - Across 120 seeds of `makeRound(4, rng)`: 3 gardens, one per regime, 3 distinct angles, disjoint passing bands across gardens, `hintSpeed` finishes every garden (`judgeSpeed === 'through'`), and `V_START = 0.60` never sits in any garden's band.
  - `upright.test.ts` & `grownup-thumbs.test.ts`: `sliderLayout(v)` passes `uprightProblems(v, targets, 64)` (all targets `>= 84`) and `EDGE_R * scale > 200` on every view in `UPRIGHT_VIEWS`, `minimum`, `sideways`, and `wide`.
- **Check tier for the build:** new interaction on an existing game (slider + nudge + Toss): `npm run typecheck`, unit tests (`orbit-garden` + `grownup-thumbs`), one filtered scripted play of level 4 (free try, hint glow, finish), one upright phone screenshot, `fingerdemo` at `FINGER_ONLY=orbit-garden FINGER_LEVELS=4 FINGER_BAND=grownup`; `npm run build` not needed unless shared files change.

## How she plays

- **The scene:** the round garden world in the middle, the edge as a soft dotted ring, the basket above it with the pet, and the hoop. Three large toss buttons, each a hand with one, two or three swoosh marks and a swatch of its trail colour. Touch-down presses the button and the pet winds up at once; the pod flies on release.
- **Playback:** model time plays at one circle per 5 seconds. Each toss leaves a trail in its own colour; tossing the same button again redraws its trail. A landed pod leaves a flower (cleared with the round); an away pod drifts off the edge and a new pod appears in the basket. Near the world the pod visibly speeds up, which is the model's own behaviour, not an effect.
- **Every toss is a free trial.** AGENTS: experimental predictions are never wrong answers. A toss that lands, leaves or misses the hoop is not a miss, gets no boing, and gets a spoken line saying what happened and which way to change (soft landed: "a harder toss"; hard left: "a softer toss"; level 2's loop outside the hoop: "a softer toss dips closer", inside: "a harder toss stays wider"). So `misses` is always 0, as in Planet Hop, and smooth rounds step up; at two levels, that only means a school player moves to level 2.
- **Hints:** Show a hint (the pause sheet) makes the finishing toss glow and says why. One hint, at most one per garden. Nothing glows on its own, since there are no misses.
- **Finish:** a garden ends when a trail passes the hoop and the pod drops back into the basket; the pet cheers. Level 1 then calls `ctx.finish({ misses: 0, hints })`; level 2 does so after the third garden. One sticker per round.
- **Replay:** the seeded direction, hoop angle and (level 2) hoop order. The tosses and the model never change.

## Words, screen, registration

- **Words:** prefix `orbit.`, **outside `PREFIXES`** in `scripts/voice-clips/clips.mjs` (device speech; no clip rendering in the build). The instruction (`ctx.instruct`): "Toss the pod so it goes all the way round, through the hoop." Results by `ctx.say`. Grown-up wording names it a toy model of a pull toward the centre; no real planet, spacecraft, crew or claim about real orbits beyond that.
- **Screen:** school targets at least 100 logical units in both orientations; the pet's corner stays clear. Upright phone first: the garden in the top part, the three buttons in a row below. Sideways: the garden left, the buttons in a column right. The garden scales with the view; the buttons never shrink.
- **Registration:** `region` Tinker Lab; `challenge` science; skills forces, models, cause and effect; `BandLevels` `school: { min: 1, max: 2 }`, `grownup: { min: 1, max: 2 }`; `describeLevel` 1 "Soft, middle or hard: which toss goes all the way round?", 2 "Three hoops: dip closer or stay wider". A how-to card, a ghost finger (`autotouch()`: level 1 tosses soft, then hard, then middle; level 2 reads the hoop and tosses the right button), and the game page. Music plays; nothing is made by her.
- **Off-screen:** a talk prompt only ("What would the pod do if the world pulled less?"). No physical demonstration is drafted; the study's reviewer rule for practical cards still applies.

## Rule tests (`logic.test.ts`)

- **Endings:** soft lands, middle and the level 2 tosses go round, hard leaves, at 2000 steps and again at 4000 (convergence of the ending).
- **Accuracy:** every loop's far-side radius is within 1e-3 of `v² / (2 − v²)`, and the soft landing angle and hard exit angle are within 2° of the formula's 76.2° and 57.9°, at 2000 and at 4000 steps.
- **Energy:** drift over every trail under 1e-3 of its starting energy; the hard toss's energy is above 0.
- **Repeatability:** two calls with the same toss return identical trails.
- **Margins:** the soft toss's closest formula approach is at least 0.1 inside R, and the hard toss's energy at least 0.25 above 0. The middle toss stays within 1e-3 of r = 1. Each level 2 non-target trail is at least 0.16 from its hoop.
- **Reachability:** every authored garden (both directions, every hoop angle and order) has exactly one finishing toss, and following the hint finishes it.
- **The return:** a round trail's interpolated end is the start, within 1e-6.

**Check tier for the build:** new game: typecheck, unit tests, one filtered scripted play of levels 1 and 2 (a free wrong toss in each, one hint), one upright phone screenshot, `fingerdemo`, and `npm run build` (registration and lands change).

## Level 5, *Two worlds, one toss* (school, grown-up)

One shared toss button starts two seed pods at the same speed and starting height. Watch a weaker-pull garden and a stronger-pull garden side by side. Find which pod goes all the way round, then try another speed to see whether the result changes. The worlds have the same size and are separate copies of the experiment. Each pod feels only its own world's pull. Tinker Lab keeps the existing game. School plays levels `[1, 2, 3, 5]` through `BandLevels.order`; grown-up plays `1..5`. Level 4 remains the grown-up slider. Use level 5's own description, "Two worlds, one toss: compare what goes round."

### Two gardens to compare

Each row below is a preset shared toss. The two boards appear in this order so the first shows a result changing with pull and the second shows that both can go round. Within each board, place the three buttons softest to hardest, with one, two or three swooshes. Seed the direction and which side shows the weaker pull once per round. Hold both steady across both boards. The outcomes below follow world identity when its position swaps.

| Board | Toss | Shared speed | Weaker pull | Stronger pull |
| --- | --- | --- | --- | --- |
| 1 | Soft | 0.45 | Lands | Lands |
| 1 | Middle | 0.64 | Goes round | Lands |
| 1 | Hard | 1.20 | Leaves the garden | Goes round |
| 2 | Soft | 0.48 | Lands | Lands |
| 2 | Middle | 0.82 | Goes round | Goes round |
| 2 | Hard | 1.26 | Leaves the garden | Goes round |

- All tosses are free experiments. Invite the player to guess which pod will go round before tapping. Any order counts, and repeats replay both paths without advancing progress twice. Lock the controls during flight playback, wait for both outcomes, then restore input. Keep the latest trail and ending on each world until the next launch or board change. Mark which toss buttons have been tried.
- After all three paired flights finish on a board, reveal **Next garden**, then **Finish** on the last board. The player can replay any toss before moving on. Finish once through `ctx.finish({ misses: 0, hints })` after the player taps **Finish**. One sticker, including with help.
- Show a hint glows one untried toss in order middle, hard, soft and speaks an invitation. Once all three are tried, point to the advance button instead. Count the first displayed hint per board at most once. Time spent watching carries no penalty.
- The introductory line says one toss sends both pods, names which side has the weaker pull and invites the player to see which pod goes all the way round. Group matching results ("Both pods went all the way round") and name both sides on a split ("On the world with the weaker pull, it went round. On the world with the stronger pull, it landed"). Keep the same outcome icons and words across trials. The how-to card shows the shared toss and paired trails. The ghost finger tries each button on both boards and taps the two advance buttons.
- All comparison progress is round-local. No new saved field, hoop, slider, fuel, timer, or interacting bodies.

### Model and playback

Keep radius `0.25`, start `(0, 1)`, and edge `1.4` on both boards. Give the weaker world `μ = GM = 0.64` and the stronger world `μ = 1.44` in model units. Each world uses inverse-square acceleration toward its own centre. At the same starting distance, the circular speed is `√μ`, so the same absolute sideways speed can produce two different paths. The labelled edge is a screen boundary. Here every flight that crosses it also has positive energy. Explain the visible outcome as "left the garden." Background on sideways motion and central pull comes from [NASA's orbit explainer](https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-an-orbit/) and the circular-speed derivation in [NASA's orbit workbook](https://www.nasa.gov/wp-content/uploads/2023/09/nw-10182021.pdf#page=7). The two worlds and speeds are authored for the toy model.

Reuse the same velocity Verlet path loop. Solve in its existing `GM = 1` units with exact normalized speed `u = v / √μ` and translate playback time with `t_model = t_solver / √μ`. A simultaneous start and one model clock preserve the timing difference. Use the existing five playback seconds per `2π` model time. Keep each completed pod at its ending while the other finishes. Preserve level 4's hundredth-step rounding for its slider helper. The comparison path must bypass that rounding and cache by exact solver speed, direction and step resolution. Keep the existing step bound in normalized units and the existing basket interpolation. The far-side radius for a bound path is `u² / (2 − u²)`. Analytic and solver probes agree on all listed outcomes. The closest returning path's far-side clearance from either edge is over `0.05`, and the longest flight lasts under seven playback seconds.

### Layout and build checks

Keep the pair side by side upright and sideways. Use one drawing scale for both worlds. As a layout starting point, split `x = 136..w−24` into two equal panels with a 24-unit gap. Fit the two edge circles between `y = 108` and `h−464`, with room for labels 30 units above each circle and ending icons 22 units below each circle. Give the worlds distinct pull marks as well as colour so the player can match labels to trails. This keeps the results above the shell’s caption bubble on short views. Centre one control row in `x = 168..w−24` at `y = h−88`: three `116 × 116` toss targets and a reserved `180 × 116` advance target, with 16-unit gaps. Keep the toss positions fixed when the advance button appears. Keep the selected toss, tried markers, trails, both endings and the advance state through resize. Use touch-down feedback and the existing tap handling.

- Rule tests assert all 12 speed/pull outcomes in both directions at 2000 and 4000 steps. Check return to the basket, analytic margins, positive exit energy, no solver-limit endings, normalized energy error below `1e-3`, and each flight under seven playback seconds on the shared clock. Verify the displayed outcome follows world identity after a swap.
- Exercise distinct-toss completion, replay, hints that lead to an untried toss or the advance button, and single finish. Check target clearance and the equal-size, separated world panels on `UPRIGHT_VIEWS`, minimum upright, short phone and sideways. Check the school order skips level 4 and the grown-up order retains it.
- New interaction tier. Run typecheck and unit tests, extend the filtered `orbitgarden` scripted play at `ORBIT_LEVELS=5` to cover the contrasting toss, a repeat, hint and finish, inspect one upright phone screenshot, and run `fingerdemo` at school level 5. Run the build if shared code or assets change.

## Level 6, *A second starting height* (school, grown-up)

Defined 2026-12-05. Claimed 2026-12-06 on `agy/orbit-garden-6`. One toss sends two pods sideways at the same speed from different heights above two identical garden copies. Compare the trails and see which pod comes all the way around. This follows level 5 by holding the world's pull and size fixed while varying the starting distance. At a lower starting distance, the pull is stronger and the speed for a circular path is higher. [NASA's catalog of satellite orbits](https://science.nasa.gov/earth/earth-observatory/catalog-of-earth-satellite-orbits/) gives the real-world context for the comparison.

Use one board. Seed the direction and the side that holds the lower basket once per round. Keep both throughout the trials. Show three shared toss buttons in speed order, with the existing swoosh marks. School plays `[1, 2, 3, 5, 6]` and grown-up plays `1..6`. Use the level description “A second starting height: compare a higher and a lower toss.”

| Toss | Shared speed | Higher basket (radius 1.00) | Lower basket (radius 0.60) |
| --- | --- | --- | --- |
| Soft | 0.45 | Lands | Lands |
| Middle | 0.70 | Goes round | Lands |
| Hard | 1.45 | Leaves the garden | Goes round |

- Open with “These worlds are identical. One basket is closer to its world. One toss sends both pods. Which pod will go all the way round?” Name the lower basket's current side. Put “Higher basket” and “Lower basket” over the panels and use the same basket art. Name the basket heights in split outcomes and group matching outcomes. Keep both completed trails and their results until the next toss.
- Tosses are free trials in any order. Wait for both flights before marking a toss tried, replaying or showing Finish. Repeats preserve progress. After three different tosses, reveal Finish in the reserved advance slot. Finish once through `ctx.finish({ misses: 0, hints })`. Count the first shown hint once. Highlight an untried toss in order middle, hard, soft, then highlight Finish. The preview shows the two starts and a shared toss. The ghost finger tries all three and taps Finish.
- Reuse the paired layout and progress rules from level 5. Draw the common centre and edge at the same scale on both panels, upright and sideways. Draw the basket and ready pod at their actual launch points. Reserve 49 units above and 37 below the edge for labels and results. Keep the three 116-unit square toss targets and the 180 × 116 Finish slot, with the same positions before and after Finish appears. Preserve labels, tried markers, trails, results and progress on rotation.

### Model and margins

Use the same world radius `0.25`, garden edge `1.40` and `GM = 1` on both panels. Launch from `(0, r₀)` with tangential velocity `(±v, 0)`. The exact path is `r(θ) = r₀q / (1 + (q − 1) cos θ)`, where `q = r₀v²`. The circular speed is `1 / √r₀`. At the opposite side, a bound path reaches radius `r₀q / (2 − q)`. The middle toss from the higher basket dips to about 0.325, leaving at least 0.074 units above the world. The hard toss from the lower basket reaches about 1.025, leaving at least 0.37 units inside the edge. The soft tosses and lower middle toss would pass below 0.15 on unimpeded paths, so each lands first. The higher hard toss leaves the edge with positive launch energy (0.05125).

Reuse the velocity Verlet loop with the existing fixed model step `2π / 2000` and 3000-step bound. Keep the same model clock and playback rate for both pods. The shorter flight holds its ending while the other finishes. Default the solver start radius to 1 and add it to the cache key. Full turns interpolate at the same angle and snap to the appropriate basket at `(0, r₀)`. Level 5 still applies its existing pull and playback normalization. The longest authored flight takes under 3.7 playback seconds.

### Build checks

- Probe all six height/speed combinations in both directions at 2000 and 4000 steps per reference circle. Check the table, round-trip endpoints, analytic clearances, positive energy for the one departure, energy drift below `1e-3`, and no solver-limit endings. Check that radius 1 reproduces the existing flight and that the lower launch uses its own cache entry. Verify that swapping panel sides preserves the outcomes by launch height.
- Exercise free tries, a repeat, a hint and a single Finish. Check the short phone, upright minimum, 390 × 844 portrait and landscape with captions. Keep at least 28 logical units between basket heights at the common scale. Use the existing comparison controls and caption clearances.
- New level on the existing interaction. Run typecheck, focused rules and layout tests, filtered `orbitgarden` scripted play (`ORBIT_LEVELS=6`) with a repeat, hint, rotation and one sticker, one upright screenshot and `fingerdemo` at school level 6. Build if shared files or assets change.

## Later

Moving or extra bodies, fuel, timers and crew stay out.
