# The Water Commissioner

<!-- generated: from src/games/water-commissioner; edit the text below the end mark (npm run game-docs) -->

**ID:** `water-commissioner` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** planning, logic

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | Fountains first: lay the fewest falling channels so two fountains run before the bath and house |
| 2 | Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain |

<!-- end generated -->

**Starts as:** A spring sits at the top of a hillside town, with two public fountains, a bath, a house and a few stone basins below it, each stone showing its height. She taps faint marks to lay stone channels and taps again to lift them, then opens the spring for a dry day and a full day. The town's rule is the old one: every public fountain runs before any bath or house, every channel falls, and the fewest channels win. The learning is planning a network under an order constraint.

**Grows into:** Level 2 (*Three fountains in a row*) has three fountains with no channel straight from the second to the third, so a basin must bridge the gap, and two tempting shortcuts each skip a fountain. Level 3 (*One fountain too high*, a fountain that can never run gets a dry sign) is defined and queued to build.

## Design notes

- Definition: [water-commissioner](../definitions/water-commissioner.md) (ancient-mediterranean study slice AM5). A separate Lantern Lake puzzle for grown-ups, not Water Road level 9. The rules (`wet`, `fault`, `verdict`, `least`, `channelHint`, `dryDay`) are in `logic.ts`. The tests enumerate every plan (4,096 and 262,144) and pin the definition's counts: one least plan per level, and exactly one stuck plan above it. A brute-force dry day that tries every way the drops could fork agrees with *fountains first* on every plan that wets every outlet (276 and 4,472).
- A miss is an opening that leaves an outlet dry or lets a bath or house drink before a fountain is full, one per opening. The skipped fountain and the outlet pulse, or the dry outlet and the slot that cannot feed it. Laying, lifting, Clear and tapping stones are free. A working plan with spare channels is neither a miss nor a finish: the counter then shows *Fewest*, and the pet says whether one channel can be lifted or a shorter plan takes a different way. Every second miss brings Show me's glow. Show me counts one hint and names one channel to lay (from the least plan, in water order) or to lift.
- Layout is `commissionerLayout` (pure, upright first). Stones are 100 units on every view. Targets are round, so the checks measure distance, as the definition's spacing rules do. Slot marks share one size, the largest that fits (at least 64, the grown-up minimum). A mark too near a stone slides a little across its channel, tied to it by a short line. On the 390 × 844 phone every mark is the full 100 units (50.8 CSS pixels), pinned by test; smaller views shrink them, never under 64. A stone that would sit under Home moves right, clear of it.
- The how-to card's ghost finger plays cleanly, like every demo: the least plan in water order, then Open. The definition's scripted wrong opening (and, at level 2, Show me) runs outside the card and is what the `watercommissioner` browser suite plays at level 2.
- The grown-up card's one historical line (Frontinus and Vitruvius) is supported by the [Water Road source check](../definitions/water-road-6-8.md). No ruler, army or date is spoken. Not offered in couch play.
