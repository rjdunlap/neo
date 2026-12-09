# Picnic Pantry

<!-- generated: from src/games/picnic-pantry; edit the text below the end mark (npm run game-docs) -->

**ID:** `picnic-pantry` · **Land:** Cozy Village · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** planning, comparing, adding, everyday-life

| Band | Levels, easiest first |
| --- | --- |
| school | 1–4 |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Two dishes, one pantry: pick two of three dishes that three jars can cover (about 9 and up) |
| 2 | Batches for six: make a dish more than once so one pantry covers three dishes (about 9 and up) |
| 3 | Two wishes: two friends each wish for a fruit or oats; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up) |
| 4 | One dish for both: one dish can keep both friends' wishes; pick two of four dishes that keep both wishes and fit the pantry (about 9 and up) |

<!-- end generated -->

**Starts as:** tap two of three dish cards and watch their tokens hop out of three pantry jars; ring the basket bell to lay a picnic for four friends when the pantry can cover both dishes

**Grows into:** level 2, *Batches for six* ([definition](../definitions/picnic-pantry-batches.md)): three dish places for six friends, and a card tap always makes one more batch, so a dish can be made twice (a ×2 badge on its card). Four new pantries for level 1's dishes where one of each never fits and exactly two of the ten full menus do, each making one dish twice; tap a batch on the blanket to put it back. Level 3, *Two wishes* ([definition](../definitions/picnic-pantry-wishes.md)): four dish cards and two friends who each wish for one ingredient, shown in a thought bubble with a heart while a placed dish keeps it; each dish carries one wished ingredient, and in each of four cases exactly two of the six pairs keep both wishes and fit the pantry. Level 4, *One dish for both* ([definition](../definitions/picnic-pantry-both.md)): one of the four dishes now uses both wished ingredients, so placing it lights both hearts at once, yet with most partners the pantry runs short on a wished jar (`BOTH_CASES`); each case keeps two disjoint menus, one holding the both-wish dish and one pairing two single-wish dishes. Both bands play levels 1–4. The other deeper rungs (a changed pantry, making a case for a partner) each need their own definition.

## Design notes

*Level 1 · [definition](../definitions/picnic-pantry.md) · cooking-and-recipes slice C6b.* The learning purpose is reasoning about a shared, limited supply: two dishes that each fit the pantry alone may not fit it together, the reason is one ingredient both draw on, and more than one menu can be right. Every dish and count is invented puzzle data; nothing is a recipe, a quantity or advice about food, and no line calls a menu better or a leftover waste (a rule test reads the voice lines for those words).

**The screen.** Three jars on a shelf (each shows its tokens in a 2 by 2 stack and its picture on a tag), a blanket with two dish places and four cushions, three dish cards (picture, name, the cost as a row of token pictures, two small cushions for "serves two"), and the basket bell. A tap on a card places the dish on the first empty place and its tokens hop from the jars one by one with a rising note; a token a jar cannot give is an empty dashed outline in that ingredient's shape. Tokens are handed out in the order she placed the dishes, so the dish placed first is always whole and the outlines sit beside the second (`allocation`). A tap on a placed dish or its dimmed card puts it back. A tap on a jar says what is left. The jars and outlines are always the true state; nothing turns red or sounds before the bell.

**The bell.** Fewer than two dishes: a soft tick and "Four friends need two dishes", free. A pair that fits: four friends pop onto the cushions around the two dishes she chose and the pet says what is left in the pantry. A pair that does not fit: a boing, the short jar and that ingredient's tokens and outlines beside both dishes bounce, and the pet says the reason with the real numbers ("Crunch and Apple Bowl need four apples together. The pantry has two."). The plan stays as she left it.

**Misses and help.** Only a bell on a pair that does not fit, in a picnic's first pass, is a miss. Placing, putting back, jar taps, the third card on a full blanket (a wobble) and a bell with fewer than two dishes are free. The second miss on a picnic shows a hint; so does Show a hint on the pause sheet, and so does eight quiet seconds, once a picnic. A hint is one `repair` step (the dish to put back, the card to add, or the bell glows, and an asked-for hint names it); she still makes the tap. The same glow asked for again is not counted twice. Three hints always carry a picnic to its finish, and that supported round still earns the sticker.

**Another way?** After a picnic is laid, Next and Another way? appear. Another way? sends the dishes back for an unjudged pass: a different menu that fits gets a spoken comparison of the two sets of leftovers, the same menu is recognised, and a pair that does not fit explains itself with a tick; none of it is a miss or a hint, and Next stays on screen throughout.

**Layout.** `pantryLayout` puts the shelf across the top, the cards in a column at the right and the bell bottom-right when sideways; on an upright phone the cards become one row under the blanket with the bell beside it. Every target is at least 100 units and clear of Home, help and the pet (rule tests at three upright phone views and three sideways windows). The ghost finger places the dish that is in both menus, a partner, rings the bell and taps Next, twice.

**Level 3, Two wishes.** Two of the four guests (a seeded pair each picnic) wait beside the blanket, each with a thought bubble holding the wished ingredient's own token; a tap on one speaks the wish ("Bear would like something with oats") and is never a miss. A small heart shows on a bubble while a placed dish uses that ingredient, live like the jars. Each case's four dishes each use exactly one wished ingredient, so no dish keeps both wishes; two pairs miss a wish, two are short on the unwished jar, and two fit, sharing one dish (`WISH_CASES`, `missedWishes`, `reasonFor`). A bell on a pair that misses a wish bounces that friend and both dishes and names what is missing; it is a miss like a short pair. Upright, the four cards sit in two rows of two (340 wide, so names stay legible) with the bell at the shelf's end and the friends right of the blanket; sideways, the cards are a column of four with the bell below and the friends left of the blanket. Every pair is at most three edits from a menu that fits, so four hints always finish a picnic. The ghost finger hears the first wish, then places the shared dish and a partner. The slot-free instruction (`pantry.wish.instruct`) plays as a rendered clip; a wish is always something a friend would like, never something to avoid (a rule test reads the wish lines).

**Level 4, One dish for both.** Keeps level 3's screen, voice lines and accounting with four new cases (`BOTH_CASES`) and a level-4 how-to step. One dish in each case uses both wished ingredients, so placing it lights both hearts at once, while the other three each use one wished ingredient and the unwished jar. The two menus that fit share no dish (one holds the both-wish dish, the other pairs two single-wish dishes); every wrong pair fails for one reason, and shortages can fall on a wished jar too (`pantry.short` speaks the real numbers). Every selection is at most two edits from a menu that fits, so three hints always finish a picnic.

**Where the grown-ups' wording lives.** The definition's sentence for grown-ups (what the game asks, "about 9 and up", and that the dishes are pretend) is the how-to card's goal and note and the level description; the grown-ups' page shows those, and has no per-game paragraph of its own.
