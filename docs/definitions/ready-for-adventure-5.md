# Ready for Adventure, level 5: One workbench (definition)

Defined 2026-11-30 as RA5, the second half of [slice 5](../deep-dives/subjects/routines-self-care.md#build-slices-in-order) of the routines-and-self-care study, from the [level 5 row](../deep-dives/subjects/routines-self-care.md#first-games-proposed-ladder) and the school row of its age table. **Built 2026-11-30 ([PR #2545](https://github.com/rjdunlap/neo/pull/2545)):** `workbench.ts` (model, hints, `benchLayout`), `bench-scene.ts`, star and strap art in `art.ts`, level 4's printed card moved to `art.ts` and shared; `parade.ts` takes a rider picture and a line. Decisions taken by the build: the defaults of every [open decision](#open-decisions); levels 1–4 leave the star and strap off; every new voice line carries `{pet}` ("{pet}'s flag still needs its star.") because `ready` is a rendered clip prefix; the landscape layout puts the strip beside the card, not under it, to keep the shelf column clear of the guide; the parade lane is the shared parade's, so `benchLayout` returns none. Levels 1–3 ([definition](ready-for-adventure.md)) and level 4 ([definition](ready-for-adventure-4.md)) are built and unchanged; see the [game page](../games/ready-for-adventure.md). Every prop is still imaginary parade gear: no washing, dressing, food, toilet or sleep step is drawn or spoken, so the practical-care reviewer does not gate this.

**Fun action and purpose:** the flag and the drum both arrive in pieces, and each needs **two** parts put on before it can go in the bag. There is only **one workbench**, and a part can only go on the prop that is standing on it. So she picks which prop to put on the bench, fits its two parts, packs it, and then the bench is free for the other one. Either prop can go first, and a half-built prop can be lifted back to the shelf to make room. The learning purpose is **ordering whole jobs that share one resource** (Head Start P-PMP 4: carrying out a plan with more than one step; the study's school row), which no earlier level asks: at level 3 both jobs could be worked on at once in any interleaving, and at level 4 nothing needed preparing.

## Identity and school window

- **Why a school window:** level 3 asks *what must happen first within a job*; level 5 asks *which job gets the bench now, and what has to happen before the other can start*. That is a new kind of decision (a shared resource with room for one), the smallest version of what [Village Planner](../deep-dives/subjects/routines-self-care.md#candidates-and-fit) later asks of ages 9–12, kept to two jobs, four parts and no counting. A six-to-eight-year-old can hold "finish this one, then that one" and can see why the second prop waits, because the reason is always on screen (the bench is taken). So the answer to "is the new decision worth a school window" is **yes, provisionally**, as for level 4; the person check ([DEVICE-CHECKS](../DEVICE-CHECKS.md)) is parked.
- **School range 4–5.** Level 4 becomes the step-down, so the band is not a dead end, and level 3 (now reachable from pre-K) leaves the school range. Alternative in [Open decisions](#open-decisions).
- **Not level 3 with more parts:** at level 3 every part could go on at any moment; here a part has nowhere to go unless its prop holds the bench, and a prop has nowhere to go while the other holds it. **Not Toy Drawer:** nothing is fitted by shape; the bench holds exactly one prop. **Not Village Planner:** nothing counts journeys or asks for the fewest moves; any complete plan is equally good.
- **Land fit:** unchanged. The game is already in Barnyard and already shows at `school`, so the land's count does not change.

## The model (`logic.ts` or a new `workbench.ts`, additions)

- **Props and parts:** level 5 uses only the two preparable props, the **flag** and the **drum**, and gives each a second part: the flag needs the **ribbon** (existing) and a new **star** for the top of its pole; the drum needs the **beater** (existing) and a new **strap**. `PartId` gains `star` and `strap`; `PART_OF` stays for levels 2–3, and level 5 reads a new `PARTS_OF: { flag: ['ribbon', 'star'], drum: ['beater', 'strap'] }`. The card always shows flag + drum (as at level 3); variety comes from the seeded flag shape, ribbon and drum patterns, the shelf order and the parts-tray order.
- **Places:** each prop is on the **shelf** (two spots), on the **workbench** (one spot) or in the **bag**; each part is in the **tray** or on its prop. Start: both props on the shelf with no parts, all four parts in the tray, bench empty, bag empty.
- **Within a prop, either part first:** the two parts of one prop have no order between them, so the only new rule is the bench. A prop is **ready** once both its parts are on.
- **Actions** (all reversible except packing, which is final as at levels 1–3):

  | Action | Legal when | Effect |
  | --- | --- | --- |
  | `place(prop)` | the prop is on the shelf and the bench is empty | the prop moves to the bench |
  | `park(prop)` | the prop is on the bench | it goes back to its shelf spot, **keeping** any parts already on |
  | `attach(part)` | the part's own prop is on the bench and the part is in the tray | the part goes on |
  | `pack(prop)` | the prop is ready (both parts on), from the bench or the shelf | it goes in the bag; if it was on the bench, the bench is free |

  Nothing removes a part from a prop, and no action loses a part or a prop, so every reachable state can still finish.
- **State space:** two props, each in one of three places with 0–2 parts on (four part subsets), with at most one prop on the bench and only ready props in the bag. It is small enough for a test to enumerate every reachable state.
- **`nextActions(state)`** returns every legal action that brings the round closer to done (any attach, a pack of a ready prop, a place when the bench is empty and some unpacked prop is not ready). **`hintFor(state)`** returns one:
  1. if a prop holds the bench and is missing a part: attach its first missing part (in `PARTS_OF` order);
  2. if a prop holds the bench and is ready: pack it;
  3. if the bench is empty and an unpacked prop is ready (it was finished, then parked): pack it;
  4. if the bench is empty: place the unpacked prop with more parts on (a tie goes to the card's first prop).

  It is null only when both props are packed. Following it from the start takes eight actions (place, attach, attach, pack, twice), the fewest possible.
- **`pickRound(5, rng)`** seeds the flag shape, the ribbon and drum patterns, the shelf order (flag left or right) and the tray order of the four parts. The authored first round (`firstBenchRound`, kept for tests, not forced on a first play) is flag left, tray ribbon, beater, star, strap.

## Gestures and accounting

The shelf spots, the workbench, the tray and the bag are targets; both drag and tap-select, tap-place work as at levels 1–4 and go through the same `judge`. A part dropped on the bench counts as dropped on the prop standing there.

| Gesture | Result | Counts |
| --- | --- | --- |
| Shelf prop onto an **empty** bench | Places it; the action strip's two pictures for that prop brighten | Nothing |
| Bench prop back onto the shelf | Parks it, with its parts still on | Nothing |
| Shelf prop onto the bench while the **other prop holds it** | Floats home. "The drum is on the workbench. Finish it, or put it back on the shelf." The bench prop gives a small bounce | Nothing (a **bench nudge**) |
| A part onto **its own** prop while that prop is on the shelf | Floats home. "Put the flag on the workbench first." The bench glows softly for a second | Nothing (a **bench nudge**) |
| A part onto its own prop on the bench | Attaches; its picture on the action strip gets a tick | Nothing |
| A part onto the **other** prop (on the bench or the shelf) | Floats home. "The strap goes on the drum." (as level 3's wrong part) | **1 miss** on the part's own job |
| A prop that is **not ready** into the bag | Floats home. "The flag still needs its star." names the first missing part | **1 miss** on that prop's job |
| A loose part into the bag | Floats home. "The star goes on the flag." | **1 miss** on the part's job |
| A ready prop into the bag | Packs; it rides in the bag. When both are packed the bag zips | Nothing |
| Tap the card | Speaks the request ("{pet} will bring the flag and the drum.") | Nothing |
| Tap a picture on the **action strip** | Speaks that step; if it has to wait, says why: "The star waits: the drum is on the workbench." | Nothing |
| Any other release or tap on scenery | Floats home / wiggle | Nothing |

**Jobs and misses** follow levels 2–3: each prop is one job, and a miss is charged to the job named in the table. **Two misses on the same job** (with no attach or pack on that job between them) glow that job's next action (`jobHint(state, prop)`: attach its first missing part if it holds the bench, pack it if it is ready, otherwise place it, with the companion's park of the other prop first if needed) (a part with a dotted arc to the bench prop, the prop with an arc to the bench or to the bag) and count **1 hint**; the job's counter then resets, and any attach or pack on the job also resets it. Misses on different jobs never combine. **Bench nudges are free and never glow:** they are the new rule being shown, not a mistake about an old one, and each nudge already speaks the actual blocker. **Show a hint** (pause sheet) glows `hintFor` and counts 1 hint; asked again while a glow shows, it repeats the speech and counts nothing. **Assisted action:** a tap on the glowing thing makes the companion do it (a park first, if the glowing prop needs the bench and the other prop holds it), counting nothing more. Tapping a strip picture, the card, placing and parking are never hints.

**Finishing:** there is **no Check** at level 5. The bag can never hold a wrong or unready prop (the card always asks for both, and an unready pack is refused), so a Check would compare nothing. The second pack zips the bag and plays the parade with both props fully dressed (the star twinkles on the flag, the drum swings on its strap; about six seconds); a tap skips to the end pose. `ctx.finish({ misses, hints })` runs once at the parade's end or skip (`finished` guard). One shell sticker per round, with or without help. **Start again** (pause sheet) returns both props to the shelf without parts and every part to the tray, and keeps the round's misses and hints, as at levels 1–4.

## Screen and controls

- **Card:** top centre, at least 260×150, the flag and the drum silhouettes, each with a small printed word under it (reading-lite as level 4; the voice always speaks it).
- **Action strip:** under the card, at least 300×60, four small step pictures in two pairs (ribbon→flag, star→flag | beater→drum, strap→drum). A pair brightens while its prop holds the bench and dims while it waits; a step gets a tick when done. Every picture is tappable for speech (each at least 100×100 tap area, overlapping the drawn picture), never for an action.
- **Shelf:** two prop spots, each at least 150×150, 40 units apart. A parked half-built prop shows its attached parts.
- **Workbench:** one spot, at least 220×200, visibly a single broad table with room for one prop; its empty state shows a soft dashed outline of "a prop goes here".
- **Tray:** the four parts, each at least 120×120, in a 2×2 grid beside the bench, 40 units apart.
- **Bag:** at least 230×210.
- **Companion:** stands at the bench's far end; it leans in while a prop is on the bench, points at the bench during a nudge, and pulls the wagon in the parade.
- **Portrait (phone upright, 768 wide, at least 1206 tall on the shortest view):** card and strip at the top (about y 20–250), the shelf row below (about 280–430), the bench and the tray side by side (bench 220 + 40 + tray 280 = 540 wide, about 470–750), and the bag lower right (about 790–1000), clear of the guide's bottom-left corner.
- **Landscape:** card and strip at the top; below them, left to right, the shelf as a column of two, the bench, the tray 2×2, the bag.

`benchLayout(view)` returns the card, strip pictures, shelf spots, bench, tray spots, bag, companion spot and parade lane. A test runs it at the four lands-test views and the upright views (`UPRIGHT_VIEWS` plus the short view, as in `upright.test.ts`) and asserts: every target at least 100 logical units each way, the sizes above, no overlaps, at least 40 units between neighbouring targets, the Home button and the guide's corner clear, everything inside `view`. If a view cannot fit, it returns null and the test fails rather than shrinking anything.

## Speech (`voice.ts`, additions)

`ctx.instruct` for the instruction; everything else `ctx.say`. All lines are keyed in `voice.ts`, carry the `{pet}` slot or a part/prop name only where listed, and none mentions real routines. `ready` is not a rendered clip prefix (see `PREFIXES` in `scripts/voice-clips/clips.mjs`), so new lines stay on device speech and need no clip.

- `ready.instruct.5`: "Get the flag and the drum ready for {pet}. Only one fits on the workbench."
- `ready.bench.busy.flag` / `.drum`: "The flag is on the workbench. Finish it, or put it back on the shelf." (and the drum's)
- `ready.bench.first.flag` / `.drum`: "Put the flag on the workbench first."
- `ready.notyet2.<flag|drum>.<part>`: "The flag still needs its star." (four lines: flag ribbon, flag star, drum beater, drum strap)
- `ready.part.star`: "The star goes on the flag." · `ready.part.strap`: "The strap goes on the drum." (`ready.part.ribbon` and `.beater` are reused)
- `ready.wait.<part>.<flag|drum>`: "The star waits: the drum is on the workbench." (four lines, one per part, naming the other prop)
- `ready.hint.place-flag` / `-drum`: "Put the flag on the workbench." · `ready.hint.attach-star` / `-strap`: "Try the star on the flag." / "Try the strap on the drum." (`attach-ribbon`, `attach-beater`, `pack-flag` and `pack-drum` are reused) · `ready.hint.park-flag` / `-drum` for the companion's assisted park: "Let's put the flag back on the shelf for now."
- `ready.ready.flag` / `.drum` and `ready.allpacked` are reused; `ready.request.flag-drum` is reused for the card.
- `ready.parade5`: "Wave the starry flag! Boom the drum!"

Run `node scripts/content-barrels.mjs` after adding them.

## Art (`art.ts`, additions)

Paper cut-out with crayon outline ([ART-STYLE](../ART-STYLE.md)), drawn in code like the existing parts:

- **Star:** a five-point paper star on a short peg, yellow with an orange crayon edge. On the flag it sits on the pole's tip; missing, the tip shows a dashed star outline (as the bare flag shows its dashed ribbon).
- **Strap:** a curved band with two small buckles, in the drum pattern's colour family. On the drum it loops over the top; missing, a dashed loop.
- `flagPic` and `drumPic` gain a parts-on argument (`{ ribbon, star }` / `{ beater, strap }`) so a half-built prop shows exactly what it has. Levels 1–4 keep drawing the star and strap as already on (a finished flag or drum looks the same everywhere), or leave them off; the build picks one and notes it.
- **Workbench:** a single sturdy table with a paper top, wider than a shelf spot, distinct from the shelf (a plank on two brackets).

## Rule tests (`logic.test.ts` or `workbench.test.ts`, additions)

1. **Rounds:** every seeded level 5 round asks for flag + drum, has both props on the shelf with no parts, all four parts in the tray and the bench empty; over 200 seeds both shelf orders and several tray orders occur.
2. **Reachable states:** breadth-first from the start over all legal actions reaches every state the model allows (at most one prop on the bench, only ready props in the bag) and no other; from **every** reachable state, `done` is reachable.
3. **The bench rule:** `place` is refused while the other prop holds the bench; `attach` is refused unless the part's own prop holds the bench; `park` keeps the parts on; no action ever removes a part or unpacks.
4. **Every plan is accepted:** every action sequence of length 8 that reaches `done` is accepted (flag first or drum first, each prop's two parts in either order: 2 × 2 × 2 = 8 plans), and plans with parks in them also finish.
5. **Judge and counts:** each gesture in [the table](#gestures-and-accounting) gives its result and counts exactly what it says; bench nudges never change `misses`, `hints` or a job's counter; a wrong part, an unready pack and a loose part into the bag each add one miss to the right job; two misses on one job glow it and count one hint, then reset; an attach or pack on that job resets it; misses on two jobs never combine.
6. **Hints lead somewhere:** from every reachable state, following `hintFor` reaches `done`; from the start it takes exactly eight actions; an assisted action on a glowing thing that needs the bench while the other prop holds it parks that prop first and still reaches `done`.
7. **Explanations are true:** a bench nudge and a strip-picture "waits" line name the prop actually holding the bench; an unready pack names a part that is actually missing.
8. **Finish once:** the `finished` guard ignores a second finish after a skipped parade; Start again keeps misses and hints and restores the start state.
9. **Layout:** `benchLayout` at every view per [Screen and controls](#screen-and-controls); levels 1–4's layouts still pass.

## Ghost finger, how-to card and registration

- **Ghost finger:** `autotouch()` at level 5 follows `hintFor` with gestures: drags the first prop onto the bench, drags its two parts onto it, drags it into the bag, then the same for the other prop, and waits for the parade. Before the second prop, it first tries the other prop on the busy bench once, so `fingerdemo` shows the nudge and why the bench must be cleared.
- **How-to card** (`howto.ts`): new steps `from: 5, to: 5`: "Put one thing on the workbench and fit both its parts, then pack it"; "Only one thing fits on the workbench: finish it, or put it back on the shelf, before starting the other". New note `from: 5, to: 5`: "Trying the busy workbench is never a miss; the game says what is in the way. A wrong part or packing something not ready counts as a miss; two on the same thing light up its next step and count as help." The card step ("Look at the card…"), the drag-or-tap note, the Show a hint note and the pretend-parade note extend to 5. The finish line stays.
- **Registration:** `PLANS` gains `{ level: 5, name: 'One workbench' }` (levels 1–4 and their IDs untouched, nothing renumbered); `LEVELS.school` becomes 4–5; `describeLevel` gains "Get two props ready on one shared workbench, one at a time". The land, region, skills, bands and sticker are unchanged (`planning`, `sequencing` and `prerequisites` already cover it). `game.ts`'s scene switch sends level 5 to the new scene. Existing `school` pins at level 3 clamp to 4 as any out-of-range pin does; saved rounds are unaffected. Journal: nothing filed. Saves: nothing new.
- **Co-play:** the grown-up asks "Which one goes on the workbench first?" and then "Why does the drum have to wait?" **Off-screen** (spoken tip): "Two things need the same table: which do you finish first, and what happens to the other one?"
- **Docs on build:** `docs/games/ready-for-adventure.md` gets the level 5 line in Grows into and its design notes (what a nudge is, what counts), then `npm run game-docs`; this file gets its **Built** line; the study row 5 is marked built; a verification entry.

## Verification (when built)

New-interaction tier, since the bench is a new rule and a new scene: typecheck, the rule tests above, `upright.test.ts` extended with `benchLayout`, `lands.test.ts` unchanged, and one filtered `ready` browser play at level 5 on a phone-sized upright view (place, the busy-bench nudge, both parts, pack, park and return, finish). Phone screenshots of the start, a half-built prop parked on the shelf, and the zipped bag. No device or child check is claimed.

## Open decisions

None blocks the build; each has a default.

1. **School range 4–5 or 3–5.** Default 4–5 (level 4 is the step-down). Alternative: 3–5, if a six-year-old who struggles with level 4's Check should still reach level 3 from the school band.
2. **Repeated bench nudges.** Default: always free, never glowing; each nudge speaks the blocker. Alternative: after three nudges in a row with no progress, the companion points at the bench prop's next step (still free, no hint), if watching shows a child stuck trying the busy bench.
3. **Check at level 5.** Default: none, because the bag can hold nothing wrong. Alternative: keep level 4's Check for a consistent school ending, which needs a request change or an unrequested prop to give it something to compare; that belongs in a later level, not this one.
4. **Bell and ball.** Default: level 5 is flag + drum only, the two props with parts. Alternative: give the bell two parts (a handle and a bow) so the seeded round picks two of three props; extra art and voice, deferred until replay variety is asked for.
