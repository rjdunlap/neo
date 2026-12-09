# Outcrop Detective

<!-- generated: from src/games/outcrop-detective; edit the text below the end mark (npm run game-docs) -->

**ID:** `outcrop-detective` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** reading a cliff as a record of events, ordering events by what lies lower and what cuts what, telling missing evidence from contradicting evidence, choosing the look that would decide

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–6 |

| Level | Plays like |
| --- | --- |
| 1 | Put four rock events in the order the cliff shows |
| 2 | Two stories fit: find the look that tells them apart |
| 3 | Two dark rocks: find which one pushed in first |
| 4 | Sand on the cliff, one story fits: say when a hidden place changes nothing |
| 5 | Sand hides two places: look twice before you are sure |
| 6 | Two rocks that never meet: say when no look can tell |

<!-- end generated -->

**Starts as:** swap four rock-event cards until the story builds the same made-up cliff, then say whether the rocks tell that order for sure.

**Grows into:** Level 2 hides one contact under sand: two stories fit, so the honest answer is *not enough to tell*, and she picks the one look that decides. Level 3, *Which rock came first?* (grown-up), is built ([definition](../definitions/outcrop-detective.md#level-3-which-rock-came-first)): a pale rock joins the dark rock, the ribbon has five cards, and sand hides where the two rocks cross, so two stories fit until she brushes the crossing; the rock that runs unbroken through the other came later. Level 4, *Nothing to change* (grown-up), is built ([definition](../definitions/outcrop-detective.md#level-4-nothing-to-change)): both rocks still cross under sand in layer B, while one stops under C and the other cuts C, so the honest answer is *yes, only this story* even with sand on the cliff. Level 5, *Two sandy places* (grown-up), is built ([definition](../definitions/outcrop-detective.md#level-5-two-sandy-places)): sand hides both the crossing and the top of one rock, so after one look two stories still fit, *for sure?* comes round again, and she brushes off the other drift. Level 6, *No look can decide* (grown-up), is built ([definition](../definitions/outcrop-detective.md#level-6-no-look-can-decide)): the two rocks stand apart and never meet, nothing is hidden, both stories build the same cliff, and after *not enough to tell* the honest answer is *no look can tell*.

## Design notes

Built from [the definition](../definitions/outcrop-detective.md); rules are in `src/games/outcrop-detective/logic.ts`, the scene in `index.ts`, the layout in `layout.ts`.

- **The island's rules, stated as the island's.** Layers were laid flat, lower first; nothing has been flipped; dark rock cuts the layers that were already there. A, B and C are pattern names, nothing has an age, and the how-to says real cliffs can be bent or broken.
- **Play is the interaction.** The story frame builds the cliff a ribbon would make, card by card, with the pet saying each step. It is free and never a Check; a swap clears it.
- **Misses.** One per distinct wrong ribbon per record state (sand in place, or sand brushed off); re-checking the same wrong ribbon only repeats the reason. A wrong answer to *for sure?* and each uninformative look count once. Swaps, Play, look previews and an incomplete Look are free.
- **Level 1, a wrong *Not enough to tell*:** the pet plays one other order with the cliff's stack (the first such in the fixed ribbon order) in the story frame and rings where it breaks a contact; her ribbon stays. **Level 4, a wrong *Not enough to tell*:** the pet plays the swapped-rocks order in the story frame (`storyRibbon`, her ribbon stays) and rings the broken C cut in red. **Level 2, a wrong *Yes*:** the ribbon swaps to the other story that fits and plays; a second wrong *Yes* swaps back, free.
- **Hints.** Two misses on a step make its target glow once (one hint): the card the hint walk moves next and its slot, the right answer, or the sand look. Show a hint in the pause sheet moves one card by the walk (at most three from any ribbon) or makes the step's target glow, one hint per press that changes something. Before the sand look the words say "a story that fits", never "the story".
- **Level 5's two drifts.** The rocks cross lower in B than at level 3 and the pale rock slants more steeply, so a small crossing drift and a tall cap over the hidden rock's top leave a strip of that rock showing in B between them. A brushed look card is dimmed and is no longer a target; *where the dark rock meets A* is one miss per round across both look steps. Wrong ribbons count once per set of drifts brushed off, and each *for sure?* counts its own wrong *Yes* once.
- **Level 6's apart rocks and *decide* step.** The two rocks stand upright at `0.22 * w` from centre (`apart` on both frames) and never meet, so `playLines(..., { apart: true })` never narrates a crossing. After *Not enough to tell*, a *decide* step reuses the two answer boxes (*One more look* and *No look can tell*): looking at any of the three places (`look-gap`, `look-low`, `look-top`) is free and returns to *decide* with committed cards dimmed, and *No look can tell* closes the case.
- **Swapping, by tap or drag:** tap one card to lift it and another to swap, or drag a card onto another (through `src/engine/drag.ts`) for the same swap. A release off the ribbon, a cancelled touch or a drag while the case closes puts the card back; a drag is never a miss, and a still tap on a card is a tap.
- **Layout differs from the definition's pixel plan.** Only the current step's row shows (Check, the two answers, or the three look cards with Look), because the definition's single row of looks, Look and Check is wider than the upright screen. Upright, the frames start right of Home and "?", and every target sits above the caption bubble on the captioned small phone. Sideways, the frames sit above the bubble on the left and the ribbon (two numbered rows of two), Play and the step's row fill a column on the right. Every target is at least 100 units in every check view.
