# Adventure Walk

<!-- generated: from src/games/adventure-walk; edit the text below the end mark (npm run game-docs) -->

**ID:** `adventure-walk` · **Land:** Barnyard · **Ages:** toddler–school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spatial-words, listening, following-directions, sequencing, map-reading

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2–4 |
| school | 3, 4, 5, 7, 6, 8 |

| Level | Plays like |
| --- | --- |
| 1 | Pick either way past each landmark |
| 2 | Take the way the friend calls at each landmark |
| 3 | Follow two of the friend’s calls in order, then a third |
| 4 | Walk to the picnic, then lead the way home on the map |
| 5 | Pick the drawn trail the friend describes, there and back |
| 6 | Follow the friend’s calls along a longer map, five places in two parts |
| 7 | Draw a trail past five places; the friend calls it back |
| 8 | Draw a trail past five places that keeps the friend’s wish |

<!-- end generated -->

**Starts as:** tap one of two glowing ways (over or under, through, across, around) past each landmark on the companion's walk to a friend's picnic, then follow the friend's call

**Grows into:** level 1 free choices past three landmarks with a duck, cow or pig waiting; level 2 follows one spoken way, level 3 two calls at once, with a badge to replay them; level 4 walks out freely, then leads the way home on a map; level 5 picks among three drawn trails the friend calls, there and back; level 6 lays all five landmarks on one long map, with the ways tapped on the map tiles and the friend's second call arriving mid-walk; level 7 lets her draw a trail past all five places and change any way until the last, then hears the friend call it back and watches the pet walk it; level 8 adds the friend's wish (stay dry, or keep a tall kite from catching), so at two places only one way keeps it; a wrong tap is a miss, two at one stop light the asked way and a hint shows it

## Design notes

*After route-following walks and spatial-word books; [definition](../definitions/adventure-walk.md).* The companion walks to a friend's picnic past three landmarks (a brook, reeds, a log, a boulder or a puddle, three per round from a seeded shuffle), and at each one two glowing ways past are drawn: over or under, through, across, around. Screen-only: the companion does all the walking and nothing asks the person to move. Level 1 lets her tap either way (free, so a round counts 0 misses and 0 hints); levels 2 and 3 follow the friend's call (a duck, cow or pig), one call per stop at level 2 and two at once at level 3 with the friend's badge to replay them (replays are free). Any wrong tap counts a miss and the walker turns back with the reason; two misses at one stop light the asked way and count one hint (at most one per stop), and Show a hint (the pause sheet) does the same. Start again restarts the walk. Home is Barnyard (Rainbow Meadow and Story Grove failed their scene decor tests); region Story Grove. Known gaps: no cross-round landmark bag (all five landmarks appear across seeds), and the device speech for "across" and "around" is unchecked.

**Levels.** Level 1 *Pick a way* (toddler, preschool): either way is right. Level 2 *Come this way* (preschool, pre-K): follow one spoken way. Level 3 *Two at once* (pre-K, school): follow two calls, then the third stop's. Level 4 *The way home* (pre-K, school 2–4/3–4) is built (2026-11-17): the walk out is level 1 exactly (nothing counted), then the picnic shrinks into a map (home door, three landmark tiles in route order, the picnic, one dotted path; shapes `sweep`, `zigzag`, `hook` from the round's seed) and she taps the landmark the walk home comes to next, three times. A tile that is not next is a miss ("Not yet! Follow the path from the picnic.", the companion steps once toward the right one); two misses on a leg or Show a hint light the next tile and say "We get to {place} first." (one hint per leg); a tile already passed only wiggles. The companion goes back past each landmark the way it came and walks to its door itself; footprints on each tile show the way walked. Level 5 *Which trail?* (school 3–5) is built (2026-11-17): the whole round is on the `sweep` map with three coloured, marked trails past the same three landmarks (192 fair sets). The friend's badge calls one in three steps (tap it to replay, free); a first tap on a flag looks along its trail (silent sparkle, free), a second walks it. A wrong trail walks to the first differing stop, turns back with a boing, is a miss and keeps a turned-back mark; it cannot be walked again that pick. At the picnic the friend calls a different trail home; the trail she came by shows footprints and its flag says "We came that way." When one trail is left unmarked its flag glows (a hint, once per pick), and Show a hint is that same hint. A round counts at most 3 misses and 2 hints. The ribbons are the path, so no dotted path is drawn; departures from the definition are in its as-built note.

**Upright on a phone (2026-11-18, upright batch 8):** every level plays upright at every band. Level 4's map had tiles overlapping each other and the companion on every upright view, so `UPRIGHT_SHAPES` puts the tiles in two columns with the door and picnic between, and the map companion is drawn at 0.42 instead of 0.35 (`mapWalkerScale`; its tap area was already 120). `standArea` is in `logic.ts`. Layout test: `upright.test.ts` in the game folder.

**Level 6, *A longer map* (built 2026-12-04; [definition](../definitions/adventure-walk-6.md)).** Five landmark tiles along one winding path; each tile shows its two ways, tapped on the map, and an out-of-order tile is free. Two calls: three ways, then the last two mid-walk. The ghost finger's two tap halves sit at each way's centre (not the shared tile origin), with the entry direction on level rows. `walk.follow` is slotted ("Follow the path to {place}.") and plays on device speech. The tall map's y range is `205 + p.y·(h − 485)` so tile 1 clears Home/help on short upright phones. Levels 1–5 start the walk exactly as before.

**Level 7, *My trail* (built 2026-12-04, PR #2809; [definition](../definitions/adventure-walk-7.md)).** School sits at `3, 4, 5, 7, 6` so level 7 introduces the five-place map before level 6 asks her to follow calls on it. She taps one half of each tile in path order to draw her ribbon (one of level 5's trail styles, chosen by seed) and may move a drawn tile to its other half until the fifth is drawn; nothing is counted (always 0 misses, 0 hints). Once the fifth is drawn, the friend calls her trail back in two parts (`walk.call.three`, `walk.call.two`) while the tiles pulse, and the companion walks her trail with footprints to the picnic. No new voice lines.

**Level 8, *The friend's wish* (built 2026-12-10; [definition](../definitions/adventure-walk-8.md)).** Level 7's drawn trail with a wish said first: `dry` rules out *across the stones* and *across the puddle* (the two splash ways), `kite` *under the log* and *through the reeds*, so 8 of 32 trails are right. The friend holds a paper umbrella or kite on the blanket and in the badge (`wishProp` in `art.ts`); the badge says the wish again until the call. A way that breaks the wish is a miss: the tile wiggles with a boing, nothing is drawn, and the friend says the wish's no-line; two at one tile glow the way that keeps it (one hint), as Show a hint does there; where both ways keep it, Show a hint says the wish again, free. A redraw that breaks the wish counts a miss and keeps the drawn way. The thanks line comes before `walk.arrive`. As built, the miss plays the gentle boing rather than a muffled copy of the way's own sound (the shared sound effects take no volume). The six wish lines (`walkwish.*`, their own prefix so the clip test stays green) play on device speech until a voice pass adds the prefix to `scripts/voice-clips/clips.mjs` and renders them. School order is `3, 4, 5, 7, 6, 8`.
