# Market Days

<!-- generated: from src/games/market-days; edit the text below the end mark (npm run game-docs) -->

**ID:** `market-days` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** constraint reasoning, planning

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Three days: give each town a market day, three towns already set |
| 2 | Start from nothing: three market days for every town |
| 3 | Fewest days: four banners offered, finish with only three |
| 4 | Four days: a bigger map with a square of four towns, four towns already set |

<!-- end generated -->

**Starts as:** Eight towns each hold one market a week; she gives each town a market day (a banner with a colour and a shape) so that towns joined by a dotted path, a day's walk apart, never share a day. Level 1 sets three towns that all need different days and she finishes the other five; level 2 starts from nothing.

**Grows into:** Level 3 offers four banners and asks for a finish that uses only three, with Why? showing three towns that are all a day apart (so two days can never work). Level 4, *Four days* (grown-up), moves to a ten-town `crossroads` map with one square of four towns that are all a day apart, so four days are the fewest; four towns start set, one of each day, and the rest follow one town with one day left at a time to the one finish.

## Design notes

- Level 4, *Four days* (built 2026-12-07, [definition](../definitions/market-days-four.md)): the `crossroads` map (`CROSSROADS` in `logic.ts`, mirrored per round like `fair`), Why? glows the square (`squares`) and says `market-days.whyFour`. Two changes from the definition, both found by the rule tests: with one finish from the set towns, every empty town is the same in every finish, so the hint now names a town with one day left first (`hintFor`), keeping "This town only has one day left" true at every level; and five of the six wrong first moves leave every town a day for now, so `deadAhead` follows the towns with one day left until one runs out, glows that town and says `market-days.deadAhead` (the same check names the town for a stuck Hint at levels 2–3, which before glowed nothing). The ghost finger taps towns with one day left first, so its demo follows the chain. `MARKET_PHONE=1 BROWSER_SUITE=marketdays` plays level 4 alone upright on a 390 × 844 touch phone.
- Definition: [market-days](../definitions/market-days.md). The rules (map, neighbours, solver, hint) are in `logic.ts`; the map has exactly six proper three-banner assignments, all the same partition, so a legal finish is the answer.
- A miss is a placement that clashes with a joined town; the clash wobbles red and stays so she can see why. Two misses glow the Hint button. Hint glows a forced town (or a town of a triangle), and a second Hint on the same town places its banner. Why?, Undo and Restart are free.
- A fourth banner in a finished level 3 round is neither a miss nor a finish: "Can you do it with fewer days?"
- Keys (built 2026-11-26): arrow keys move a ring over the towns (the nearest town that way, `townToward`), 1 to 4 pick a banner, Enter or Space sets the ringed town; the ring shows only after the first key, so touch play is unchanged. The how-to card's note carries one historical line, checked against the [medieval-life study](../deep-dives/subjects/medieval-life.md) (a chartered market's fixed days barred a nearby rival from the same days), worded "often fixed" and "long ago".
- Not built from the definition yet: a drag from a banner to a town, a pad ring on the couch, and the ghost finger's deliberate conflict (its taps go straight to the finish).
- The title line is `market-days.title`, not `game.market-days`, so no rendered clip is needed (the title speaks by device speech until a voice pass renders it; a `game.*` line needs a Kokoro clip).
- Upright-ready: towns and banners are at least 100 units; `upright.test.ts` records the layout at every phone view.
