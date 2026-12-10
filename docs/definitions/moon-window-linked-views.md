# Moon Window, levels 5–6: Linked views (definition)

Defined 2026-11-29 as slice 3 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order), from its [first game's ladder](../deep-dives/subjects/space.md#a-first-games-ladder-moon-window) (the study's levels 4 *Our record* and 5 *Make this view*) and the [levels 1–3 definition](moon-window.md#what-comes-next). **Built 2026-11-29 ([PR #2517](https://github.com/rjdunlap/neo/pull/2517));** what was built and the two choices made while building are on the [game page](../games/moon-window.md#design-notes).

**IDs.** The study numbered these 4 and 5, but level 4 is now lap's *Big window* (2026-11-13, PR #1621). They take the next free IDs, **5** and **6**; no saved level or pin moves.

**Fun action and purpose.** Level 5: a strip of Moon pictures, some days apart, has one empty frame; she picks the card that belongs there. Level 6: a picture of the Earth with the Sun's light coming from one side; she moves the Moon round its path and watches the window show how the Moon looks from Earth, until it shows the asked-for Moon. The learning purpose is **using the order of a record** (level 5) and **linking where the Moon is to how it looks from Earth** (level 6), after [NGSS 1-ESS1-1](https://www.nextgenscience.org/pe/1-ess1-1-earths-place-universe) (patterns) and the system-and-observer models of [MS-ESS1-1](https://www.nextgenscience.org/pe/ms-ess1-1-earths-place-universe), at an early-school size. A right card or a right stop proves it in this toy, not that she understands phases.

## Astronomy source check (2026-11-29)

The [2026-10-23 decision](../deep-dives/subjects/space.md#decisions-for-the-developer) gave the phase geometry, orientation and labels to the building session's check against cited sources, in place of a named reviewer. This session opened [NASA's Moon phases page](https://science.nasa.gov/moon/moon-phases/) and [NASA's Moon questions](https://science.nasa.gov/moon/top-moon-questions/) on 2026-11-29. What they say, and what the toy does with it:

| Source says | The toy |
| --- | --- |
| Moonlight is reflected sunlight; "our perspective on the half-lit Moon changes as the Moon orbits Earth" | In the orbit picture the Moon's Sun-facing half is always lit, at every stop. Only the window's view changes |
| The cycle repeats about every 29.5 days | Eight stops, about 3.7 days apart, unchanged from levels 1–3. Spoken as "some days later", never a number of days |
| Earth's shadow affects our view only during a lunar eclipse | No shadow wedge is drawn. Eclipses stay in Moon Window 9–10 (renumbered 2026-11-30; [astronomy study](../deep-dives/subjects/astronomy.md)) |
| At new Moon the unlit side faces Earth, and the Moon is in the same part of the sky as the Sun | At stop 0 the Moon sits between Earth and the Sun in the orbit picture and the window shows sky only |
| From the Northern Hemisphere the waning crescent is lit on the left; from the Southern, on the right | The fixed model-up convention (lit on the right as it fills) is the Northern Hemisphere's. No line says everyone sees it so; the grown-ups' note says the south sees it flipped. No level asks which side is lit |

The lit fraction stays `(1 − cos theta) / 2` with `theta` the Moon's angle from the Sun direction (the distant-light, sphere-and-observer geometry the study chose), and the window's drawing stays `moonShape`. A real educator's reading is still welcome; nothing here claims one happened.

## The model (`logic.ts`)

Unchanged from [levels 1–3](moon-window.md#the-model-logicts): stops `k = 0..7`, `theta = k × 45°`, `lit(k)`, `later(k)`, `moonShape(k, r)`. Added:

- **Orbit picture geometry** (`orbitPoint(k, R)`): the orbit is seen from above the Earth's north pole, the Sun's light comes from the right (+x), and stop `k` sits at angle `theta` counterclockwise from +x: `{ x: R cos theta, y: −R sin theta }` in screen units (y down). So stop 0 is on the Sun's side, stop 2 above the Earth, stop 4 on the far side, stop 6 below. Going forward in time is counterclockwise, as the real Moon goes seen from the north. Each Moon in the picture is drawn as a disk with its **right half lit**, always, whatever the stop.
- **The window links to the picture**: the window shows `moonShape(k)` for the stop the Moon is at. A dashed sight line runs from the Earth to the Moon in the picture and on to the window's frame.
- **Mirror twins**: stops `k` and `8 − k` (1 and 7, 2 and 6, 3 and 5) light the same amount on opposite sides. Under the convention their looks differ only by side, so no level 5 or 6 choice ever hinges on them (below).

## Level 5, *Our record*

**What she does.** A strip of **five** frames along the top shows five views in model order, some days apart, left to right, with one frame empty and marked with a soft question shape. Three Moon cards wait below. She taps the card that belongs in the empty frame; it flies there. Two strips make a round.

**Rules.**

- A strip is five consecutive stops `s, s+1, … s+4` (mod 8). The gap is the second, third or fourth frame (never the first or last), so both its neighbours are always shown. Wraparound is allowed: a strip may run most, full, most, half, slice, or slice, none, slice, half, most.
- The answer is the gap's stop `g`, drawn exactly as `moonShape(g)`; a gap at stop 0 is a card of sky only, which says "No Moon to see this time." when touched.
- The two other cards are stops whose lit amount differs from `lit(g)` by at least 0.3 (`differsEnough`). Never the mirror twin `8 − g`, never `g` itself, and the two distractors differ from each other. So the lit amount alone decides, and reading which side is lit is never needed. With the stop values (0, 0.15, 0.5, 0.85, 1) this always leaves at least three choices.
- Card order is seeded, and the answer is not in the same slot on both strips.
- **The first round is authored:** strip one is stops 1–5 (slice, half, ?, full, most) with the gap at stop 3 (most); cards most, slice, none. Strip two is stops 6–2 (half, slice, ?, slice, half) with the gap at stop 0 (sky only); cards full, none, most.
- `hintFor` returns the answer card.

**Free and never a miss.** Touching a strip frame replays its line. **Watch again** (a big pictured replay button, a curved arrow over the strip) plays the strip through the window from the first frame: the shutter dims and opens on each view with its line, and at the gap the window shows the question shape and the pet says "What goes here?". Taps during a flight or the replay are ignored.

**A miss** is a wrong card placed: it goes into the gap, does not fit (a soft boing, it slides back), and the pet compares it with the neighbours: "This one has {has}. Before it came {before}, and after it came {after}." One miss per wrong card per strip; the same wrong card again is ignored. After two misses only the answer is left, so it glows and that counts **no hint**. Show a hint on the pause sheet, before two misses, glows the answer and counts one hint per strip. This is AGENTS' "glow after two misses" taken literally, with three cards.

**Finish.** After the second strip is whole, the strip lights frame by frame once and `ctx.finish({ misses, hints })`.

## Level 6, *Make this view*

**What she does.** The orbit picture: the Earth in the middle, a soft band of sunlight coming in from the right edge with three big arrows, and the Moon on its path. A **request card** shows a Moon look ("Make the window show this Moon."). Three large stops on the path are open, each a pale ring. She taps a stop: the Moon glides forward along the path to it (counterclockwise, passing any stops between, the window turning through each), and the window shows how it looks from Earth there. When she thinks it matches, she presses the **Check** button (the request card's picture with a tick). Three boards make a round.

**Rules.**

- A board is three open stops and a target look `t` in 1–7 (never stop 0: "make no Moon" is not asked). Exactly one open stop is `t`. The other two differ from `lit(t)` by at least 0.3 and are never `8 − t`, so the amount alone decides and the side is never needed, as at level 5. The Moon starts each board at an open stop that is not the answer.
- **Boards 1 and 2, window open:** the window shows the look at every stop she moves to, so she watches the link.
- **Board 3, predict:** the window's shutter stays closed while she moves; Check opens it. A miss closes it again for the next try.
- **The first round is authored:** board 1, stops 0, 2, 4, target full (stop 4), the Moon starting at 0. Board 2, stops 1, 2, 4, target half (stop 2), starting at 4. Board 3 (predict), stops 0, 3, 6, target most (stop 3), starting at 6. Seeded boards follow the rules; the answer's place on the path varies, and no two boards in a round share a target.
- `hintFor` returns the answer stop (and Check once the Moon is there).

**Free and never a miss.** Moving the Moon, any number of times; touching the request card (it says the request again); touching the Earth or the sunlight (a line: "The Sun lights half of the Moon all the time."). After a right check, **Go round** (the pictured replay) sends the Moon once round the whole path from where it is, the window following through all eight stops with their lines, and back; it is free, also offered on the finish.

**A miss** is Check with the Moon at a wrong stop. The window opens (board 3) beside the request card, both glow their lit part, and the pet says "From here it has {has}. We want {want}." One miss per wrong stop per board; Check again at the same wrong stop is ignored. After two misses only one open stop is left: it glows, counting **no hint**. Show a hint before that glows the answer stop and counts one hint per board.

**Finish.** After the third board, the sunlight arrows pulse once and `ctx.finish({ misses, hints })`.

## Words

Lines under new prefixes `moonwindow5.` and `moonwindow6.` (added to `PREFIXES` in `scripts/voice-clips/clips.mjs` on 2026-12-10, so the slot-free lines play as rendered clips): `moonwindow5.instruct` ("Which Moon goes in the empty frame?"), `moonwindow5.gap` ("What goes here?"), `moonwindow5.miss` (`{has}`, `{before}`, `{after}`), `moonwindow5.done`; `moonwindow6.instruct` ("Move the Moon until the window shows this Moon."), `moonwindow6.predict` ("The window is shut. Where will the Moon look like this?"), `moonwindow6.sun` ("The Sun lights half of the Moon all the time."), `moonwindow6.miss` (`{has}`, `{want}`), `moonwindow6.right` ("From Earth, it looks just like that."), `moonwindow6.done`. View lines reuse `moonwindow.view.*`. Level 6 is where "Sun" and "Earth" first appear; "phase", "waxing", "waning", "crescent", "gibbous", "orbit" and "because" stay out, and nothing says the Earth's shadow does anything.

## Bands and levels

| Level | Name | Bands | Round |
| --- | --- | --- | --- |
| 5 | **Our record** | pre-K, school | Two strips |
| 6 | **Make this view** | school | Three boards |

`LEVELS`: lap and toddler and preschool unchanged; pre-K `{ min: 3, max: 5, order: [3, 5] }`; **school `{ min: 5, max: 6, order: [5, 6] }`** (new: Moon Window joins school). Level 4 stays lap only. The land test decides whether Tinker Lab's school page still fits; a full page pages, it does not shrink.

Adaptation is the ordinary rule. Both levels can be missed, so a smooth round means something in this toy.

## Screen

Upright first (768 × 1024 design area), then sideways (1024 × 768). `windowLayout(view, level)` grows a level 5 and level 6 shape, returning null rather than shrinking.

- **Level 5 upright:** the strip of five frames across the top (each at least 120 × 120, gaps 12), the window below it (at least 260), Watch again beside the window (at least 120), the three cards in a row below (at least 170 each). Sideways: strip along the top, window left, cards right.
- **Level 6 upright:** the orbit picture in the top half (path radius at least 170, so the eight places are 133 apart; each open stop's hit box at least 120), the window and the request card side by side below it (window at least 240, card at least 200), Check (at least 140) under them. Sideways: orbit left, window, card and Check right.
- Everything clears the home and help buttons and the guide's corner, at the four `lands.test.ts` views plus the upright phone view.

## Rule tests (`logic.test.ts`)

- **Orbit geometry:** `orbitPoint(0)` is on the Sun's side (+x) and `orbitPoint(4)` opposite; going from `k` to `later(k)` turns counterclockwise on screen; the stop 2 point is above the Earth.
- **Level 5, over 500 seeds:** two strips of five consecutive stops in model order (wraparound allowed); the gap is the second, third or fourth frame; exactly one card is the gap's stop; both distractors differ from it by at least 0.3, differ from each other, and are never its mirror twin; the answer's slot differs between the two strips. Placing the hint card fills the gap.
- **Level 6, over 500 seeds:** three boards, three open stops each, exactly one equal to the target; target never 0; distractors at least 0.3 away and never the mirror twin; the start stop is open and not the answer; targets differ across the round; board 3 is the predict board. Moving to `hintFor` and checking is right.
- **Authored first rounds** match the stories above.
- **Accounting:** level 5, wrong, same wrong again, other wrong, right counts two misses and no hint; Show a hint before any tap counts one hint and a second press nothing more. Level 6, moving freely counts nothing; Check at a wrong stop twice counts one miss; Go round counts nothing.
- **Layout:** the new shapes at every view: sizes, no overlaps, corners clear, inside `view`.

## Ghost finger, how-to card, registration

- **Ghost finger:** level 5 taps Watch again once, then the answer card; level 6 taps the answer stop, then Check, then Go round once on the finish.
- **How-to card** steps: "Tap the Moon that belongs in the empty frame" `{ from: 5, to: 5 }`; "Tap a place on the Moon's path, then Check when the window shows the asked-for Moon" `{ from: 6, to: 6 }`. Notes: "The picture is seen from above the Earth's north pole, with the Sun far off to the right. Where you live in the south, the Moon looks the other way round; no level asks which side is lit" `{ from: 6, to: 6 }`; "Moving the Moon and watching it go round are free; only Check can miss" `{ from: 6, to: 6 }`; "A wrong card is a miss; after two, the last card glows" `{ from: 5, to: 5 }`.
- **Descriptions:** level 5 "Our record: put the missing Moon back in a strip of five, two strips"; level 6 "Make this view: move the Moon round the Earth until the window shows the asked-for Moon, three boards".
- **Co-play** (school): one person moves the Moon, the other says what the window will show before it opens. **Off-screen** stays as levels 1–3.
- **Art:** code-drawn in `art.ts`: Earth (a small blue-green disk), the sunlight band and arrows, the path (dashed ring), the half-lit model Moon, the strip frames and question shape, paper cut-out with crayon outline ([ART-STYLE](../ART-STYLE.md)).

## Check tier

New levels with a new interaction (level 6's path and Check): typecheck, the rule tests above, one filtered scripted play at level 5 (one wrong card) and level 6 (one wrong Check, board 3 predict), one upright phone screenshot of each level, `fingerdemo` at 5 and 6. `npm run build` because the voice script, how-to and lands change.

## Later

Levels 7–8 (the study's 6 *Mend the model* and 7 *What could it be?*) were defined 2026-11-30 in [Notes and the model](moon-window-evidence.md), with [Observatory Files](observatory-files.md) as slice 5's chart case. That definition opens all eight places at levels 7–8, because their evidence is a side-free amount note; a level that asks which side is lit still waits for a level that names its observer's hemisphere.
