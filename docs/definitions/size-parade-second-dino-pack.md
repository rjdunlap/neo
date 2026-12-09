# Size Parade, level 19: Little claws to long necks (definition)

**Built:** level 19 (built 2026-12-05, [PR #2835](https://github.com/rjdunlap/neo/pull/2835)); no later level of this definition is open, see “Later”.

Defined 2026-12-05 from the [dinosaur lengths definition](size-parade-dinosaur-lengths.md)'s "Later" ("a second pack … needs its own definition and source check"). It is a second content pack on level 18's built scene (`DinoParade` in `src/games/size-parade/dinos.ts`), with its own source check and the same margin rule, so the order a child builds is one no reputable figure contradicts.

**ID.** Size Parade's levels run 1–18 on `origin/main` (checked 2026-12-05: `LEVELS` in `src/games/size-parade/logic.ts`, no open PR or branch adds a level), so this is level **19**. No saved level or pin moves.

**Fun action and purpose.** The same yard, start posts, wheeled stands and two lines (shortest first, then longest first) as level 18, with four new painted cutouts: a little feathered Velociraptor, a frilled Triceratops, a duck-billed Edmontosaurus and a long-necked Brachiosaurus. The learning purpose is level 18's, **comparing lengths fairly from a common starting line**, after [K.MD.A.2](https://www.thecorestandards.org/Math/Content/K/MD/) and [1.MD.A.1](https://www.thecorestandards.org/Math/Content/1/MD/), now with two new traps for the eye: the Triceratops's big frill makes it look larger than a longer, lower Edmontosaurus, and the Velociraptor is so small that its scattered nose can sit further right than anyone else's. Not a dinosaur-facts quiz: names are spoken, and no answer depends on remembering one.

Why a second pack and not a new rule: level 18's pack is only four animals, so by the second play she knows the order by name. A second pack makes her look again, which is the comparison the level teaches. A living bird was considered (the dinosaur definition's other "Later" option) and left out: a bird's published length is beak to tail with the neck curled, not a horizontal extent, and the smallest bird large enough to see at this scale (an ostrich, about 2 m) sits inside the margin of a Velociraptor. The birds line stays and gains one feathered cutout instead (below).

## The pack: four lengths and where they come from

All opened 2026-12-05.

| Cutout | Length drawn (`m`) | Source 1 | Source 2 | `low` / `high` |
| --- | --- | --- | --- | --- |
| Velociraptor | 1.8 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/Velociraptor.html), "1.8m" | [AMNH OLogy card](https://amnh.org/explore/ology/ology-cards/018-velociraptor-mongoliensis), "Length: 1.8 meters (6 feet) long" | 1.8 / 1.8 |
| Triceratops | 9 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/Triceratops.html), "9.0m" | [Britannica](https://www.britannica.com/animal/Triceratops), "body length … approached 9 metres (30 feet)" | 9 / 9 |
| Edmontosaurus | 13 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/Edmontosaurus.html), "13.0m" | [The Canadian Encyclopedia](https://thecanadianencyclopedia.ca/en/article/edmontosaurus), "Adults were in excess of 13 m long" | 13 / 13 (see below) |
| Brachiosaurus | 22 m | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/brachiosaurus.html), "22.0m" | [Britannica Kids](https://kids.britannica.com/students/article/Brachiosaurus/310341), "approximately 75 feet (23 meters) in length" | 22 / 23 |

**The margin.** As in level 18, each animal's largest figure raised by a fifth stays below the next animal's smallest: 1.8 × 1.2 = 2.16 < 9; 9 × 1.2 = 10.8 < 13; 13 × 1.2 = 15.6 < 22. The tightest pair is Triceratops and Edmontosaurus (10.8 against 13). Edmontosaurus's second source gives only a floor ("in excess of 13 m"); the margin to Brachiosaurus holds for any Edmontosaurus figure under 18.3 m, which is above every published adult estimate the session saw, so `high` stays 13 and the rule test keeps the margin honest if a builder raises it. The building session re-opens each source, and if one now gives a figure inside the margin, swaps that animal out (Iguanodon or Ankylosaurus are the fallbacks to check) rather than ship the order.

**Feathers.** Velociraptor is drawn with a paper feather fringe on its arms and tail (the AMNH card and the [NHM's Velociraptor page](https://www.nhm.ac.uk/discover/velociraptor-facts.html) both describe a feathered animal). The feathers are inside the drawn length: the tail feathers do not reach past the tail tip that the length ends at. The end-of-round birds line is unchanged; no new fact line is added.

## Cutouts, not animals

Exactly level 18's rule: painted flat cutouts on two-wheeled stands, side view, crayon outline in a darker shade of the fill ([ART-STYLE](../ART-STYLE.md)), level posture with the tail held straight back, never walking, roaring or blinking, so **the drawing's horizontal extent is exactly the scaled length**. Original code-drawn `Graphics` in `dino-art.ts`, one fill per animal from the friends' colours, never a named real reconstruction's look.

- **Velociraptor:** low body, long straight tail, feather fringe on the folded arm and along the tail.
- **Triceratops:** three horns and a big frill. The frill makes it the tallest of the four after Brachiosaurus's head; that is on purpose (taller-looking is not longer).
- **Edmontosaurus:** long flat duck bill, long low body and tail, so it reads lower than the Triceratops though it is longer.
- **Brachiosaurus:** the neck held forward and only slightly raised (at most about 20°) so the nose leads the post and the horizontal extent stays the scaled length; heights share the length scale and stay capped to the lane, as level 18's do.

## The round

Level 18's round unchanged: two lines of three cutouts, together covering all four (`dinoLines`), line one shortest first, line two longest first; the layout, lanes, start posts, scattered noses (60-unit gap, tail tips not already in order), lane drop rule, wrong-cutout roll-in and roll-home, second-wrong hint, free moves, finish, birds line and accounting are all level 18's. Only the pack changes.

**Scale.** The pack's own longest animal fills the yard's span, as in level 18, so Brachiosaurus spans 600 units on a tall phone upright and Velociraptor is about 49 (Triceratops 245, Edmontosaurus 355). Velociraptor's tap target is the 140-unit minimum hit area centred on it, the same rule that keeps level 18's Pachycephalosaurus easy to grab. The two levels are at different scales; no screen compares them.

## Code shape

- `logic.ts`: the pack becomes a parameter. Widen `Dino` with the four ids; add `DINOS_2` (same shape as `DINOS`) or turn the pack into `DINO_PACKS[0|1]`; the plan for 19 (`LITTLE_TO_LONG`) carries which pack it uses. `dinoLen`, `tailsMisleading`, `waitingNoses` and `dinoLayout` take the pack (or its lengths) instead of reading `DINOS` directly. Keep level 18's behaviour byte-for-byte.
- `dinos.ts`: `DinoParade` reads the pack from the plan (its `perM()` divides by the pack's longest `m`). No new scene.
- `dino-art.ts`: four new cutout drawers, keyed by id like the first four.
- `voice.ts`: `sizedino.name.velociraptor`, `.triceratops`, `.edmontosaurus`, `.brachiosaurus` ("Velociraptor!" and so on), handled like level 18's four names (device speech, the unrendered `sizedino` prefix). No other new line: the instructions, wrong-cutout lines (slotted with `{dino}`), lane and birds lines are reused.
- `describeLevel(19)`: "Line up a second set of painted dinosaurs by length, nose to tail, shortest first then longest first".

## Bands and levels

School only, straight after 18: `school: { min: 7, max: 19, order: [7, 8, 12, 13, 14, 15, 18, 19] }`. Pre-K, lap, toddler and preschool keep their `order` and `max`, so 19 never reaches them. Not an entry level and no pet lesson. The how-to card at 19 is level 18's (a cutout rolling nose to the post), with the grown-up line "A second set, drawn to one scale from the Natural History Museum's lengths." No land page changes.

## Rule tests (`logic.test.ts`)

1. Pack two keeps the margin: for each neighbour pair, the shorter's `high` × 1.2 is below the longer's `low`.
2. `sizePlan(19)` uses pack two and `sizePlan(18)` still uses pack one (level 18's existing tests pass unchanged).
3. For many seeds, every dealt pack-two line's waiting noses differ by at least 60 units and its tail tips are not in length order, at upright and landscape layouts and the tall-phone layout.
4. Pack-two scaled lengths: Brachiosaurus fills the span, every drawing fits inside the view, every hit area is at least 100 × 140 units (Velociraptor included).
5. `rangeFor(LEVELS, band)` includes 19 for school only.
6. The ghost finger lines both pack-two lines up without touching a wrong cutout.

## Check tier

Content pack on a built scene (new art, no new interaction): typecheck, unit tests, `fingerdemo` at 19 (`FINGER_ONLY=size-parade FINGER_LEVELS=19`), and one 390×844 phone screenshot of a waiting line and one of a finished line. No browser suite unless the shared scene's code changes beyond reading the pack. Record the re-opened sources in the verification entry.

## Later

A third pack needs its own definition. A mixed line drawn from both packs at one scale is [defined as level 21](size-parade-mixed-line.md) (2026-12-09): a new four each round on a fixed 26 m span, Velociraptor about 42 units upright. A living bird at one scale with long-ago animals is [defined as level 20](size-parade-living-bird.md) (2026-12-06): a mute swan drawn in flight, neck outstretched, beside smaller long-ago animals, which answers the objection above for that pack (its build still confirms how a bird's length is measured).
