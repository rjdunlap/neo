# Zoom Walk, levels 4–5: Galaxy stops (definition)

Defined 2026-12-03, docs only, as the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order)'s slice-7 scale content for Zoom Walk: "slide past the solar system to a galaxy full of stars and to many galaxies", for S–G. It extends [Zoom Walk levels 1–3](zoom-walk.md) (defined 2026-12-02, not yet built) exactly where its [what comes next](zoom-walk.md#what-comes-next) says: a new **right end** of the slider past the Sun, a "not to scale" frame, buckets past `hundreds`, and the grown-up band. Nothing here changes levels 1–3. The figures below were source-checked in this session under the [October 23 content rule](../archive/DECISIONS-2026-10-23.md) (S1); the build re-reads the same sources before any line is spoken.

**Built 2026-12-03** ([PR #2768](https://github.com/rjdunlap/neo/pull/2768)): as written, except level 5's Check placement and grid, and the three-bucket rule relaxed for rounds that ask the galaxy → all-we-can-see pair; the [game page](../games/zoom-walk.md#design-notes) says why. **Build order:** after Zoom Walk levels 1–3 (built 2026-12-03, [PR #2680](https://github.com/rjdunlap/neo/pull/2680)); its Next ten line is `1889`. This is one same-game batch: the model and its tests, then the art and the frame, then voice, how-to, bot and play.

**Fun action and purpose:** the same big slider, now longer. From the Sun she keeps sliding: the Sun shrinks to a dot inside the rings of the planets' paths, the rings shrink to a speck inside our galaxy, a great swirl of stars, and the galaxy shrinks to one tiny swirl among all the galaxies we can see. The learning purpose is the study's NGSS [MS-ESS1-2](https://www.nextgenscience.org/pe/ms-ess1-2-earths-place-universe) scale half ("Earth and its solar system are part of the Milky Way galaxy, which is one of many galaxies") and the same idea as levels 1–3, stretched: **past the Sun the jumps get enormous**, thousands and millions of times, so the honest picture can no longer show the small things at all. A correct answer proves a correct answer in this toy; it is not evidence of a feel for powers of ten.

## Identity and overlap

- **Critter Sort level 15** (*Galaxy shapes*, built in [PR #2643](https://github.com/rjdunlap/neo/pull/2643)) sorts invented galaxy pictures by shape. Here galaxies are never sorted or named by shape; this slice is **scale** only, as the study split it.
- **Photo Safari level 18** (*Night Safari*, built) photographs a night sky by name. Nothing here is photographed.
- **Far Lights** (Tinker Lab) is how bright a light looks with distance. Nothing here is about brightness.
- **Distances stay out**, as in levels 1–3. Each new stop is a thing with a width: the ring of the planets' paths is the width of the planets' family round the Sun, not a distance between bodies, and no line names how far anything is or uses a unit.

## The model (`logic.ts`)

**Three new stops, appended after stop 7 (the Sun).** Model lengths are widths, rounded inside each source's range; no number or unit is ever drawn or spoken.

| Stop | Thing | Model length | Source (opened 2026-12-03) |
| --- | --- | --- | --- |
| 8 | The planets' paths round the Sun (out to Neptune's path) | 9.03 billion km | Neptune's semimajor axis 4,514.953 million km, perihelion 4,471.050, aphelion 4,558.857 (NASA NSSDC Neptune fact sheet); width = twice the semimajor axis, range twice perihelion to twice aphelion, 8.94–9.12 billion km |
| 9 | Our galaxy, the Milky Way | 100,000 light-years (about 9.46 × 10¹⁷ km) | "about 100,000 light-years across" (NASA Science, *Our Milky Way galaxy: how big is space?*); "about 100,000 light years" (NASA Imagine the Universe); "about 100,000 light years across (the visible material at least – the dark matter halo goes beyond that)" (Chandra) |
| 10 | All the galaxies we can see | 93 billion light-years | "approximately 93 billion light-years in diameter" (Britannica, *observable universe*) |

**Range for stop 9.** The three sources agree on "about 100,000"; Chandra says that is the visible material at least. The tests use **100,000 to 200,000 light-years**: the lower end is the sourced figure, the upper end is an allowance for "at least", so a reader who takes the larger estimates still gets the same answers. The upper end is not a sourced figure and no line uses it.

**Bucket ladder.** `bucket(ratio)` gains two rungs: `few` (under 10), `tens` (10–99), `hundreds` (100–999), **`thousands` (1,000 to 999,999)** and **`millions` (1,000,000 to 999,999,999)**. The two new rungs each span three powers of ten on purpose: past the Sun, a picture cannot tell five thousand from five hundred thousand, and the honest question is "thousands or millions?", not the exact decade. Levels 1–3 never meet the new rungs, so their answers do not change.

| Pair | Model ratio | Range from the sources | Bucket | Spoken comparison |
| --- | --- | --- | --- | --- |
| Sun → planets' paths | 6,487 | 6,424–6,550 | thousands | "The planets' paths around the Sun are thousands of Suns wide." |
| planets' paths → galaxy | 105 million | 104–212 million | millions | "Our galaxy is as wide as more than a hundred million of the planets' paths." |
| galaxy → all we can see | 930,000 | 465,000–930,000 | thousands | "All the space we can see is as wide as hundreds of thousands of Milky Ways." |

Each pair's bucket holds at both ends of its range, worked by hand: 8.94 billion ÷ 1.392 million = 6,424 and 9.12 billion ÷ 1.392 million = 6,550; 100,000 light-years (9.46 × 10¹⁷ km) ÷ 9.12 billion km = 104 million and 200,000 light-years ÷ 8.94 billion km = 212 million; 93 billion ÷ 200,000 = 465,000 and 93 billion ÷ 100,000 = 930,000. The galaxy → all-we-can-see pair is the closest to a boundary (930,000 against 1,000,000): a Milky Way under about 93,000 light-years across would tip it, which no source opened says. These three lines are the only new size claims. No line says "light-year", a unit, "times ten" or a power of ten.

**The view.** `viewLength(p)` is unchanged (log interpolation between neighbour stops), now over `p` from 1 to `stopCount(level)`: **7 at levels 1–3, 10 at levels 4–5**. Levels 1–3 keep their seven ticks and their behaviour exactly.

**Not to scale.** From stop 8 on, the true picture would hide what it is about: at stop 9 every star in the galaxy would be far smaller than a dot. So from stop 8 each new thing is drawn **with its small parts made big**: the planets as dots on their rings, the stars as dots in the swirl, the galaxies as tiny swirls and ovals. A dashed frame round the new things carries a magnifier picture (no words), and on first arrival at stop 8 in a round the pet says "The stars and planets here are drawn much too big, so you can see them." The outer sizes of the things themselves (ring, swirl, patch of sky) stay on the true log scale with the rest of the walk, so what the slider teaches stays honest. Stop 9's swirl is a picture of a galaxy, not a map of ours: no "you are here" mark, which would be a distance.

**The fit line** past the Sun: for `thousands` and `millions` the copies start tiny and become the fine ticked strip almost at once, as `hundreds` does in levels 1–3; the strip is never counted aloud.

## Screen and controls

As levels 1–3 (slider handle 120, track at least 560, thing touch areas at least 120, scene at least 600 × 420, upright from the start), with these changes:

- **Ten ticks** at levels 4–5, each with its tiny picture. On a 560 track they sit 62 apart; the track tap still glides the handle to the nearest tick.
- **Five guess cards** at level 5: a few, tens, hundreds, thousands, millions, each a picture (one to five little rows of dots), read aloud on touch-down. Grown-up minimum is 64; level 5 cards are **at least 120 × 96**, Check 120 × 120. Upright, the five cards sit in one row under the scene with Check above the last card; sideways, in a column at the right with Check below.
- `zoomLayout(view, level)` still returns **null** rather than shrink anything below these sizes.

## Levels

| Level | Name | What she does | Round | Bands |
| --- | --- | --- | --- | --- |
| 4 | **Past the Sun** | Slides on from the Sun to all the galaxies we can see, tapping what she finds | Reach the last stop and tap it | school, grown-up |
| 5 | **Way out** | Picks how many fit from five cards, presses Check, then sees them line up | Three pairs | grown-up |

Ranges (the `BandLevels` table): school `{1, 4}` (was `{1, 3}`), and a new `grownup` `{4, 5}`. The registration gains `'grownup'` in `bands` (as Forecast Detective's does); the game stays in Tinker Lab, since every game lives in exactly one land. Appending levels renumbers nothing, so saved levels and pins keep their meaning. The cells-microbes **small stops** take later level numbers when they are defined; the signed stop offset in [what comes next](zoom-walk.md#what-comes-next) is unchanged.

### First rounds

- **Level 4 (authored):** the handle starts at the Sun (stop 7), with the Earth and Moon dots beside it. "Slide on, past the Sun!" Each tick rings a higher note as at level 1. Tapping a new thing says its name, then its spoken comparison; the frame line plays once on first arrival at stop 8. Sliding back to the ant is free and every earlier stop still speaks. The round finishes 1 s after she taps stop 10 ("All the galaxies we can see! That's the end of our walk.").
- **Level 5 (authored):** pair one is Sun → planets' paths, handle at stop 8. "How many Suns fit across the planets' paths? Pick one, then press the check." Pairs two and three are seeded from the other eight neighbour pairs, never the same pair twice; the three pairs between them include at least one pair before the Sun and at least one past it, and use at least three buckets. Right and wrong Check work as level 3: a wrong Check is a boing, "Let's see.", the fit line and the comparison, and the cards stay.

## Accounting, help and finishing

- **Level 4: no misses.** It is a looking level like level 1; the how-to note says so. Show a hint glides the handle one stop right.
- **Level 5:** each wrong Check is one miss, always followed by the fit line and the comparison. After **two misses on one pair** the right card glows. Show a hint pulses the right card (one hint counted per pair; asking again repeats it without counting).
- **Supported completion:** the glow plus a hint leaves one tap and one Check. Nothing times out or is taken away.
- **Finish:** after the last pair the handle slides out to stop 10 and back once; `ctx.finish({ misses, hints })`; one ordinary sticker. No `discoveries`, journal entry or save field.

## Speech (`voice-script.ts`)

New lines under the game's own `zoom.*` prefix (not a rendered prefix, so they stay on device speech): `instruct.past` ("Slide on, past the Sun!"); `name.paths` ("The paths of the planets around the Sun."), `name.galaxy` ("Our galaxy, the Milky Way. It's full of stars!"), `name.sky` ("All the galaxies we can see."); `cmp.7`–`cmp.9` from the table; `thousands` ("Thousands!"), `millions` ("Millions!"); `drawn-big` (the frame line above); `sky-end` ("All the galaxies we can see! That's the end of our walk."); `instruct.guess` gains the three new pair forms ("How many Suns fit across the planets' paths?", "How many planets' paths fit across our galaxy?", "How many Milky Ways fit across all the space we can see?").

No line says "light-year", a unit, "power of ten", "the whole universe" or "the biggest thing there is": "all the galaxies we can see" and "all the space we can see" are the claims, because the universe may be larger than what we can see. No line names a distance, the Sun's place in the galaxy, or a count of stars or galaxies.

## Rule tests (`logic.test.ts`)

- **Facts table:** ten stops in strictly increasing model length; each new model length inside its recorded range; each of the nine neighbour buckets the same at both ends of its range (a test fails if a figure is edited out of its bucket, including the 93,000-light-year edge above).
- **Levels 1–3 unchanged:** `stopCount` is 7 there, their pairs never include stops 8–10, and their buckets never return `thousands` or `millions`.
- **View:** `viewLength` strictly increasing over 1–10 and equal to each stop's length at the integers.
- **Rounds:** across 500 seeds, level 5 gives three different pairs with at least one on each side of the Sun and at least three buckets; `judge` accepts exactly the pair's bucket from the five; `helpFor` names it; the scripted pair (wrong, wrong, hint, hint again, right) counts two misses and one hint and glows after the second miss.
- **Level 4:** finishes only on a tap of stop 10 and counts nothing.
- **Layout:** `zoomLayout` at levels 4–5 in the four `lands.test.ts` views and the upright views: ten ticks inside the track, five cards at least 120 × 96 and Check 120 at level 5, the old minimums otherwise, nothing over the home button, `?` or the guide's corner, null rather than smaller.
- **Registry, lands, upright and how-to tests** pass with `grownup` added, including Tinker Lab on one screen at the grown-up band.

## Ghost finger, how-to card and art

- **Ghost finger:** level 4, a real slide from stop 7 to stop 10 pausing on each tick, then a tap on stop 10; level 5, a tap on the right card, then Check.
- **How-to card** additions: steps "Slide past the Sun to see the biggest things we know, and tap them" `{ from: 4, to: 4 }`; "Pick how many fit, from a few to millions, then press the tick" `{ from: 5, to: 5 }`. Finish "Tap the last stop" `{ from: 4, to: 4 }`; a second "Three pairs" `{ from: 5, to: 5 }` beside the existing `{ from: 2, to: 3 }`. Notes: "Past the Sun the stars and planets are drawn far too big so you can see them; the sizes of the rings, the galaxy and the sky are still to scale" `{ from: 4, to: 5 }`; "Sizes are rounded and checked against NASA and Britannica figures" (all levels, widening the existing note); "Nothing here is ever wrong" widens to `{ from: 1, to: 2 }` and `{ from: 4, to: 4 }`.
- **Art** (`art.ts`, palette colours, paper cut-out with crayon outline per [ART-STYLE](../ART-STYLE.md)): eight thin rings round a sun dot with a planet dot on each; a two-armed swirl of pale dots with a bright middle; a round patch of dark sky holding about thirty tiny swirls, ovals and patches; the dashed frame and magnifier. Tick pictures for the three new stops. No imported art.
- **Co-play:** "Hand guess" carries on to level 5. **Off-screen** (spoken tip, unchanged in kind): "On a clear night, look for the Milky Way, a pale band across the sky, far from city lights." No telescope or Sun advice.

## Check tier

Same-game tier: typecheck, `logic.test.ts` and the layout, registry, lands, upright and how-to tests; one filtered scripted play of level 4 (slide out, tap stop 10) and level 5 (one wrong Check, a hint, a right Check, two more pairs); one upright screenshot of level 4 at stop 9; `fingerdemo` at levels 4 and 5; `npm run build`. The build re-opens the four sources below and records that check in its verification entry.

## Open decisions

1. **Keep the planets' paths stop** (default). Without it the jump from the Sun to the galaxy is about 680 billion times, a bucket nobody can picture, and the study asked to "slide past the solar system". If the developer prefers no orbit-shaped thing on a sizes-only slider, drop stop 8 and add a `billions` rung instead.

## Sources (opened 2026-12-03)

- NASA NSSDC, [Neptune fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html) (semimajor axis, perihelion, aphelion).
- NASA Science, [Our Milky Way galaxy: how big is space?](https://science.nasa.gov/universe/exoplanets/our-milky-way-galaxy-how-big-is-space/) ("about 100,000 light-years across").
- NASA Imagine the Universe, [The Milky Way galaxy](https://imagine.gsfc.nasa.gov/science/objects/milkyway1.html) ("about 100,000 light years").
- Chandra X-ray Center, [Our galaxy](https://chandra.harvard.edu/build/our_galaxy.html) ("about 100,000 light years across (the visible material at least…)").
- Britannica, [Observable universe](https://www.britannica.com/topic/observable-universe) ("approximately 93 billion light-years in diameter").
- The Sun's width (1,392,000 km) is levels 1–3's, from [their sources](zoom-walk.md#sources-checked-2026-12-02).
