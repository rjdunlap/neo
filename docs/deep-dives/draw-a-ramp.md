# Draw a Ramp deep dive

*ID `draw-a-ramp` · bands preschool, pre-K, school (toddler since level 6, PR #3132) · levels 1–3 on 2026-12-09 · session `claude/dive-draw-a-ramp` ([PR #3098](https://github.com/rjdunlap/neo/pull/3098))*

## The game today

A marble waits on a short wooden shelf at the top of a meadow board and a star balloon floats somewhere below. She drags a finger across the board to draw a ramp, taps **Go**, and watches the marble drop, roll along her line and pop the balloon. A missed run is a free experiment: it leaves a faint dotted trail, the marble hops back to its shelf, and the guide says what happened ("It rolled past!", "It got stuck in a dip", "It bumped something"). After two missed runs, or on **Hint**, a dashed ramp shows one that works; that counts as one hint for the puzzle. Misses are never counted, and one sticker follows both puzzles of a round. The learning purpose is cause and effect with slope and direction: a steeper line rolls faster, a line can turn the marble around, and a design is tested and revised.

The rules live in `src/games/draw-a-ramp/logic.ts`: a hand-written fixed-step (1/240 s) circle-against-capsule solver with no physics library, the same solver for her ramps and the fixed wooden pieces. The board is an unscaled 720 × 540 box, the same upright and sideways, with Go, Undo, Clear and Hint buttons of at least 100 units under it. Tinker Lab, `upright: true`, built 2026-11-27 ([definition](../definitions/draw-a-ramp.md), [PR #2275](https://github.com/rjdunlap/neo/pull/2275)).

| Level | Name | Bands | Strokes | What she decides |
| --- | --- | --- | --- | --- |
| 1 | Bridge the gap | preschool, pre-K | 1 (a new stroke replaces the old) | Where one sloped ramp starts and ends so the marble reaches the balloon |
| 2 | Over the block | preschool, pre-K, school | 2 | A ramp high enough to clear a standing wooden block |
| 3 | Turn it around | pre-K, school | 3 | Send the marble past the end of a shelf, then draw a second ramp underneath that turns it back to the balloon |

**Content pools.** Each level has three authored layouts (`LAYOUTS` in `logic.ts`); a round picks one and plays it and its mirror image in a seeded order, so a replay is usually a new board (slice 1, PR #3107). Before that every replay of a level was the same two boards. There is no couch entry, no journal discovery and no creation kept.

## Similar games

| Game | Kind | How its progression grows | What to borrow | What to leave out |
| --- | --- | --- | --- | --- |
| [Crayon Physics Deluxe](https://en.wikipedia.org/wiki/Crayon_Physics_Deluxe) (2009) | Draw objects that become physical; push a ball to a star | New islands add obstacles that need a different kind of drawing (ramps, then levers, then ropes) | A new obstacle is the new idea, not a faster clock | Star counts for "elegant" solutions; ropes and pivots (a different solver) |
| Physics Playground (Florida State University research game; Shute, Ventura and Kim, "Assessment and learning of qualitative physics in Newton's Playground", 2013) | Draw ramps, levers, pendulums and springboards to move a ball to a balloon | Levels are tagged by the "agent" they need (ramp, lever, pendulum, springboard) and the physics idea behind it (energy, torque) | One physics idea per level, named in the hint; energy as a qualitative idea (a ball needs height to get speed) | Gold and silver badges for fewer objects |
| [Line Rider](https://en.wikipedia.org/wiki/Line_Rider) (2006) | Free drawing of a track for a sledder | No levels; play grows by longer, more daring tracks | Watching a run as the reward, and the trail of the last run | A sledder who crashes and falls off |
| [Kirby: Canvas Curse](https://en.wikipedia.org/wiki/Kirby:_Canvas_Curse) (2005) | Draw rainbow ropes to steer a rolling hero | Stages add loops, walls to climb and gaps to jump | A ramp that turns up at the end, so the rider leaves the line and flies | Rainbow ink as a limited resource and a timer |
| Love Balls (Super Tapx, 2018) and Happy Glass (Lion Studios, 2018) | One drawn line must bring two balls together, or water into a glass | Later boards need one line to serve two things at once | One design has to work for two marbles | Ink meters scored as stars, adverts between boards |
| [The Incredible Machine](https://en.wikipedia.org/wiki/The_Incredible_Machine_(series)) (1993) | Place parts so a contraption reaches a goal | New parts, then puzzles that combine them | A fixed scene with one thing missing | A parts list to memorise |
| Marble runs (Hape Quadrilla, cardboard-tube runs) | Physical play: build a slope from blocks and test it | Children make the run longer, add a jump, split it in two | The off-screen activity: a book leaned on a sofa cushion and a toy car, then two cars | — |

**Learning references.** The kindergarten science standards in NGSS ask children to compare different strengths and directions of pushes on an object's motion and to check from what happened whether a design changes an object's speed or direction as intended ([K-PS2-2](https://www.nextgenscience.org/pe/k-ps2-2-motion-and-stability-forces-and-interactions)); the K–2 engineering standards (K-2-ETS1-1 to 3) add asking a question, sketching a solution and comparing two solutions to the same problem. Draw a Ramp already covers "change the direction" (level 3). Two marbles on one design is the "compare two solutions" step, and a marble that cannot climb above its start is the qualitative energy idea Physics Playground teaches with its springboard and pendulum levels.

## What makes sense here

Keep the one action, drawing a line and pressing Go, and add one physical idea per level: two starting points that one design must serve, then a dip she must climb out of. Each idea is a rule the existing solver already obeys; nothing needs a new solver, a pivot or a rope. Before any new level, give each existing level more boards, since an identical replay is the gap a family would notice first.

The younger end is open. A toddler cannot yet draw a usable line, but she can tip a plank that is already there: grab its free end and lift or lower it, then press Go. That is the same cause and effect with one handle instead of a stroke, and it gives the game a place on the toddler map.

The long-term arc: toddler tips one plank; preschool draws one ramp; pre-K draws two and turns the marble around; school makes one design serve two marbles and learns how high a marble can climb. A grown-up sandbox (Physics Playground-style free building) is left out; Tinker Lab's grown-up puzzles are elsewhere.

## Experience and presentation

- **First unsupported action:** on level 1 any downward line from under the shelf toward the balloon works, so the first drag and Go nearly always pop the balloon.
- **Touch and consequence:** the stroke draws under the finger as she moves (rainbow ink), Go glows while a ramp exists, the run is the reward, and a missed run leaves its dotted trail before the marble hops back. The pop is a chime and sparkles.
- **Variety without a new rule:** slice 1's extra layouts move the shelf, the balloon and the block or shelf obstacle, and the mirror image swaps sides. The fixed pieces stay wooden capsules drawn with `Graphics` in palette colours.
- **Reasoning versus precision:** the reference ramps still pop the balloon when either end moves 15 units, and every new layout is held to that, so a shaky line is not a wrong answer. The thinking is in where a ramp goes, not how neatly it is drawn.
- **Supported ending:** Hint shows a dashed ramp; drawing over it and pressing Go finishes the puzzle. Undo, Clear and replay never cost anything.
- **Co-play:** one person draws, the other says where the marble will go before Go; off-screen, a book against a cushion and a toy car, then two cars from two places onto the same book.
- **Art and feel example:** level 4's second marble is a different palette colour with a matching coloured ring on its balloon, and its trail is dotted in that colour, so a missed run shows at a glance which marble went wrong.
- **What a person still needs to judge:** whether a phone-sized finger draws ramps comfortably on the unscaled board in the upright layout (a phone playtest note will do).

## Proposed ladder

### Fresh content inside existing levels

Two more authored layouts per level (three per level in all, each with its mirror), and a round picks one layout and plays it and its mirror in a seeded order, as today. Examples: level 1 with the balloon high and near, and low and far; level 2 with a short block near the shelf and a tall one near the balloon; level 3 with the shelf on the right half and the balloon tucked under its far end. Each layout's reference strokes are found by the same grid search the build used and kept only if they pass the existing filters.

A rule test asserts, for every layout and its mirror: the reference strokes pop the balloon; they still do with either end of each stroke moved 15 units; with no strokes the marble lands on the floor; at level 2 the straight line from shelf to balloon hits the block; at level 3 the direct path hits the shelf. Cost: `logic.ts` and its tests only; voice, how-to card and the ghost finger are unchanged (the bot draws whatever the puzzle's reference is).

### New levels on top

| Level | Name | Band window | First round | What she decides | Mistakes and hints | A rule test asserts | Cost and couplings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | *Two marbles* | school | Two shelves, an orange marble top-left and a blue marble top-right, and two balloons ringed in the same colours low in the middle, crossed (orange balloon right of centre, blue left), with a low wooden post between them. Three strokes. "Draw ramps for both marbles!" Go rolls the orange marble, then the blue one, over the same ramps. | One set of ramps that carries two marbles from two places to their own balloons; a ramp that helps one must not knock the other off course | A run where one marble pops and one misses keeps the popped balloon popped for that design only; the missed marble's trail shows in its colour and the guide names it ("The blue marble rolled past"). Hint shows the next reference ramp not yet drawn | The reference pops both balloons with ±15 tolerance; each marble's own single-ramp solution alone fails the other marble; the two marbles run one after the other, never touching (the solver has no marble-to-marble contact, so sequential runs keep it truthful) | `simulate` per marble (a `starts` array on `Puzzle`, one goal each; levels 1–3 keep one); `sampleStroke`'s keep-out circles cover both shelves and both balloons; the crossed layout ships only if the grid search finds a reference that passes ±15, otherwise the fallback below; a second trail colour; voice lines `instruct-4`, `both`, `missed-orange`, `missed-blue`; how-to step; the bot unchanged |
| 5 | *Up and over* | school | One shelf top-left; a wooden pit (a deep V of fixed pieces) across the middle of the floor; the balloon on a post on the right, higher than the bottom of the pit but lower than the shelf. Two strokes. "Roll it down, then up to the balloon!" | A ramp that dives and then curves up, steep enough to carry the marble up the far side, starting high enough to have the speed | When a run falls short on the way up, the marble rolls back and settles; the guide says "It can't climb as high as it started. Start your ramp higher." Hint shows the reference | Every layout's balloon sits at least 60 units below the marble's start; across 500 seeded random strokes the marble never rises above its start (if the solver's collision push-out adds energy, the build caps speed after a contact until this holds); the reference pops with ±15 tolerance | Model check only, no new pieces; voice lines `instruct-5` and `too-high`; how-to step |

**Level 4 fallback.** Crossed balloons ask for two ramps that slope toward each other, and straight ramps may cross so one marble hits the underside of the other. If the build's grid search finds no crossed layout whose reference passes the ±15 filter, it keeps the idea (one design, two cases) with uncrossed balloons, or with two shelves at different heights feeding one shared ramp, where the marble from the higher shelf arrives faster and overshoots a ramp that is too steep.

### Younger-band openings

| Level | Name | Band window | First round | What she decides | Mistakes and hints | A rule test asserts | Cost and couplings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 6 | *Tip the slide* | toddler (and the first preschool entry, placed with `order`) | A long wooden plank pinned under the shelf, lying flat, with a big round handle (120 units) on its free end, and a large balloon low on the far side. "Tip the slide down!" She drags the handle up or down; Go rolls the marble | Which way to tip the plank so the marble rolls to the balloon | A flat or upward plank lets the marble sit or roll back; the handle pulses and the guide says "Tip it down". After two runs that miss, the handle eases to a working angle on its own | Every angle within 25 degrees of the reference pops the balloon; flat and tipped-up planks never do; the handle and Go are at least 100 units and apart | A new handle interaction through `src/engine/drag.ts` (palm rejection and cancel), no drawing; `LEVELS` gains `toddler: { min: 6, max: 6 }` and preschool `order: [6, 1, 2]` with `entryLevels` so a birthday lands on 6; lands test for Tinker Lab at toddler; voice `instruct-6`, `tip-down`; how-to step; the bot drags the handle |

### Easier entries and levels between existing ones

Level 6 is the only one: an appended ID placed before level 1 for preschool with `order`, so no saved level or pin is renumbered. Pre-K keeps 1–3; school becomes 2–5.

### Left out on purpose

- A grown-up sandbox or a fewest-ramps score: stars for fewer lines are a score to chase, and the grown-up band's puzzles live elsewhere.
- Ropes, pivots, springs and moving parts: each needs a different solver ([physics plan](../PHYSICS-GAMES.md)).
- Marble-to-marble collisions: the solver does not model them, so level 4 rolls the marbles one after another.
- Keeping a drawn ramp as a creation: no use for it yet; a later definition can add it.
- A couch entry: drawing needs touch.

## Decisions for the developer

1. **Toddler opening (level 6).** Default: build it as the toddler entry and the first preschool level. Alternative: leave toddlers out and only add it later.
2. **Two marbles' band.** Default: school only. Alternative: also pre-K's top.

## Build slices, in order

1. **More layouts for levels 1–3** (built, PR #3107). Two more authored layouts per level with their mirrors; a round picks one layout. Tier: existing-game rules change. Typecheck and the game's rule tests (every layout passes the filters above), one filtered browser play of level 3 at a new layout; no `fingerdemo` or build (the bot and shared files are unchanged).
2. **Level 4 *Two marbles*** (built, PR #3119; the crossed layout passed, so the fallback was not needed). Tier: new level with a model change on the existing interaction. Typecheck and rule tests (levels 1–3 unchanged, both balloons, each single-marble solution fails the other), one scripted upright play of level 4 with one run where one marble misses and one hint, `fingerdemo` at 4, build (voice, how-to).
3. **Level 5 *Up and over*** (built, PR #3124). Tier: new level on the existing interaction. Typecheck and rule tests (the never-higher-than-start sweep), one browser play of level 5, `fingerdemo` at 5.
4. **Level 6 *Tip the slide*** (built, PR #3132; decision 1's default; every down angle the plank reaches, 1–45°, pops, so the window is 22° either side of the reference rather than 25°). Tier: new interaction and a band opening. Typecheck, unit tests (registry, lands at toddler, entry levels), one scripted upright play at toddler with one missed run and the self-correcting handle, one portrait screenshot, `fingerdemo` at 6, build.

## What was built in this session

Nothing: a deep dive session is research and ideation only. Sources were the game's code, definition and page, the physics plan and the references the definition already names; links were not re-fetched this session. Ran: `node scripts/check-links.mjs` and `git diff --check`.
