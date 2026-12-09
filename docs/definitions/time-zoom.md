# Time Zoom (definition)

Defined 2026-12-07 from [Timeline Trail level 8's Later note](deep-time-window.md#later), [level 9's "Why this option"](timeline-trail-second-long-line.md) and the [deep-time study](../deep-dives/subjects/deep-time.md#build-slices-in-order)'s *Deep Time Window* row: a zoom from the whole of Earth's history down to the scale of level 8's interval. **It earns its own game**, `time-zoom` (Time Zoom), in Tinker Lab, school levels 1–2 ([why](#who-owns-it)). **Built 2026-12-07** ([game page](../games/time-zoom.md), [verification](../verification/2026-12-07-time-zoom-levels-1-2.md)).

**ID.** No game, folder or open pull request uses `time-zoom` (checked 2026-12-07 against `src/games/` and the open PRs). It sits beside [Zoom Walk](../games/zoom-walk.md), which zooms through *sizes* with a slider and never draws a number; Time Zoom zooms a *dated line* by choosing a piece of it, and its numbers are the lesson.

**Fun action and purpose.** The pet's long line now holds the whole of Earth's story: its left post is Earth forming, about 4.5 billion years ago, its right post is now, and big marks stand at 4, 3, 2 and 1 billion. A painted card waits in the tray, say Stegosaurus, 152 to 145 million years ago, but at this scale the whole age of the dinosaurs is thinner than the card. So she **opens the line**: she taps the piece that holds the card's dates and presses **Zoom in**, and that piece swells to fill the screen while the whole line shrinks to a thin overview at the edge, its opened piece bracketed. A second zoom opens a 200-million-year piece, and there the card finally has room to hang. At the end the line zooms back out and the card shrinks to a bright dot in the last sliver of Earth's story. The learning purpose is **nested scales on a number line**: a billion is a thousand millions, each zoom divides the line into five equal pieces, and choosing the right piece means comparing the card's dates with the piece's ends ([4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/) compares multi-digit numbers; [5.NBT.A.1](https://www.thecorestandards.org/Math/Content/5/NBT/) relates a place to the one beside it). Within the study's boundary ([MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe)), the dates are museum figures printed on the cards; the game never claims she can work them out from rocks.

## Who owns it

The study's rule is "use Timeline Trail unless zoom or reframing itself becomes the meaningful action", and level 9 already found that on a 4.5-billion-year line the last 200 million years take about 36 units, so a dinosaur card's window cannot be a 100-unit target there. Two ways were weighed:

| Option | What it would be | Why not / why |
| --- | --- | --- |
| Timeline Trail level 10, zoom as a free look | Hang two very old cards on the whole line; a free zoom shows where level 8's line sits | The zoom would be decoration: nothing judged needs it, and the dinosaur interval still could not be a target. It repeats level 8 with bigger numbers |
| **A new game, zoom as the judged step** | Choosing which piece to open is checked, twice per card, before the hang | Reframing is the action the player does and the thing she gets right or wrong, which is exactly the study's test for a separate game. It also gives a ladder of its own: one card per round on one of three paths (level 1), then two cards on different paths that meet on one whole line (level 2) |

So Time Zoom is its own registration. It does not copy Timeline Trail's board: the hang step at the deepest zoom uses the same scaled-line rules as Timeline Trail's `LongLine` (`src/games/timeline-trail/long-line.ts`), so the building session moves the shared parts (the card data type `DeepCard` and the three dinosaur cards with their two sources each, `hangAt`, `windowOf`, and the drawing of marks, ticks and range brackets) into one shared module listed in the [reuse map](../DESIGN.md#reuse-map) and has both games import it. The dinosaur pictures already live in `src/art/dinosaurs.ts` (`dinoCutout`).

## Bands, land and the ladder

| Level | Name | Bands | Round |
| --- | --- | --- | --- |
| 1 | *Where did it live?* | school, grown-up | One card, seeded from the five (Stegosaurus, Iguanodon, Tyrannosaurus, Anomalocaris, Stromatolites) so that the zoom path changes between rounds: never the same path twice in a row; two zooms and the hang |
| 2 | *Older and older* | school, grown-up | Two cards from the same five on **different paths**, in seeded order; after the first hangs, the line zooms back out to Earth's whole line and she finds the second; the finish shows both dots on one line |

`LEVELS = { school: { min: 1, max: 2 }, grownup: { min: 1, max: 2 } }`, as Lost Layers does; no `order`. Per the study's [decision 4](../deep-dives/subjects/deep-time.md#decisions-for-the-developer), the school ladder carries an "about 10 and up" note on the how-to card's grown-up line and no gate; no middle band. **Land: Tinker Lab**, beside Fossil Dig and Zoom Walk (a full land pages rather than shrinks; the lands test checks it). `challenge: 'numbers'`; skills: scale, comparison, science.

## The dates and where they come from

Every date is checked against two reputable pages. Rounded figures are kept rounded and said with "about".

| Card or post | Dates used | Source 1 | Source 2 |
| --- | --- | --- | --- |
| Earth forms (left post) | about 4.5 billion years ago | [NASA, Earth facts](https://science.nasa.gov/earth/facts/) (opened 2026-12-07): the solar system settled "about 4.5 billion years ago" | [NHM, origin of life](https://www.nhm.ac.uk/discover/origin-of-life-on-earth.html) (opened 2026-12-07): "Earth formed around 4.6 billion years ago" |
| Stromatolites | about 3.5 billion years ago | [NHM, origin of life](https://www.nhm.ac.uk/discover/origin-of-life-on-earth.html): the first uncontested fossils are "about 3.5 billion years old" | [UC Berkeley UCMP, cyanobacteria](https://ucmp.berkeley.edu/bacteria/cyanofr.html) (opened 2026-12-07): the oldest known fossils, from western Australia, dated 3.5 billion years |
| Anomalocaris | 510 to 505 million years ago | [Royal Ontario Museum, How old is the Burgess Shale?](https://burgess-shale.rom.on.ca/science/the-burgess-shale/geological-background/how-old-is-the-burgess-shale/) (opened 2026-12-07): "between 505 and 510 million years old" | [NHM, the Cambrian period](https://www.nhm.ac.uk/discover/the-cambrian-period.html) (opened 2026-12-07): the Burgess Shale is "a snapshot of life 508 million years ago" and names Anomalocaris |
| Stegosaurus, Iguanodon, Tyrannosaurus | 152–145, 140–110 and 68–66 million years ago | NHM Dino Directory | The second source per animal in [level 8's verification entry](../verification/2026-12-01-timeline-trail-level-8-the-long-line.md) |
| A bird on the *now* post | today | [NHM](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds.html): birds are living dinosaurs | (as level 8) |

**The left post.** NASA's page gives about 4.5 billion (for the solar system settling) and the NHM about 4.6; no page that loaded gave a more exact figure, so the line starts at **4,500 million years** and the post says "about 4.5 billion years ago". Nothing is judged near that end.

**Stromatolites, worded carefully.** The card says "the oldest known fossils of living things", never "the first life": the NHM page notes older evidence that is debated, and NASA's Earth facts give an origin estimate of about 3.8 billion that is not a fossil date. The card's picture is a mound of layered rock built by tiny living things, drawn as a rock, not a creature.

**Left out, on purpose.** **Dimetrodon** (a sail-backed animal older than the dinosaurs and not one of them) would give level 2 a third path, but no page that loaded this session gave its dates (Britannica returned 403 and the guessed university pages 404), so it waits for a session that can source it twice. No extinction date and no line that says anything died out ([decision 3](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)); no person, early human or tool ([decision 6](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)). The *now* post is the island today with a small bird on it.

## The three views

The three paths are what make the zoom a real choice; level 1's dealer moves between them.

Each zoom divides the shown span into **five equal pieces**, except the whole line, whose oldest piece is the half billion from Earth forming to the 4 billion mark.

| View | Span | Marks (numbered) | Pieces | What happens |
| --- | --- | --- | --- | --- |
| Earth | 4,500 million to now | 4, 3, 2, 1 billion | 4.5–4, 4–3, 3–2, 2–1, 1 billion–now | Choose a piece, Zoom in |
| Billion | the opened billion | every 200 million | five of 200 million | Choose a piece, Zoom in |
| Close | the opened 200 million | every 50 million, ticks every 10 | none | Hang the card, Hang it |

The paths: every dinosaur opens *1 billion–now*, then *200 million–now*. Anomalocaris opens *1 billion–now*, then *600–400 million*. Stromatolites open *4–3 billion*, then *3,600–3,400 million*. No card's dates cross a piece boundary at either zoom, so one piece is always right (a rule test).

**Overview stays on screen.** After a zoom, the view before it shrinks to a thin overview line along the screen's edge with a bracket on the opened piece; after the second zoom, two overview lines nest, each bracket joined by faint lines to the next line's ends, so she always sees where she is in Earth's story (the study's "zoom a dated picture strip while an overview stays visible").

## The round

1. **Find the card's piece.** The card waits in the tray with its picture and its dates in big numerals ("152–145 million years ago"); the pet says the instruction and the card. Tapping a piece lights it (free, and tapping another moves the light). **Zoom in** (at least 140 × 100) is the Check.
   - **Right piece:** the piece swells to fill the line over about 0.8 seconds with a rising pentatonic sweep; the pet reads the new view's ends ("From 1 billion years ago to now").
   - **Wrong piece:** a boing, the light stays, and a reason built from the piece's ends and the card's dates: "Stegosaurus lived 152 to 145 million years ago. This piece is 2 billion to 1 billion years ago, much longer ago." or "... This piece is 400 to 200 million years ago, a bit too long ago." / "... not long enough ago." A miss. Pressing Zoom in again on the same wrong piece repeats the reason and counts nothing more.
   - **No piece lit:** Zoom in says "Tap the piece where it lived first." Free.
2. **Zoom again** in the billion view, the same way.
3. **Hang it.** In the close view the card drags from the tray to the line. A drop on the line's band (the line plus 120 units either side) hangs it where it was dropped, free and movable; a drop off the band floats home. **Hang it** (the same button, relabelled) is the Check: inside the card's window the card slides to its range's middle, a coloured bracket shows its full range, the pet reads its dates and a note rises. Outside, a boing and level 8's reason ("... That is nearer now than the 150 mark."), the card stays where she put it, and that is a miss.
4. **Back out** (a free button, at least 100 × 100) returns one view at any time before the hang, never counted; the piece she came from stays lit.
5. **Level 2's second card.** After the first card hangs, the views zoom back out to Earth's line (the hung card becomes a bright dot with its name chip), and the second card comes into the tray.
6. **Zoom out finish.** The views zoom back out to Earth's whole line, each card shrinking to its dot. Level 1 says one line for the card's path: a dinosaur, "{name} is in this thin end of Earth's story. Most of Earth's story came before the dinosaurs."; Anomalocaris, "Most of Earth's story came before Anomalocaris too."; Stromatolites, "Stromatolites are near the start of Earth's story." Level 2: "{older} lived long, long before {younger}." Then the shell's celebration and one sticker.

**Windows at the close view** (each card's dates widened at each end): the dinosaurs keep level 8's 12 million years (Stegosaurus 164–133, Iguanodon 152–98, Tyrannosaurus 80–54); Anomalocaris 12 million (522–493); Stromatolites, an "about" date, 50 million (3,550–3,450). Each hangs at its range's middle (148.5, 125, 67, 507.5 and 3,500).

**Help.** Two misses on one step (a zoom or the hang) glow that step's answer, the right piece or the card's window, and `hints` goes up once for that step. The pause sheet's Show a hint does the same for the current step. At most three hints per card.

**Accounting** follows the study's [decision 5](../deep-dives/subjects/deep-time.md#decisions-for-the-developer) in full, because this is the study's own game, not content in a host game: only the explicit Checks (Zoom in on a wrong piece, Hang it outside the window) count as misses; lighting a piece, dropping, moving a card, Back out and tapping a card (says its name and dates, at most once every three seconds) are free. `ctx.finish({ misses, hints })`; a supported finish earns the ordinary sticker; nothing is saved.

## Layout

Lay out from `view` in `resize()`. Long ago is at the left in landscape and at the **top** upright (reading order, as in Timeline Trail).

- **Upright (768 × 1024):** the line runs down at x ≈ 260 from y = 130 to y = 930 (800 units), numbers left of the marks. On Earth's line a billion is about 178 units and the oldest half-billion piece about 89, so **that piece's hit area takes in the long-ago post above it** (the post picture is at least 100 tall), making every piece hit area at least 100 along the line and 240 across. The overview lines run down the left edge at x ≈ 40 and 80. The tray (one or two cards) is a column on the right centred at x ≈ 640, with Zoom in / Hang it under it and Back out beneath that.
- **Landscape (1024 × 768):** the line runs across at y ≈ 340 from x = 82 to 942 (860 units; the oldest piece about 96 units plus its post). The overview lines run across the top at y ≈ 40 and 70; the tray, buttons and Back out sit in a row under the line's hung-card row.
- **The pet and the corner buttons.** Every target, the *now* post with its bird, both overview lines, Zoom in / Hang it and Back out stay clear of the pet guide's corner and the corner buttons at both layouts, read from the shell's guide area rather than fixed numbers (the upright-ready contract in `src/games/types.ts`); upright, the tray column and its buttons end above the pet's strip, and the line's *now* end stops short of it as level 9's did.
- At the close view a 200-million-year span gives 4 units per million years upright (4.3 landscape), so the narrowest window, Tyrannosaurus's 26 million, is 104 units: every window at least 100 along the line at both layouts (a rule test).

## Words (`voice.ts`)

- `timezoom.instruct`: "Zoom in to the piece of the line where it lived, then hang it." The pet repeats it.
- `timezoom.card.*`: each name with its dates ("Anomalocaris, 510 to 505 million years ago"; "Stromatolites, the oldest known fossils of living things, about 3 and a half billion years ago").
- `timezoom.view`: "From {from} to {to} years ago." (and "... to now").
- `timezoom.older` / `timezoom.younger`: "{name} lived {dates}. This piece is {from} to {to} years ago, {much longer ago | a bit too long ago | not long enough ago}."
- `timezoom.pickFirst`: "Tap the piece where it lived first."
- `timezoom.hang` and the hang reasons reuse level 8's wording ("nearer now than the {mark} mark" / "older than the {mark} mark").
- `timezoom.finish.dino`, `timezoom.finish.anomalocaris`, `timezoom.finish.stromatolites`, `timezoom.finish2`: the finish lines above. `timezoom.birds`: "Birds are dinosaurs too, the ones living today." (level 1 only, as the dot reaches the now post).

No line says anything died out. "Billion", "million" and the card names need a device listen before any claim about reading them; no reading skill is claimed, and every number is also spoken.

## Cards, not animals

Painted cutouts on stands as in Timeline Trail 8–9 and Size Parade 18–20, so a reconstruction is never mistaken for a living animal. The dinosaurs reuse `dinoCutout`; **Anomalocaris** (a flat swimmer with two curled front limbs) and **Stromatolites** (a layered rock mound in shallow water) are new code-drawn art in `src/art/dinosaurs.ts` or a sibling, palette colours only.

## Rule tests (`logic.test.ts`)

1. Every card's dates lie inside exactly one piece at the Earth view and exactly one at the billion view, and its path is the one in the table.
2. Each view's five pieces tile its span with no gap or overlap; the close view's span is the opened piece.
3. At both layouts every piece hit area is at least 100 along the line (the oldest with its post), every window at the close view at least 100, every button at least its stated size, and nothing in the tray, buttons or overview overlaps the line's hung-card row, the pet's corner or the corner buttons.
4. Zoom in on a wrong piece is a miss with a reason naming the piece's ends and the right direction; again on the same piece counts nothing; with no piece lit it counts nothing.
5. Hang it inside the window hangs at the range middle; outside is a miss whose reason names the nearest numbered mark and the right side of it.
6. Two misses on a step glow its answer once; `hints` never exceeds three per card.
7. Across seeds level 1 asks all three paths and never the same path twice in a row; level 2 deals two cards on different paths, each pair in either order.
8. `rangeFor(LEVELS, band)` gives 1–2 for school and grown-up and nothing for younger bands.
9. Every finish line holds at every edge of the dates: in level 2 the older card's youngest date is older than the younger card's oldest date, and level 1's "most of Earth's story came before" holds for every dinosaur and Anomalocaris (their oldest dates are under half of 4,500 million).
10. The ghost finger finishes both levels without a miss.

## Ghost finger, how-to card, registration

`autotouch()` taps the right piece, presses Zoom in, does it again, drags the card to its hang point and presses Hang it, reading everything from the plan. The how-to card shows the piece lighting and swelling. Registration: `src/games/time-zoom/index.ts` (`region: 'tinker-lab'`, `bands: ['school', 'grownup']`, music a quiet style), one entry in Tinker Lab in `LANDS`, `voice.ts`, `howto.ts` with the grown-up line "About 10 and up. Dates from the Natural History Museum, NASA, UC Berkeley and the Royal Ontario Museum.", then `node scripts/content-barrels.mjs` and `npm run game-docs`.

## Check tier

New game: typecheck, the rule tests, one filtered scripted play (level 1 and level 2, one wrong zoom, one hint) and one portrait screenshot; `npm run build` because the shared scaled-line module moves out of Timeline Trail, and Timeline Trail's own rule tests rerun after the move. Record the two sources per card in the verification entry, reopening any that fail to load.

## Later

A third path is **built 2026-12-08** as [level 3, *Three in one billion*](time-zoom-three-in-a-billion.md), through Arthropleura (346–290 million years ago, two NHM pages), because Dimetrodon (about 295–272 million years ago) still could not be sourced twice. A free third zoom inside the close view is [defined 2026-12-09 as level 4, *A closer look*](time-zoom-closer-look.md). Dimetrodon and a grown-up level that asks her to choose the zoom's piece size are possible follow-ups; each needs its own definition. Anything with people waits for the study's deferred human-history research.
