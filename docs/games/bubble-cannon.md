# Bubble Cannon

<!-- generated: from src/games/bubble-cannon; edit the text below the end mark (npm run game-docs) -->

**ID:** `bubble-cannon` · **Land:** Bubble Beach · **Ages:** preschool–grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** colors, matching, cause-and-effect, planning

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–4 |
| school | 2, 3, 4, 7, 5 |
| grown-up | 5–6 |

| Level | Plays like |
| --- | --- |
| 1 | Same colours pop |
| 2 | Three colours |
| 3 | Off the post |
| 4 | Drop the bunch |
| 5 | Guess the bounce |
| 6 | Fewest shots |
| 7 | Stone bubbles |

<!-- end generated -->

**Starts as:** press on the beach board to see a dotted path, a faint ghost bubble and the bubbles it would pop shimmering, then let go and the cannon sends a bubble up at a hanging cluster; three of a colour pop and the friends riding inside land in the tide pool

**Grows into:** two colours where any shot is free (3 rows), then three colours (4 rows) where a shot that sticks touching none of its colour is a miss, then a friend in a pocket reachable only by bouncing off the far post, then two bunches each hanging by one bubble (pop that bubble and the whole bunch comes down with its friend), and at the top the pocket boards in four colours with the path drawn only to the first post, so she predicts the bounce; after two such shots on a board the solver's whole path glows (one hint per board); preschool plays 1–2, pre-K 1–4, school 2, 3, 4, then 7, *Stone bubbles* (stones that never pop, so a friend wrapped in stone comes down only when she pops the bubble that holds the whole clump), then 5; grown-ups warm up on level 5 and step to level 6, *Fewest shots*, two frozen boards counted against a careful player's par

## Design notes

*After Bust-a-Move and Puzzle Bobble, with nothing descending, no shot limit, score or clock; Bubble Beach, upright-ready; levels 1–5 built ([definition](../definitions/bubble-cannon.md)), level 6 built 2026-12-06 ([definition](../definitions/bubble-cannon-fewest-shots.md)); level 7, *Stone bubbles*, for school, built 2026-12-07 ([definition](../definitions/bubble-cannon-stone-bubbles.md)).* The board is 700 × 720 units and never scaled; bubbles are 100 units across on hex rows 0–5. Rules are a small deterministic model in `logic.ts` with no physics library: the path is a straight line with mirror bounces off the two posts (closed form), a bubble sticks in the free cell nearest its contact, three or more of a colour touching pop, anything no longer held up to the beam drifts down, and a friend that comes down lands in the tide pool. A shot that would take row 6 drifts away instead of sticking.

**Aiming.** Press anywhere on the board to show the dotted path, a faint ghost bubble in the landing cell and the group it would pop shimmering; lift to fire. A quick tap fires toward the tap. Letting go off the board, or a cancel, drops the aim and fires nothing. Aims lie between 15° and 165°. The cannon only loads a colour that has a working aim on the board, otherwise it loads a rainbow bubble.

**Levels and boards.** Level 1, *Same colours pop*: 3 rows, 2 colours, no misses counted. Level 2, *Three colours*: 4 rows. Level 3, *Off the post*: a pocket friend reachable only off the far post, with a bounce window of at least 6° (the precision floor). Level 4, *Drop the bunch*: row 0 full, and row 1 holds only two "necks", each the only bubble holding a bunch of five grown at random through rows 2–4 with a friend in its lowest row; each neck copies the colour of one of its beam-row parents, so a bubble of that colour sent beside it pops three and the bunch drops (the neck filter: at least four dropped with a friend over a window of at least 10°, `neckAims`). Level 5, *Guess the bounce*: level 3's pocket boards in four colours; while she aims, a path that bounces is drawn only to the first post with an arrow (`pathToPost`), and the landing ghost and the shimmer hide, so she predicts where it goes; a straight aim shows as before. Two boards a round, the first authored and the second seeded; a seeded board is kept only if it meets its level's plan (`meetsPlan`, rule-tested).

