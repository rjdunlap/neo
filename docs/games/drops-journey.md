# Drop's Journey

<!-- generated: from src/games/drops-journey; edit the text below the end mark (npm run game-docs) -->

**ID:** `drops-journey` · **Land:** Tinker Lab · **Ages:** preschool–school · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** water, states-of-matter, cause-and-effect, sequencing

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1 |
| pre-K | 1–2 |
| school | 2–7 |

| Level | Plays like |
| --- | --- |
| 1 | Where can the drop go? Three places, finish after three stops |
| 2 | Send it to the postcard's place, any lawful route |
| 3 | Can it go there? One uphill place it can't reach is a miss |
| 4 | Many routes: two different ways to the same postcard |
| 5 | Where it waits: sort pictured drops by what happens before sunset |
| 6 | Through a tree: roots take the drop in, leaves let it out as vapour |
| 7 | Rain on the leaves: one drop dries off the leaves, one goes through the tree |

<!-- end generated -->

**Starts as:** tap a picture card to send a water drop between the sea, a cloud, a river, snow on the mountain top and the ground

**Grows into:** levels 1–4: three places and a leaf after three stops (nothing wrong; the sun lifts the drop as dotted vapour, rain and snow fall, it runs downhill or soaks in); reach a postcard place such as the snow by any lawful route, with the pet replaying the trip in the book; then one uphill can't-go card per stop (the sea, the river and the ground each have one) is a miss and greys, and the second miss glows the cause with its driver badges (one hint). Show me points at a lawful card (level 2: the next on a shortest route). Level 4, *Many routes* (school): get the drop to the postcard's place, then find a different way there; both trips stay on screen, the first under a one-dot flag, and the second way's stops from where it parted are outlined in gold. Level 5, *Where it waits* (school), sorts four pictured drops by what stays or leaves by sunset, then plays out each result. Level 6, *Through a tree* (school), adds a tree on the hill so the drop soaks into the ground, climbs through the roots (`uptake`) and leaves through the leaves as invisible vapour (`transpire`). Tinker Lab

## Design notes

*Levels 1–4 · after the weather and water study; [definition](../definitions/drops-journey.md).* A small picture of a mountain, a river, the sea and the ground, with a water drop at one place. A card at the drop's place names each next place it can lawfully go; tap one and the drop moves (a tap during the move is ignored): the sun lifts it from the sea as dotted vapour to a cloud, rain falls from the cloud to the river, the ground or the sea, snow falls on the mountain top, a river runs downhill to the sea, snow melts into the river or the ground, ground water seeps back out into the river, and cold snow can turn straight into vapour.

First three levels (preschool 1, pre-K 1–2, school starts at 2). 1 "Where can the drop go?": three places, a leaf after three stops, nothing wrong. 2 "Send it to the postcard's place": a postcard names a goal (authored sea to snow) and any lawful route reaches it; the cloud offers five cards (four moves and stay), wrapping to two rows in portrait; the leaf comes when the goal is reached. 3 "Can it go there?": one uphill can't-go card per stop where one exists (the sea, the river and the ground); tapping it is a miss, the card greys and the drop stays. The book replays the trip.

Misses and hints: levels 1–2 have no misses. At level 3 a can't-go card is one miss; the second miss lights the causal glow with the driver badges (sun, rain, snow, downhill; one hint). The pause sheet's Show me points at a lawful card (level 2: the next on a shortest route), one hint per pointed card. The idle cue pointing the definition describes is not built; the shell's idle repeat of the instruction stays. Level 4 ([definition](../definitions/drops-journey-4.md), [PR #2789](https://github.com/rjdunlap/neo/pull/2789)) has no misses and no stay card: `offer4` shows only moves to places not yet on the trip that still lead to the postcard, and on the second trip only ones that still lead there a different way, so she can never get stuck or repeat the first way; Show me points along the first shortest way still open. Held upright, the first way's strip sits above the strip of the trip in progress and the land gives up that height; sideways it sits below. Starting over starts both ways over; the book replays the first way, then the second. Nothing is kept. Two lines follow their sources rather than the definition: groundwater "can seep back out into the river" (no "slowly") and the sublimation line "The sun can turn a little snow straight into vapour." Tinker Lab.

**Level 5, Where it waits.** Tap a picture to hear its clue, then place a copy on **Moves on** or **Still here**. Check plays all four pictures to the same sunset, and the card the pet describes lights up. One wrong Check is one miss. Correct placements stay while the others return to the rack. The second miss glows the first returned card and its shelf. Show a hint can point to an unsorted or misplaced card and its shelf. A complete correct sort can Check for free. After a successful reveal, replay the four outcomes or tap the leaf for one sticker. The single-card how-to leaves the authored first round untouched. Later rounds shuffle three boards in blocks. The two snow scenes use the same peak with different weather marks, and the thawed drop follows the pictured trickle. [Level 5 definition and source check](../definitions/drops-journey-5.md).

**Level 6, Through a tree.** A tree on the hill joins the land at level 6 only ([definition](../definitions/drops-journey-6.md), [PR #2897](https://github.com/rjdunlap/neo/pull/2897)). Its roots reach into the soil cutaway among the ground-water dots (`uptake`, a small root badge, blue drops climbing inside the trunk) and its leaves release invisible vapour back to the cloud (`transpire`, sun badge, level 1's ring of vapour dots). Only lawful cards plus Stay are offered (`misses: 0`), Show me searches over `(place, has-been-in-the-tree)` along the shortest finishing route and points at the leaf after `transpire`, and six post-finish moves glow the leaf comfortably. Levels 1–5 are unchanged.

**Upright on a phone (2026-11-18).** Plays held upright at every level 1–3. The layout moved from `logic.ts` into a pure `layout.ts` (`journeyLayout`, `stripRoom`, `STRIP_STEP` and the sizes). Held upright (`view.upright`) the journey strip, the book and the leaf (level 2: the postcard) sit in one row just above the cards, so every touch is within the bottom 450 units (about 229 px of a 390 × 844 phone); the strip starts at the screen edge there and shows five stops (sideways up to six). The sweep called all three levels "fits" and the size checks passed, but a screenshot showed the book and the leaf, the tap that finishes the round, at the very top of a tall phone and the land stretched the full height. The land now sits on that row and is no taller than 1.25 times its width (`LAND_TALL`), leaving sky above on a tall phone, and the sea is drawn only to the land's floor (`Layout.seaFloor`) so the row lies on the meadow, not the water. Sideways and an upright tablet are unchanged, pinned by tests of exact values. `upright.test.ts` checks the route levels and every number of cards a stop deals (2, 3 or 5), on the three upright phone views, the captioned one and a short 375 × 601 one.
