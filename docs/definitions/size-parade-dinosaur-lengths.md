# Size Parade, level 18: Nose to tail (definition)

**Built:** level 18 (built 2026-12-01 on branch `claude/nightly-size-parade-18`, [PR #2582](https://github.com/rjdunlap/neo/pull/2582)); no later level of this definition is open, see “Later”.

Defined 2026-11-30 as [deep time D7](../deep-dives/subjects/deep-time.md#build-slices-in-order), the study's first existing-game content pack (the *Dinosaur Picture Bench* row's "order scaled lengths" in [Size Parade](../games/size-parade.md)). It reuses the line levels' drag to a glowing spot (levels 5–8) and the [Size Parade deep dive](../deep-dives/size-parade.md)'s accounting.

**ID.** Size Parade's levels run 1–17, and no branch adds a level (checked 2026-11-30), so this is level **18**. No saved level or pin moves.

**Fun action and purpose.** Four painted dinosaur cutouts, drawn to one scale, wait in the yard with their noses at different places. She drags them one at a time into lanes whose start post lines every nose up, shortest first, then the next line longest first; the finished line rolls off past the flag on its stands with a bell each. The learning purpose is **comparing lengths fairly from a common starting line**, and seeing that animals of very different shapes can be compared by one measure (nose to tail tip), after [K.MD.A.2](https://www.thecorestandards.org/Math/Content/K/MD/) and [1.MD.A.1](https://www.thecorestandards.org/Math/Content/1/MD/) (order three objects by length, compare two by a third) carried to a scaled picture. It is not a dinosaur-facts quiz: names are spoken but no answer depends on remembering one, keeping inside the NGSS boundary the [deep-time study](../deep-dives/subjects/deep-time.md#anchors-and-evidence-limits) cites. A right line proves the comparison in this picture only.

## The pack: four lengths and where they come from

| Dinosaur | Length used | Source (opened 2026-11-30) | Second source (opened 2026-12-01) |
| --- | --- | --- | --- |
| Pachycephalosaurus | 3 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/pachycephalosaurus.html), "Length: 3.0m" | [Britannica Kids](https://kids.britannica.com/students/article/Pachycephalosaurus/312863), "grew to a maximum length of about 15 feet (4.6 meters)" (a speculated maximum) |
| Stegosaurus | 9 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/stegosaurus.html), "Length: 9.0m" | [Utah State University Eastern Prehistoric Museum handout](https://eastern.usu.edu/prehistoric-museum/_files/exhibits/handout-stegosaurus.pdf), "Length: 26 - 30 feet" (7.9–9.1 m) |
| Tyrannosaurus | 12 m (largest known about 13 m) | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html), "Length: 12.0m"; the page says the largest specimens are almost 13 m | [Australian Museum](https://australian.museum/learn/dinosaurs/fact-sheets/tyrannosaurus-rex/), "12.3 metres long", size range 12–14 m |
| Diplodocus | 26 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/diplodocus.html), "Length: 26.0m" | [US National Park Service, Dinosaur National Monument](https://www.nps.gov/dino/learn/nature/diplodocus-longus.htm), "about 80 feet (24.3 meters) long from head to tail" (the intro says up to 28 m) |

**Second sources (2026-12-01).** With every figure, the margin still holds: each animal's largest figure raised by a fifth stays below the next animal's smallest (5.52 < 7.9, 10.92 < 12, 16.8 < 24.3), so no animal was swapped. The code keeps a low and a high figure per animal in `DINOS`.

**What the check found.** All four figures come from one reputable source, the Natural History Museum's Dino Directory; a second museum figure could not be opened that session (the second sources above were opened at build) (the Smithsonian and AMNH sites refused automated fetches, and the Field Museum, Carnegie and Royal Tyrrell home pages carry no lengths). These are single published estimates, not ranges, and the directory does not say "nose to tail"; the game treats them as total length. Published lengths for a species vary with the specimen and the reconstruction, so the order is only taught where the gap is wide: **each animal's figure, raised by a fifth, stays below the next animal's figure** (3.6 < 9, 10.8 < 12, 15.6 < 26 using the 13 m upper figure for Tyrannosaurus). The tightest pair is Stegosaurus and Tyrannosaurus (9 against 12). Per the study's [decision 1](../deep-dives/subjects/deep-time.md#decisions-for-the-developer), the building session opens one more reputable source for each animal (a museum, university or government science page), lists it in this table and its verification entry, and swaps an animal out rather than ship an order a second source puts inside the margin.

**Birds.** At the end of each round the pet says once that birds are dinosaurs living today ([NHM](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds.html): birds "are living dinosaurs"). The four cutouts are animals that lived long ago; no line says dinosaurs all died out, and nothing brings one back.

## Cutouts, not animals

The study keeps a reconstruction on an illustrated study card so it is never mistaken for a living animal ([what does not fit](../deep-dives/subjects/deep-time.md#candidates-and-overlap-decisions)). So the dinosaurs are **painted flat cutouts on little wheeled stands**, like a school play: a side view with a thin cream outline and a stand with two wheels under it. They never walk, roar, blink or strut; the finish is the line rolling off on its wheels. Original code-drawn `Graphics` art (in `art.ts`, palette colours, one fill per animal from the friends' colours, never a named real-world reconstruction's look), each in a level posture with the tail held straight back, so **the drawing's horizontal extent is exactly the scaled length**. No sprites, no imported art.

## Why this does not break the deep dive's "left out on purpose"

- **Mixed animals in one line.** Left out because a bunny's ears make "tallest" a trick question. Here the measure is length along one line from one start post, so heads, plates and necks do not count; that difference is the point of the level, and the cue says it.
- **Units and rulers.** Inchworm Measure owns units. No number or metre appears on the child's screen: the cutouts are "drawn to one scale". The grown-ups' how-to card names the scale and source; the child compares lengths only.

## The round

Two lines of three cutouts, each drawn from the four (seeded; the two lines leave out different animals, so every round shows all four). Line one is **shortest first**, line two **longest first**, the same rule as levels 7–8 with rank by length.

**Layout.** Three waiting rows above a yard of three lanes; each lane has a start post on the left (a short striped pole) and the cutout faces left, nose to the post. Upright (768 × 1024): post at x = 70, 26 m spans 600 units (about 23 units a metre: Pachycephalosaurus 69, Stegosaurus 208, Tyrannosaurus 277, Diplodocus 600); a 150-unit header, three waiting rows and three lanes of 120 each with a 40-unit gap. Landscape (1024 × 768): post at x = 90, 26 m spans 820 units (Pachycephalosaurus 95); a 110-unit header, rows and lanes of 100 each and a 20-unit gap (730 in all). Lay out from `view` in `resize()`.

**Touch targets.** As with the smallest friend today, the target is not the drawing: each waiting cutout's hit area is its row's full height (at least 100 units) and its drawing's width, never less than 140 units centred on it. The drag uses `src/engine/drag.ts` with touch-down feedback (the stand's wheels lift).

**Noses scattered, so the eye can lie.** In the waiting rows each nose sits at a seeded x within the room its length leaves (Diplodocus has almost none and stays near the post). Two rules hold for every dealt line: two waiting noses differ by at least 60 units, and the waiting tail tips are **not** already in length order (whatever is not Diplodocus is pushed right enough that a shorter tail reaches further), so "whose tail reaches furthest" is not the answer until the noses meet the post.

**Placing.** The glowing lane is the next in the line (top lane first). A drop resolves like `dropSpot`, with lanes in place of spots: within the glowing lane's band it lands there, otherwise in the nearest lane within half a lane's spacing, or nowhere.

- **Right cutout on the glowing lane:** it rolls in nose to the post with its bell (the longest lowest, `sizeBell`), and the next lane glows.
- **Wrong cutout on the glowing lane:** it rolls in nose to the post first, so she sees the comparison, then rolls home with a gentle boing; the right one still waiting hops, and the pet says "Nose to the post: the Stegosaurus is longer than one still waiting" (shortest-first; "shorter" for longest-first). That is a miss. The second wrong in a lane glows the right cutout and counts one hint.
- **Free:** a drop on another lane ("This lane first!", the existing tick and pulse), a drop away from the yard (floats home), and a tap without a drag on a waiting cutout, which says its name (at most once every three seconds).

**Finish.** A full line gives each cutout its bell from the top lane down, then the line rolls off right past the flag. After line two the pet's birds line plays and the round ends with one sticker (the shell awards it). Accounting through `ctx.finish({ misses, hints })` with the levels 7–8 rules: two smooth rounds step up, two struggling rounds step down (school is at its top, so this only steps down).

## Words (`voice.ts`)

- `sizedino.instruct`: "Line them up, shortest first. Roll each nose to the post." and `sizedino.instructLong`: "Now longest first. Nose to the post."
- `sizedino.wrongShort` / `sizedino.wrongLong`: "Nose to the post: the {dino} is longer (shorter) than one still waiting."
- `sizedino.name.*`: the four names, said on a tap or a pick-up.
- `sizedino.birds`: "Birds are dinosaurs too, the ones living today."
- The existing "This lane first!" tick reuses the line's off-spot line with "lane" wording (`sizedino.laneFirst`).

No line says how many metres. Device speech until the lines are rendered (a later Better voice item, not this build).

## Bands and levels

School only, after 15: `school: { min: 7, max: 18, order: [7, 8, 12, 13, 14, 15, 18] }`. Pre-K keeps `max: 15`; lap, toddler and preschool keep their `order`, so 18 never reaches them. `describeLevel(18)`: "Line up painted dinosaurs by length, nose to tail, shortest first then longest first". Not an entry level and no pet lesson. The land page (Puzzle Peaks) is unchanged: the level is inside the existing game.

## Rule tests (`logic.test.ts`)

1. The pack's figures keep the margin: for each neighbour pair, the shorter's upper figure × 1.2 is below the longer's figure.
2. Each round deals two lines of three distinct cutouts, together covering all four, line one shortest first and line two longest first.
3. For many seeds, every dealt line's waiting noses differ by at least 60 units somewhere and its waiting tail tips are not in length order, at both upright and landscape layouts.
4. Scaled lengths: Diplodocus fills the yard's span, every drawing fits inside the view, and every hit area is at least 100 × 140 units.
5. The lane drop rule (glowing lane band, nearest lane, nowhere) and that the wrong-cutout line names the shorter or longer correctly.
6. `rangeFor(LEVELS, band)` includes 18 for school only.
7. The ghost finger lines both lines up without touching a wrong cutout.

## Ghost finger, how-to card, registration

`autotouch()` drags the shortest (then the longest) waiting cutout to the glowing lane, reading lengths from the plan. The how-to card at level 18 shows a cutout rolling nose to the post, with the grown-up line "Drawn to one scale from the Natural History Museum's lengths." `npm run game-docs` regenerates the game page's tables; its design notes gain a paragraph for level 18.

## Check tier

New interaction (the line rule is unchanged, but the lanes, post, scattered noses and roll-in are new): typecheck, unit tests, one filtered scripted play of level 18 in portrait with one wrong cutout and one hint, one portrait screenshot, and `fingerdemo` at 18. `npm run build` only if shared files change. Record the second source per animal in the verification entry.

## Later

A second pack of animals is [built as level 19](size-parade-second-dino-pack.md) (2026-12-05). A living bird lined up with long-ago ones at one scale is [built as level 20](size-parade-living-bird.md) (2026-12-07). A mixed line from this pack and level 19's at one scale is [defined as level 21](size-parade-mixed-line.md) (2026-12-09). A height or mass comparison is not this level: height brings back the trick question, and mass belongs to Seesaw Balance.

## As built (2026-12-01)

The scene is `DinoParade` in `src/games/size-parade/dinos.ts` (art in `dino-art.ts`; the plan `NOSE_TO_TAIL`, the `DINOS` pack and `dinoLayout` in `logic.ts`). Departures from the sections above:

- **Yard layout.** Where the yard would reach the pet's bottom-left corner (160×170; for example 768×1024 upright and 1024×768 landscape) the start posts move to x=170 and the span shrinks to fit. On a tall phone upright (768×1662) the numbers above hold (post 70, span 600).
- **Heights** share the length scale but are capped to the lane.
- **A resize mid-move** re-lays the line once it settles.
- **A drop while a wrong cutout is rolling** gets a tick.
