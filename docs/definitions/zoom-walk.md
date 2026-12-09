# Zoom Walk, levels 1–3 (definition)

**Built:** levels 1–3 (2026-12-03) as defined; to build the galaxy or small stops, read “What comes next”. Deviations: on a short upright view such as an iPad 768x1024 the scene sits beside Home's column instead of below it; a bigger thing still coming into view is drawn as a pale peek; the mountain-to-Moon question says “tallest mountains”; the Everest model length 8.85 km is this definition's rounding of 8,848.86 m.

Defined 2026-12-02 from the notebook row in [IDEAS](../IDEAS.md#by-source), the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order) (slice 7, galaxy stops), the [cells-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order) (slice 6, small stops) and the [space study](../deep-dives/subjects/space.md)'s scale note. Docs only: no game, ID registration, voice line, save field or band exists yet. The figures below were source-checked in this session under the [October 23 content rule](../archive/DECISIONS-2026-10-23.md) (S1); the build re-reads the same sources before any line is spoken.

**Fun action and purpose:** a big slider along the bottom of the screen. At the left end an ant sits on a leaf, filling the view. She slides right and the view pulls back: the ant shrinks to a speck beside a grown-up's feet, the grown-up shrinks beside a blue whale, the whale beside the tallest mountain, and so on out to the Moon, the Earth and the Sun. She taps whatever is in view to hear its name and how it compares with the thing before it. Later she guesses how many of a smaller thing would fit along a bigger one, then counts it for real. The learning purpose is **things in the world differ in size by very different amounts**: some neighbours are a few times bigger, some tens of times, some hundreds, and a picture drawn on a card cannot show which. A correct answer proves a correct answer in this toy; it is not evidence of a feel for powers of ten.

## Identity and overlap

- **Size Parade** (Puzzle Peaks) compares and orders made-up friends who are visible side by side at one scale. Zoom Walk never orders cards; its one control changes the **scale of the view**, and its question is *how many times* bigger, across real things too different to show at once. Different action and different learning, so a new game.
- **Puddle Lens** (Bubble Beach) turns a lens dial over **one fixed sample** and asks how close is close enough. Zoom Walk is a **tour across many things**; it never asks how much magnification a question needs. The cells-microbes study's [decision 1](../deep-dives/subjects/cells-microbes.md#decisions-for-the-developer) keeps the two apart this way.
- **Particle Lens** (Matter, a proposal) is a dot model of solids, liquids and gases. Zoom Walk's stops are things and bodies, never particles; a later small stop may say a cell is far bigger than the particles, without drawing them at one scale.
- **Far Lights** (Tinker Lab) is about how bright a light *looks* with distance. Zoom Walk shows sizes only and never brightness.
- **Distances are out.** Following the [space study](../deep-dives/subjects/space.md), body sizes and orbital distances are separate views; levels 1–3 show sizes only. Where the Moon, Earth and Sun stand side by side, the screen and the pet say so ([below](#the-model-logicts)).

## The model (`logic.ts`)

**Seven stops, each a real thing with one model length** (longest dimension: height for a person or a mountain, length for the ant and the whale, width for the round bodies). Model lengths are rounded figures inside each source's range; no number or unit is ever drawn or spoken.

| Stop | Thing | Model length | Source range (checked 2026-12-02) |
| --- | --- | --- | --- |
| 1 | A garden ant | 4 mm | Black garden ant worker 3.5–5 mm (GBIF species account; NatureSpot 3.4–5 mm) |
| 2 | A grown-up | 1.7 m | US adults' measured average height: men about 175 cm, women about 161 cm (CDC NCHS FastStats, NHANES 2021–2023) |
| 3 | A big blue whale | 27 m | Up to about 90 ft (27 m) in the North Atlantic and North Pacific, about 110 ft (33.5 m) in the Antarctic (NOAA Fisheries species page) |
| 4 | The tallest mountain | 8.85 km | Everest 8,848.86 m, the 2020 China–Nepal figure (Britannica; NPR, 8 December 2020) |
| 5 | The Moon | 3,475 km | Mean diameter about 3,475 km (NASA NSSDC Moon fact sheet; 3,474–3,476 km elsewhere) |
| 6 | The Earth | 12,742 km | Mean diameter 12,742 km, equatorial 12,756 km (NASA StarChild, HyperPhysics) |
| 7 | The Sun | 1,392,000 km | About 1.4 million km, "109 Earths" across (NASA Sun facts; NASA Goddard archive) |

**Neighbour ratios and their buckets.** `ratio(k) = length(k+1) / length(k)` for the six neighbour pairs, and `bucket(ratio)` is `few` (under 10), `tens` (10–99) or `hundreds` (100–999). Each pair's bucket holds at **both ends of its source range**, so no reasonable figure changes the answer:

| Pair | Model ratio | Range from the sources | Bucket | Spoken comparison |
| --- | --- | --- | --- | --- |
| ant → grown-up | 425 | 322–500 | hundreds | "A grown-up is as tall as hundreds of ants in a line." |
| grown-up → whale | 15.9 | 15.4–20.8 | tens | "A big blue whale is as long as fifteen to twenty grown-ups." |
| whale → mountain | 328 | 264–328 | hundreds | "The tallest mountain is as high as about three hundred blue whales." |
| mountain → Moon | 393 | 393 | hundreds | "The Moon is as wide as about four hundred of the tallest mountain." |
| Moon → Earth | 3.67 | 3.66–3.67 | few | "The Earth is almost four Moons wide." |
| Earth → Sun | 109 | 109 | hundreds | "The Sun is more than a hundred Earths wide." |

These six lines are the only size claims in levels 1–3. No line names a figure in units, "times ten", or a power of ten.

**The view.** The slider position `p` runs continuously from 1 to 7. Between stops the scale is interpolated in log length: `viewLength(p) = length(⌊p⌋)^(1−f) × length(⌈p⌉)^f`, where `f` is the fraction, so every stop gets the same slider travel however large the jump. The thing at the nearest stop is drawn at 60% of the scene's height; every other thing is drawn at `length / viewLength(p)` of that, on one shared ground line, left to right in stop order. A thing smaller than 4 units is drawn as a 4-unit dot with a thin ring, so she can still see it is there; a thing taller than the scene is drawn cropped at the top edge with a soft fade. Release snaps to the nearest stop.

**Side by side, not where they are.** From stop 5 the ground line becomes a dark band with the round bodies sitting on it side by side. A small dashed frame round them carries the picture of two arrows pointing apart, and on first arrival at stop 5 in a round the pet says "They're side by side to compare. Really, they're very far apart." Nothing in levels 1–3 shows or names a distance.

**The fit line** (levels 2–3): for a pair `(k, k+1)`, copies of thing `k` lay out along thing `k+1`'s length, one after another, over 1.5 s. For `few` each copy is drawn whole (four Moons across the Earth, the last one hanging past the edge); for `tens` and `hundreds` they are drawn as tiny copies, then as a fine ticked strip once each copy is under 4 units. The strip is never counted aloud; the spoken comparison carries the rounded number.

## Screen and controls

- **Slider:** a track at least 560 long with a handle **120** across, seven tick marks each with a tiny picture of its thing (no reading). `src/engine/drag.ts` move callbacks on the handle only; the track itself is also an `onTap` target that glides the handle to the tapped tick. Touch-down brightens the handle at once. Crossing a tick plays the next pentatonic step from `src/audio/notes.ts`, rising as she slides out and falling as she slides in.
- **Scene:** above the slider, at least 600 wide and 420 tall. Each thing in view has a touch area at least **120** across, centred on it whatever its drawn size; when two areas would overlap, only the nearer stop's thing and the one just below it are tappable.
- **Guess cards** (levels 2–3): three cards at least 180 × 120, each a picture rather than a word: one, two and three little rows of dots, read aloud as "a few", "tens" and "hundreds" on touch-down. Level 3 adds **Check** (120 × 120, a big tick).
- **Sideways** (`zoomLayout`, 1024 wide and wider): scene top-left, cards stacked in a column at the right, slider along the bottom right of the guide's corner.
- **Upright** (`upright: true`, 768 × 1024 up to 768 × 1700): the scene fills the top, the three cards in a row below it, Check beside the last card, the slider at the bottom clear of the guide's corner; taller views hang the block from the bottom with sky above. The game carries `upright: true` from its first build, since the phone is today's focus. At 390 × 844 a 120-unit handle is about 61 CSS pixels.
- **Sizing:** `zoomLayout(view, level)` returns **null** rather than give any target under the sizes above, a track under 560 or a scene under 600 × 420; the layout test fails then.
- **Pause sheet:** Start again and Show a hint (`Scene.pauseActions`).
- **Music:** the land's style keeps playing; she is not making music.

## Levels

| Level | Name | What she does | Round |
| --- | --- | --- | --- |
| 1 | **Slide out** | Slides from the ant to the Sun, tapping what she finds | Reach the Sun and tap it |
| 2 | **How many fit?** | Guesses how many of the smaller thing fit along the bigger one, then watches them line up | Three pairs |
| 3 | **Count it up** | Answers how many fit, presses Check, then sees them line up | Three pairs |

Ranges (a `BandLevels` table): school `{1,3}`. No other band and no `GROWNUP_GAMES` entry yet: the notebook row's grown-up audience arrives with the galaxy and small stops ([what comes next](#what-comes-next)), when the slider has enough range to be worth a 13-and-up visit.

### First rounds

- **Level 1 (authored):** the handle starts at stop 1 with the ant filling the scene. "Slide to see bigger things!" She slides right; each tick rings a higher note and its thing settles into view. Tapping a thing says its name, then (from stop 2) its spoken comparison with the thing before it; tapping the ant says "A garden ant." Sliding back is free. The round finishes 1 s after she taps the Sun at stop 7 ("The Sun! The biggest thing on our walk.").
- **Level 2 (authored):** pair one is ant → grown-up. The handle sits at stop 2 with both in view. "How many ants would fit along a grown-up? Guess!" She taps "a few": a soft chime, never a boing, and the fit line runs, ants marching up beside the grown-up until they become a fine strip. The pet says the comparison and "Hundreds!". Pairs two and three are seeded from the other five, never the same pair twice, and the three pairs between them use at least two buckets. Every guess is a prediction and never a miss.
- **Level 3 (authored):** pair one is Moon → Earth, handle at stop 6. "How many Moons fit across the Earth? Pick one, then press the check." She picks "tens" and presses Check: a boing, "Let's see." and the fit line runs, four Moons across the Earth: "Almost four Moons. That's a few." (a miss). The cards stay; she picks "a few" and presses Check: a chime and the comparison. Pairs two and three are seeded as at level 2.

## Accounting, help and finishing

- **Levels 1–2: no misses, ever.** The shell has no exploratory round flag (`RoundResult` carries only `misses` and `hints`), so with the school range a player steps from 1 to 2 and from 2 to 3 after two rounds without Show a hint. Default with no shell change: accept those steps, as Far Lights and Puddle Lens do, and say on the how-to card that these levels are for looking, not a sign of what she knows.
- **Level 3 misses:** each wrong Check is one miss, followed by the fit line and the spoken comparison, so a miss always ends in the answer shown. After **two misses on one pair** the right card glows. Picking a card is free; only Check counts.
- **Hints** (at most one counted per pair, or per round at level 1): Show a hint in the pause sheet. Level 1: the handle glides one stop to the right by itself. Level 2: the fit line runs without a guess. Level 3: the right card pulses; she still presses Check. Asking again on the same pair repeats the help without counting.
- **Supported completion:** the glow plus a hint leaves one tap and one Check. Nothing times out, and nothing is ever taken away.
- **Finish:** after the last pair the handle slides out to the Sun and back once, and `ctx.finish({ misses, hints })`; one ordinary sticker from the shell, with or without help. Nothing is kept or saved; no `discoveries` and no journal entry in levels 1–3.

## Speech (`voice-script.ts`)

Lines under `zoom.*`: `intro`; `instruct.slide` ("Slide to see bigger things!"); `instruct.guess` ("How many would fit? Guess!", with the pair's own form, such as "How many ants would fit along a grown-up?"); `instruct.check` ("Pick one, then press the check."); the seven names (`name.ant` "A garden ant.", `name.grownup` "A grown-up.", `name.whale` "A big blue whale.", `name.mountain` "The tallest mountain on Earth.", `name.moon` "The Moon.", `name.earth` "The Earth.", `name.sun` "The Sun!"); the six comparisons from the table as `cmp.1`–`cmp.6`; the buckets `few` ("A few!"), `tens` ("Tens!"), `hundreds` ("Hundreds!"); `side-by-side`; `lets-see` ("Let's see."); `sun-end` ("The Sun! The biggest thing on our walk."); `hint`; `done`.

No line says "light years", "galaxy", "atom", "cell", "power of ten" or a unit. No line says the Sun is the biggest star or the biggest thing there is; "the biggest thing on our walk" is the claim.

## Rule tests (`logic.test.ts`)

- **Facts table:** seven stops in strictly increasing model length; each model length lies inside its recorded source range; each neighbour bucket is the same at both ends of the range (the table above), so a test fails if a figure is edited out of its bucket.
- **View:** `viewLength` is strictly increasing in `p` and equals the stop's length at each integer; at every stop the current thing draws at 60% of the scene and the next smaller one draws smaller by exactly the ratio; drawn sizes never go under the 4-unit dot.
- **Rounds:** across 500 seeds, levels 2–3 give three different neighbour pairs using at least two buckets; level 3's `judge(pair, bucket)` accepts exactly the pair's bucket; `helpFor(pair)` names it and following it finishes every seeded round; a scripted level-3 pair (wrong Check, wrong Check, Show a hint, Show a hint again, right Check) counts two misses and one hint, glows after the second miss and finishes.
- **Levels 1–2:** level 1 finishes only on a tap of the Sun and counts nothing; at level 2 every guess, including all three on one pair, counts no miss.
- **Layout:** `zoomLayout` in the four views `lands.test.ts` uses and the upright views (768 × 1024 to 768 × 1700) at every level: handle and Check at least 120, cards at least 180 × 120, thing touch areas at least 120 whatever the drawn size, track at least 560, scene at least 600 × 420, nothing overlapping the home button, the `?` button or the guide's corner, everything inside `view`, and null rather than smaller.
- **Registry, lands, upright and how-to tests** pass with the new game, including its home land on one screen at the school band.

## Ghost finger, how-to card and registration

- **Ghost finger:** `touchDemo: true`; `autotouch()` follows `helpFor`. Level 1: a real slide from stop 1 to stop 7, pausing 0.4 s on each tick, then a tap on the Sun. Level 2: a tap on the right card. Level 3: a tap on the right card, then Check.
- **How-to card** (`src/content/howto.ts`). Goal: "See how much bigger things get, from an ant to the Sun."
  - Steps: "Slide to the right to see bigger things, and tap what you find" `{ from: 1, to: 1 }`; "Guess how many of the small thing fit along the big one, then watch them line up" `{ from: 2, to: 2 }`; "Pick how many fit, then press the tick" `{ from: 3, to: 3 }`.
  - Finish: "Tap the Sun" `{ from: 1, to: 1 }`; "Three pairs" `{ from: 2, to: 3 }`.
  - Notes: "Sizes are rounded and checked against NASA, NOAA and CDC figures; the Moon, Earth and Sun stand side by side to compare size, not where they are" (all levels); "Nothing here is ever wrong; these levels are for looking, not a sign of what she knows" `{ from: 1, to: 2 }`; "Only the tick counts; a wrong one shows the answer" `{ from: 3, to: 3 }`; "Show a hint counts once per pair" `{ from: 2, to: 3 }`.
- **Registration:** ID `zoom-walk`, name "Zoom Walk", spoken title `game.zoom-walk` ("Zoom walk"). Challenge `'numbers'` (the counted question is how many fit, as Size Parade's comparisons are). Skills `['scale', 'comparison', 'measurement', 'science']` (`scale` already exists on Puddle Lens). Region (subject) `tinker-lab`, the science subject. Hub icon: the slider handle with a tiny ant at one end and a sun at the other. Sticker: the seven things in a row at one scale, the ant a speck. `upright: true`.
- **Art:** code-drawn in `src/games/zoom-walk/art.ts` with `src/art/palette.ts`: the leaf and ant, a plain grown-up figure, the whale, the mountain, the three round bodies, the dark band and dashed frame, the cards, the fit-line copies and strip. No imported art or audio; the companion is `ctx.companion()` in the guide's corner.
- **Co-play:** "Hand guess": before the fit line runs, a grown-up and she each hold up one, two or three fingers for their guess. **Off-screen** (spoken tip): "Find something small and something big at home. How many small ones would fit along the big one?"
- **Couch:** none. **Rework couplings:** none required.

## Home land and capacity

Not measured in this docs-only session. Default **Tinker Lab** (the science land, with Far Lights and Puddle Lens's neighbours in subject), under the first-to-build rule other science games use; fallback the land `lands.test.ts` passes at build time. Only the school band sees it in levels 1–3, so it adds one spot to one band's page.

## Check tier

New-game tier: typecheck and unit tests (above, plus registry, lands, upright and how-to). Then one filtered scripted play: level 1 (slide out, tap the Sun) and level 3 (one wrong Check, Show a hint, right Check, then two more pairs), one upright screenshot of level 3 with the fit line shown, `fingerdemo` at levels 1 and 3, and `npm run build`, because the registry, lands, voice and how-to files change. The build session re-reads the sources in the facts table and records that check in its verification entry.

## What comes next

Each later rung is its own definition-and-build line, through this game's claim workflow, with stable level numbers:

- **Small stops** ([cells-microbes slice 6](../deep-dives/subjects/cells-microbes.md#build-slices-in-order); **[defined 2026-12-04](zoom-walk-small-stops.md) as levels 6–7**, a pond swimmer, a red blood cell and a tiny living thing as stops 0, −1 and −2, school only; the hair's width was dropped because its range overlaps the swimmer's): stops below the ant as a new left end of the slider. They become new levels with their own ranges, not a renumbering; the stop indices in `logic.ts` gain a signed offset so saved levels and pins stay put. Each figure goes through the same source check.
- **Galaxy stops** ([astronomy slice 7](../deep-dives/subjects/astronomy.md#build-slices-in-order); **[defined 2026-12-03](zoom-walk-galaxy-stops.md) as levels 4–5**, the planets' paths, our galaxy and all the galaxies we can see, buckets `thousands` and `millions`, `grownup` `{4, 5}`): stops past the Sun (a galaxy full of stars, many galaxies) as a new right end. Past the Sun the honest picture cannot be drawn at scale, so those stops carry a "not to scale" frame, and the buckets grow past `hundreds`. With them comes the grown-up registration (`GROWNUP_GAMES`, 64-unit minimum, a home in Lantern Lake or a signpost there), since 13-and-up play is worth it once the range spans galaxies.
- **A distance view** (the [space study](../deep-dives/subjects/space.md)'s scale comparisons) stays a separate view from these sizes if it is ever defined; it is not a stop on this slider.

## Sources (checked 2026-12-02)

- NASA, [Sun facts](https://science.nasa.gov/sun/facts), and the Goddard archive page [The Sun](https://pwg.gsfc.nasa.gov/istp/outreach/workshop/bt/5.html) (1,392,000 km, 109 Earths).
- NASA NSSDC, [Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html); NASA StarChild, [Earth's natural satellites](https://starchild.gsfc.nasa.gov/docs/StarChild/solar_system_level2/earth_satellites.html); HyperPhysics, [Moon and Earth to scale](https://hyperphysics.gsu.edu/hbase/Solar/moonscale.html).
- NOAA Fisheries, [Blue whale](https://www.fisheries.noaa.gov/species/blue-whale).
- Britannica, [The height of Everest](https://www.britannica.com/place/Mount-Everest/The-height-of-Everest); NPR, [Everest gets a growth spurt](https://www.npr.org/2020/12/08/944152693/everest-gets-a-growth-spurt-as-china-nepal-revise-official-elevation-upward).
- GBIF, [Lasius niger](https://gbif.org/species/100120075); NatureSpot, [Small black ant](https://mail.naturespot.org.uk/node/36).
- CDC NCHS, [Body measurements](https://www.cdc.gov/nchs/fastats/body-measurements.htm).
