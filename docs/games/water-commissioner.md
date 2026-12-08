# The Water Commissioner

<!-- generated: from src/games/water-commissioner; edit the text below the end mark (npm run game-docs) -->

**ID:** `water-commissioner` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** planning, logic

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Fountains first: lay the fewest falling channels so two fountains run before the bath and house |
| 2 | Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain |
| 3 | One fountain too high: hang a dry sign on the fountain the spring can't reach, then lay the fewest channels |
| 4 | Two springs: serve two quarters with the fewest channels, each quarter's fountains before its own baths and houses |

<!-- end generated -->

**Starts as:** A spring sits at the top of a hillside town, with two public fountains, a bath, a house and a few stone basins below it, each stone showing its height. She taps faint marks to lay stone channels and taps again to lift them, then opens the spring for a dry day and a full day. The town's rule is the old one: every public fountain runs before any bath or house, every channel falls, and the fewest channels win. The learning is planning a network under an order constraint.

**Grows into:** Level 2 (*Three fountains in a row*) has three fountains with no channel straight from the second to the third, so a basin must bridge the gap, and two tempting shortcuts each skip a fountain. Level 3 (*One fountain too high*, case `knoll`) adds a fountain higher than the spring that can never run, so she hangs its dry sign and lays the fewest channels for everything the spring can reach. Level 4 (*Two springs*, case `quarters`) splits the town into a west and an east quarter with a spring each: each quarter's fountains must run before its own bath and houses, so channels may join above the fountains but never below them.

## Design notes

- Definition: [water-commissioner](../definitions/water-commissioner.md) (ancient-mediterranean study slice AM5). A separate Lantern Lake puzzle for grown-ups, not Water Road level 9. The rules (`wet`, `reachable`, `expectedSigns`, `fault`, `verdict`, `least`, `channelHint`, `dryDay`) are in `logic.ts`. The tests enumerate every plan (4,096, 262,144, 131,072 and 131,072) and pin the definition's counts: one least plan per level, one stuck plan at levels 1–2, three at level 3 and five at level 4. A brute-force dry day that tries every way the drops could fork, each from either spring, agrees with *fountains first* per quarter on every plan that wets every reachable outlet (276, 4,472, 6,448 and 5,220). At level 4 they also pin 12 working plans without the east spring, none without the west spring, and none under the joint reading.
- A miss is an opening that leaves a reachable outlet dry, lets a bath or house drink before a reachable fountain is full, leaves an unreachable fountain unsigned (`unsaid`), or signs a reachable fountain (`signed`), one per opening. At level 3, every fountain carries a small blank paper tag (`dryTagArt`); tapping it toggles a crossed-out drop sign and joins the keyboard ring right after its fountain. The skipped fountain and outlet, dry outlet and blocked slot, or unsigned/wrongly-signed fountain (with its tag, and the spring + uphill slot if `S-FX` is laid) pulse. Laying, lifting, signing, Clear and tapping stones are free. A working plan with spare channels is neither a miss nor a finish: the counter then shows *Fewest*, and the pet says whether one channel can be lifted or a shorter plan takes a different way. Every second miss brings Show me's glow. Show me counts one hint, fixes dry signs first (`hint-hang` / `hint-take`), then names one channel to lay (from the least plan, in water order) or to lift.
- Level 4: points carry an optional `quarter`; `wet`, `reachable` and the dry day start from every spring, and no channel carries water into a spring. `fault`'s `first` scans springs higher first and names the spring (`spring`), which pulses with the skipped fountain and outlet; the pet says the quarter line. Fountains, the bath and houses fly their quarter's pennant (west a triangle, east a swallowtail, `pennantArt`), tapping a stone adds its quarter ("Fountain, height five, east quarter"), and a faint wall (`layout.wall`, drawing only) runs from just below basin D between the two houses, pinned clear of every stone and mark at every view. The grid widens to the case's widest point (the east spring at 6.5), so levels 1–3 are unchanged.
- Layout is `commissionerLayout` (pure, upright first). Stones are 100 units on every view; tags are 64 units (`TAG`), hanging below their fountain stone and kept clear of points, marks, buttons and corners at every view. Targets are round, so the checks measure distance, as the definition's spacing rules do. Slot marks share one size, the largest that fits (at least 64, the grown-up minimum). A mark too near a stone or tag slides a little across its channel, tied to it by a short line. On the 390 × 844 phone every mark is the full 100 units (50.8 CSS pixels), pinned by test; smaller views shrink them, never under 64. A stone that would sit under Home, or over the guide's corner, moves right, clear of it.
- The how-to card's ghost finger plays cleanly, like every demo: sign first (at level 3), then the least plan in water order, then Open. The definition's scripted wrong opening (level 2 with Show me; level 3 with `FX` unsigned first; level 4 joining west water at D into the east house, then serving it from the east spring) runs outside the card and is what the `watercommissioner` browser suite plays.
- The grown-up card's one historical line (Frontinus and Vitruvius) is supported by the [Water Road source check](../definitions/water-road-6-8.md). No ruler, army or date is spoken. Not offered in couch play.
