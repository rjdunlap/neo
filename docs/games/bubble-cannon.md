# Bubble Cannon

<!-- generated: from src/games/bubble-cannon; edit the text below the end mark (npm run game-docs) -->

**ID:** `bubble-cannon` · **Land:** Bubble Beach · **Ages:** preschool–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** colors, matching, cause-and-effect, planning

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–3 |
| school | 2–3 |

| Level | Plays like |
| --- | --- |
| 1 | Same colours pop |
| 2 | Three colours |
| 3 | Off the post |

<!-- end generated -->

**Starts as:** press on the beach board to see a dotted path, a faint ghost bubble and the bubbles it would pop shimmering, then let go and the cannon sends a bubble up at a hanging cluster; three of a colour pop and the friends riding inside land in the tide pool

**Grows into:** levels 1–3 built: two colours where any shot is free (3 rows), then three colours (4 rows) where a shot that sticks touching none of its colour is a miss, then a friend in a pocket reachable only by bouncing off the far post; after two such shots on a board the solver's path glows (one hint per board); preschool plays 1–2, pre-K 1–3, school 2–3; levels 4 (*Drop the bunch*) and 5 (*Guess the bounce*) are next

## Design notes

*After Bust-a-Move and Puzzle Bobble, with nothing descending, no shot limit, score or clock; Bubble Beach, upright-ready; levels 1–3 built ([definition](../definitions/bubble-cannon.md)).* The board is 700 × 720 units and never scaled; bubbles are 100 units across on hex rows 0–5. Rules are a small deterministic model in `logic.ts` with no physics library: the path is a straight line with mirror bounces off the two posts (closed form), a bubble sticks in the free cell nearest its contact, three or more of a colour touching pop, anything no longer held up to the beam drifts down, and a friend that comes down lands in the tide pool. A shot that would take row 6 drifts away instead of sticking.

**Aiming.** Press anywhere on the board to show the dotted path, a faint ghost bubble in the landing cell and the group it would pop shimmering; lift to fire. A quick tap fires toward the tap. Letting go off the board, or a cancel, drops the aim and fires nothing. Aims lie between 15° and 165°. The cannon only loads a colour that has a working aim on the board, otherwise it loads a rainbow bubble.

**Levels and boards.** Level 1, *Same colours pop*: 3 rows, 2 colours, no misses counted. Level 2, *Three colours*: 4 rows. Level 3, *Off the post*: a pocket friend reachable only off the far post, with a bounce window of at least 6° (the precision floor). Two boards a round, the first authored and the second seeded; a seeded board is kept only if it meets its level's plan (`meetsPlan`, rule-tested).

**Misses and the hint.** A shot that sticks touching none of its own colour is a miss at levels 2–3; at level 1 nothing is a miss. Building a pair, a pop or drop, a drift-away, a rainbow shot and a dropped aim are never misses. After two such shots on a board the path of `solve`'s aim glows (one hint per board); on level 1 the same shots earn the hint with no miss. When every friend on both boards is down, one ordinary sticker follows, with or without help.

**Colour marks.** Each colour also has a mark so it never depends on hue alone: red dot, blue ring, yellow star, green leaf.

**Departures and checks.** Built as defined; the aiming press-show-lift is a point-and-release rather than a Block Topple pull. Upright layout is covered by `upright.test.ts` and the `bubblecannon` browser suite at 390 × 844. Levels 4–5 (neck filter, bunch boards, short path with a full-path hint) are definition slice 2 and are not built.
