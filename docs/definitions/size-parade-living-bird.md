# Size Parade, level 20: A swan in the parade (definition)

**Built:** level 20 built 2026-12-07 (PR #2880); the pack is Archaeopteryx, mute swan, Deinonychus and **Iguanodon**, because the build's second source showed Gallimimus fails the margin (see “Built 2026-12-07: sources and the swap”). Nothing is left to build here; “Later” holds the only follow-ups.

Defined 2026-12-06 from the "Later" notes of [level 18](size-parade-dinosaur-lengths.md#later) and [level 19](size-parade-second-dino-pack.md#later), which ask for a living bird lined up with long-ago animals at one scale, with its own source check and the same margin rule. It is a third content pack on level 18's built scene (`DinoParade` in `src/games/size-parade/dinos.ts`), read through the pack parameter level 19 added (`DINO_PACKS`, `dinoPackOf`).

**ID.** Size Parade's levels run 1–19 on `origin/main` (checked 2026-12-06: `LEVELS` in `src/games/size-parade/logic.ts`, school `max: 19`; no open PR or branch adds a level), so this is level **20**. No saved level or pin moves.

**Fun action and purpose.** Level 18's yard, start posts, wheeled stands and two lines (shortest first, then longest first), with four painted cutouts: a little Archaeopteryx, a **mute swan in flight**, a Deinonychus and a long-legged Gallimimus. The learning purpose is level 18's, **comparing lengths fairly from a common starting line** ([K.MD.A.2](https://www.thecorestandards.org/Math/Content/K/MD/), [1.MD.A.1](https://www.thecorestandards.org/Math/Content/1/MD/)), now with one animal she can meet at a pond. A swan she knows gives the long-ago animals a felt size: a swan is longer than Archaeopteryx, and Deinonychus is more than twice a swan. It also makes level 18's end line concrete: the swan is one of the dinosaurs living today. Not a facts quiz: names are spoken, and no answer depends on remembering one. No number or metre appears on her screen.

## Why a swan, and how this answers level 19's objection

Level 19 left a bird out for two reasons: a bird's published length did not look like a horizontal extent, and the smallest bird big enough to see at that pack's scale (an ostrich, about 2 m) sat inside Velociraptor's margin. This pack answers both:

- **Scale.** The pack's longest animal is 6 m, not 22–26 m, so a 1.5 m bird is 150 units long on a tall phone upright, bigger than level 19's Velociraptor. No ostrich is needed.
- **Horizontal extent.** A bird's length figure runs from bill tip to tail tip. A swan **flies with its neck outstretched** ([RSPB](https://www.rspb.org.uk/birds-and-wildlife/mute-swan), "It flies with its neck outstretched"), so a cutout in flight, neck straight forward and feet tucked under the tail, has a horizontal extent equal to that length. A swimming swan holds its neck in an S-curve ([Audubon](https://www.audubon.org/field-guide/bird/mute-swan)), which is why the cutout flies.
- **Not yet confirmed: how the length figure is measured.** This session found no reputable page stating that a bird's length is taken bill tip to tail tip with the neck stretched (the BTO BirdFacts "about" pages and the Audubon guide index say nothing on it; AllAboutBirds and Britannica refused automated fetches). The building session opens one ornithological source that says how length is measured (a field guide's or bird society's "measurements" note, or BTO biometrics) and cites it in the verification entry. **If it finds the figure is not a stretched bill-to-tail length, the swan is not built:** the line goes back to a definition instead of shipping a drawing whose extent is not the length.

## The pack: four lengths and where they come from

All opened 2026-12-06.

| Cutout | Length drawn (`m`) | Source 1 | Source 2 | `low` / `high` now |
| --- | --- | --- | --- | --- |
| Archaeopteryx | 0.5 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/archaeopteryx.html), "Length: 0.5m" | to open at build | 0.5 / 0.5 |
| Mute swan | 1.5 m | [The Wildlife Trusts](https://www.wildlifetrusts.org/wildlife-explorer/birds/waterfowl/mute-swan), "Length: 1.5m" | [Audubon](https://www.audubon.org/field-guide/bird/mute-swan), female "1.4-1.6 m", male "1.4-1.5 m" (wingspan listed separately) | 1.4 / 1.6 |
| Deinonychus | 3.4 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/deinonychus.html), "Length: 3.4m" | to open at build | 3.4 / 3.4 |
| Gallimimus | 6 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/gallimimus.html), "Length: 6.0m" | to open at build | 6 / 6 |

**Second sources.** The swan has two. For the dinosaurs this session reached only the NHM: Britannica and AllAboutBirds returned 403, the AMNH OLogy cards returned 403, and the Britannica Kids, Australian Museum and Yale Peabody pages tried returned 404. As level 18 did, the building session opens one more reputable page (museum, university or government science page) for each dinosaur, adds it to this table and the verification entry, and widens `low`/`high` to every figure it finds.

**The margin.** Each animal's largest figure raised by a fifth stays below the next animal's smallest: 0.5 × 1.2 = 0.6 < 1.4; 1.6 × 1.2 = 1.92 < 3.4; 3.4 × 1.2 = 4.08 < 6. The tightest pair is **Deinonychus and Gallimimus**, so Gallimimus's second source matters most:

- The order holds while Deinonychus's largest figure stays under 5 m (5 × 1.2 = 6) and its smallest above 1.92 m, and while Gallimimus's smallest stays above 4.08 m (or above Deinonychus's new `high` × 1.2).
- **If Gallimimus fails,** the fallback is Iguanodon (NHM Dino Directory lists it at 10 m, to re-open and second-source at build). That makes 10 m the span, so Archaeopteryx draws about 30 units and the swan about 90 upright; the hit areas stay at their minimum. Ornithomimus (NHM, "Length: 4.0m") is **not** a fallback: 3.4 × 1.2 = 4.08 is above 4.0.
- **If Deinonychus fails** against the swan or Gallimimus, swap it for another NHM animal between 2 m and 5 m that clears both neighbours, checked the same way.

## Cutouts, not animals

Level 18's rule for all four, the swan included: painted flat cutouts on two-wheeled stands, side view, crayon outline in a darker shade of the fill ([ART-STYLE](../ART-STYLE.md)), never walking, flapping, roaring or blinking, so **the drawing's horizontal extent is exactly the scaled length**. Original code-drawn `Graphics` in `dino-art.ts`, one fill per animal from the friends' colours. The finish is the line rolling off on its wheels, as before.

- **Archaeopteryx:** small, level body, long straight bony tail, arms folded. Feathers are drawn only if the page the build opens for it states them; the NHM's page says only that it was "roughly the size of a magpie". Never called "the first bird".
- **Mute swan:** in flight on a taller stand post, neck straight forward, bill leading the post, feet tucked under the tail and never past the tail tip, both wings raised above the back (an upstroke) so they add height, not length. White fill with an orange bill; wing height is capped to the lane like every other cutout's height.
- **Deinonychus:** level body, tail held straight back, a big curved claw on the foot. Plain (no feathers) unless the page the build opens for it states them.
- **Gallimimus:** long legs, long neck held forward and only slightly raised (at most about 20°, as level 19's Brachiosaurus), small head, tail straight back. Plain unless a source opened at build states feathers.

## The round

Level 18's round unchanged: two lines of three cutouts that together cover all four (`dinoLines`), line one shortest first, line two longest first; layout, lanes, start posts, scattered noses (60-unit gap, tail tips not already in order), lane drop rule, wrong-cutout roll-in and roll-home, second-wrong hint, free moves, finish and accounting are level 18's. The wrong-cutout line's `{dino}` slot takes "swan" as it takes any name ("Nose to the post: the swan is longer than one still waiting"). The existing lines that say "dinosaur" (`sizedino.laneFirst`, `sizedino.hint`) stay true: the swan is a dinosaur too.

**Scale.** The pack's longest animal fills the yard's span: upright (600 units for 6 m) Archaeopteryx 50, swan 150, Deinonychus 340, Gallimimus 600; landscape (820 units) 68, 205, 465 and 820. Archaeopteryx's tap target is the 140-unit minimum hit area centred on it, the rule that keeps level 18's Pachycephalosaurus and level 19's Velociraptor easy to grab. No screen compares this level's scale with 18's or 19's.

**End line.** After line two the pet says `sizedino.birdsSwan`, "The swan is a bird, and birds are the dinosaurs living today.", in place of level 18's `sizedino.birds`. Nothing says dinosaurs all died out, and nothing brings one back. The source is the one level 18 cites ([NHM](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds.html): birds "are living dinosaurs").

## Code shape

- `logic.ts`: widen `Dino` with `archaeopteryx`, `swan`, `deinonychus`, `gallimimus` (the type keeps its name: the swan is a dinosaur too); add `DINOS_3` (same shape as `DINOS`, shortest first) as `DINO_PACKS[2]`; the plan for 20 (`SWAN_PARADE`) sets `dinoPack: 2`. Levels 18 and 19 stay byte-for-byte.
- A per-pack end line: the plan (or the pack) names its end voice id, `sizedino.birds` for packs 0–1 and `sizedino.birdsSwan` for pack 2, so `DinoParade` does not test for the swan by id.
- `dino-art.ts`: four new cutout drawers keyed by id. The swan's stand post is taller so the raised wings clear the wheels; the stand is not part of the length.
- `voice.ts`: `sizedino.name.archaeopteryx`, `.swan` ("Swan!"), `.deinonychus`, `.gallimimus`, and `sizedino.birdsSwan`. The `sizedino` prefix is not one the clip renderer picks (`PREFIXES` in `scripts/voice-clips/clips.mjs`), so these stay on device speech and the clip test does not fail; check that still holds at build. Run `node scripts/content-barrels.mjs` after.
- `describeLevel(20)`: "Line up a flying swan with painted dinosaurs by length, nose to tail, shortest first then longest first".

## Bands and levels

School only, straight after 19: `school: { min: 7, max: 20, order: [7, 8, 12, 13, 14, 15, 18, 19, 20] }`. Lap, toddler, preschool and pre-K keep their `order` and `max`, so 20 never reaches them. Not an entry level and no pet lesson. The how-to card at 20 is level 18's (a cutout rolling nose to the post), with the grown-up line "A living swan and three dinosaurs, drawn to one scale from museum and bird-guide lengths." No land page changes.

## Rule tests (`logic.test.ts`)

1. Pack three keeps the margin: for each neighbour pair, the shorter's `high` × 1.2 is below the longer's `low`.
2. `sizePlan(20)` uses pack three; `sizePlan(18)` and `sizePlan(19)` keep packs one and two (their existing tests pass unchanged).
3. For many seeds, every dealt pack-three line's waiting noses differ by at least 60 units and its tail tips are not in length order, at upright, landscape and tall-phone layouts.
4. Scaled lengths: Gallimimus fills the span, every drawing (the swan's raised wings included) fits inside the view and its lane, every hit area is at least 100 × 140 units (Archaeopteryx included).
5. `rangeFor(LEVELS, band)` includes 20 for school only.
6. The end line is `sizedino.birdsSwan` for pack three and `sizedino.birds` for packs one and two.
7. The ghost finger lines both pack-three lines up without touching a wrong cutout.

## Check tier

Content pack on a built scene (new art and one end line, no new interaction): typecheck, unit tests, `fingerdemo` at 20 (`FINGER_ONLY=size-parade FINGER_LEVELS=20`), and one 390×844 phone screenshot of a waiting line (the swan's wings within the lane) and one of a finished line. No browser suite unless the shared scene's code changes beyond reading the pack and its end line. Record the re-opened sources, the second source for each dinosaur and the bird-length measurement source in the verification entry.

## Built 2026-12-07: sources and the swap

Level 20 was built with this pack (PR #2880), opened 2026-12-07. Sources found by the build, with the `low` / `high` the code keeps (`DINOS_3`):

| Cutout | Length drawn | Sources | `low` / `high` |
| --- | --- | --- | --- |
| Archaeopteryx | 0.5 m | NHM Dino Directory; [Britannica Kids](https://kids.britannica.com/students/article/Archaeopteryx/316485), "reached 2 feet (60 centimeters)" and "completely feathered body" | 0.5 / 0.6 |
| Mute swan | 1.5 m | The Wildlife Trusts, 1.5 m; Audubon, 1.4 to 1.6 m | 1.4 / 1.6 |
| Deinonychus | 3.4 m | NHM; [Museums Victoria](https://calico-prod.museumsvictoria.com.au/media/3446/deinonychus.pdf), "3–4 metres long" | 3 / 4 |
| Iguanodon | 10 m | [NHM](https://www.nhm.ac.uk/discover/dino-directory/iguanodon.html), "10.0m"; [Royal Belgian Institute of Natural Sciences](https://collections.naturalsciences.be/ssh-paleontology/masterpieces/bernissart), "adults measured between 9 and 11 metres long" | 9 / 11 |

- **Gallimimus failed and Iguanodon replaced it.** [Museums Victoria](https://calico-prod.museumsvictoria.com.au/media/3441/gallimimus.pdf) gives "4–6 metres long"; with Deinonychus now at 4 m high, 4 × 1.2 = 4.8 is above 4, so the order is not safe. With Iguanodon the pairs hold: 0.6 × 1.2 = 0.72 < 1.4, 1.6 × 1.2 = 1.92 < 3, 4 × 1.2 = 4.8 < 9. This is the fallback above; 10 m fills the span, so upright Archaeopteryx is 30 units, the swan 90, Deinonychus 204 and Iguanodon 600, with hit areas at the 140-wide minimum.
- **Archaeopteryx is drawn with feathers**, as tail vanes, because Britannica Kids states a completely feathered body. Deinonychus is plain.
- **How a bird's length is measured (the open check above).** The [Naturalis Biodiversity Center glossary](https://bris.linnaeus.naturalis.nl/linnaeus_ng/app/views/glossary/term.php?id=37440) defines total length as "from tip of bill to end of tail ... with the neck extended and the bill in line, as in a museum specimen"; Rasmussen and Anderton, *Birds of South Asia: The Ripley Guide* vol. 2, pp. 18 to 19 (quoted on Wikipedia, "Bird measurement") lay the bird on its back, neck stretched, bill to tail tip. So the flying swan's horizontal extent equals its length and the swan is built.

## Later

A mixed line from level 18's and level 19's packs at one scale is [defined as level 21](size-parade-mixed-line.md) (2026-12-09); it leaves this pack out, since at a 26 m span Archaeopteryx would be 12 units long. Another living animal beside long-ago ones needs its own definition and source check. Height and mass stay out, for level 18's reasons.
