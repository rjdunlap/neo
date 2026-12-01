# Orbit Garden: the first path toy (definition)

Defined 2026-11-30 as slice 6 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order). The study asked for one fixed body, three authored launch choices, reversible trials, a finite trajectory, an exact finish, the solver and its tolerances, and the difference from Planet Hop. This file holds those, two buildable levels and the checks the build must pass. Built 2026-12-01 as [levels 1–2](../games/orbit-garden.md) ([PR #2586](https://github.com/rjdunlap/neo/pull/2586)).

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

Model units, fixed for every level:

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

## Later

Each needs its own definition (two hoops on one trail is [level 3](#level-3-two-hoops-one-trail-school-grownup), defined 2026-12-01): a grown-up slider of toss speed with a stated tolerance band in place of three buttons; comparing two worlds' pulls on the same toss; and a starting height other than 1. Moving or extra bodies, fuel, timers and crew stay out.
