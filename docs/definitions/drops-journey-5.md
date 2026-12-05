# Drop's Journey, level 5 — Where it waits

**Built:** school level 5, *Where it waits* ([PR #2819](https://github.com/rjdunlap/neo/pull/2819)). Defined 2026-12-04 after [Many routes](drops-journey-4.md). The [game page](../games/drops-journey.md) records the shipped levels.

## What she does

Four cards show four separate water drops at pictured stops. The pet asks, “By sunset, which drops will still be at their pictures?” She taps a card to see its clue, then picks **Moves on** (arrow leaving a ring) or **Still here** (drop inside a ring). The shelves fill with little copies of the pictures. When she taps Check, the pictures play forward to the same illustrated sunset. A drop that has left traces a printed arrow beyond its stop, and a drop that remains lights up inside its ring. After the sort is right, the leaf appears so she can replay the four pictures or finish for one sticker.

The comparison is whether the drop has left its pictured stop by the end of this particular scene. A drop can move within its stop and still be there. Two cards on one shelf can have different travel times. A school player can explain an answer from a visible condition, such as whether the mountain stays freezing, and see the same kind of stop give a different answer in another scene.

## Which comparisons are fair

Each board starts in daylight. Pressing Check plays the pictured afternoon in a short animation. Sunset marks the end of the story, and the player can take as long as she likes. The arrow, the ring and the spoken clue identify each starting scene. Show the condition before sorting, then show whether the drop stays or leaves in the replay.

| Card ID | Picture and spoken clue before sorting | At sunset in this scene | Shelf |
| --- | --- | --- | --- |
| `rain-cloud` | Cloud over the hill with rain already falling. “This drop is in the cloud where rain is falling.” | The marked drop falls out as rain. | Moves on |
| `river-mouth` | Marked drop in flowing river water just above the opening into the sea. “This drop is near the river mouth. The water is flowing into the sea.” | It passes the pictured mouth boundary into the sea. | Moves on |
| `cold-snow` | Same peak as the thaw card, with a freezing mark from sun to sunset. “The peak stays freezing. This drop is frozen in the snow.” | It remains in the snow at the marked peak. | Still here |
| `thawing-snow` | Snow at the edge of the same peak's snow patch, with warmth and a small trickle already showing. “This snow has started to melt. A trickle is running off the peak.” | The marked drop leaves the snow patch in the trickle. | Moves on |
| `deep-ground` | Cutaway of a drop far inside porous rock. The replay keeps its marker below ground as it inches along. “This drop is deep in the ground. The water there is moving very slowly.” | It remains underground. | Still here |
| `deep-sea` | Cutaway of a drop far below the sea surface. “This drop is deep in the sea, well below the surface.” | It drifts under the surface and remains in the sea. | Still here |

| Board | Moves on | Still here |
| --- | --- | --- |
| `mountain` (first live round) | Rain cloud, river mouth | Cold snow, deep ground |
| `thaw` | Thawing snow, river mouth | Deep ground, deep sea |
| `two-peaks` | Rain cloud, thawing snow | Cold snow, deep sea |

The two snow cards share their base picture. Their weather marks, short labels and clue lines distinguish them. The first live round uses the printed board order (rain cloud, cold snow, river mouth, deep ground); the tutorial preview cannot advance progression. Seed-shuffle the boards in blocks of three after the authored round, and, if a block begins with the board just shown, swap its first two boards. Shuffle each repeat board's four cards with the round seed. The shelf order is fixed. Never ask which of the cloud and river takes longer, which of the ocean and deep ground holds water longer, or where all groundwater or all snow belongs. The same restrictions apply to hints and the grown-ups' copy.

## Interaction, help and finish

- Use a pure table keyed by card ID and a round state with one tentative shelf or “unsorted” per card. Give a shelf room for all four tentative cards, so a second card on one shelf cannot reveal the answer through capacity. A placed card stays selectable and can be reassigned in one tap to the other shelf. Reassigning, replaying a clue or tapping an unselected shelf is free. Show selected and placed states by both outline and position or symbol.
- Check is enabled when all four cards have a tentative shelf. One wrong Check is one miss. During the reveal, retain correct placements and return the mismatched cards to the unsorted state, so the same unchanged wrong layout cannot be submitted twice. A gentle boing and the pet's first mismatched card clue explain the outcome, followed by a short line such as “It crossed into the sea before sunset.” The next Check uses all four assignments together. Retained cards stay editable.
- After two misses, glow the first card that was just returned and its correct shelf, and count one hint. Each explicit Show a hint points to the first unsorted or mismatched card in display order and the correct shelf, speaks that card's clue and counts one hint. A fully correct tentative sort offers Check without charging for a hint. Foreshadow its result in the explanation. During a reveal, finish the current animation before accepting more input. Animation, repeated instructions and the regular clue previews never add misses or hints.
- Once every card is on the correct shelf and the reveal ends, show Replay and the existing leaf. Replay follows the current board's four short outcomes and returns to the same finish screen. Guard `ctx.finish({ misses, hints })` once. Restart clears only this round's temporary choices and reopens the same board. No new save fields or rewards.

## Phone layout and speech

Reuse the map and art motifs where they read at small size. Put the four fixed card targets in a 2 × 2 rack, with tentative shelf badges on the cards, and show the two shelves side by side below it. Give each shelf four passive picture positions in a 2 × 2 arrangement. There are four card targets, two shelf targets and one Check target. Place Check at the leaf location so the same area becomes Finish after the reveal. Shelf copies are display only. Compact the background map first as the view gets short. Test the short upright view and the captioned upright view, the standard 390 × 844 phone view and landscape. Keep every actionable target at least 100 logical units after scaling and clear of its neighbours, the guide and captions. Do not introduce dragging or require reading.

Initial instruction: “Tap a picture to see its clue. Will the drop still be there at sunset, or move on?” A shelf is spoken as “Moves on” or “Still here” when placed. The cloud replay says “This drop fell out of the cloud as rain.” The river says “This drop rode the river out into the sea.” The snow pair says “This drop stayed frozen in the snow” or “This drop melted and ran off with the trickle.” The cutaways say “This drop moved a little and stayed underground” or “This drop drifted and stayed in the sea.” After a correct sort: “You found which drops were still there at sunset. Tap the leaf when you're done.”

The level-scoped how-to shows one card and both shelves, then advances to the authored first live round. Its grown-ups' note explains that these are example drops in particular conditions. How long water stays varies, even for one kind of stop. Co-play can compare the two snow cards and point to what changes. Keep the other levels' routes, speech, registration and content unchanged except for adding the new school level and its description.

## Source check

- The water pools, cloud-to-rain transition and flow into or out of surface and underground pools are supported by the [USGS water cycle overview](https://www.usgs.gov/special-topics/water-science-school/water-cycle). The river picture is a short moving reach at its mouth, an authored scene consistent with [USGS streamflow](https://www.usgs.gov/water-science-school/science/streamflow-and-water-cycle).
- Seasonal snow can store water while cold and release it as temperatures warm. NOAA also describes snow with very different persistence depending on conditions. The two cards are a pictured frozen drop that remains and a pictured melting drop that runs off. [USGS snowmelt](https://www.usgs.gov/water-science-school/science/snowmelt-runoff-and-water-cycle), [NOAA JetStream](https://www.noaa.gov/jetstream/max-what-cycle).
- Groundwater travels through the spaces in rock and soil at rates that vary with the setting. The deep-ground card shows the slow example as still moving. The sea example illustrates a deep drop staying within the sea through the pictured afternoon, consistent with ocean circulation and the capacity for long ocean storage. [USGS groundwater flow](https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle), [USGS Circular 1186](https://pubs.usgs.gov/circ/circ1186/pdf/circ1186.pdf#page=17), [NOAA deep ocean circulation](https://oceanservice.noaa.gov/education/tutorial_currents/05conveyor1.html), [NOAA JetStream](https://www.noaa.gov/jetstream/max-what-cycle).
- The sunset outcomes are authored examples of the conditions in each picture. The build checked each claim against the sources above under [S1](../archive/DECISIONS-2026-10-23.md#standing-rules). The broader curriculum anchor is the [water-cycle model in MS-ESS2-4](https://www.nextgenscience.org/pe/ms-ess2-4-earths-systems).

## Build proof

New-interaction tier. Typecheck and rule tests cover every board and all partial and full assignments, valid shelf transitions, never checking a partial sort, one miss per wrong Check, preservation of the right cards, repeatable useful hints, and one allowed finish. Verify the fixed first round, seeded variation, distinct snow clues and layout bounds, including tentative shelf occupancies from zero through four. Browser play on the authored and two-peaks boards verifies one wrong Check, revision and requested help, the automatic glow after two misses, both snow outcomes, replay and one sticker per round. Capture one short upright screenshot with all controls and run `fingerdemo` at level 5. Build if shared files or assets change.
