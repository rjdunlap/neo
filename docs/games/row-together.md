# Row Together

<!-- generated: from src/games/row-together; edit the text below the end mark (npm run game-docs) -->

**ID:** `row-together` · **Land:** Bubble Beach · **Ages:** lap–school · **Challenge:** hands · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Notice how a tap moves the raft, Row in time with a partner, Choose left or right to steer, Look ahead and steer around a lily pad, Match a picture to a sign and steer to it, Count on to find how many more, and steer to that crate, Count on in equal steps and decide when to stop going round

| Band | Levels, easiest first |
| --- | --- |
| lap | 1–2 |
| toddler | 2–3 |
| preschool | 3–4 |
| pre-K | 4–5 |
| school | 5–7 |

| Level | Plays like |
| --- | --- |
| 1 | Row, row |
| 2 | One oar each |
| 3 | Row to the jetty |
| 4 | Lily pads |
| 5 | Follow the picture |
| 6 | Just enough |
| 7 | The loop |

<!-- end generated -->

**Starts as:** Tap anywhere to dip both oars, splash and play a note as a log raft carries a picnic to a friend.

**Grows into:** Row one oar each with a grown-up or the pet, then choose the oar opposite the jetty to steer there, then steer around a floating lily pad, then match a picture on a board to the sign at one of two jetties, then count on to the crate that makes the order or row round the loop for another bunch of apples.

## Design notes

- The [definition](../definitions/row-together.md) gives the fixed-step river model. The current always delivers the raft, including on a trip spent watching. A lone oar turns the raft away from that side. Opposite strokes within 0.4 seconds cancel the first turn and add forward push.
- On level 2, the pet takes the left oar after three seconds without a left touch. It answers a right stroke a quarter second later. The right pad briefly debounces repeat touches so the pet has time to answer. A grown-up can reclaim the left oar with a touch, and the seat has no separate profile or progress.
- Bank bumps play a neutral squish. At level 3, a steered trip that reaches the far end outside the berth counts once as a miss. The current drifts along the shore into the jetty while the pet explains which oar to use. The next instruction waits for that explanation. After two misses, each following trip starts with the far oar glowing and a pointing hand, counted as one hint for that trip.
- Two deliveries finish levels 1 and 2. Four finish level 3. The basket opens on the jetty, and the shell gives one sticker for the round, including assisted play.
- The 200-unit pads stay full size in portrait and landscape. Pixi draws the river, oars and raft. The chant uses pentatonic synthesized notes, and the game’s speech uses device voices.
- Level 4, *Lily pads* (preschool 3 to 4): four authored trips, each with one leaf and alternating open water (left, then right), to full-width jetties. The leaf's ripple is 91 units; contact is swept at the fixed step, so a fast pass cannot skip it. A miss is the leaf folding after a stroke touches it, once per trip; watching is never a miss, and the current still delivers the raft. After two misses, each new trip traces the opening, glows the steering oar and counts one hint.
- A dock arrow (124 units) waits for a tap between trips, and the next trip stays still until she taps it. The round finishes after the fourth arrow, with one sticker, assisted play included.
- Level 5, *Follow the picture* (pre-K 4 to 5): the river splits round a sandy island into two channels, each ending at a jetty with a sign (star, shell, crab or feather). A picture board stands on a post on the island, where the river splits, and says which sign gets the basket; the basket carries a small picture tag too. The board is not on the start dock as the definition said, because a 120-unit board below the raft collides with the two 200-unit oar pads on phones. Board 96 and signs 104 scene units stay at least 70 view units at the smallest scale (`upright.test.ts`); signs sit beside the friend on each jetty.
- Four authored trips with a seeded round mirror. A miss is reaching the island's nose after rowing into the wrong channel, once per trip, with a spoken explanation; the other friend shakes its sign and the raft drifts round to the right jetty. Watching is never a miss. After two misses, each new trip starts with the board and matching sign pulsing, a dotted line into the channel and the steering oar glowing, counted as one hint per trip.
- The four picture names are device speech with the name passed as plain slot text, not separate voice lines. The dock arrow between trips shows the next trip's board and signs while it waits. The ghost finger touches at 0.5, 1.3 and 2.1 seconds, then the arrow.
- Level 6, *Just enough* (school 5 to 6): the level 5 island fork with a floating crate of apples moored in each channel. An order card and slot row say how many the far friend wants, and a load tag shows what the raft carries; she counts on to the crate that makes the order. Four authored trips: the first two stay within ten, the last two cross ten. Every trip waits at the start dock with the arrow, and the trip's instruction plays when the arrow appears so she counts while it waits. The round finishes right after the fourth delivery is settled at the jetty, with no extra arrow tap.
- A miss is rowing into the wrong crate, once per trip. The pet corrects it at the jetty: if short, the pet counts on and hands the missing apples over; if too many, the extras hop back to the pet. Watching is never a miss. After two misses, each trip starts with the pet counting on in the slot row, the right crate pulsing, a dotted channel and the oar glowing, counted as one hint. `sfx.pop` needs an integer step. Screenshots: `docs/screenshots/row-together-6/`.
- Level 7, *The loop* (school 5 to 7), asks whether the jetty crate would fill the order now. The other channel leads into a willow arch. The tree drops a fixed bunch on each lap, current arrows trace the return and the raft waits at the dock again. The authored first trip takes one lap. The other three trips take zero, one and two laps in a seeded order, with the last two orders crossing ten. The loop's side stays fixed for the round. See the [level 7 definition](../definitions/row-together-7.md).
- A steered trip can miss once. An early arrival leaves empty slots for the pet to fill. An extra lap still adds a bunch, then the current carries the next pass to the jetty and the pet takes the extras. The dock arrow waits before that carried pass, and repeat speech describes it. The route explanation takes priority over the addition line if they overlap. After two misses, the slot row outlines the remaining tree and crate groups, the route and oar light on each pass and the trip counts as one hint.
- The fourth delivery and its dock arrow finish the round for one sticker. The ghost finger shows the authored first trip, including the lap and the return to make the jetty choice. Regular play has four deliveries.
