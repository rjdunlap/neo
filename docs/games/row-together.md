# Row Together

<!-- generated: from src/games/row-together; edit the text below the end mark (npm run game-docs) -->

**ID:** `row-together` · **Land:** Bubble Beach · **Ages:** lap–toddler · **Challenge:** hands · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Notice how a tap moves the raft, Row in time with a partner, Choose left or right to steer

| Band | Levels, easiest first |
| --- | --- |
| lap | 1–2 |
| toddler | 2–3 |

| Level | Plays like |
| --- | --- |
| 1 | Row, row |
| 2 | One oar each |
| 3 | Row to the jetty |

<!-- end generated -->

**Starts as:** Tap anywhere to dip both oars, splash and play a note as a log raft carries a picnic to a friend.

**Grows into:** Row one oar each with a grown-up or the pet, then choose the oar opposite the jetty to steer there.

## Design notes

- The [definition](../definitions/row-together.md) gives the fixed-step river model. The current always delivers the raft, including on a trip spent watching. A lone oar turns the raft away from that side. Opposite strokes within 0.4 seconds cancel the first turn and add forward push.
- On level 2, the pet takes the left oar after three seconds without a left touch. It answers a right stroke a quarter second later. The right pad briefly debounces repeat touches so the pet has time to answer. A grown-up can reclaim the left oar with a touch, and the seat has no separate profile or progress.
- Bank bumps play a neutral squish. At level 3, a steered trip that reaches the far end outside the berth counts once as a miss. The current drifts along the shore into the jetty while the pet explains which oar to use. The next instruction waits for that explanation. After two misses, each following trip starts with the far oar glowing and a pointing hand, counted as one hint for that trip.
- Two deliveries finish levels 1 and 2. Four finish level 3. The basket opens on the jetty, and the shell gives one sticker for the round, including assisted play.
- The 200-unit pads stay full size in portrait and landscape. Pixi draws the river, oars and raft. The chant uses pentatonic synthesized notes, and the game’s speech uses device voices.
