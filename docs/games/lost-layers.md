# Lost Layers

<!-- generated: from src/games/lost-layers; edit the text below the end mark (npm run game-docs) -->

**ID:** `lost-layers` · **Land:** Bubble Beach · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** evidence, relative order, uncertainty, reasoning

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Two stories: every way the broken cliff fits, then whether the rocks can tell |
| 2 | One more look: pick the look that tells two stories apart, then the story that still fits |
| 3 | A third cliff: a creature Gull Cliff never kept, and the cliff that can tie it in |

<!-- end generated -->

**Starts as:** drag Shell Cove's broken rock pieces beside Gull Cliff's six layers until the fossil twins go green and no wavy line is squeezed, stamp each fit as a story card, then claim a story or Can't tell

**Grows into:** level 2 starts with both stories stamped: preview three looks (free), put one in the slot and Look, then claim the story that survives; a look that cannot tell them apart or a claim the rock does not support is a gentle miss Grown-ups play levels 1–2 (band added 2026-11-29, with no new level; Outcrop Detective's level 3 is the harder grown-up case). Level 3, *A third cliff* (a creature Gull Cliff never kept, and the one other cliff that can tie it in), is [defined](../definitions/lost-layers-3.md) (2026-12-05), not built yet.

## Design notes

*After museum layer-matching activities and the NPS/AMNH fossil-record work; [definition](../definitions/lost-layers.md).* Two sea cliffs stand side by side. Gull Cliff is a whole record of six layers, a fossil picture in some of them. Shell Cove is a broken one: three rock pieces with a wavy line where the sea took rock away. She drags a Shell Cove piece (any of the three can move) beside Gull Cliff; each fossil tie goes green when the twin matches and red when it does not, live, and a wavy line must not be squeezed. It fits stamps a story card ("in the mud" or "washed away"). Level 1 *Two stories*: two arrangements can fit; the stamped cards are themselves the claim buttons, and Can't tell appears after the first card and finishes once both are stamped. Level 2 *One more look*: both cards start stamped with the piece on the lower fit; three look cards sit left of Gull Cliff (a tap previews, free), one is dragged into the slot at the top of the right column and Look replaces It fits; only the mud look (a dark stripe or not) separates the stories. She then claims the story that survives.

Misses: level 1, It fits with anything red, and claiming one story while the other also fits (the other fit is then shown and stamped with help); Can't tell with one card is free. Level 2, a useless look, and after the look Can't tell or the ruled-out story; Can't tell or a story claim before the look is free ("not yet"). Two misses on a step (arrange, look, claim) glow its answer, one hint per step; "Show a hint" (the pause sheet's label) counts at most once per step, and Start again keeps misses and hints. Four invented creatures, two layouts, nothing saved or filed in the journal; no couch play. Layout deviations from the definition: the story cards are the claim buttons (no separate buttons), cards are 200x110, the level-2 right column stacks slot, Look, cards and Can't tell, and the look cards sit left of Gull Cliff. The ghost-finger bot plays both levels. Music: bubbles style. Co-play: one slides the pieces, the other says which fossils match; at the end say what the rock can and cannot tell. Off-screen: lay two strips of striped paper side by side with a torn gap and ask "what could be missing?"

**What the guide repeats.** At level 1 the question after the first story is stamped (`lost-layers.instruct-tell`) is an instruction (`ctx.instruct`). At level 2, once a look has told the stories apart, a short `lost-layers.instruct-which` ("Now, which story is true? Tap it.") is instructed, because the look is spent and the opening instruction still asked her to pick a look; it is one extra spoken line per round, with device speech until clips are re-rendered. Replies to a press (`maybe-another`, `not-yet-look`, `already-stamped`), look previews and hints stay `say`.
