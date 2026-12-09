# Time Zoom level 3, *Three in one billion* (definition)

Defined 2026-12-08 from [Time Zoom](time-zoom.md#later)'s Later note ("a third path"), as the Next ten line asked: a new card on a new path through 400–200 million years, and a level built on it. **Built 2026-12-08** ([verification](../verification/2026-12-08-time-zoom-level-3-three-in-one-billion.md)). Game page: [Time Zoom](../games/time-zoom.md).

**The new card is Arthropleura, not Dimetrodon.** Dimetrodon still has no two pages that load with its dates (see [the dates](#the-new-card-and-its-dates)), so this level takes the line's other choice, "another sourced card on a new path". Arthropleura, the giant millipede about as long as a small car, lived **346 to 290 million years ago**, which sits inside the billion view's 400–200 million piece. No current card uses that piece, so it is a new path.

**Fun action and purpose.** Levels 1–2 send cards down paths that split at Earth's line or at the billion view. Level 3 deals **three cards that all open the same first piece**, *1 billion–now*, and then need three *different* neighbouring pieces at the billion view: Anomalocaris (600–400 million), Arthropleura (400–200 million) and a dinosaur (200 million–now). The first zoom becomes easy and familiar; the second asks her to read the piece ends closely, because the right piece's neighbour is often one step away ("a bit too long ago", "not long enough ago"). At the end the three dots sit together in the last billion years, oldest first. The learning purpose is the game's own, nested scales on a number line, narrowed to **comparing a date with the ends of adjacent equal pieces** (multiples of 200 million) and **ordering three dates** ([4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/)). Within the study's boundary ([MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe)), the dates are museum figures printed on the card.

## The new card and its dates

| Card | Dates used | Source 1 | Source 2 |
| --- | --- | --- | --- |
| Arthropleura | 346 to 290 million years ago | [NHM, Largest ever millipede's head revealed](https://www.nhm.ac.uk/discover/news/2024/october/largest-ever-millipede-head-revealed.html) (opened 2026-12-08): "Living between 346 and 290 million years ago" | [NHM, World's largest terrestrial arthropod was a car-sized millipede](https://www.nhm.ac.uk/discover/news/2021/december/worlds-largest-terrestrial-arthropod-was-car-sized-millipede.html) (opened 2026-12-08): "living over 300 million years ago", in the Carboniferous (about 359 to 299 million years ago); about 2.6 metres long, "similar to that of a small car" |

Both pages are the Natural History Museum's, a year apart and on different finds; unlike every other card, this one's two sources come from one institution, so a later session that can load another museum's page should add it. The second page puts Arthropleura "over 300 million years ago" in the Carboniferous (about 359 to 299 million) and gives no range of its own; the first page's range runs a little past that period's end, so the card uses the first page's 346 to 290. The second page also has a sentence about when Arthropleura disappeared that does not agree with its own other dates; it is not used, and as in levels 1–2 no line says anything died out ([decision 3](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)).

**Dimetrodon, tried again.** On 2026-12-08 the Harvard Museum of Natural History, Britannica, Smithsonian Magazine and University of Waterloo Earth Sciences Museum pages returned 403, the Sam Noble Museum page came back as an unreadable PDF, and the pages that loaded (PBS's Permian animals article and UC Berkeley's pelycosaur page) say only "Early Permian" or "the Permian", with no figure in millions. It stays in the Later note.

**The path.** Arthropleura opens *1 billion–now* at Earth's line, then *400–200 million* at the billion view (its dates touch no piece end at either zoom: rule test 1). Its close-view window keeps the usual 12 million years at each end, **358 to 278**, and it hangs at its range's middle, **318**. At the close view that window is 80 million years, over 300 units at both layouts.

**It joins levels 1 and 2 too.** Arthropleura becomes the fourth path in `PATHS` (`'arthropleura'`), so level 1's "never the same path twice in a row" and level 2's "two cards on different paths" include it. Its level-1 finish line is Anomalocaris's form: "Most of Earth's story came before Arthropleura too." (its oldest date, 346 million, is well under half of 4,500 million: rule test 9).

## Bands and the ladder

| Level | Name | Bands | Round |
| --- | --- | --- | --- |
| 1 | *Where did it live?* | school, grown-up | As built, now dealing from four paths |
| 2 | *Older and older* | school, grown-up | As built, two cards on two of the four paths |
| 3 | ***Three in one billion*** | school, grown-up | Anomalocaris, Arthropleura and one seeded dinosaur, in seeded order; each is found, zoomed twice and hung, then the views zoom back out to Earth's line and the next card comes into the tray |

`LEVELS = { school: { min: 1, max: 3 }, grownup: { min: 1, max: 3 } }`; no `order`. Level 3 is the school top, still under the how-to card's "About 10 and up" note, with no gate. `LEVEL_NAMES` gains *Three in one billion* and `levelName` clamps to 3.

## The round

Each card is played exactly as in [levels 1–2](time-zoom.md#the-round): light a piece, Zoom in (judged), light a piece, Zoom in (judged), drag the card and Hang it (judged), with Back out free at any time before the hang. Only what changes:

1. **Three cards, one at a time.** The tray holds one card at a time, as in level 2. After each hang the views zoom back out to Earth's line, the hung card becomes a bright dot with its name chip, and the next card comes into the tray. Order is seeded; every one of the six orders can come up.
2. **The billion view's wrong-piece reasons do the work.** Every card at level 3 has the same right first piece, so most misses happen at the billion view, between neighbours. The reasons are level 1's, built from the piece's ends ("Arthropleura lived 346 to 290 million years ago. This piece is 200 million years ago to now, not long enough ago.").
3. **Dots on Earth's line.** The three dots sit close together near the *now* end of Earth's line (about 87, 54 and 25 units from it on the shortest line). Each name chip stands one step further out across the line than the one before (the built chips already step out by 40 units per hung card), so three chips never overlap one another, and none overlaps the tray, the buttons, the overview lines, the pet's corner or the corner buttons (rule test 3).
4. **Finish: a stop at the billion view.** After the third hang, the views zoom out to the *1 billion–now* view first, where the three dots stand far apart, with their name chips, about 390, 245 and up to 115 units from the *now* end on the shortest line, and the pet says the finish line; then out to Earth's whole line. Finish line (`timezoom.finish3`): "Anomalocaris, then Arthropleura, then {dinosaur}. All three lived in the last billion years of Earth's story." The order is always true: Anomalocaris's youngest date (505) is older than Arthropleura's oldest (346), and Arthropleura's youngest (290) is older than every dinosaur's oldest (152) (rule test 9). Then the shell's celebration and one sticker.

**Help and accounting** are the game's own: two misses on one step glow that step's answer and count one hint; the pause sheet's Show a hint does the same; at most three hints per card, so at most nine in a level-3 round. Only Zoom in on a wrong piece and Hang it outside the window count as misses. `ctx.finish({ misses, hints })` once, after the third card; nothing is saved.

## Words (`voice.ts`)

- `timezoom.card.arthropleura`: "Arthropleura, a giant millipede as long as a small car, 346 to 290 million years ago."
- `timezoom.finish.arthropleura`: "Most of Earth's story came before Arthropleura too."
- `timezoom.finish3`: "Anomalocaris, then Arthropleura, then {dinosaur}. All three lived in the last billion years of Earth's story."
- Every other line (the instruction, the view ends, the piece reasons, the hang reasons) is reused as built. "Arthropleura" needs a device listen before anyone claims she can read it; every date is also spoken.

## Art

A painted cutout on a stand, like the other cards: **Arthropleura** is a long, flat, many-segmented millipede seen from above, gently curved, with short legs along both sides and two short antennae, code-drawn in `src/art/deep-cards.ts` beside Anomalocaris and Stromatolites, palette colours only. It is a creature, not a monster: no teeth, no menacing pose.

## Rule tests (`logic.test.ts`)

Extend the built tests rather than adding a parallel set:

1. (extend) Arthropleura's dates lie inside exactly one piece at the Earth view and one at the billion view, and its path is *1 billion–now* then *400–200 million*; its window (358–278) lies inside the close view, and at both layouts is at least 100 units along the line.
2. (extend) `PATHS` has four paths; level 1 asks all four across seeds and never the same one twice in a row; level 2 deals two cards on different paths.
3. (extend) At level 3 with three dots, every name chip on Earth's line and at the billion view stays clear of the others, the tray, the buttons, the overview lines, the pet's corner and the corner buttons, at both layouts.
4. (new) Level 3 deals Anomalocaris, Arthropleura and one dinosaur, all three dinosaurs across seeds, and all six orders across seeds.
5. (new) At level 3, all three cards' first right piece is *1 billion–now*, and their second right pieces are the three different pieces 600–400, 400–200 and 200–0.
6. (extend) Every finish line holds at every edge of the dates, including `timezoom.finish3`'s order and Arthropleura's level-1 line.
7. (extend) `rangeFor(LEVELS, band)` gives 1–3 for school and grown-up and nothing for younger bands; `levelName(3)` is *Three in one billion*.
8. (extend) Hints never exceed three per card; level 3's `misses` and `hints` add up across its three cards.
9. (extend) The ghost finger finishes level 3 without a miss.

## Ghost finger, how-to card, game page

`autotouch()` needs no change beyond reading the third card from the plan. The how-to card gains a level-3 entry showing three dots in the last billion. `docs/games/time-zoom.md`'s Starts as / Grows into lines name level 3, and `npm run game-docs` regenerates the block; run `node scripts/content-barrels.mjs` after the `voice.ts` and `howto.ts` changes.

## Check tier

New levels on an existing interaction: `npm run typecheck`, Time Zoom's rule tests, one browser play of level 3 (filtered to Time Zoom; one wrong piece at the billion view and one hint), and `fingerdemo` at level 3. `npm run build` because the new art goes in the shared `src/art/deep-cards.ts` (Timeline Trail draws from it too; its rule tests rerun). Record the two Arthropleura sources in the verification entry, reopening them first.

## Later

A free third zoom inside the close view is [defined 2026-12-09 as level 4, *A closer look*](time-zoom-closer-look.md). Dimetrodon (once two loading pages give its dates) and a grown-up level that asks her to choose the zoom's piece size stay possible follow-ups; each needs its own definition. A piece-size level should not judge "the finest cut that still holds the card" with today's cards: four of the five would always answer 10 pieces and Stromatolites always 5, so the choice would not vary.