**Misses and the hint.** A shot that sticks touching none of its own colour is a miss at levels 2–5 (level 4 adds "Which bubble holds them up?", levels 3 and 5 "Watch where it goes after the post." when it bounced); at level 1 nothing is a miss. Building a pair, a pop or drop, a drift-away, a rainbow shot and a dropped aim are never misses. After two such shots on a board the whole path of `solve`'s aim glows, bounces included at level 5 (one hint per board); on level 1 the same shots earn the hint with no miss. **Letting go** (built 2026-12-06, every level): random shots can fill row 5 edge to edge, after which every aim drifts away and not even the rainbow can pop anything. When a friend remains and no load has a useful aim (`jammed`), the beam lets go instead of loading: everything left comes down, the friends into the tide pool, the pet says "Everything lets go! Down they come." and the board ends. It counts as the board's one hint and never a miss; at level 6 the tally stands and par goes unsaid. When every friend on both boards is down, one ordinary sticker follows, with or without help.

**Colour marks.** Each colour also has a mark so it never depends on hue alone: red dot, blue ring, yellow star, green leaf.

**Departures and checks.** Built as defined; the aiming press-show-lift is a point-and-release rather than a Block Topple pull. Upright layout is covered by `upright.test.ts` and the `bubblecannon` browser suite at 390 × 844 (levels 1, 3, 4 and 5). The level 4 bunch shape is grown at random rather than fixed, since two fixed five-bubble bunches that never touch do not fit six row-1 cells; the authored level 4 board is a quiet seeded board (no group of three to start) with an 11° neck window. The level 5 how-to card drops the bunch step to stay within four steps.

**Level 7, Stone bubbles (school).** Level 4's board shape with stones (`STONE`, `S` in `parseBoard`): a shelf of stones under each friend and up to two beside it (`seededStone`), so neither friend can be popped directly (`dropOnly`). A stone stops a shot and holds what hangs from it but is never part of a colour group; it falls with whatever its holder held, with one low pentatonic marimba note as it sinks. A rainbow whose first contact is a stone bursts, free. A shot that sticks against a stone touching none of its colour is a miss, and the pet says "Stones never pop. What holds it up?" instead of naming the colour. The board filter also asks that the best-case solver (`solverShots`, the colour with the most friends down at each shot) finish within 6 shots; boards that jam in random play end through the existing let-go rule. The stone is code-drawn in `art.ts` (`stoneArt`): a lumpy matte grey pebble with brown speckles and two cracks, so it reads by texture as well as colour. Checks: `stone.test.ts`, the `bubblecannon` suite with `BUBBLE_FROM=7` at 390 × 844 (one miss against a stone, one asked-for hint, both boards) and `fingerdemo` at level 7. Built as defined.

**Level 6, Fewest shots (grown-ups).** Two boards a round from a frozen bank of twelve in `par.ts` (four colours, four friends, rows 0–4; four each of a wall pocket, two necks holding bunches, and a mixed board with holes), written by `scripts/bubble-cannon-par.mjs`. The cannon loads from each board's fixed twelve-colour queue (`parLoad`, `parStart`, `parStep`: the next colour that works, skipped ones stay in the queue, the waiting colour dropped with a soft bloop when it stops working), never at random, so the same shots always see the same colours. Par is worked out by `parShots`, a reference player that takes the most friends, then bubbles, then fewest bounces, only among outcomes reachable over a stretch of aims at least 6° wide; the bank's pars are 4–6, pinned in `par.test.ts` with the bank's version. Six of the twelve boards are ones a player held to the same 6° floor and looking two shots ahead beats, so under par is reachable now and then. The tally ("Shots 3 · par 6") and a 140 × 96 **Start again** button sit above the board upright and in the left column sideways (`parControls`); restarting restores the board, the queue and the count, keeps the board's one hint, and saves nothing. A board ends with "under par", "on par" or "over par" in the same colour and voice, and the pet says "5 shots. Par was 5."; the round gives one ordinary sticker. Misses and the glow are levels 2–5's, the glow showing the reference player's aim; the ghost finger plays that aim too, so the demo plays par. Departures: the board count, bank size and 6° floor are as defined; pars landed at 4–6 rather than up to 9, since richer seeded boards rarely passed the 6° filter. The `bubblecannon` suite plays level 6 (`BUBBLE_FROM=6` for it alone).
