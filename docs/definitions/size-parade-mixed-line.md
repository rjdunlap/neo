# Size Parade, level 21: All in one yard (definition)

**Built:** 2026-12-09 ([PR #3043](https://github.com/rjdunlap/neo/pull/3043)), as defined: 26 deals, Velociraptor and Pachycephalosaurus in 19 each and every other animal in 11. The build's source check widened only Velociraptor (below). Defined 2026-12-09.

Defined 2026-12-09 from the "Later" notes of [level 18](size-parade-dinosaur-lengths.md#later), [level 19](size-parade-second-dino-pack.md#later) and [level 20](size-parade-living-bird.md#later), which ask for a mixed line drawn from both dinosaur packs at one scale, with its own definition and source check. It is a fourth use of level 18's built scene (`DinoParade` in `src/games/size-parade/dinos.ts`), dealing a different mix of level 18's and level 19's cutouts each round instead of reading one fixed pack.

**ID.** Size Parade's levels run 1–20 on `origin/main` (checked 2026-12-09: `LEVELS` in `src/games/size-parade/logic.ts`, school `max: 20`; no open PR or branch adds a level), so this is level **21**. No saved level or pin moves.

**Fun action and purpose.** Level 18's yard, start posts, wheeled stands and two lines (shortest first, then longest first), but the four cutouts in a round come from **both** painted sets, and the set changes every round. The learning purpose is level 18's, **comparing lengths fairly from a common starting line** ([K.MD.A.2](https://www.thecorestandards.org/Math/Content/K/MD/), [1.MD.A.1](https://www.thecorestandards.org/Math/Content/1/MD/)). Levels 18 and 19 each repeat one set of four, so by the second play she knows each order by name. Here 26 different sets of four can come up, so she has to look at the drawings again every round. Every animal is also drawn **the same size in every round**, because the scale is fixed, not stretched to each round's longest animal: a Triceratops that was much shorter than a Brachiosaurus in one round is the same Triceratops next to a Tyrannosaurus in the next. Not a facts quiz: names are spoken, and no answer depends on remembering one. No number or metre appears on her screen.

## The scale: one span for both sets

The yard's span is **26 m**, Diplodocus's drawn length and the longest of the eight, in every round, whether or not Diplodocus is dealt. Upright (600 units for 26 m) and landscape (820 units):

| Cutout | Set | Length drawn | Upright | Landscape |
| --- | --- | --- | --- | --- |
| Velociraptor | 19 | 1.8 m | 42 | 57 |
| Pachycephalosaurus | 18 | 3 m | 69 | 95 |
| Stegosaurus | 18 | 9 m | 208 | 284 |
| Triceratops | 19 | 9 m | 208 | 284 |
| Tyrannosaurus | 18 | 12 m | 277 | 378 |
| Edmontosaurus | 19 | 13 m | 300 | 410 |
| Brachiosaurus | 19 | 22 m | 508 | 694 |
| Diplodocus | 18 | 26 m | 600 | 820 |

Velociraptor's and Pachycephalosaurus's tap targets are the 140-unit minimum hit area centred on them, the rule that keeps level 20's 30-unit Archaeopteryx easy to grab. A round without Brachiosaurus or Diplodocus leaves the right part of the yard empty; that is the point of one scale, and the waiting noses still scatter across the room each cutout has (`waitingNoses`). Heights share the length scale and stay capped to the lane, as before.

## Which four come together

Four animals can share a round only where every pair keeps level 18's margin: the shorter one's largest figure raised by a fifth (`DINO_MARGIN`) stays below the longer one's smallest. With the figures below, three pairs fail and never come together:

- **Stegosaurus and Triceratops** (both drawn 9 m),
- **Tyrannosaurus and Edmontosaurus** (14 × 1.2 = 16.8, above 13),
- **Brachiosaurus and Diplodocus** (23 × 1.2 = 27.6, above 24.3).

Every other pair passes; the tightest are Pachycephalosaurus and Triceratops (4.6 × 1.2 = 5.52 against 9), Triceratops and Tyrannosaurus (9.1 × 1.2 = 10.92 against 12) and Edmontosaurus and Brachiosaurus (13 × 1.2 = 15.6 against 18). A **deal** is any four animals from the eight where every pair passes, with at least one from each set and not exactly either whole set (those are levels 18 and 19). With today's figures that is **26 deals**; Velociraptor and Pachycephalosaurus are in 19 each and every other animal in 11.

The deals are **computed in code from `low`, `high` and `DINO_MARGIN`**, never typed in, so a figure the build widens removes exactly the deals it breaks. For example, if a source the build opens puts Pachycephalosaurus at 5 m, 5 × 1.2 = 6 is no longer below a 6 m Triceratops `low`, and the pool drops to 18 deals with Triceratops in only 3. The build ships if, after its sources are in, there are **at least 12 deals and every one of the eight animals is in at least 3**; otherwise the animal that breaks it is left out of the mix (seven animals, recomputed, same floor), and if that still fails the line goes back to a definition.

## The lengths: a fresh source check

Every NHM Dino Directory page was re-opened 2026-12-09 and every figure still matches the code (`DINOS`, `DINOS_2`): Pachycephalosaurus "3.0m", Stegosaurus "9.0m", Tyrannosaurus "12.0m" (the page adds that the largest specimens were "almost 13 metres long"), Diplodocus "26.0m", Velociraptor "1.8m", Triceratops "9.0m", Edmontosaurus "13.0m", Brachiosaurus "22.0m". Second sources, opened the same day unless marked:

| Cutout | Second source this session | `low` / `high` for the build |
| --- | --- | --- |
| Velociraptor | **Build, 2026-12-09:** Carleton University's [Hooper Virtual Paleontological Museum](https://hoopermuseum.earthsci.carleton.ca/velociraptor/titpg.htm), "was 1.5 - 2.0 metres in length". (Definition session: the AMNH OLogy card returned 403; the NHM's [Velociraptor facts](https://www.nhm.ac.uk/discover/velociraptor-facts.html) page gives only "about the size of a Thanksgiving turkey".) | **1.5** / **2** (widened) |
| Pachycephalosaurus | **Still not reached at the build**: Britannica Kids, Britannica and the AMNH returned 403 and the Australian Museum has no fact sheet for it (level 18 read "about 15 feet (4.6 meters)" at Britannica Kids, a speculated maximum) | 3 / 4.6 (carried) |
| Stegosaurus | **Build:** no museum, university or encyclopedia page reached (Britannica, the AMNH OLogy card and the Smithsonian returned 403; the Australian Museum has no fact sheet and the NHM's 2014 news page is gone); the charity Living Paintings' [fact file](https://livingpaintings.org/discoveries/fact-file-stegosaurus) gives "Length: 9 metres", inside the carried range but not counted as the reputable second source (level 18 read "26 - 30 feet" in the Utah State University Eastern handout) | 7.9 / 9.1 (carried) |
| Triceratops | [PBS](https://www.pbs.org/articles/dinosaur-size-comparison-from-smallest-to-tallest), "Length: 30 ft" (9.1 m); Britannica returned 403 | 9 / **9.1** (widened) |
| Tyrannosaurus | [Australian Museum](https://australian.museum/learn/dinosaurs/fact-sheets/tyrannosaurus-rex/), size range "12-14m long" | 12 / 14 |
| Edmontosaurus | [The Canadian Encyclopedia](https://thecanadianencyclopedia.ca/en/article/edmontosaurus), "Adults were in excess of 13 m long" (a floor) | 13 / 13 |
| Brachiosaurus | [Store norske leksikon](https://snl.no/Brachiosaurus), "mellom 18 og 21 meter lang" (between 18 and 21 m); Britannica Kids returned 403 (level 19 read "approximately 75 feet (23 meters)" there) | **18** / 23 (low widened, high carried) |
| Diplodocus | [US National Park Service](https://www.nps.gov/dino/learn/nature/diplodocus-longus.htm), "about 80 feet (24.3 meters) long" and "up to 92 ft (28 m)" | 24.3 / 28 |

**What the build opened (2026-12-09).** A second source for Velociraptor only (above); Pachycephalosaurus and Stegosaurus keep the figures level 18 carried, because no reputable page was reachable from this Mac. The pool is unchanged at 26 deals with the floor met, so the build shipped; a later session that reaches a page for either can widen `low` / `high` in `DINOS`, and the rule tests recheck the floor. **What the definition asked the build to open.** One reputable page (museum, university, government science page or encyclopedia) with a stated body length for each of Velociraptor, Pachycephalosaurus and Stegosaurus, added to this table and the verification entry, widening `low` / `high` to every figure found. Search-result summaries this session (not pages opened, so not cited) mention a Stegosaurus "about 6.5 metres" in Britannica, a Triceratops of "6 to 8.5 meters" at the AMNH and a Pachycephalosaurus of about 4.5 to 5 m in general references; the build confirms or rules out each from the page itself. None of them can join Stegosaurus and Triceratops, which already never meet; a Pachycephalosaurus `high` of 5 m or more is the one that would cut the pool (above).

**Widening level 19's pack changes nothing there.** Brachiosaurus `low` 18 and Triceratops `high` 9.1 go into `DINOS_2` itself (the mix reads the same entries, never a copy, so a figure lives in one place). Level 19's margin still holds: 9.1 × 1.2 = 10.92 < 13 and 13 × 1.2 = 15.6 < 18, and its drawn lengths (`m`) do not move.

## The round

Level 18's round, with one change: at the start of each round the scene deals one of the deals with `ctx.rng` and lines it up shortest first as that round's pack of four. Everything else is level 18's: two lines of three cutouts that together cover the four (`dinoLines`), line one shortest first, line two longest first; layout, lanes, start posts, scattered noses (60-unit gap, tail tips not already in order), lane drop rule, wrong-cutout roll-in and roll-home, second-wrong hint, free moves, finish, accounting, and level 18's end line (`sizedino.birds`). No new voice line: the eight names already exist (`sizedino.name.*`). The cutouts are levels 18's and 19's drawers in `dino-art.ts`, unchanged.

## Code shape

- `logic.ts`: `MIX_DINOS = [...DINOS, ...DINOS_2]` sorted by `m` (the same entry objects), `MIX_SPAN_M = 26` (the longest `m`), `dinoPairFits(a, b)` (the margin test, by `low` / `high`), and `MIX_DEALS`, every four-animal deal computed from them as above, each sorted shortest first. The plan for 21 (`ALL_IN_ONE_YARD`) sets `dinoMix: true` instead of a `dinoPack`.
- An explicit scale: `dinoLen` takes the span in metres (default: the pack's longest `m`, so levels 18–20 stay byte-for-byte), and `tailsMisleading` and `waitingNoses` pass it through. `dinoSpanM(plan, pack)` returns 26 for the mix and the pack's longest `m` otherwise.
- `dinos.ts`: when `plan.dinoMix`, the round's pack is `ctx.rng.pick(MIX_DEALS)` and `perM()` divides by `MIX_SPAN_M`. A new round deals again. No new scene, art or voice.
- `describeLevel(21)`: "Line up four painted dinosaurs from both sets, drawn to one scale, by length, nose to tail, shortest first then longest first".

## Bands and levels

School only, straight after 20: `school: { min: 7, max: 21, order: [7, 8, 12, 13, 14, 15, 18, 19, 20, 21] }`. Pre-K, lap, toddler and preschool keep their `order` and `max`. Not an entry level and no pet lesson. The how-to card at 21 is level 18's (a cutout rolling nose to the post), with the grown-up line "Both sets mixed, a new four each round, all drawn to one scale." No land page changes.

## Rule tests (`logic.test.ts`)

1. Every pair inside every deal passes `dinoPairFits`; no deal is exactly `DINOS` or `DINOS_2`; every deal has an animal from each set.
2. The pool floor: at least 12 deals, and every one of the eight animals is in at least 3 (26 deals with today's figures; the test checks the floor, not 26, so widening a source does not break it unless the pool gets too small).
3. One scale: for each animal, its drawn length is the same in every deal it is in, and Diplodocus fills the span.
4. For many seeds, every dealt line's waiting noses differ by at least 60 units and its tail tips are not in length order, at upright, landscape and tall-phone layouts.
5. Every drawing fits inside the view and every hit area is at least 100 × 140 units (Velociraptor included).
6. `rangeFor(LEVELS, band)` includes 21 for school only; levels 18, 19 and 20 keep their packs and their existing tests pass unchanged.
7. The ghost finger lines both lines up without touching a wrong cutout, for several deals.

## Check tier

New levels on an existing interaction, with the scene reading a dealt pack and a fixed scale: typecheck, the game's unit tests, `fingerdemo` at 21 (`FINGER_ONLY=size-parade FINGER_LEVELS=21`), one browser play of 21 in the `sizeparade` suite, filtered to level 21, since the scene's pack choice changes, and one 390×844 phone screenshot of a waiting line with both small animals in it and one of a finished line. Record the sources the build opens in the verification entry.

## Later

A mix with level 20's pack is left out: at one 26 m span Archaeopteryx would be 12 units long and the swan 35, too small to see as lengths, and a separate scale per round breaks the one-scale point of this level. Height and mass stay out, for level 18's reasons.
