# Bubble Cannon, levels 1–5 (definition)

**Built:** levels 1–3 (PR #2711) and levels 4–5 (PR #2799). Level 6, *Fewest shots*, the grown-up par rung, is [defined separately](bubble-cannon-fewest-shots.md) (2026-12-04) and built (2026-12-06); the other proposals under “Build slices” are not defined.

Defined 2026-12-03 for [chunk 26](../ROADMAP.md#chunks) (gaps against popular mobile games), from its [IDEAS row](../IDEAS.md#candidates) ("the circle-only second use of Block Topple's pull", promoted 2026-10-14). **Ready to build:** every call below has a default the build uses under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S4: a small hand-written deterministic model in the game's own `logic.ts`, no physics library; S8: the definition's identity, land, band and accounting). None needs a content reviewer or the developer. Proposed game ID `bubble-cannon`; it is **upright-ready from its first build** (`upright: true`), since a shooter aimed upward is a tall game.

**Fun action and purpose:** a bunch of shiny bubbles hangs from a driftwood beam over the beach, and a few little friends are riding inside some of them. At the bottom a big conch-shell cannon holds the next bubble. She points where it should go, sees the path, and lets go: the bubble glides up, bounces off the side posts if aimed there, and sticks where it lands. Three or more of one colour touching **pop**, and anything left hanging from nothing **drifts down** to the water; a friend who comes down splashes into the tide pool and giggles. The round ends when every friend is down. The learning goal grows in three steps: **matching a colour** (send it to its own colour), **planning what holds what up** (pop the one bubble that holds a whole bunch, and the bunch comes down), and, at the top, **predicting a bounce** (it leaves a wall at the angle it came in). Nothing descends, nothing runs out, and there is no score, shot count, clock or game over.

## What changed from the IDEAS rows

- **Point and let go, not a pull.** The candidates row proposed Block Topple's pull handle; the backlog row said "tap where to send a bubble". A bubble flies straight, so a pull's length would mean nothing, and pulling back needs room below the cannon that neither the sideways board nor the upright one has to spare. The skill is choosing *where*, not estimating *how hard*. So she presses anywhere on the board, a dotted path runs from the cannon toward her finger, she slides to adjust, and lifting the finger fires; a quick tap fires toward the tap. The build keeps Block Topple's pointer hygiene (`palmOnGlass`, a window-level `pointercancel` listener removed in `destroy()`, leaving the board dropping the aim with no shot), not its pull, so no shared pull file is needed.
- **No `ball.ts`.** `src/engine/ball.ts` steps a ball under gravity in substeps. A bubble here travels in a straight line with mirror bounces, so its path is closed-form (below) and needs no engine change.
- **No falling ceiling, no shot limit.** Bust-a-Move's pressure (the ceiling drops every few shots; a bubble past the line ends the game) is the opposite of the island's rules. Two rules below replace it so the board can never jam: the cannon only loads a colour that can pop something, and a bubble that would stick below the lowest row drifts away instead.

## References

| Reference | What it shows | What Bubble Cannon takes or rejects |
| --- | --- | --- |
| Puzzle Bobble / Bust-a-Move (Taito, 1994; [Wikipedia](https://en.wikipedia.org/wiki/Puzzle_Bobble)) | Aim a launcher at a hex cluster hanging from the top; three of a colour pop and unsupported bubbles fall; wall bounces | Takes the hex cluster, the three-to-pop rule, the drop and the bounce. **Rejects** its names, characters, art and levels, the descending ceiling, the lose line, the timer that fires for you, and the score. |
| Zuma (PopCap, 2003; [Wikipedia](https://en.wikipedia.org/wiki/Zuma_(video_game))) | Match three in a moving chain | Takes nothing beyond "three of a colour pop"; its advancing chain and loss are out. |
| Faerie Bubbles (Neopets) and the Spark AI portal's bubble shooter ([review](../reviews/SPARK-AI-GAMES.md)) | The same mechanic as a casual web game; one more vote for the genre | Takes nothing specific. Their coins, dailies, streaks, clocks and leaderboards stay out. |
| Reflection (the textbook rule: a ball leaves a smooth wall at the angle it arrived) | Angle in equals angle out | Used exactly (a mirror bounce on a straight path) and named on the level 5 how-to card. |
| [Block Topple](../GAMES.md#block-topple) (built) | A deliberate aim on a fixed board; closed-form flight; a working-shot window as the robustness test; a dotted preview as the hint | Takes the window test, `solve`/`nearestWorking` for the hint and the pointer hygiene. Its pull and its "no aiming line" are not taken: here the path is shown, because the choice is the target, not the estimate. |
| [Bubble Pop](../GAMES.md#bubble-pop) (built) | Bubble art (`drawBubble` in `src/games/bubble-pop/bubble.ts`) and friends riding in bubbles who drop to the sand | Reuses `drawBubble` and the friend-in-a-bubble look (moved to a shared art file only if the build needs to change it). |

## Overlap

- **Bubble Pop** (Bubble Beach) only taps floating bubbles; nothing is aimed, nothing hangs and nothing depends on anything else.
- **Block Topple** (Tinker Lab) estimates angle and power under gravity and asks where a stack is weak. Here the path is straight and shown, and the question is which bubble to reach and what it holds up.
- **Bounce Back** (Bubble Beach) is a paddle rally; **Peg Garden** and **Bumper Garden** drop a ball through pegs; none aims at a target cluster or plans a drop.
- **Jar Sort** and **Pile Match** sort by colour with no aim and no structure.

## The model (`logic.ts`)

All lengths are in **board units**; y grows downward.

- **The board** is a fixed **700 × 720** box, **never scaled** (so board units are on-screen logical units and a bubble is always 100 across). The driftwood beam runs along the top; the side posts are at board x 0 and 700; the cannon's bubble rests at **(350, 670)**.
- **The hex grid.** Bubbles have radius `R = 50`. Row *r* has its centres at y `90 + 86.6·r`; even rows hold 7 cells at x `50 + 100·c` (c 0–6), odd rows 6 cells shifted right by 50 (c 0–5). Rows **0–5** may hold bubbles (39 cells). Neighbours are the usual six of an offset hex grid (`neighbours(r, c)`).
- **Aim.** The aim is the angle from the cannon to the finger, **clamped to 15°–165°** above the horizontal (a finger below the cannon aims along the nearest clamp).
- **The path** (`trace(board, angle)`, closed form). From the cannon the bubble moves in a straight line. Each leg finds the first of: the beam (its centre reaching y 90), a side post (its centre reaching x 50 or 650, where the x direction flips: a mirror bounce), or a stuck bubble (its centre coming within **84** of that bubble's centre, a little under touching so a bubble can slip a narrow gap). Each is a linear or quadratic equation in the travelled distance, so nothing is sampled. At most 6 bounces (a 15° shot makes about 3). The path returns every leg, the bounce count and the contact.
- **Sticking** (`snap`). On the beam the bubble takes the nearest empty row-0 cell to its contact point; on a bubble it takes the nearest empty cell among that bubble's neighbours. If the nearest is **below row 5**, the bubble **drifts away**: it floats off with a soft bloop and nothing changes (the overflow rule).
- **Popping.** After sticking, the connected group of its colour (`group`) pops if it has **3 or more** bubbles. A friend's bubble has a colour and pops with its group.
- **Dropping.** After a pop, every bubble no longer connected to row 0 through any colour (`anchored`) drifts down to the water, friends included. This is the *plan a shot to drop a bunch* rule.
- **Loading** (`loadNext(board, rng)`): the cannon loads, at random from the seeded `rng`, a colour still on the board that has at least one aim that pops or drops something. If no colour has one, it loads a **rainbow bubble** (the pet's sparkle): it takes the colour of the first bubble it touches and pops that bubble's whole same-colour group whatever its size; one that only touches the beam just bursts. A rainbow can always pop something while any bubble is reachable, so the board can never jam. The next bubble is shown waiting beside the cannon (looks only; no swap in the first build).
- **Working aims.** `useful(board, colour, angle)` is true when the shot pops or drops something; `windows(board, colour)` samples aims every 0.5° over 15°–165° and returns the contiguous working intervals. `solve(board, colour)` picks the aim that brings the most friends down, then the most bubbles, then the fewest bounces, from the middle of its interval; `nearestWorking(board, colour, angle)` returns the working aim nearest hers.
- **Precision floor** (the counterpart of Block Topple's 8° × 20 rectangle): every board's **intended shot** has a working interval at least **15° wide at levels 1–2, 10° at level 4 and 6° at levels 3 and 5**, so a working aim is never a hair's breadth. With the path drawn to the landing cell, 6° at a finger 300 units from the cannon is about 30 units of slide.
- A build that finds a filter too tight may move the pocket, change the bunch shape or raise a shot cap, but never lowers the precision floor or shrinks a bubble below 100.
- `logic.ts` holds plain, seeded, deterministic functions: `planFor(level)`, `makeBoard(plan, rng)` (at most 50 tries, then an authored fallback that a test asserts is never needed over 500 seeds), `neighbours`, `trace`, `snap`, `shoot` (stick, pop, drop; returns the new board, what popped and dropped, the friends down, whether it touched its own colour, the bounces, and whether it drifted), `loadNext`, `useful`, `windows`, `solve`, `nearestWorking` and `boardLayout(view)`.

### Sampled estimates

Made with a throwaway script while writing this definition (the build's rule tests replace them):

- **Level 1-style boards** (3 full rows, 2 colours, 3 friends in the bottom row, 60 seeds): the solver brings every friend down in 2–3 shots; the loaded colour's widest working interval at the first shot is at least 19.5° (median 62°).
- **Level 2-style boards** (4 rows, 3 colours, 3 friends in rows 2–3): 2–6 shots; first-shot interval at least 30°.
- **Level 3's pocket** (4 full rows with the wall cell of row 3 and the wall and next cells of row 2 left empty, a friend in the wall cell of row 1): 157 of 200 random colourings leave that friend reachable only off the far post; the widest bounce interval is 5.5°–7.5° (median 7.5°), so the 6° floor rejects a few. Emptying one more cell shut the pocket in every case; emptying one fewer narrowed it to 3°.
- **Level 4's bunches** (row 0 full, two single "neck" bubbles in row 1 each holding a bunch of five below, a friend at the bottom of each; the neck's colour copied from one of its two row-0 parents): 68 of 200 seeds have a shot that pops a neck and drops four or more bubbles with a friend, with an interval of 11°–11.5°; generation retries, so about one board in three is kept.
- **No jam:** 60 boards played 40 random shots each and then handed to the solver all finished; the rainbow was never needed in those runs, and bubbles reached row 5, the lowest, without a jam. Level 3 and 5 boards and their shot caps were not sampled; the build's tests set them.

## Screen and controls

- **The scene.** Bubble Beach's sky and sand; a weathered driftwood beam across the top with a little rope; two striped posts as the side walls; the conch-shell cannon on the sand at the bottom centre; a tide pool to the left of the cannon where friends land. Bubbles use Bubble Pop's `drawBubble` in `palette.ts` colours, and **each colour also carries a mark** (red a dot, blue a ring, yellow a star, green a leaf) so colour is never the only cue. Friends from `src/art/critter.ts` (duck, bunny, cat, mouse, hen) ride inside some bubbles. Pixi `Graphics` only.
- **Layout** (`boardLayout`, tested). **Upright** (the native shape, views from `UPRIGHT_VIEWS`, 768 wide): the board sits at x 34–734, its top below the Home and "?" column (at least 140 down) and centred in what is left above the guide's corner. **Sideways** (1024 × 768): the board is centred at x 162–862, y 24–744, beside the Home column, shifted right if the guide's corner would touch the cannon or the tide pool. Neither orientation scales the board, so every bubble, the cannon (110 across) and the landing ghost stay at least 100. A layout test asserts that at the upright views, the captioned view and 1024 × 768, every cell, the cannon and the waiting bubble are inside `view` and clear of the pet corner and shell buttons (`uprightProblems`).
- **Aiming.** A press anywhere on the board shows, at once, the dotted path and a faint **ghost bubble in the cell it will take** (touch-down feedback); a press that would pop also makes the group it would join shimmer. Sliding moves both. Lifting fires; leaving the board or a cancel drops the aim with no shot. At **level 5** the dotted path stops where it first meets a post, with a small arrow, and the ghost is hidden: she predicts the bounce.
- **Sound and feel:** a soft *fwoop* on firing; a wooden *tok* on each post, pitched up a pentatonic step per bounce (`src/audio/notes.ts`); a *plip* when a bubble sticks; pops ringing up the pentatonic scale, one note per bubble; a falling run for a drop; a splash and a giggle when a friend lands; a soft bloop for a drift-away. Bubble Beach's music plays; she is not making the music.
- **Speech:** `ctx.instruct` repeats the level's instruction from the corner pet; the loaded colour is named when it changes ("A blue one!"). Navigation never needs reading.

## Levels

| ID | Name (`describeLevel`) | Board | What she decides | Boards per round | Plan filter (rule test) |
| --- | --- | --- | --- | --- | --- |
| 1 | Same colours pop | 3 full rows, 2 colours, 3 friends in the bottom row | Send it to its own colour | 2 | First-shot interval ≥ 15°; every friend can come down with no bounce; the solver finishes within 4 shots |
| 2 | Three colours | 4 rows, 3 colours, 3 friends in rows 2–3, at least 2 columns apart | Which group is its colour, among three | 2 | First-shot interval ≥ 15°; the solver finishes within 8 shots (7 in the sampled estimate; the build measured 8) |
| 3 | Off the post | Level 2's board with a pocket at one side (above): one friend (given one neighbour of its own colour) is reachable only off the far post; 2 other friends anywhere | Use a post to reach a friend | 2 | The pocket friend has no working straight aim and a bounce interval ≥ 6°; the solver finishes within 10 shots |
| 4 | Drop the bunch | Row 0 full; two necks in row 1, each holding a bunch of five; a friend at the bottom of each bunch | Pop the bubble that holds the bunch | 2 | A shot that pops a neck drops ≥ 4 bubbles with a friend, interval ≥ 10°; the solver finishes within 6 shots |
| 5 | Guess the bounce | Level 3's boards, 4 colours (the generator gives the pocket friend one neighbour of its own colour, as at level 3); the path is drawn only to the first post | Where the bubble goes after the post | 2 | Level 3's filter, with 4 colours |

**Bands (`BandLevels`):** `preschool: { min: 1, max: 2 }`, `prek: { min: 1, max: 4 }`, `school: { min: 2, max: 5 }`. No `order`. No lap or toddler level (aiming a shot is a deliberate choice; Bubble Pop is their bubble game) and no grown-up rung in the first build.

### First rounds

- **Level 1, board 1 (authored):** three rows of red and blue; a duck rides in a red bubble in the bottom row beside another red one. The cannon holds red. "Send the red bubble to the red ones!" A press shows the path ending in a ghost beside the two reds, which shimmer; she lets go, three reds pop, and the duck splashes into the tide pool. Boards after it are seeded.
- **Level 2, board 1 (authored):** red, blue and yellow; the cannon holds yellow and the yellow pair holding a bunny is off to the right. A shot into the blue sticks ("That's a yellow one. Find the yellows!"); the next yellow, aimed right, pops the pair and the bunny.
- **Level 3, board 1 (authored):** the pocket is on the left, a cat in the wall cell of row 1 beside one more of its colour; straight paths all end on other bubbles. "Bounce it off the post!" A press aimed at the right post shows the path folding back up the left side into the pocket.
- **Level 4, board 1 (authored):** two bunches; the left neck is blue under a blue bubble in the beam row, with a mouse at the bottom of its bunch. "Pop the bubble that holds them up!" A blue sent beside the neck pops three, and the whole bunch drifts down with the mouse.
- **Level 5, board 1 (authored):** level 3's authored pocket with four colours; the path stops at the right post with an arrow. "Where will it go after the post?" She lets go; the bubble bounces up the left side and pops the cat's group.
- Later boards are seeded from the plan (colours, friend kinds, which side the pocket is on); seeding never breaks a plan's filter (rule test).

## Accounting, help and finishing

- **Never a miss:** any shot at level 1; any shot that pops or drops something; a shot that sticks **touching its own colour** (building a pair is a fine plan); a drift-away below row 5; a rainbow shot; an aim that was dropped without firing.
- **A miss (levels 2–5):** a shot that sticks touching **no bubble of its own colour**, once per shot. The gentle response is a soft boing on sticking and the colour named: "That's a yellow one. Find the yellows!" At level 4 a miss adds "Which bubble holds them up?"; at level 5, "Watch where it went after the post."
- **The glow after two misses** on a board: the path of `solve`'s aim (at level 5, the whole bounced path once) glows from the cannon with a ghost finger at its end, and the group it pops shimmers. `hints++` once per board. She still aims and lets go.
- **Finish:** when every friend on every board of the round is down, the friends wave from the tide pool and the bubbles left on the beam pop in a ripple from the middle (a celebration, not a requirement), then `ctx.finish({ misses, hints })` gives one ordinary sticker, with or without help. No creation, discovery or journal entry is filed.
- **Adaptation note:** level 1 records no misses, so it moves only by smooth rounds and hints, as Block Topple's level 1 does. Building pairs, drifting away and exploring the bounce are free, so only a shot that ignored its colour counts.

## Rule tests (`logic.test.ts`)

- **Determinism:** the same board and aim give the same path, cell and result; nothing is NaN or infinite at any sampled aim over 500 seeds.
- **Path:** every leg is a straight segment; each bounce mirrors the x direction at x 50 or 650 with the angle unchanged (equal angles in and out, to 1e-9); the clamps hold; the closed-form first contact agrees with a fine sampled check within 1 unit; a path never passes through a stuck bubble.
- **Sticking:** `snap` always returns an empty cell next to the bubble it touched (or in row 0 for the beam), the nearest one to the contact point; anything nearer than row 6 sticks and anything that would take row 6 drifts away and leaves the board unchanged.
- **Popping and dropping:** a group of 2 never pops and a group of 3 always does; after any shot every remaining bubble is connected to row 0; a friend leaves the board exactly when its bubble pops or drops.
- **Loading and no jam:** `loadNext` only loads a colour present on the board with a working aim, or the rainbow when none has one, and the rainbow always has a working aim while any bubble remains. From 200 seeded boards per level after 40 random shots, the solver brings every friend down within 30 shots.
- **Windows and plan filters:** every shipped board meets its row in the levels table, including the precision floor for its intended shot; level 3's pocket friend has no straight working aim; level 4's neck shot drops a friend.
- **Hints:** `solve` always works; `nearestWorking` from any sampled aim works and is no farther than any other working aim.
- **Layout:** `boardLayout` at the upright views, the captioned view and 1024 × 768 keeps every cell, the cannon, the waiting bubble and the tide pool inside `view`, clear of the pet corner and shell buttons, and never scales the board (an `upright.test.ts` like Block Topple's).
- **Generation:** for every plan over 500 seeds, boards are well formed, the same seed gives the same board, and the fallback is never used. Each authored first board has the outcome named in [First rounds](#first-rounds).
- **Registry, lands and how-to tests** pass with the new game.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `touchDemo: true`. `autotouch()` presses on `solve`'s first leg 300 units from the cannon, holds 0.4 s so the path shows, and lifts. It never demonstrates a miss. The same bot drives the scripted play and `fingerdemo`.
- **How-to card** (`src/content/howto.ts`). Goal: "Pop the bubbles to bring every friend down to the water."
  - Steps: "Point where the bubble should go and let go" `{ from: 1, to: 5 }`; "Three of a colour pop" `{ from: 1, to: 5 }`; "Bounce it off a post to reach around" `{ from: 3, to: 5 }`; "Pop the one that holds a bunch, and the whole bunch comes down" `{ from: 4, to: 4 }` (built at 4 only: a card holds at most four steps); "It leaves the post at the same slant it came in" `{ from: 5, to: 5 }`.
  - Finish: "Every friend is in the tide pool."
  - Note `{ from: 2, to: 5 }`: "A bubble that lands touching none of its colour counts as a miss; building a pair never does. After two misses the path to a good shot glows, which counts as a hint." Always: "Nothing comes down from the top and nothing runs out; the cannon only loads a colour that can pop something."
- **Voice lines** under `bubble-cannon.*`: `intro`, `instruct-match` (1–2), `instruct-post` (3), `instruct-bunch` (4), `instruct-bounce` (5), `colour` ("A {colour} one!"), `rainbow`, `find` ("That's a {colour} one. Find the {colour}s!"), `holds`, `watch-post`, `drift`, `splash` ("{friend} is down!"), `hint`, `done`. `{colour}` and `{friend}` are filled from the board.
- **Registration:** ID `bubble-cannon`, name "Bubble Cannon", spoken title `game.bubble-cannon`. Region `bubble-beach`; `challenge: 'space'`. Skills `['colors', 'matching', 'cause-and-effect', 'planning']`. Home land **Bubble Beach** (it already pages), with Bubble Pop and Bounce Back. `upright: true`. Hub icon: the conch cannon with a bubble rising toward a little cluster. Sticker: a seeded friend in the tide pool with three popped-bubble sparkles.
- **Co-play:** one person aims, the other names the colour to look for; at level 4 both point at the bubble that holds the bunch before the shot. **Off-screen:** hang paper circles from a string or a hanger with clothespins in a chain; take out one clip and see which circles come down with it.
- **Couch:** none. **Rework couplings:** none required; nothing is saved or unlocked. Owned creatures could ride in the bubbles where the [creatures-inside-the-games](../archive/DECISIONS-2026-10-23.md) lean applies; that is the rework's to define.

## Build slices

1. **Levels 1–3 as a registered, upright-ready game** (built; new-game tier): `logic.ts` with the grid, path, sticking, popping, dropping, loading, windows, solver and layout, their rule tests and `upright.test.ts`, the scene, art, sound, voice lines, how-to card with ghost finger, registry and land, plus a `browser-check.mjs` case and its README row. Its `BandLevels` caps the table at 3 (`prek: { min: 1, max: 3 }`, `school: { min: 2, max: 3 }`). One filtered scripted play upright at 390 × 844 (level 1, then level 3 with one miss and one hint) and one upright screenshot.
2. **Levels 4–5** (new rules on the existing interaction): the bunch boards, the neck filter, the short path at level 5 with its full-path hint, voice and how-to steps, and the full ranges above.

Later, as proposals only: a swap between the loaded and waiting bubble (a school choice), a grown-up rung that brings every friend down in as few shots as a reference player (like Memory Match's par course; [defined](bubble-cannon-fewest-shots.md) and built as level 6, *Fewest shots*), boards she builds for the pet to solve, and stone bubbles that never pop and only come down in a drop ([defined](bubble-cannon-stone-bubbles.md) and built as school level 7, *Stone bubbles*).

## Phone playtest questions

Whether a 6° bounce window feels fair on a phone with the path shown, whether the ghost bubble makes level 1 too easy for a grown-up trying it, and whether two boards a round is the right length are for the [phone playtest](../OBSERVATIONS.md).
