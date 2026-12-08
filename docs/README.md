# Docs map

What each document under `docs/` is for and when to open it. Rules are in [AGENTS.md](../AGENTS.md) and the how-to is in the [session guide](SESSION-GUIDE.md); this page only says where things are. Each fact has one owning document ([routing](SESSION-GUIDE.md#where-each-doc-update-goes)). A new top-level document or folder needs a line here (`scripts/docs-map.test.mjs` fails `npm test` without one); before adding one, look for the document that already owns the subject.

Most of these files keep one paragraph per line, so lines run long: read by section with `node scripts/peek.mjs outline|section|grep`.

## Running a session

| Document | Open it |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | Every session: the rules, the check tiers, the publishing rule. Loaded automatically |
| [SESSION-GUIDE.md](SESSION-GUIDE.md) | For the how: claiming, worktree setup, checks, scripted play, where each doc update goes, merging, scheduled runs |
| [NEW-GAME.md](NEW-GAME.md) | When starting a new game: the scaffold command and what it leaves to do |
| [CODE-QUALITY.md](CODE-QUALITY.md) | For formatter and lint tooling, exclusions and the lint baseline |
| `.claude/agents/`, `.claude/skills/codex-image/` | The subagent prompts (`rules-tester`, `game-reviewer`, `docs-keeper`) and the generated-image skill |

## What to work on

| Document | Open it |
| --- | --- |
| [READY.md](READY.md), [`ready/next/`](ready/next/) | To pick a slice: **Next ten** (one file per line, listed by `node scripts/ready.mjs`), then **Queued**, then what is blocked |
| [ROADMAP.md](ROADMAP.md) | For direction: the chunks, their status and what is only proposed |
| [OBSERVATIONS.md](OBSERVATIONS.md) | What the developer and their wife said after playing on their phones; it decides what comes first |
| [STUDY-BACKLOG.md](STUDY-BACKLOG.md) | Which studies and dives exist and the next bounded action for each |
| [IDEAS.md](IDEAS.md) | The idea notebook: proposals, not a mandate |
| [WAITING-ON-DEVELOPER.md](WAITING-ON-DEVELOPER.md) | Only before work that depends on a call the developer alone can make |
| [DEVICE-CHECKS.md](DEVICE-CHECKS.md) | The parked device and child checks, and what a phone playtest can answer |
| [device-checks/](device-checks/ROTATION.md) | The daily phone and controller check: its rotation of games and one dated report per run |

## What exists and how it works

| Document | Open it |
| --- | --- |
| [README.md](../README.md) (repository root) | Setup, the game inventory and count, the browser suites and their filters |
| [DESIGN.md](DESIGN.md) | Architecture and systems; before changing an area, its [integration contract](DESIGN.md#integration-contracts); before writing a helper, the [reuse map](DESIGN.md#reuse-map); before pointer or texture code, the [pitfalls](DESIGN.md#input-and-rendering-pitfalls) |
| [GAMES.md](GAMES.md), [`games/`](games/) | The index and one page per game: what it does at each level, and its design notes |
| [ART-STYLE.md](ART-STYLE.md) | The paper cut-out look (chosen 2026-11-26): the recipe, the shared paper helper and the automatic paper pass, and how a game keeps a drawing flat |
| [COUCH-PLAY.md](COUCH-PLAY.md) | The player guide for couch play |
| [VERIFICATION.md](VERIFICATION.md), [`verification/`](verification/) | The coverage summary per suite or area, and one dated entry file per set of checks |
| [`screenshots/`](screenshots/) | Phone screenshots that verification entries link to, one folder per slice |

## Plans behind the roadmap

| Document | Open it |
| --- | --- |
| [`rework/`](rework/README.md) | The creature-world target, its work items (RW10 packet: [collection book](rework/COLLECTION-BOOK.md); RW11 packet: [forms and talents](rework/FORMS-AND-TALENTS.md)) and the concept art (proposed until delivered) |
| [`definitions/`](definitions/) | One buildable definition per game or feature; read only the section for the level being built |
| [Island Bridges, level 8: Molecule seas](definitions/island-bridges-molecule-seas.md) | Chemistry study slice 5, grown-up: three authored molecule seas (Glycine, Maleic acid, Tartaric acid) checked against PubChem and `logic.ts`, lettered atom islands (`C`/`N`/`O`/`H` and bond counts), naming banner and model-limits card |
| [Two Tablets, level 4: Follow the trail](definitions/two-tablets-4.md) | Ancient river civilizations study, grown-up: a third authored case read only as a chain (each reading uses up a sound the next group needed), the `used` hint that glows the sign holding that sound, and Show me routing that follows its own pointer; proved by enumeration over all 40,320 keys; built |
| [Ribbon Workshop, level 5: Five sixths](definitions/ribbon-workshop-five-sixths.md) | Fractions study, school: fit the same gift length from unlike parts, with a half-to-sixths exchange and optional guide marks |
| [Crossword, level 7: Read the clue](definitions/crossword-upper-school.md) | Puzzle-pages study, school top `[2, 3, 4, 7]`: six frozen, fully checked 5 by 5 grids of school words (a fill search found 14 clean word sets), written clues of at most 40 characters read aloud on selection, a letter bank of at most six 100-unit tiles; defined, not built |
| [Down We Go, level 5: Who glows](definitions/down-we-go-who-glows.md) | Oceans study, from Down We Go's *What comes next* (pre-K and school): hood the lantern where the sun dial is shut and tap the friends still shining by their own light; daylight, lantern light and a friend's glow kept apart, no seaweed, NOAA-sourced wording |
| [Down We Go, level 6: Sixteen petals](definitions/down-we-go-sixteen-petals.md) | From Down We Go's *What comes next* (school top): level 4's covered dial on a sixteen-petal dial in four bunches, half each knot in a clear cove and a quarter in a cloudy cove; sourced multiplying fade; defined, not built |
| [Down We Go, level 7: Colours fade too](definitions/down-we-go-colours-fade.md) | From Down We Go's *What comes next* (school, after level 3 in the ladder): level 2's measure-first dive with a five-petal colour dial and paper fish; the sea takes colours red first, blue last; sourced to the University of Hawai‘i and NOAA; defined, not built |
| [Bubble Cannon, levels 1–5](definitions/bubble-cannon.md) | Chunk 26, a new upright-ready Bubble Beach game: point and let go to send a bubble up at a hanging hex cluster; three of a colour pop, anything left hanging drifts down with its friend, posts bounce it; nothing descends or runs out |
| [Bubble Cannon 6](definitions/bubble-cannon-fewest-shots.md) | Level 6, fewest shots: frozen boards with a fixed colour queue, par from a reference player that only uses aims 6° wide, shots against par shown and nothing saved; grown-up; built |
| [Bubble Cannon 7](definitions/bubble-cannon-stone-bubbles.md) | Level 7, stone bubbles: stones never pop and come down only in a drop, every friend wrapped in stone on level 4's two-bunch boards, a rainbow bursts on stone, and the beam lets go at any level when nothing can pop; school; defined, not built |
| [Row Together, levels 1–3](definitions/row-together.md) | Chunk 16, a new upright-ready Bubble Beach game for two: a grown-up and she each row one oar of a raft carrying a picnic across a river; one side turns it, together goes straight; the river always delivers the basket |
| [Tangram Town, level 12: Build and keep](definitions/tangram-town-build-and-keep.md) | Dive slice 7, school top `[5, 6, 7, 8, 9, 12]`: four reusable shape stacks on a blank board with edge/vertex snapping (`22`/`26` units), free turn/flip/removal, a two-piece gentle ending on the green arrow, and a bounded, repaired `TangramCreation` slot in `creations.ts` |
| [Life Story Lab, levels 1–3](definitions/life-story-lab.md) | Life-science slice 4, a new game replacing Caterpillar Week: slide a time ribbon through a monarch's egg, caterpillar, chrysalis and butterfly, snapshot each stage, and find what changed between two; source-checked wording, nothing can be wrong |
| [Life Story Lab, level 4: Two kinds of growing](definitions/life-story-lab-4.md) | Life-science slice 4 school rung: slide a three-stage meadow grasshopper ribbon (egg, nymph, adult), compare nymph to adult (`wings`, `size`), and contrast the four-stage butterfly and three-stage grasshopper strips; ASU/USDA-sourced, zero misses |
| [Picnic Pantry, level 2: Batches for six](definitions/picnic-pantry-batches.md) | Cooking study rung 2, school and grown-up: three dish places for six friends, a dish card can be made more than once, four frozen cases (level 1's dishes, new pantries) where one of each never fits and exactly two of ten menus do |
| [Story Weaver, level 4: My favorite](definitions/story-weaver-4.md) | Writing-composition study WC4, school: a one-page opinion for the owl (a favorite place or friend, a reason that must be true of it, an optional *also*, a closing); the favorite is never judged and no topic is food |
| [Feelings Faces, level 14: Picture post](definitions/picture-post.md) | Networks study NC5, Feelings Faces level 14 (pre-K top): a picture postcard arrives, the pet shows an expression `CompanionRig` already draws, and she chooses a kind reply picture, a hug, or showing Hazel at the door (never counting showing a grown-up as a miss) |
| [Size Parade, level 18: Nose to tail](definitions/size-parade-dinosaur-lengths.md) | Deep time D7, school top: four painted dinosaur cutouts drawn to one scale roll nose to a start post, shortest first then longest first; NHM lengths with a margin, a second source checked at build |
| [Size Parade, level 19: Little claws to long necks](definitions/size-parade-second-dino-pack.md) | A second painted pack on level 18's yard (Velociraptor, Triceratops, Edmontosaurus, Brachiosaurus), NHM and a second source each, same margin rule; built |
| [Size Parade, level 20: A swan in the parade](definitions/size-parade-living-bird.md) | A living bird at one scale: a mute swan in flight beside Archaeopteryx, Deinonychus and Gallimimus, nose to the post; dinosaur second sources and how a bird's length is measured checked at build; defined, not built |
| [Challenge lines on the At-home card](definitions/challenge-lines.md) | Off-screen companions slice 6: a *Going further* line under a school child's idea for five build games (a table of three tries, or teaching someone younger), and a ceiling-light school *Try* for Light Lab; strings and one card field, no new band |
| [Moon Window, levels 7–8: Notes and the model](definitions/moon-window-evidence.md) | Space slice 5, school top: move Moons until every side-free lit-amount note agrees; keep two places until a note from some days before or after decides |
| [Moon Window, levels 9–10: Eclipses](definitions/moon-window-9-10.md) | Astronomy slice 4, school top: separate Moon phases from Earth's shadow (level 9, plus solar alignment model only) and visit the four stops around the year with a labelled exaggerated edge-on tilt (level 10) |
| [Water Road, levels 6–8](definitions/water-road-6-8.md) | Greece and Rome AM4, school top: round the hill vs. tunnel with stretch and fall budgets (level 6), inverted siphon height comparison (level 7), and dry/full fountains-first outlets (level 8) |
| [The Water Commissioner](definitions/water-commissioner.md) | Greece and Rome AM5, a network puzzle for Lantern Lake: lay the fewest falling channels so every public fountain runs before any bath or house; one least plan per level proven by search; grown-up, two levels |
| [Observatory Files: the first chart case](definitions/observatory-files.md) | Space slice 5: an invented sky chart turns behind a dock or hilltop horizon until two watchers' records agree; its own game (Lantern Lake, school top and grown-up), two enumerated cases |
| [Observatory Files, levels 8–9: seeded cluster and two-view files](definitions/observatory-files-seeded-cluster-dust.md) | Astronomy slice 6 follow-up, grown-up: seeded Cluster (72 files, all 3 masses) and Two-view (1,011 files, 5,938 mixed question sets) under the state-unique rule; defined, not built |
| [Timeline Trail level 8: The long line](definitions/deep-time-window.md) | Deep time D8, the Deep Time Window: three dinosaur cards with museum dates hung on a line drawn to scale over 200 million years, a free guess answered by measured ropes, a free close-up window; Timeline Trail owns it |
| [Timeline Trail level 9: A second long line](definitions/timeline-trail-second-long-line.md) | Deep time D8 follow-up, school top: Triceratops (68–66 Ma), Basilosaurus (41–34 Ma), and Woolly mammoth (400–4 thousand years ago) on an 80-million-year scaled line, free guess answered by measured ropes, 12-Ma close-up window |
| [Time Zoom](definitions/time-zoom.md) | Deep time, the Earth-history zoom: a new Tinker Lab game (school levels 1–2) that zooms Earth's 4.5-billion-year line in two judged steps of five pieces to hang a dated card (three dinosaurs, Anomalocaris, Stromatolites) on three zoom paths; not built |
| [Orbit Garden: the first path toy](definitions/orbit-garden.md) | Space slice 6: toss a seed pod soft, middle or hard round a tiny world; a precomputed fixed-step central-pull path with exact formulas and tolerances; its own game (Tinker Lab, school 1–3 and grown-up 1–4), four levels (levels 1–3 built; grown-up speed slider level 4 defined) |
| [The Mixed-Up Invitations](definitions/mixed-up-invitations.md) | Networks study NC9, a school Island Errand from the Library: Relay Woods 4 and 5, a scene envelope choice, and a concert invitation keepsake |
| [Photo Safari: Field notes](definitions/photo-safari-field-notes.md) | Photo Safari level 16 (life-science slice 3, ecosystems F6): one meadow evidence case; *Can't tell* is right until she photographs what tells the bee and the butterfly apart; school |
| [Photo Safari: Field notes, both went in](definitions/photo-safari-field-notes-2.md) | Photo Safari level 17: a second Field notes case where no photo tells the bee and the butterfly apart, so *Can't tell* after every photo is the answer; drawn with level 16's case each round; school |
| [Photo Safari, level 20: Pasted in](definitions/pasted-in.md) | Media-literacy study ML5 (second half), school top: compare two friends' photos of one moment from opposite sides and tap what was pasted onto one (giant fish with no reflection, giant apple, floating balloon, or extra friend) |
| [Find a game](definitions/find-a-game.md) | Discovery D9: the favorites and recent-games shelf is already the Arcade's Favourites and Played before; D9b adds Find, a name search for the reading bands |
| [Picture talk](definitions/picture-talk.md) | Visual art VA3, grown-ups' plain-HTML talk card under At home → Something to talk about: three Visual Thinking Strategies questions for any picture plus "How did you make this part?" for her own painting, with a point-and-name line under two; shows after `rainbow-fingers` |
| [One whole, many ways](definitions/one-whole-many-ways.md) | Fractions R8, grown-ups’ plain-HTML discussion card under At home → Something to talk about: two equal-length ribbon diagrams (`1/2` and `2/4`) and three open questions on equivalent parts and changing the whole; school profile after `ribbon-workshop` |
| [Critter Crossing: Be the gate](definitions/critter-crossing-be-the-gate.md) | Critter Crossing level 9: pick one of four pictured rules and act as the gatekeeper (`Cross` or `Wait`), swapping seats in round 2 with **Two of us** or letting the pet deduce your rule in **Just me**; school |
| [Pet lessons](definitions/pet-lessons.md) | The pet teaches a level's new idea on the real board (watch, together, her turn) and shows why after a miss; Duck Pond level 8 first |
| [Duckling Parade: Keep it going](definitions/duckling-parade-keep-it-going.md) | Duckling Parade level 12: a two-unit duck pattern on the card, four colorless slots to continue it, a one-slot reveal counted as help; school 9–12 |
| [Pattern Train: Add three, add four](definitions/pattern-train-add-three-add-four.md) | Pattern Train level 21: name the rule of a +3 or +4 numbered train with a jump chip, then fill the last car; two questions, one hint each; school |
| [Critter Sort: Pick the signs](definitions/critter-sort-pick-the-signs.md) | Critter Sort level 10: tap two of three picture signs onto overlapping hoops, then sort six critters by her own rules; choosing is never a miss, nothing is kept; school |
| [Progression loop](definitions/progression-loop.md) | Neopets-style earn, spend and collect by age band: shells, a shop for her friend, stamps; grown-ups first, never lap or toddler |
| [Playdate Workshop 4–6](definitions/playdate-workshop-4-6.md) | Social-emotional slice 6, Playdate Workshop levels 4–6: the smudged banner (two repairs), a new idea mid-round (revise the plan) and Ask first (an unspoken request); school 3–6, no misses |
| [Wave Ribbon](definitions/wave-ribbon.md) | Energy and waves E6, levels 1–3: send a finite pulse along an elastic ribbon, watch a bead move locally while the wave travels, compare Small and Tall amplitudes, and test equal arrival times; analytic solver in `logic.ts`, `upright: true`, Tinker Lab |
| [Wave Ribbon 4](definitions/wave-ribbon-4.md) | Level 4, two pulses meet: a tall pulse and one she sets add where they overlap, then pass through each other; grown-up |
| [Circuit Garden 4–6: lantern workshop](definitions/circuit-garden-lantern-workshop.md) | Energy and waves E4, levels 4–6: contrast series vs. parallel switch boards, build an either-switch two-branch circuit with four-state Check, and identify a hidden box circuit with distinguishing tests; school and grown-up, Tinker Lab |
| [Pond Merge](definitions/pond-merge.md) | Physics chunk 27, levels 1–3: drop pond friends so two the same merge into the next size (egg to swan); a fixed-step circle-pile solver in `logic.ts`, no fail line (a full pond lifts), free take-back, `upright: true` |
| [Seesaw Balance 18: Weigh It](definitions/seesaw-weigh-it.md) | Matter study's Weigh It, melting only: weigh a shut jar of ice with blocks, guess, melt it with the sun, weigh it again; school; shared jar art and model moved out of Melt and Freeze |
| [Critter Sort 14: Material Match](definitions/material-match.md) | Matter study's Material Match: sort four everyday things into one hoop signed soft, hard, bendy or see-through; picking a thing up shows its property; preschool to school |
| [Roll Table](definitions/roll-table.md) | Physics chunk 27, levels 1–3: pull back and roll at pins, a curling ring, then a pocket (aim, strength, angle); its own fixed-step top-down solver in `logic.ts`, every roll a free trial, `upright: true` |
| [Draw a Ramp](definitions/draw-a-ramp.md) | Physics chunk 27, levels 1–3: draw ramps so a marble rolls and banks to the star balloon; deterministic circle-vs-capsule solver in `logic.ts`, `upright: true`, free experiments, Tinker Lab |
| [Food Web Workshop level 4](definitions/food-web-workshop-4.md) | Ecosystems F8, four stations where one eater has two foods, for school |
| [Sample Safari](definitions/sample-safari.md) | Data and AI D6, a new game: choose where to look in a twelve-card meadow, then stamp a claim yes, no or can't tell yet |
| [Meadow Plans](definitions/meadow-plans.md) | Ecosystems F7, Food Web Workshop level 6: four patches that keep the bird fed through a dry week and a mowing week |
| [Melt and Freeze levels 8–10](definitions/melt-and-freeze-states.md) | Matter slice 4, a water-state sequence, a sealed-jar balance prediction and a selective-heat puzzle for school |
| [Stir and See](definitions/stir-and-see.md) | Matter slice 6, levels 1–5: stir pretend powders, a leaf and oil into a clear cup and see what vanishes, settles or floats; unscored predictions and a tested sort; no reviewer needed below the saturation count |
| [Stir and See level 6](definitions/stir-and-see-spoons.md) | How many spoons?: salt until some stays, then ten sugar, and count; cites the solubility and spoon-mass sources and the arithmetic |
| [Village Planner](definitions/village-planner.md) | Routines slice 4, levels 1–3: schedule island errands across Baker's Hill and Creek Mill with one bench and one cart, visible conflict replay and optional fewer-trips comparison; school 1–2, grownup 1–3, Lantern Lake |
| [River Tablets 7–8](definitions/river-tablets-7-8.md) | Ancient river civilizations AR4, River Tablets levels 7–8: Say it with pictures (rebus sound-signs) and Which one do I mean? (mute determinatives); school |
| [Under the Soil](definitions/under-the-soil.md) | Life-science step 5, Garden Grow levels 14–15: lift a window to see roots below the shoot, a leaf window in three steps, then two matched beds read above and below (reuses the Growing Conditions table); toddler–pre-K 14, school 15 |
| [Paper Sprouts](definitions/paper-sprouts.md) | Genetics G8, grown-ups' plain-HTML talk card under At home → Something to talk about: draw two of Sprout Shuffle's plants and their copy tiles, every sprout they could make, could-be against always, and different is not worse; shows on a school profile after `sprout-shuffle` |
| [Paper Sorter](definitions/paper-sorter.md) | Data and AI literacy D8, grown-ups' plain-HTML talk card under At home → Something to talk about: draw Example Express's eight parcels, one player chooses examples for the tree or the house, the sorter says a rule from them, a new parcel tests it, then swap; shows on a school profile after `example-express` |
| [Magnet Fishing](definitions/magnet-fishing.md) | Energy and waves E8, Sink or Float level 13 (pre-K and school): guess whether a magnet on a line picks up material-named samples (steel yes; aluminum, copper, wood and shell no), test each, then answer which one it picked up; why Sink or Float owns it |
| [Growing Conditions](definitions/growing-conditions.md) | Genetics G8, Garden Grow levels 12–13: two beds from the same seeds, name the one difference and run a one-change fair test (toy sun/shade and water table); pre-K 12, school 12–13 |
| [Laundry Day](definitions/laundry-day.md) | Daily life long ago H7, Story Steps' eleventh story: scrub, hang and dry a picnic blanket in order; a fictional chore, no real history |
| [Market Days](definitions/market-days.md) | Medieval life ML4, a map-colouring puzzle for Lantern Lake: give eight towns market days so towns a day apart differ, with the fewest days; grown-up, school levels 1–2 |
| [Market Days 4](definitions/market-days-four.md) | Level 4, four days: a ten-town map with one square of four towns, four towns set and a forced chain to the one finish; grown-up; defined, not built |
| [Two Tablets](definitions/two-tablets.md) | River civilizations AR5, a decipherment puzzle for Lantern Lake: line up a message written as pictures and as island signs, learn which sign makes which sound, and read a new line; grown-up, two levels |
| [Two Tablets 3](definitions/two-tablets-3.md) | Level 3, a new tablet: new sounds and words, four unknown signs, and a group that reads two ways until another is read; grown-up |
| [Logic Grid 9](definitions/logic-grid-9.md) | Mystery Grid level 9, side by side: level 8's case file with "right after each other" and "between" clues; grown-up |
| [Count the Ballots](definitions/count-the-ballots.md) | Community-civics CC3, a ranked-ballot puzzle for Lantern Lake: sort nine ballots by first choice, drop the smallest pile and move its ballots on, and see when that differs from most first choices; grown-up, school levels 1–2 |
| [How Many Pieces Fit?](definitions/how-many-pieces-fit.md) | Fractions R7, Ribbon Workshop level 8: measure a ¾ ribbon with ½-spool pieces (snipping one in half) and answer 1½ pieces; school and grownup |
| [Ready for Adventure 4](definitions/ready-for-adventure-4.md) | Routines RA4, Ready for Adventure level 4: the parade request changes, so repair the bag and Check again; school |
| [Toy Drawer](definitions/toy-drawer.md) | Routines study: Toy Drawer levels 1–4, fit differently sized toys into a drawer (new game `toy-drawer`; slice 1 ready to build, level 4 slice 2); preschool to school |
| [Window Mosaic](definitions/window-mosaic.md) | Fractions R6, Pixel Pictures level 13: color a second window the same amount in a different shape, then pick the matching window; school |
| [Two Keys](definitions/pixel-pictures-two-keys.md) | How-computers-work later rung, Pixel Pictures level 14: the same four ones-and-zeros cards read through two shown keys make different rows; school; built |
| [Common Ground, level 1: A Place for You](definitions/common-ground.md) | Social-emotional slice 4: place a cushion by a window and a basket beside it for a visiting friend, then press Visit; a new school-only game |
| [Common Ground, level 2: A request changed](definitions/common-ground-2.md) | Level 2 of `common-ground`: after the preview the friend asks for the basket on a different side, so the room is revised with undo; school only |
| [Common Ground, level 3: Two residents](definitions/common-ground-3.md) | Social-emotional slice 4: place a drawing and a drum on the 2×3 floor so both friends' needs are kept, then choose among plans that serve different wishes; school and grown-up |
| [Common Ground, level 4: Three residents](definitions/common-ground-4.md) | Level 4: a drawer, a drummer and a reader on a 3 × 3 floor with a walkway from the doorway; any two wishes fit, never all three; grown-up |
| [Common Ground, level 5: Guess or ask](definitions/common-ground-5.md) | Level 5: separate a friend's unconfirmed guess from a confirmed requirement with Real need / Ask first before arranging level 4's floor; school and grown-up |
| [Common Ground, level 6: Will it all fit?](definitions/common-ground-6.md) | Level 6: arrange level 4's floor, or show that the room cannot hold every need and choose a porch or taking turns; school top and grown-up (defined, not built) |
| [Story Theater ladder](definitions/story-theater-ladder.md) | ROADMAP chunk 5, Story Steps: the picnic show (level 12) at pre-K, then school level 17 *Which comes first?*, one event and one action watched in both orders |
| [Two Viewpoints](definitions/two-viewpoints.md) | Social-emotional slice 3, Story Steps level 14: Bunny and Bear hear unexpected picnic music, state differing wishes, and she enacts a Story Theater ending that keeps both; school only |
| [Neighbor Visits](definitions/neighbor-visits.md) | Social-emotional follow-up 5, Story Steps level 18: a visiting neighbor shares a wish, and she acts out joining, offering another cozy porch activity, or a kind rain check with a chosen farewell; school only, no misses |
| [Word Code](definitions/word-code.md) | Puzzle-pages PP9, levels 1–3: guess the hidden word by letter marks, picture words at school and five letters at grown-up |
| [Domino Pond](definitions/domino-pond.md) | Puzzle-pages PP2, levels 1–3, from dot matching to exact totals and comparisons |
| [Tide Tables](definitions/tide-tables.md) | Assign three jobs to a fictional harbor day using tide heights and job order, with multiple working schedules; grown-up, Lantern Lake |
| [Hat Band 5](definitions/hat-band-5.md) | Level 5, song form: four parts, the drum alone first, the tune alone third, part four plays her part two again; grown-up |
| [Tide Tables 3](definitions/tide-tables-3.md) | Level 3: six times, a shell walk on a falling tide, and a picnic between the boat and the shells; grown-up |
| [Forecast Detective 3](definitions/forecast-detective-3.md) | Level 3, fewest clues: a friend sends only two flaps, picked one at a time; a pair that cannot decide is a miss and the friend sends two more; school and grown-up; built |
| [Forecast Detective 4](definitions/forecast-detective-4.md) | Level 4, rain or snow: a friend sends three flaps over the 12 rain-upwind worlds, where the thermometer always matters; a three that cannot decide is a miss; school and grown-up |
| [Forecast Detective 5](definitions/forecast-detective-5.md) | Level 5, three islands: Windmill Isle to the north, 162 worlds, a friend sends three flaps and the wind names the one postcard that matters; five-flap boards sideways and upright; school and grown-up |
| [Forecast Detective 6](definitions/forecast-detective-6.md) | Level 6, Lantern Lake: two days and three rules (the open lake makes a far island's sky one step wetter), 324 worlds, a friend sends four of six flaps, one Check for both days; grown-up only |
| [Forecast Detective 7](definitions/forecast-detective-7.md) | Level 7, a third day at Lantern Lake: five of eight flaps settle three days under the same three rules; grown-up, defined |
| [Forecast Detective 8](definitions/forecast-detective-8.md) | Level 8, the wind turns overnight: two wind vanes (tonight, tomorrow night), 648 worlds, five of seven flaps settle two days; grown-up, built |
| [Zoom Walk](definitions/zoom-walk.md) | Levels 1–3: a big slider pulls the view back from a garden ant to the Sun through seven source-checked stops; tap to hear rounded comparisons, guess how many fit, then answer; school only, upright from the start |
| [Zoom Walk: Galaxy stops](definitions/zoom-walk-galaxy-stops.md) | Levels 4–5: the slider's new right end past the Sun (the planets' paths, our galaxy, all the galaxies we can see), a not-to-scale frame, buckets `thousands` and `millions`; school and grown-up |
| [Zoom Walk: Small stops](definitions/zoom-walk-small-stops.md) | Levels 6–7: the slider's new left end below the ant (a pond swimmer, a red blood cell, a tiny living thing) as signed stops 0 to −2, a per-level plan table, three source-checked comparisons; school only |
| [Relay Woods 5–7](definitions/relay-woods-5-7.md) | Levels 5–7, pieces and reassembly: three numbered pieces dragged into numbered spaces, a lost piece sent again from the pet's copies, and four pieces with ticks; pre-K and school |
| [Relay Woods 8–10](definitions/relay-woods-8-10.md) | Levels 8–10: a surprise goes in an envelope because carriers read postcards, locked with the receiver's padlock, then one new path so no washed-out path cuts a friend off (three frozen boards); school |
| [Relay Cases](definitions/relay-cases.md) | Relay Woods levels 11–13 for grown-ups: ask who carried a postcard, build the fewest dotted paths that survive any wash-out, and the two-padlock exchange; six frozen cases with pars by exhaustive search; `grownup` |
| [Sand Table 5–6](definitions/sand-table-5-6.md) | Levels 5–6: blow the same hill bare and with a grass mat and compare the blown grains; then place two of four grass mats and sand fences so a path stays clear and a dune grows at the flag; school |
| [Truth Bridge](definitions/truth-bridge.md) | Mark each islander Straight or Topsy until every sentence fits its speaker, then cross; levels 1–4 (the top adds planks), in two batches; grown-up, Lantern Lake |
| [Truth Bridge, school opening](definitions/truth-bridge-school.md) | Levels 1–2 (`gate-flat`/`gate-chained`, `bridge`, zero suppositions) opened to `school` (about 10 and up) with wording and 100-unit upright/sideways layout checks; no new voice lines; build queued |
| [Key It Out](definitions/key-it-out.md) | Name six or nine sketched invented creatures from a field guide's yes-or-no key (later with hidden parts, margin notes and a habits table); right names are stamped three at a time; levels 1–4, both batches built; [school opening on a little field, levels 5–6](definitions/fence-the-field-school.md) defined 2026-12-06; grown-up, Lantern Lake |
| [Puppet Workshop, level 5: A second cam shape](definitions/puppet-workshop-5.md) | Machines and tools slice 4 follow-up, school level 5: swap between a 1-bump and a convex 2-bump cam (`r₀ + s + s″ >= 34 > 0`) on a spare peg, turn/flip the mounted cam, and crank one full turn to match bob count and bow/stretch at the look |
| [Jar Clues](definitions/jar-clues.md) | Guess how many pebbles a jar holds, cross off the numbers each clue rules out on a 1–60 board, and choose between the last two or three by eye before the jar is poured and counted; levels 1–4, both batches built; [school form, level 5](definitions/jar-clues-school.md) built 2026-12-06 (PR #2861); grown-up, Lantern Lake |
| [Lift Rounds](definitions/lift-rounds.md) | Take every rider to their stop above or below the water two or three at a time in a lift, counting every stop travelled; fewest stops shown at the finish; levels 1–4 in two batches; grown-up, Lantern Lake |
| [Box Balance](definitions/box-balance.md) | Find what each lettered box weighs on one to three level seesaws by taking the same off both trays, sharing, and swapping in what balances on another seesaw; fewest moves shown at the finish; levels 1–4, defined; [level 5, *Double*](definitions/box-balance-double.md) defined 2026-12-06; grown-up, Lantern Lake |
| [Harbor Orders](definitions/harbor-orders.md) | Lay out what each of two or three workshops makes each morning (crates, boats and lanterns) on a planning board so the order is filled in the fewest mornings; levels 1–4, both batches built; [school form, level 5](definitions/harbor-orders-school.md) defined 2026-12-06; grown-up, Lantern Lake |
| [Workshop Detective](definitions/workshop-detective.md) | Inquiry Q6, one case: mark what two records of a made-up bench lamp can show, then try the lever setting that tells two notes apart; grown-up, Lantern Lake |
| [Workshop Detective 2](definitions/workshop-detective-2.md) | Level 2, the three-note case: three levers, one test can leave two notes, a second tells them apart; grown-up |
| [Workshop Cases](definitions/workshop-cases.md) | Inventions I4, levels 1–3: read three prototypes' four-condition results table and combine features under socket and gate conflicts where naive copying fails (plus a two-part comparison at level 3); `school` 1–2, `grownup` 1–3, Lantern Lake |
| [Outcrop Detective](definitions/outcrop-detective.md) | Earth materials E6, levels 1–4 (3, two rocks; 4, hidden crossing changes nothing; grown-up): reorder four or five event cards to build a cliff's story, then say whether the rocks tell the order for sure and choose the look that decides; school and grownup, Lantern Lake |
| [Shadow Play](definitions/shadow-play.md) | Slide three flat cut-outs between a lamp and a screen (later turn them and swap rails) until the shadow fills a skyline outline; levels 1–4, both batches built; [level 5, *A second lamp*](definitions/shadow-play-second-lamp.md) defined 2026-12-06; grown-up, Lantern Lake |
| [Fence the Field](definitions/fence-the-field.md) | Dots and boxes on a small field against the pet: claim a safe rail, then runs and the leave-two answer; levels 1–4, both batches built; grown-up, Lantern Lake |
| [Last Pebble 3–5](definitions/last-pebble-3-5.md) | Strategy-games SG3b: choose who goes first, bigger steps (take 3 or 4) and misère (last stone loses); two build batches |
| [Last Pebble](definitions/last-pebble.md) | Strategy-games SG3, levels 1–2: lay one or two stones across a stream in turn to reach the far bank, finding stepping stones back from the end; school (about 10 and up) and grown-up, Puzzle Peaks |
| [Sum Crates](definitions/sum-crates.md) | Puzzle-pages PP5, levels 1–3: crossing rows and columns of fruit crates that add to their signs, no repeat in a line; school 1–2, grown-up 3 |
| [Fruit Sums 8](definitions/fruit-sums-8.md) | Level 8, join the fruit: the four-number puzzle with plus, take away, times and divide, two trees a round; grown-up |
| [Meadow Pens 8](definitions/meadow-pens-8.md) | Level 8, most grass for the fence: rocks block the plain rectangle, so find the biggest pen the stack can fence; grown-up |
| [Orchard Rows 10](definitions/orchard-rows-10.md) | Level 10, most ways: which of three baskets plants the most different equal orchards (factor pairs); grown-up |
| [Orchard Rows 11](definitions/orchard-rows-11.md) | Level 11, side by side: two baskets dealt into the same number of rows; find the most rows both share with none left over (greatest common factor); grown-up, not built |
| [Mixing Room](definitions/mixing-room.md) | Pour whole jars to match a recipe; a third ingredient and vat capacity deepen the puzzle; par is the fewest jars; levels 1–2, defined; grown-up, Lantern Lake |
| [Paint Mixer 9](definitions/paint-mixer-9.md) | Level 9, rescue the bucket: add the fewest drops to fix a wrong mix when nothing comes out; grown-up |
| [Bond Beads 8](definitions/bond-beads.md#level-8-built-for-grown-ups-2026-11-29) | Level 8, bigger rearrangements: methane burning (nine beads) and two H–O–O–H splitting; grown-up (a section of the Bond Beads definition) |
| [Measuring Post 5](definitions/measuring-post-5.md) | Level 5, mixed units: the biggest of three things labelled in m and cm, kg and g or L and mL, then by how much; grown-up |
| [Measuring Post 6](definitions/measuring-post-6.md) | Level 6, together and left: add two amounts in m and cm, kg and g or L and mL across the unit, then take a piece away; grown-up, built |
| [Puddle Lens 12](definitions/puddle-lens-staged-slide.md) | Level 12, move the slide: the thing is not in the middle, so move the stage to find it; plain water rules nothing out and is never "not enough evidence"; grown-up, defined |
| [Memory Desk 4](definitions/memory-desk-4.md) | Level 4, picture hatches: one hatch per kind of picture, set from a sign row that shows the window after some steps; grown-up |
| [Memory Desk 5](definitions/memory-desk-5.md) | Level 5, old pictures: eight arrivals, four picture hatches, and a sign row with a picture kept from three or more steps back; grown-up |
| [Drop's Journey 4](definitions/drops-journey-4.md) | Level 4, many routes: get the drop to the postcard's place, then find a different way there, with both trips shown together; school, after level 3; built 2026-12-04 |
| [Drop's Journey 5](definitions/drops-journey-5.md) | Where it waits: sort four pictured examples by whether the drop leaves its stop by sunset; school, defined |
| [Drop's Journey 6](definitions/drops-journey-6.md) | Through a tree: the drop soaks into the ground, goes up a tree's roots and leaves its leaves as invisible vapour; school, defined |
| [Drift Cards 4](definitions/drift-cards-4.md) | Level 4, fewest cards: pick the two boats whose cards would land somewhere different for every patch under the fog, then read the returns; grown-up; built |
| [Drift Cards 5](definitions/drift-cards-5.md) | Level 5, an island in the sea: tap the beach, or the island, each card reaches, as a single land cell splits the current; school, between levels 2 and 3; built |
| [Drift Cards 6](definitions/drift-cards-wind.md) | Level 6, the wind changes: summer's cards ride, she taps the flag to turn the wind, every sideways current reverses, and she predicts where each card washes up in winter; school, after level 5; built 2026-12-04 |
| [Adventure Walk 7](definitions/adventure-walk-7.md) | Level 7, my trail: she draws a way past each of the five places, the friend calls her trail back and the pet walks it; school, before level 6; defined, not built |
| [Pack & Unpack 4](definitions/pack-unpack-grownup.md) | Level 4, which way round: six stops in any order, a crate that empties from the top and a bench to repack; grown-up; defined, not built |
| [Sea Lift 6](definitions/sea-lift-6.md) | Level 6, the ride log: legs up and down across the water to where a friend ends, or back to where one got on; grown-up |
| [Garden Rows level 11](definitions/garden-rows-bee.md) | Puzzle-pages PP4, The bee counts tall flowers: a 3×3 bed with visibility clues viewed from each gate |
| [Adventure Walk 6](definitions/adventure-walk-6.md) | Level 6, a longer map: the friend calls three ways, then two, and she taps each way on its place along a five-place map; school, after level 5; built 2026-12-04 |
| [Adventure Walk 7](definitions/adventure-walk-7.md) | Level 7, my trail: she draws a way past each of the five places, the friend calls her trail back and the pet walks it; school, before level 6; defined, not built |
| [Garden Rows level 12](definitions/garden-rows-two-flower-beds.md) | Two-flower beds: a 4×4 bed with two packets, two of each flower in every row and column; school 11–12 |
| [Garden Rows level 13](definitions/garden-rows-tall-flowers-4.md) | Four tall flowers: the level 11 bee on a 4×4 bed with four heights, two authored boards with all sixteen clues proved unique, school top |
| [Campsite](definitions/campsite.md) | Puzzle-pages PP6, school level 1: pitch three tents using row and column counts and one shared-edge pairing per tree |
| [Campsite 2](definitions/campsite-2.md) | Level 2, big camp: a 7 × 7 camp with eight trees for grown-ups, an audited bank and a rule solver for help |
| [Bunny Patches](definitions/bunny-patches.md) | Puzzle-pages PP3, levels 1–3, plus the grown-up 8×8 [Big meadow par](definitions/bunny-patches.md#big-meadow-par-level-5-grown-up) definition |
| [Market Stall levels 12–13](definitions/market-stall-12-13.md) | Can I buy it? (does a purse cover a price, then spend it on two things) and Trade up (swap small coins for a bigger one); school, built after levels 8–11 |
| [Market Stall G2: The shelf you cannot pay](definitions/market-stall-g2-shelf.md) | Grown-up exact-payment puzzle with 3- and 5-shell coins, fifteen prices and visible proof of gaps |
| [Lemonade Stand level 8](definitions/lemonade-stand-8.md) | Grown-up *Cheapest for what you need*: boats sell whole lots, so the player chooses the batch, then the boat cheapest for that many lemons; an audited eight-pair pool |
| [Market Stall sell stall and bakery](definitions/market-stall-sell-and-bakery.md) | *Is it enough?* (she keeps the stall, counts a customer's shells, then sells or asks for more; school, after level 8) and the bakery, a fourth stall skin with four new props |
| [Bubble Pop Make 20](definitions/bubble-pop-make-20.md) | Level 20, *Make 20* (school, after 14): the bonds play of *Make 10* with the sign at 20; the hint glows her held bubble's partner and says how making 10 gets there |
| [Animal Snack level 11](definitions/animal-snack-diet-sort.md) | *Plants, meat or both?* (school, after 10): one animal at a time, tap its mat; a cited diet table for all eleven animals, only the cat eats meat alone |
| [Block Tower level 7](definitions/block-tower-mend.md) | Mend the leaning tower: move the top block under ropes, release, and see whether it stands; school, a repair interaction |
| [Block Tower level 8](definitions/block-tower-counterweight.md) | A block behind helps: put the last block on a held tower behind the table edge so it stands and still touches the star; school, a counterweight under ropes |
| [Block Tower level 9](definitions/block-tower-safe-removal.md) | Take one away: pull one block out of a held tower by its tab so it still stands and still touches the star; school, a removal under ropes |
| [Seed Travelers level 4](definitions/seed-travelers-change-one-thing.md) | Change one thing: a known trip above, three test cards below; she runs a comparison and taps the looking glass when only the helper changed; pre-K and school, a fair-test claim |
| [Seed Travelers level 5](definitions/seed-travelers-5.md) | A new way to travel: a corky seed with an airy coat, a water wheel and a stream to an island tray; a close-up shows the coat, and the stream carries only the corky seed; school |
| [Seed Travelers level 6](definitions/seed-travelers-6.md) | Two patches, several plans: a small map of stops and patches whose paths show their helpers; she taps each asked-for seed's trail, taps Go, and any plan that works wins; an undo hint; school |
| [Seed Travelers level 7](definitions/seed-travelers-7.md) | What would tell us?: a mystery seed went along a two-helper path at night; she picks tests (both, one, the other, none) and marks which helper still fits, *Both still possible* accepted, then a lantern shows its coat; school |
| [Egg Catch level 13](definitions/egg-catch-sorting-gate.md) | Sorting gate: place a shell-reading sorter at one junction and turn it so four mixed eggs reach their baskets; school, a placement interaction |
| [Swing Pals level 9](definitions/swing-pals-paint-the-beat.md) | Paint the beat: a paint pot on the swing paints wiggles on a rolling paper strip; the painting is kept only on request; preschool to school |
| [Swing Pals level 10](definitions/swing-pals-row-of-three.md) | A row of three: three swings of short, middle and long rope released together; guess which of two friends is back with the pointed friend first (the slowest meets the quickest first); a fitted row at 12° after the layout probe; school |
| [Notice Board levels 4–5](definitions/notice-board-4-5.md) | What did it leave out? (go and see the real stall) and Who's behind it? (open the club's door, ask the friend who does not sell it), with Story Stamp Checker absorbed as a paw pin; school |
| [Word Glue levels 5–6](definitions/word-glue-5-6.md) | What kind of thing? (tap the part a made thing is, the last word) and Which way round? (houseboat or boathouse); school, in two batches |
| [Word Glue level 7](definitions/word-glue-7.md) | Name the new thing: tap two pictures to name an invented thing, the thing it is last; school |
| [Word Glue levels 8–9](definitions/word-glue-8-9.md) | Suffix Workshop: Someone who (join an action to the person: painter) and Full of or without (fruitful or fruitless); school, in two batches |
| [Thought Bubbles level 4](definitions/thought-bubbles-4.md) | Two bubbles: two friends who saw different things, a bubble each; school top (about 9 and up), in two batches, upright phone play for levels 1–3 first |
| [Thought Bubbles level 5](definitions/thought-bubbles-5.md) | Who is telling?: two speech bubbles each hold a telling of two or three parts, and she drags in the friend who could have told each (the only friend there for every part told); school top (about 9 and up), one batch |
| [Look It Up levels 4–6](definitions/look-it-up-4-6.md) | Contents page (find an animal's page from a contents list), Picture or words? (the picture shows the baby, only the printed caption gives its name tag) and Two pages together (read one page, find another that says the same); school, in two batches |
| [Look It Up level 7](definitions/look-it-up-7.md) | Write a guide page: she chooses true sentence cards for a younger friend's *Where* and *Eats* lines, and Duckling uses the page to find the animal and bring its snack; school |
| [Lasso Loops level 7](definitions/lasso-loops-too-few-too-many.md) | Too few, too many: loop one jar of ten, then tap away the guess cards that cannot be right (too few or too many) before the tens round checks the one that stays; school top, a new level on an existing interaction |
| [Shell Rows levels 4–5](definitions/shell-rows-4-5.md) | Two ways to win (set a shell that makes two rows at once) and Play it out (a whole gentle match where a tie is a good ending), with the grown-up seat as a second batch; school |
| [Maker Lane levels 4–5](definitions/maker-lane-4-5.md) | Stripes or plain (dye at the fleece, the yarn or the scarf; stripes need coloured yarn before the loom) and Two ways to a box (a log and old paper both become boxes); school, Cozy Village |
| [Draw the Pattern level 12](definitions/draw-the-pattern-your-pattern.md) | Your pattern: draw a hill or a dip in each empty place of a strip, with no wrong choice, then the pet says her pattern back and carries it to the end of the strip; pre-K and school |
| [Silly Scene](definitions/silly-scene.md) | Puzzle-pages PP7, levels 1–3: tap what could not happen in a familiar picture and hear why; preschool 1, pre-K 1–2, school 2–3, Puzzle Peaks |
| [Vine Snip level 6](definitions/vine-snip-where-will-it-land.md) | Where will it land?: predict where one orange lands when released through the same point heading right, then left, then watch both and replay free; school, a prediction interaction |
| [Play first, set up after](definitions/play-first.md) | TotoLogic P1: the first visit on a device with no visible profile is one picture choice (three age places) and a round as a guest that awards nothing until adopted; adoption is a rename; the guest flag, backups and two build slices |
| [Drag miss counting](definitions/drag-miss-counting.md) | Read-through of how every drag game counts a wrong drop (2026-11-20): none uncounted without a stated reason |
| [Movie Night 6–8](definitions/movie-night-6-8.md) | MM5, levels 6–8: coarse 6×4 viewfinder (Wide 4×3 for `where`, Close 2×2 for `detail`), hide-before-last in level 7, and two disjoint factual audience briefs from one picnic set in level 8; school |
| [Critter Sort level 16: Which Example?](definitions/critter-sort-which-example.md) | Data and AI D7, second half: three critters already sorted under two candidate signs, tap the one waiting critter on the grass that tells them apart; school |
| [`deep-dives/`](deep-dives/README.md) | Each game's researched ladder, the subject studies under `subjects/`, and the research tracker |
| [DISCOVERY.md](DISCOVERY.md) | 2026-10-12 study of two ways in ("let's explore" and "let's play"), a run of games without retracing the catalog, and its build slices |
| [FAMILY-EXPERIENCE.md](FAMILY-EXPERIENCE.md) | 2026-10-12 design review of the whole family experience: the catalog, navigation, visual character, a world to revisit |
| [PHONE-PARTY.md](PHONE-PARTY.md) | 2026-10-23 proposal: one shared screen and everyone's phones, after Jackbox |
| [PHYSICS-GAMES.md](PHYSICS-GAMES.md) | 2026-10-14 research and plan for physics games |

## Reviews

Each is dated and keeps its numbered proposals (P1…, U1…); what was adopted became READY lines, definitions or code. All are in [`reviews/`](reviews/).

| Document | Reviews |
| --- | --- |
| [CRITTER-DAILY.md](reviews/CRITTER-DAILY.md), [TYPING-LAND.md](reviews/TYPING-LAND.md), [SPARK-AI-GAMES.md](reviews/SPARK-AI-GAMES.md), [POK-POK.md](reviews/POK-POK.md), [TOTOLOGIC.md](reviews/TOTOLOGIC.md) | Other games and apps, played as references |
| [UX-REVIEW-2026-11-09.md](reviews/UX-REVIEW-2026-11-09.md) | Our own screens and navigation |
| [FIRST-PLAY-AUDIT-2026-11-28.md](reviews/FIRST-PLAY-AUDIT-2026-11-28.md) | Which games are hard to figure out without reading the how-to card, and guided first play (a hand showing the move on the real board) with its rollout order |
| [ART-POLISH.md](reviews/ART-POLISH.md) | The daily art polish task's running list: generic-looking art found in audits, open and done |
| [TEACHING-ROLLOUT.md](reviews/TEACHING-ROLLOUT.md) | Which games get a pet lesson next, ranked by how much a new idea needs showing; kept by the daily teaching rollout |
| [PROJECT-REVIEW-2026-11-28.md](reviews/PROJECT-REVIEW-2026-11-28.md) | 2026-11-28 audit of phone playtest/voice reliability, Crossword mobile ergonomics, PWA precache/boot/bundle weight, and docs/lint hygiene (items G1–G4) |
| [CODEBASE-REVIEW-2026-11-07.md](reviews/CODEBASE-REVIEW-2026-11-07.md) | Our own code structure |
| [BUGHUNT-2026-12-03.md](reviews/BUGHUNT-2026-12-03.md) | Nightly bug hunt: what merged in the last day played on a phone, found, fixed and left |
| [BUGHUNT-2026-12-04.md](reviews/BUGHUNT-2026-12-04.md) | Nightly bug hunt: what merged in the last day played on a phone, found, fixed and left |
| [BUGHUNT-2026-12-05.md](reviews/BUGHUNT-2026-12-05.md) | Nightly bug hunt: what merged in the last day played on a phone, found, fixed and left |
| [BUGHUNT-2026-12-06.md](reviews/BUGHUNT-2026-12-06.md) | Nightly bug hunt: what merged in the last day played on a phone, found, fixed and left |
| [BUGHUNT-2026-12-07.md](reviews/BUGHUNT-2026-12-07.md) | Nightly bug hunt: what merged in the last day played on a phone, the Draw the Pattern suite fixed |
| [CLAUDE-3D-ANIMATION-2026-11-22.md](reviews/CLAUDE-3D-ANIMATION-2026-11-22.md) | Tools and practices for 3D models and animation made with Claude, with a verdict on each for our creature art |
| [WORKFLOW-REVIEWS.md](reviews/WORKFLOW-REVIEWS.md) | How sessions work here: what was measured, what changed and why (the reasons behind the session guide) |

## History

[`archive/`](archive/README.md) holds superseded documents, old verification entries and decision records. History, not instructions: follow a link into it for a reason or a date, never for what to do.
