# Down We Go, level 7: Colours fade too (definition)

Defined 2026-12-07, docs only, from the parent [definition's What comes next](down-we-go.md#what-comes-next) (Next ten line 2619), after level 6 *[Sixteen petals](down-we-go-sixteen-petals.md)* landed (PR #2926). **Built 2026-12-07** (PR #2935); what the build changed is on the [game page](../games/down-we-go.md#design-notes). One same-game build batch: the model and its tests, the colour dial and fish, then the voice, how-to card, bot and play. Nothing here renumbers levels 1–6 or changes their rules, and nothing waits on the developer (standing rules S1 and S8, [decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)).

**Fun action and purpose:** level 2's measure-first dive, with the sun dial turned into a **colour dial** and the seaweed sprout turned into **paper fish** that want to show their colours. The dial has five petals, one for each colour of daylight, always in the same places: red at the top, then orange, yellow, green and blue going round. Going down, the sea takes the colours away **red first, blue last**. She lowers the lantern to measure knots, then hangs each fish on the deepest ledge where its colour still shows. Below that, the fish looks grey. A round hangs a red fish, a middle-colour fish and a blue fish on the same rope, so the blue fish always ends deepest. The learning purpose is **sunlight is made of colours, and the sea takes them away in order with depth: red goes first and blue reaches deepest**, which is why deep water looks blue and why a red thing looks dark down there.

## Identity and overlap

Checked 2026-12-07 against the game page and the catalog. Levels 1–3 own measuring how much daylight reaches a knot and planting at the deepest ledge that has enough; level 7 keeps that interaction and asks *which colours* reach, so the need becomes a colour and the rule becomes an order. Level 3 owns the free Deeper or Not as deep plates; level 7 reuses them once per session. **Light Lab** owns shining light through coloured glass (its level 5) and **Paint Mixer** mixing paint, neither with depth; **Color Garden** names colours for younger bands. No game has colours of light fading in order with depth.

## The model (`logic.ts`)

- **The colours:** `COLOURS = ['red', 'orange', 'yellow', 'green', 'blue']`, in the order the sea takes them away. A dial reading is **how many colours are left, counted from the blue end**: 5 is every colour, 2 is green and blue, 1 is blue alone, 0 is a shut dial.
- **A colour dive** is the parent's `Dive` with `light` as those counts: `need` for a fish of colour `c` is `5 - COLOURS.indexOf(c)` (red 5, orange 4, yellow 3, green 2, blue 1). So the parent's `canGrow`, `deepest` and `plantResult` answer "does this colour still show here?" unchanged. A thin `colourDive(light, fish)` builds one, and `showsAt(light, k, colour)` names the reading for tests and speech.
- **The pretend rope:** five knots; the top knot shows all five colours and the bottom knot is shut. Each knot down takes away **none, one or two** more colours, always from the red end. That gives **16 ropes** (`COLOUR_ROPES`): `55420 55320 55310 54420 54320 54310 54220 54210 54200 53320 53310 53220 53210 53200 53110 53100`.
- **A round** is one rope and three fish on it, in this order: **red**, a **middle fish** (orange, yellow or green), then **blue**. A pair (rope, middle colour) is fair when the three deepest knots are strictly deeper each time: red's above the middle fish's above blue's. Computed before writing this (a scratch enumeration, not committed): **30 fair pairs**; yellow fits all 16 ropes, orange 7 (`55420 54420 54320 54310 54220 54210 54200`) and green 7 (`55310 54310 54210 53310 53210 53110 53100`). The bottom knot is shut on every rope, so the blue fish's answer is never simply the bottom.
- **The authored round:** rope `[5, 3, 2, 1, 0]` with a yellow middle fish. Red shows only at knot 0; yellow at knots 0–1; blue at knots 0–3. A seeded round picks a fair pair with `ctx.rng`, and the middle colour differs from the round before: `colourRound(rng, previous)` takes the last middle colour as an argument, and the scene keeps it for the session.

## Level

| Level | Name | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 7 | **Colours fade too** | school | Which knots to measure, then the deepest ledge where each fish's colour still shows; once a session, whether the blue fish will show deeper or not as deep than the red one | The third fish hung |

`BandLevels`: `school: { min: 2, max: 7, order: [2, 5, 3, 7, 4, 6] }`; pre-K unchanged (`{ min: 1, max: 5, order: [1, 2, 5] }`). Level 7 follows level 3 in the ladder because it reads a dial and compares fish on one rope, as levels 2–3 do, and asks no halving. No level is renumbered, so saved levels and pins stay valid. `LEVEL_NAMES[7]`: "Colours fade too: measure which colours of daylight reach each knot, then hang each fish as deep as its colour still shows".

## Screen and controls

Level 2's scene, rope, lantern, ledges and layout, with these changes:

- **The colour dial** (`colourDialArt(left, r)`, display, the same radius as the eight-petal dial): five petals round a centre, red at the top and then clockwise orange, yellow, green and blue, always in those places. A colour that still reaches is a raised, filled petal in its colour; a colour that is gone is a flat grey outline. Because each colour has its own place, the dial reads by position as well as by colour.
- **The fish card** (display, where level 2's need card sits): the current paper fish in its colour beside a small colour dial with **only its petal ringed**. Matching the ringed place against a ledge's dial says whether the fish shows there.
- **The fish:** a paper cut-out fish, round-eyed and toothless, in palette colours (`swatch.red`, `swatch.orange`, `swatch.yellow`, `swatch.green`, `swatch.blue`). Hung on a ledge where its colour shows, it keeps its colour and wiggles. Where its colour is gone, it fades to grey (still outlined, never black) and floats back to the boat. Hung fish stay on their ledges for the rest of the round, so by the third fish the rope shows red high, the middle colour lower and blue lowest.
- **The once-per-session guess:** before the first round's blue fish, level 3's two plates (at least 150 × 130), drawn with the blue fish on a lower or higher ledge than the red one. Free either way.
- **Water** as level 2 (light blue deepening to blue-violet, never black). The lantern is her light and stays warm, as every level: measuring opens a knot's dial, which reads **daylight** only, and a fish's look on a ledge is drawn from the dial, never from the lantern.
- **Sound and music** as level 2: pentatonic steps by depth, a chime when a fish shows, `boing` for a miss, `STYLES.bubbles`.

`downLayout(view, 5)` at level 7 returns level 2's rectangles plus level 3's plates; the layout test runs the four views and asserts the targets' minimums, no overlap, the Home button and pet corner clear, the five petals at least 12 units wide, and null rather than shrink.

## Accounting, help and finishing

As level 2, with colours for petals:

- **A ledge that already holds a fish** is not a target for the next fish: it shows its hung fish and a tap on it repeats that fish's line, free.
- **Free, never a miss:** moving the lantern; hanging a fish on a ledge where its colour shows but which is not the deepest (it keeps its colour and the pet asks whether it can show deeper still); hanging a fish on a ledge whose knot she has **not measured** (a prediction: the lantern drops there, the dial opens, and the fish shows or turns grey with "Now we know"); the once-per-session plates.
- **Counted, one miss and a gentle `boing`:** hanging a fish on a measured ledge whose dial has its petal grey.
- **Two misses on one fish** glow the right ledge; the shell counts **one hint**, once per fish.
- **Show a hint** (pause sheet, 1 hint each): the lantern goes to the fish's deepest knot and that dial's petal for the fish's colour wiggles beside the fish card; if that knot is already measured, the knot below also shows its petal grey.
- **Assisted ending and finishing** as level 2: every fish is hung through her own tap after the glow, one ordinary sticker; after the third fish the lantern rides back up, then `ctx.finish({ misses, hints })` once, with the parent's guarded ride timers.
- **Adaptation:** three counted fish a round, as level 2 has three dives. A smooth round shows she read the pretend colour dial; the how-to card says the knots are pretend and are not real depths.

## Speech (`voice.ts`)

`ctx.instruct` for the instruction; `ctx.say` otherwise. **Voice plan:** the new slot-free lines use the prefix `downcolour.`, which `scripts/voice-clips` does not render, so the build passes `clips.test.mjs` on device speech (as levels 5 and 6 did with `downglow.` and `downsixteen.`); a later Better voice line renames them to `down.` and renders their clips. Slotted lines keep the `down.` prefix, since slotted lines never get clips. The building session opens the sources below again (S1) and records the check in its verification entry.

- `downcolour.instruct`: "Sunlight has colours. Going down, the sea takes them away, red first. Hang each fish as deep as its colour still shows."
- `down.colour.fish` (slotted): "Here comes the {colour} fish."
- `down.colour.right` (slotted): "Yes! That is the deepest knot where {colour} light still reaches."
- `down.colour.shallow` (slotted, free): "The {colour} fish shows here. Can it show deeper still?"
- `down.colour.gone` (slotted, a miss): "No {colour} light reaches this knot, so the {colour} fish looks grey."
- `down.colour.unmeasured` (slotted, free): "No {colour} light there. Now we know."
- `down.colour.hint` (slotted): "Find the {colour} petal on each dial."
- `downcolour.guess`: "Will the blue fish show deeper than the red fish, or not as deep?"
- `downcolour.blue`: "Blue light reaches deepest of all." (after the blue fish is hung, the first round of a session)
- `downcolour.share` (once per session, after the first level-7 finish): "In the real sea too, red light goes first and blue light reaches deepest. That is why deep water looks blue."
- Existing lines reused: `down.limits` ("This is a pretend rope. The real sea is far deeper.").

No line gives a depth in metres, a number of colours per knot as a fact about the sea, or a zone name. The knots, the five petals and how many colours each knot takes are the game's own; only the order (red first, blue last) and the two `downcolour.share` claims are said to hold in the real sea.

## Source check (S1, this session)

Each page was read on 2026-12-07 through a fetch that returns quoted passages.

| Claim the level makes | Source and what it says |
| --- | --- |
| Red light goes first with depth | University of Hawai‘i, Exploring Our Fluid Earth, [Light in the Ocean](https://manoa.hawaii.edu/exploringourfluidearth/physical/ocean-depths/light-ocean): visible red light "is more readily absorbed by water than other visible wavelengths"; "At 40 m, saltwater has absorbed nearly all the red visible light" |
| The colours go in order, longer waves first, so orange, yellow and green go between red and blue | The same page: "Light with longer wavelengths is absorbed more quickly than that with shorter wavelengths." The order of the five petals from red to blue is the order of their wavelengths, which the page does not list colour by colour |
| Blue reaches deepest | The same page: short-wavelength light "such as blue, is able to penetrate more deeply", and only about 1 percent of visible light, "mostly in the blue range", reaches 100 m in clear tropical water |
| A red thing looks dark where red light is gone | The same page: "This is why red fish appear nearly black at 20 m." (The game draws grey, never black, by the parent's art rule.) |
| Red is the longest wavelength of visible light and violet the shortest | The same page: "The color red has the longest wavelength within the visible light spectrum" and "the color violet has the shortest wavelength". NASA Science, [Visible Light](https://science.nasa.gov/ems/09_visiblelight/): the wavelengths "separate into the colors of the rainbow because each color is a different wavelength"; "Violet has the shortest wavelength … and red has the longest" |
| That is why deep water looks blue | NOAA Ocean Service, [Why is the ocean blue?](https://oceanservice.noaa.gov/facts/oceanblue.html): "The ocean is blue because water absorbs colors in the red part of the light spectrum." |

**Gap, closed by the build (2026-12-07):** Wikipedia's [Visible spectrum](https://en.wikipedia.org/wiki/Visible_spectrum) table lists red, orange, yellow, green and blue in falling wavelength. The original gap: neither page lists orange, yellow, green and blue in wavelength order; both give only the two ends (red longest, violet shortest) and the rainbow. The middle petals' order is the standard rainbow order, but it is **not sourced this session**. The building session finds one page that lists the visible colours in wavelength order and adds it here. Until then (and if none is found), no spoken line or how-to text says that orange, yellow or green go in a particular order in the real sea: the speech already claims only red first and blue deepest, and the how-to note calls the middle order part of the pretend rope.

**Could not be read:** NOAA Ocean Exploration's *Light and Color in the Deep Sea* (the 2004 DeepScope page, 404) and the University of Washington *Absorption* chapter level 6 used (403 to the fetch this session). Nothing here depends on either.

**Not supported, so not in the game:** a depth for any colour (the Hawai‘i page gives some, but the game keeps petals and knots as its only units, as the parent rules), that every sea takes the colours at the same rate (the page's numbers are for clear water), that cloudy or green water changes the order, any claim about which real animals are red or why, and anything about seaweed colours (the parent's "red, green and brown" stays its own later item).

## Rule tests (`logic.test.ts`)

1. **The ropes:** `COLOUR_ROPES` has exactly the 16 ropes listed, each starting at 5, ending at 0 and dropping by 0, 1 or 2 per knot.
2. **Colour as need:** `need` is 5, 4, 3, 2, 1 for red to blue; on every rope and knot, if a colour shows then every colour after it in `COLOURS` shows too.
3. **Fair pairs:** exactly 30 (rope, middle colour) pairs give strictly deeper answers for red, the middle fish and blue; yellow fits all 16 ropes, orange and green the seven listed each.
4. **The authored round:** rope `[5, 3, 2, 1, 0]`, yellow; answers knots 0, 1 and 3.
5. **Rounds:** red first, blue last, the middle fish orange, yellow or green; every round is a fair pair; the same seed gives the same round; over 300 seeds the middle colour never repeats round to round.
6. **Accounting:** a shown-but-shallower ledge and an unmeasured ledge are free; a measured grey ledge is one miss; two misses on a fish give exactly one glow hint; the plates never count.
7. **Hints lead somewhere:** the hint knot is the fish's deepest knot, and the knot below it (when there is one) does not show the fish's colour.
8. **Unchanged levels:** levels 1–6 give the same rounds and results; `rangeFor(LEVELS, 'school')` is `[2, 5, 3, 7, 4, 6]` and pre-K `[1, 2, 5]`.
9. **Layout:** `downLayout` at the four views for level 7, with the plates, the petal width and the fish card as in [Screen and controls](#screen-and-controls).

## Ghost finger, how-to card and registration

- **Ghost finger:** `autotouch()` at level 7 lowers the lantern to each knot from the top until a dial's petal for the fish's colour is grey, then hangs the fish on the knot above it; on the plates it taps Deeper. `fingerdemo` runs at level 7.
- **How-to card** (`howto.ts`, `{ from: 7, to: 7 }` entries): step "Lower the lantern to see which colours of daylight reach each knot. Hang each fish on the deepest ledge where its colour's petal still shows." Finish: "The round ends when the third fish is hung." Note: "About 6 and up. Hanging a fish where she has not measured is a free try. In the real sea red light goes first and blue reaches deepest; the knots, how many colours each one takes and the middle colours' order are pretend."
- **Co-play:** one person calls out the colours still on each dial, the other hangs the fish. **Off-screen:** the parent's torch-and-paper tip stays; a grown-up may also look at underwater photos together and notice how blue they are.
- **Unchanged:** ID, land (Bubble Beach), region, `challenge`, skills (add nothing: `light` already covers it), music, hub icon and sticker. A new level adds no game to a land page. **Journal:** nothing filed. **Saves:** nothing new.

## Check tier

New level on an existing interaction (level 2's measure and plant, level 3's plates), with a new dial drawing and fish art: typecheck and rule tests 1–9 plus the registry, barrels and how-to tests; one filtered browser play of level 7 with an unmeasured free hang, one counted grey ledge, a hint and the right ledges for all three fish; `fingerdemo` at level 7; one portrait screenshot of the third fish with all three hung (the check that five coloured petals read on a phone); `npm run build`, because voice and how-to files change. No clip render (see the voice plan).

What a phone playtest could answer later, without holding the build: whether the five petals read at a glance on a phone, and whether a grey fish reads as "its colour is gone" rather than "wrong".

## Open decisions

Each has a default the build uses.

1. **Its own level, after level 3 in the ladder.** Default: level 7, school, ordered `[2, 5, 3, 7, 4, 6]`. Alternative: school top after level 6; not chosen, because it needs reading a dial, not halving.
2. **Five petals, not three or seven.** Default: red, orange, yellow, green, blue. Alternative: red, green, blue only; not chosen, because the middle fish is where the order (not just "red first, blue last") is used.
3. **Fish, not seaweed.** Default: paper fish showing their colour. Alternative: red, green and brown seaweeds at different depths; not chosen, because no source this session supports seaweed colours by depth, and the parent keeps that as its own item.
4. **The guess once per session.** Default: the plates before the first round's blue fish only, since blue is always deeper on every fair rope. Alternative: every round; not chosen, because a guess whose answer never changes stops being a prediction.
5. **Device speech first.** Default: the `downcolour.` prefix and a later Better voice line. Alternative: render clips in the build; not chosen, because scheduled builds may not run the local voice model.
