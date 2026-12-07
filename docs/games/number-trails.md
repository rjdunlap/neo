# Number Trails

<!-- generated: from src/games/number-trails; edit the text below the end mark (npm run game-docs) -->

**ID:** `number-trails` · **Land:** Counting Cove · **Ages:** preschool–school · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** numerals, counting, fine-motor, writing

| Band | Levels, easiest first |
| --- | --- |
| preschool | 4, 1, 2 |
| pre-K | 2, 3, 5, 6 |
| school | 5–7 |

| Level | Plays like |
| --- | --- |
| 1 | Trace 1 to 5, then watch that many appear and count them |
| 2 | Trace 0 to 9, then watch that many appear and count them |
| 3 | Trace 0 to 9, then tap to wake exactly that many from a bigger group |
| 4 | First numbers: trace 1, 2, 3 or 7 in one stroke, then watch that many appear |
| 5 | Write how many: count a group of 0 to 9, tap the numeral that tells how many, then trace it |
| 6 | Less help each time: trace one numeral three times, with a solid trail, then dots, then only the start |
| 7 | Ten, and some more: write 10 to 19, the 1 then the digit beside it, then see ten in a frame and count on |

<!-- end generated -->

**Starts as:** follow a firefly along a numeral, starting at the green ring and arrow (at preschool, *First numbers*: just 1, 2, 3 or 7), then watch that many things pop up and count them

**Grows into:** numerals 1 to 5 (level 1), then 0 to 9, then tap to wake exactly that many from a bigger group of sleepers, then (level 5, *Write how many*) count a group first, pick the numeral card that tells how many and trace it, then (level 6, *Less help each time*, pre-K's last) trace one numeral three times with the guide fading, then (level 7, *Ten, and some more*, school 5–7) write the teens 10 to 19 as two digits and see them as a full ten-frame and some more

## Design notes

*After Letter Trails and Handwriting Without Tears' Number Formation Chart.* Follow the firefly along a numeral from the green ring, in the direction of the arrow; a numeral of two parts (4 and 5) takes two touches. Wandering off the corridor is a gentle miss (boing, a spoken "come back to the firefly") and a glow after two on one stroke. When the numeral is done, that many things (one of eight kinds: duck, apple, star, orange, lemon, pear, flower or shell, one kind a round) pop up one at a time, in rows, two rows, pairs or a ring, and are counted aloud, "that is 4 stars!". Level 4, *First numbers*, is the preschool start: only 1, 2, 3 and 7, each a single stroke from the top, on level 1's wide 0.1 trail, and the things appear by themselves (no waking); a saved 4 lands on pre-K's first level (2) after a birthday. Level 1 draws 1 to 5, level 2 all of 0 to 9 (zero ends with "there are none", no things); at level 3 the things are asleep, three more than the numeral, and she taps them awake and counts; the round ends by itself at the numeral, so the rest stay asleep and nothing she taps is a miss. Level 5, *Write how many* (pre-K, after 3), turns the round around: a group of 0 to 9 things waits under a "?" (zero is an empty pail), she taps each to count it aloud (a small number marks each; counting taps are never wrong), then three numeral cards appear along the bottom, right of the corner guide: the count, a neighbour (one more or one less) and a digit children often write backwards (`cardsFor`, drawn after the round so a seed keeps it). A wrong card is one miss: a boing, and the pet counts the group again ("that is 3 apples!", or "zero" for the pail); the second wrong card on the round glows the right one and counts one hint. The right card hides the group and the usual trace begins; when the numeral is written, the group comes back beside it. Level 6, *Less help each time* (pre-K, after 5), traces the round's numeral three times over the same corridor: a solid trail, then dots (every third checkpoint), then only the start ring and arrow; three pips under the numeral show the try. A wandering drag is still one miss and brings the solid trail back for that stroke only; at most one hint is counted per try; the things appear by themselves after the third try. A stuck stroke (two wanders) sends the firefly flying the next stretch of trail by itself, leaving dots, and the ring still lights; the ink is one of four seeded looks (teal, rainbow, gold glitter, sand) and a rising marimba climbs one step per fifth of a stroke. It shares Letter Trails' stroke tracer (`advanceTrace`, `sampleStroke`, `traceWaypoints`); the digit table is `digits.ts`. **The stroke forms are an interim convention (simple common forms, every stroke starting at the top), not yet checked against Handwriting Without Tears' printed chart:** the convention was decided 2026-10-23 (Handwriting Without Tears; a building session checks the digits against its chart, not yet done; see [Letter Trails decisions](../deep-dives/letter-trails.md#decisions-for-the-developer)). The [deep dive](../deep-dives/number-trails.md) plans the next slices.

**Level 7, *Ten, and some more* (school, 2026-11-21, PR #1945).** Draws 10 to 19 uniformly (the first round is not always 10) on the 0.085 corridor. She traces the 1 in the writing box; it slides left (`TENS_SHIFT`, -0.56 box widths) as a finished mark and the second digit is traced in the same box, so the numeral is written left to right. The things are display-only (no taps, so cells may be 100 to 128 units): a full ten-frame, and for 11 to 19 a second frame stacked under it, filled row by row. Ten fill quickly and are said as one ten (`nt.ten`), the rest counted on aloud, then `nt.made`. Misses and hints count as at the earlier levels, per digit stroke. No journal entries. The school band's window is 5 to 7.

**A right card never holds the tracing (U7 fix batch 8, 2026-11-12).** At level 5 the right numeral card's `nt.count` starts after the card's 0.2 s grow, and the 0.3 s beat and the tracing follow at once. `nt.start` waits for the count, or is said at her first stroke or a show-the-way hint; a guide tap meanwhile says it (`Game.sayWaitingAsk`).

**Pet lesson at level 7 (2026-12-05, [pet lessons](../definitions/pet-lessons.md)).** Before she writes her teen, its own things fill a ten-frame ("a full ten") and the rest are counted on in a second frame; the heading reads 10 + 3 = 13 and the pet says the 1 is for the ten and the 3 for the ones beside it (10: "no ones"). Then the things go and she writes it. Show me how replays it only before her first stroke. Lines are `ntlesson.*`, device speech until rendered.

**Pet lesson at level 5 (2026-12-07, [pet lessons](../definitions/pet-lessons.md)).** Before she counts, the pet says how it counts (touch each one, one number each, never one twice) and counts the first two of her own group, which get their count marks; she counts on, and the last number she says tells how many. A group under three is only explained; zero has no lesson. After a wrong card the pet's recount now ends "the last number I said was 6; that tells how many" (`ntlesson5.seewhy`, replacing `nt.made` there). Show me how replays it only before her first count. Lines are `ntlesson5.*`, device speech until rendered.
