# Zoom Walk, levels 6–7: Small stops (definition)

**Built 2026-12-04** ([PR #2806](https://github.com/rjdunlap/neo/pull/2806)): as defined, with open decision 1 at its default (grown-up stays 4–5); the four sources were re-opened the same day and still give the figures below. The ant's leg is not drawn as a separate close-up (the ant is cropped as it grows).

Defined 2026-12-04, docs only, as the [cells-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order)'s slice-6 content borrow for Zoom Walk. It extends [Zoom Walk levels 1–3](zoom-walk.md) (built 2026-12-03, [PR #2680](https://github.com/rjdunlap/neo/pull/2680)) and [levels 4–5, Galaxy stops](zoom-walk-galaxy-stops.md) (built 2026-12-03, [PR #2768](https://github.com/rjdunlap/neo/pull/2768)) exactly where its [what comes next](zoom-walk.md#what-comes-next) says: a new **left end** of the slider below the ant, new levels with their own ranges rather than a renumbering, and signed stop numbers so the built stops keep theirs. Nothing here changes levels 1–5. The figures below were source-checked in this session under the [October 23 content rule](../archive/DECISIONS-2026-10-23.md) (S1); the build re-reads the same sources before any line is spoken.

**Departures from the pick-list line** (defaults, not decisions for the developer):

- **No hair's width.** A human hair is 0.017–0.18 mm across (Wikipedia, *Hair*). That range overlaps the pond swimmer's length below, so the stops could not be put in a strict order, and against the ant it runs from about 19 to about 290, across the tens/hundreds line, so no honest bucket exists. Picking one group's narrower range would make the stop about whose hair it is. The pond swimmer takes its place.
- **The bacterium is not named.** Following the default of Puddle Lens's [Slide Files open item 1](puddle-lens.md#open-items-for-slide-files) and the study's [decision 6](../deep-dives/subjects/cells-microbes.md#decisions-for-the-developer), the smallest stop is "a tiny living thing", never bacteria, microbe or germ. Its model length is the opened figure for *E. coli*, which no spoken line or card text names; a grown-up who wants to can name it.

**Fun action and purpose:** the same big slider, now running the other way too. From the ant she slides **left**: the ant grows until only its leg fills the view and a pond swimmer comes into sight beside it, then the swimmer grows beside a red blood cell, and the cell grows beside a tiny living thing. The learning purpose is the study's "looking closer" idea set beside the walk's own: **living things go far smaller than we can see, and the steps down are a few times or tens of times each**, so the smallest living things are thousands of times shorter than an ant. A correct answer proves a correct answer in this toy; it is not evidence of a feel for powers of ten.

## Identity and overlap

- **Puddle Lens** (Bubble Beach) turns a lens dial over **one fixed sample** and asks how close is close enough; Slide Files measures a slide against a scale bar in micrometres. Zoom Walk still never asks how much magnification a question needs and never shows a unit. The study's [decision 1](../deep-dives/subjects/cells-microbes.md#decisions-for-the-developer) keeps the two apart this way, and this slice holds to it: one control changes the scale of a tour across many things.
- **The swimmer is the same kind of thing** as Puddle Lens's paramecium-like swimmer and is drawn the same way (a faceless oval with a darker centre spot and a fringe of hairs). Its model length, 200 µm, is the length Slide Files already draws and measures the swimmer at, so the two games agree.
- **Particle Lens** (Matter, a proposal) is a dot model of particles. No stop here is a particle, and no line names atoms or molecules.
- **No germ, hygiene or illness content** ([decision 6](../deep-dives/subjects/cells-microbes.md#decisions-for-the-developer)): nothing here is dirty, clean, bad, catching or on hands, and nothing tells her to look at real water or blood.

## The model (`logic.ts`)

**Three new stops, numbered 0, −1 and −2, below the ant (stop 1).** The built stops keep their numbers 1–10; levels, not stop numbers, are what a save and a pin hold, and levels 6–7 are appended, so nothing saved changes meaning. Model lengths are the longest dimension, rounded inside each source's range; no number or unit is ever drawn or spoken.

| Stop | Thing | Model length | Range used by the tests | Source (opened 2026-12-04) |
| --- | --- | --- | --- | --- |
| 0 | A pond swimmer | 200 µm | 170–330 µm | *Paramecium caudatum* "is 170–330 micrometres long (usually 200–300 micrometres)" (Wikipedia, *Paramecium caudatum*) |
| −1 | A red blood cell (across) | 7.5 µm | 6.2–8.2 µm | "a disk diameter of approximately 6.2–8.2 μm" (Wikipedia, *Red blood cell*) |
| −2 | A tiny living thing | 2.0 µm | 2.0–2.0 µm | *E. coli* cells "are about 2.0 μm long and 0.25–1.0 μm in diameter" (Wikipedia, *Escherichia coli*) |

**Why one species' range for the swimmer.** The genus page gives paramecia "0.06 mm to 0.3 mm in length" (Wikipedia, *Paramecium*). With that range the swimmer-to-blood-cell pair would run from about 7 to about 48, across the few/tens line. The swimmer is drawn and named as one kind of pond swimmer, so the species range is the honest one, and 200 µm sits at the bottom of its "usually" figure.

**Neighbour ratios and their buckets.** Pair `k` is the neighbour pair (stop `k`, stop `k+1`), as in the built `ratio(k)`; the three new pairs are `k = −2, −1, 0`. Each bucket holds at **both ends of the range**, worked by hand:

| Pair | Model ratio | Range from the sources | Bucket | Nearest edge | Spoken comparison |
| --- | --- | --- | --- | --- | --- |
| swimmer → ant (`k = 0`) | 20 | 10.6–29.4 | tens | 3.5 mm ÷ 0.33 mm = 10.6 (NatureSpot's 3.4 mm ant gives 10.3); a swimmer longer than about 0.34 mm, or an ant under 3.3 mm, would tip it to a few | "A garden ant is as long as ten to thirty pond swimmers in a line." |
| red blood cell → swimmer (`k = −1`) | 26.7 | 20.7–53.2 | tens | 170 ÷ 8.2 = 20.7 and 330 ÷ 6.2 = 53.2, both well inside | "A pond swimmer is as long as twenty to fifty red blood cells in a line." |
| tiny living thing → red blood cell (`k = −2`) | 3.75 | 3.1–4.1 | few | 8.2 ÷ 2.0 = 4.1; it stays a few while the tiny thing is longer than about 0.82 µm | "A red blood cell is as wide as three or four of the tiny living things." |

The source gives one figure ("about 2.0 μm") for the tiny thing, and it holds the bucket on its own, so no unsourced allowance is added. These three lines are the only new size claims. No line says a unit, "micrometre", "microscope power", "times ten" or a power of ten; the one mention of a microscope is that the tiny thing is too small to see without one.

**One table per level, not thresholds.** The built `logic.ts` decides the stop count, the cards, the mode and the pairs with thresholds (`level >= 4`, `level >= 5`, `level === 1 || level === 4`), and `stopIndex` clamps positions to 1 and up. Appended levels 6–7 would fall through every one of them: `stopCount` would give ten stops from the ant, `bucketsFor` would give level 7 five cards, `modeOf` would make level 6 a check level, and `describeLevel` would read as level 5. The build replaces them with **one explicit `PLANS` table** keyed by level, read by every one of those functions and by the layout:

| Level | Mode | First stop | Last stop | Starts at | Cards | Pairs asked |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | walk | 1 | 7 | 1 | — | — |
| 2 | guess | 1 | 7 | — | few, tens, hundreds | 1–6 |
| 3 | check | 1 | 7 | — | few, tens, hundreds | 1–6 |
| 4 | walk | 1 | 10 | 7 | — | — |
| 5 | check | 1 | 10 | — | all five | 1–9 |
| **6** | walk | **−2** | 7 | 1 | — | — |
| **7** | check | **−2** | 7 | — | few, tens, hundreds | −2 to 6 |

Rows 1–5 restate what is built; a test checks that the table gives levels 1–5 exactly the built stop counts, cards, modes and pairs.

- **Stops:** the facts become `factAt(stop)` over stops −2 to 10 (an array with a `FIRST_STOP = −2` offset, or a map), and every `STOPS[stop − 1]` read goes through it. `ratio`, `ratioRange` and `pairBucket` take signed `k`.
- **The view:** `viewLength(p)` is unchanged in form (log interpolation between neighbour stops), with `p` clamped to the level's first and last stop instead of 1 and up. At levels 6–7 the slider runs over stops −2 to 7: **ten ticks, as at levels 4–5**, so the built ten-tick layout carries over. The row lays out the level's stops left to right, smallest first, so the new things sit to the left of the ant on the shared ground line.
- **Drawing:** every new thing is drawn on the true log scale with the rest of the walk, under the same 4-unit dot rule. Nothing needs a "not to scale" frame: the swimmer's hairs and the blood cell's dimple are drawn only once the thing is large on screen, and a thing smaller than a dot is a dot.
- **Side by side, not where they live.** From stop 0 down, the ground line becomes a pale band of water, and the dashed frame of stop 5 returns round the new things (no words). On first arrival at stop 0 in a round the pet says "They're side by side to compare. Really, they live in very different places." No line says where a blood cell or the tiny thing lives.
- **The fit line** for the new pairs: tens are drawn as tiny copies that become the fine ticked strip, as built; the few pair lays out three whole tiny things across the cell with the fourth hanging past the edge, as the Moons across the Earth do. The strip is never counted aloud.

## Screen and controls

As levels 1–5 (handle 120, track at least 560, ticks with tiny pictures, thing touch areas at least 120 whatever the drawn size, scene at least 600 × 420, three cards at least 180 × 120 and Check 120 × 120 at level 7, upright from the start). Sliding left plays **falling** pentatonic steps as she crosses ticks, as sliding in already does. `zoomLayout(view, level)` still returns null rather than shrink anything; the ten-tick layout at levels 6–7 must pass the same sizes levels 4–5 do.

## Levels

| Level | Name | What she does | Round | Bands |
| --- | --- | --- | --- | --- |
| 6 | **Slide in** | Slides from the ant down to a tiny living thing, tapping what she finds | Reach stop −2 and tap it | school |
| 7 | **Small and smaller** | Picks how many fit (a few, tens or hundreds), presses Check, then sees them line up | Three pairs, two of them below the ant | school |

**Ranges.** School becomes `{ min: 1, max: 7, order: [1, 2, 3, 6, 7, 4] }`: the small walk and its check sit after level 3 and before the walk past the Sun, which ends the school ladder as it does now. Level 5 stays grown-up only and is not in school's order. Grown-up stays `{4, 5}` ([open decision 1](#open-decisions)). With the `order`, a school player who was stepping up from 3 now goes to 6 instead of 4; saves are development data, so that is acceptable. A saved or pinned school level 5 (only reachable by a pin from grown-up play) lands on 4, the nearest listed level, by the existing `clamp` tie rule (equal distance to 4 and 6 picks the lower); a test checks it.

### First rounds

- **Level 6 (authored):** the handle starts at the ant (stop 1), the ant on its leaf filling the scene. "Slide the other way to see smaller things!" She slides left; each tick rings a lower note, and the ant grows until the swimmer, then the cell, then the tiny thing comes into view. Tapping a thing says its name, then its comparison with the next smaller thing (tapping the ant says "A garden ant." and the swimmer comparison; tapping the tiny thing says its name only). Sliding right, back out to the Sun, is free and every stop still speaks. The round finishes 1 s after she taps stop −2 ("A tiny living thing! The smallest thing on our walk.").
- **Level 7 (authored):** pair one is the tiny living thing → red blood cell, handle at stop −1. "How many tiny living things fit across a red blood cell? Pick one, then press the check." Pair two is seeded from the other two small pairs (`k = −1` or `0`, both tens); pair three is seeded from pairs 1–6, never repeating, so every round meets at least two buckets. Right and wrong Check work as level 3: a wrong Check is a boing, "Let's see.", the fit line and the comparison, and the cards stay.

## Accounting, help and finishing

- **Level 6: no misses.** It is a looking level like levels 1 and 4; the how-to note says so. Show a hint glides the handle **one stop left** ("Slide this way to see something smaller.").
- **Level 7:** each wrong Check is one miss, always followed by the fit line and the comparison. After **two misses on one pair** the right card glows. Show a hint pulses the right card (one hint counted per pair; asking again repeats it without counting).
- **Supported completion:** the glow plus a hint leaves one tap and one Check. Nothing times out or is taken away.
- **Finish:** after the last pair the handle slides in to stop −2 and back once; `ctx.finish({ misses, hints })`; one ordinary sticker. No `discoveries`, journal entry or save field.

## Speech (`voice.ts`)

New lines under the game's `zoom.*` prefix, which is not rendered, so they stay on device speech and need no clip session. Comparison keys are named by the pair's things, not by signed numbers:

- `instruct.in` ("Slide the other way to see smaller things!")
- `name.swimmer` ("A pond swimmer. It's just one cell!"), `name.cell` ("A red blood cell. Your body is made of tiny cells."), `name.tiny` ("A tiny living thing. It's just one cell, too small to see without a microscope.")
- `cmp.swimmer-ant`, `cmp.cell-swimmer`, `cmp.tiny-cell`, from the table above
- `side-by-side.small` (the line above), `tiny-end` ("A tiny living thing! The smallest thing on our walk."), `hint.slide.in` ("Slide this way to see something smaller."), `done.small` ("We walked all the way from an ant down to a tiny living thing!")
- `instruct.check` gains the three pair forms through its slots: "How many tiny living things fit across a red blood cell?", "How many red blood cells fit along a pond swimmer?", "How many pond swimmers fit along a garden ant?"

No line says microbe, bacteria, germ, illness, dirty, clean, a species name, a unit, a magnification or a power of ten, and none says the tiny thing is the smallest living thing there is: "the smallest thing on our walk" is the claim, since smaller cells exist.

## Rule tests (`logic.test.ts`)

- **Facts table:** thirteen stops (−2 to 10) in strictly increasing model length; each new model length inside its recorded range; each of the twelve neighbour buckets the same at both ends of its range, including the 10.6 edge of the swimmer → ant pair.
- **Plans:** `PLANS` gives levels 1–5 exactly the built stop counts, first and last stops, cards, modes and pairs (a guard against a renumbering), and levels 6–7 the rows above; no level 1–5 pair or view reaches below stop 1.
- **View:** `viewLength` strictly increasing over −2 to 7 at levels 6–7 and equal to each stop's length at the integers; drawn sizes never under the dot.
- **Rounds:** across 500 seeds, level 7 gives three different pairs, pair one `k = −2`, pair two `k = −1` or `0`, pair three from 1–6, at least two buckets; `judge` accepts exactly the pair's bucket from three cards; `helpFor` names it; the scripted pair (wrong, wrong, hint, hint again, right) counts two misses and one hint and glows after the second miss.
- **Level 6:** finishes only on a tap of stop −2 and counts nothing.
- **Ranges:** school's order is `[1, 2, 3, 6, 7, 4]`; a smooth round at 3 steps to 6 and at 7 steps to 4; a saved school 5 lands on 4.
- **Layout:** `zoomLayout` at levels 6–7 in the four `lands.test.ts` views and the upright views, at the same minimums as levels 4–5.

## Ghost finger, how-to card and art

- **Ghost finger:** level 6, a real slide from stop 1 to stop −2 pausing on each tick, then a tap on stop −2; level 7, a tap on the right card, then Check.
- **How-to card** additions (the card keeps one note per level and stays inside `howto.test.ts`'s length limit): steps "Slide the other way to see smaller things, and tap what you find." `{ from: 6, to: 6 }`; "Pick how many of the smaller thing fit, then press the tick." `{ from: 7, to: 7 }`. Finish "Tap the smallest thing." `{ from: 6, to: 6 }`; "Three pairs." `{ from: 7, to: 7 }`. Notes: level 6, "Nothing here is ever wrong; this round is for looking. The small things are drawn to the same scale as the rest of the walk, side by side to compare, not where they live. Sizes are rounded from encyclopedia figures."; level 7, "Only the tick counts; a wrong one shows the answer, and the right card glows after two. Show a hint counts once per pair. Sizes are rounded from encyclopedia, NASA, NOAA and CDC figures." The goal widens to "See how much sizes change, from a tiny living thing to all the galaxies we can see." No card text names the tiny thing's kind either.
- **Art** (`art.ts`, palette colours, paper cut-out with crayon outline per [ART-STYLE](../ART-STYLE.md)): the ant's leg filling the view near stop 1; the pond swimmer as Puddle Lens draws it (reuse its drawing if the [reuse map](../DESIGN.md#reuse-map) or its `art.ts` exports one, otherwise the same shape); a red disc with a paler dimple for the blood cell, seen face on; a short rounded rod for the tiny thing. All faceless, no spikes or "germ" look. Tick pictures for the three new stops; the pale water band.
- **Co-play:** "Hand guess" carries on to level 7. **Off-screen** (spoken tip): "Look at a leaf or your skin with a magnifying glass, if you have one. What can you see that you couldn't before?" No sunlight-through-lens, pond-collection or body-sample instructions ([decision 7](../deep-dives/subjects/cells-microbes.md#decisions-for-the-developer)).

## Check tier

New levels on the existing walk and check interactions: typecheck, `logic.test.ts` and the layout, registry, lands, upright and how-to tests; one filtered scripted play of level 6 (slide in, tap stop −2) and level 7 (one wrong Check, a hint, a right Check, two more pairs); one upright screenshot of level 6 at stop −1; `fingerdemo` at levels 6 and 7; `npm run build`, since the how-to card changes. The build re-opens the four pages below and records that check in its verification entry.

## Open decisions

1. **Grown-up levels.** Default: grown-up stays `{4, 5}`, since its play is past the Sun. Alternative: `{ min: 4, max: 7, order: [4, 6, 5, 7] }` so a grown-up meets the small end too.

## Sources (opened 2026-12-04)

- Wikipedia, [*Paramecium caudatum*](https://en.wikipedia.org/wiki/Paramecium_caudatum) ("170–330 micrometres long (usually 200–300 micrometres)").
- Wikipedia, [*Paramecium*](https://en.wikipedia.org/wiki/Paramecium) ("0.06 mm to 0.3 mm in length"; why the genus range is not used).
- Wikipedia, [*Red blood cell*](https://en.wikipedia.org/wiki/Red_blood_cell) ("a disk diameter of approximately 6.2–8.2 μm").
- Wikipedia, [*Escherichia coli*](https://en.wikipedia.org/wiki/Escherichia_coli) ("about 2.0 μm long and 0.25–1.0 μm in diameter").
- Wikipedia, [*Hair*](https://en.wikipedia.org/wiki/Hair) ("varies from 0.017 to 0.18 millimeters"; why the hair stop is dropped).
- The ant's 3.5–5 mm (NatureSpot 3.4–5 mm) is levels 1–3's, from [their sources](zoom-walk.md#sources-checked-2026-12-02).
