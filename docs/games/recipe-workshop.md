# Recipe Workshop

<!-- generated: from src/games/recipe-workshop; edit the text below the end mark (npm run game-docs) -->

**ID:** `recipe-workshop` · **Land:** Painted Canyon · **Ages:** toddler–school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** sequencing, following-directions, cause-and-effect, everyday-life

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2–3 |
| school | 3–5 |

| Level | Plays like |
| --- | --- |
| 1 | My bowl: any bowl is right |
| 2 | Follow the picture: one of each, then mix |
| 3 | Bowls for two: mix, then each friend's topping |
| 4 | Mend the bowl: fix it from what was done |
| 5 | Same pots, different bowls: stripes or stirred |

<!-- end generated -->

**Starts as:** tap pots of pretend fruit mash and a white base into a bowl, stir with the spoon until it blends, add a star or leaf and Serve

**Grows into:** a free bowl (any bowl serves), then a pictured bowl (one fruit and the base in either order, mixed last; Undo; a mismatched Serve glows the next step), then two bowls for the pet and a friend, each wanting its own topper (tap a bowl to choose it; stirring folds a topper in), then a friend's bowl that does not match the card yet, its steps shown as a strip of pictures, mended with add, mix, topper and Undo, then two bowls from the same three pots, each made to look like its picture card (stirred, striped, or half and half), with both bowls' steps played back side by side at the end; taps or drags, pretend food only

## Design notes

*After tactile pretend-kitchen play; [definition](../definitions/recipe-workshop.md).* A counter holds pots of pretend fruit mash (berries, apple, orange) and a white base spoken as "yogurt", a big bowl and a spoon. A tap on a pot plops a dollop into the bowl as its own coloured layer; the spoon (tap, or drag it onto a bowl) stirs every layer into one blend; a star or leaf topper (level 1 and 3) sits on top; Serve hands over the bowl and the pet holds up exactly what she made. Pretend food only: nothing is cooked, cut, tasted or advised. Region `cozy-village`, but the home land is Painted Canyon (Cozy Village has no room for decoration at twelve visible games; see the definition's decision 1).

Levels (toddler 1, preschool 1-2, pre-K 2-3, school 3-5): 1 *My bowl* any non-empty bowl serves, nothing is a miss or hint; 2 *Follow the picture* one fruit and the base in either order, mixed after the last, with Undo (no topper); 3 *Bowls for two* the pet and a seeded friend each want a star or leaf on top; tap a bowl to choose it, and mixing folds a topper in; 4 *Mend the bowl* one of five friend's bowls (forgot the fruit, stirred too soon, topping before stirring, one spoon too many, base twice) filled with a seeded fruit and topper, never the same case twice in a row; the history strip over the bowl is read from the undo stack, so Undo takes back its right-most picture (older steps fold into dots when the strip is full), and Undo steps back through the friend's steps to an empty bowl. Start again puts the friend's bowl back. 5 *Same pots, different bowls* two fruits and the base, and a picture card over each bowl showing the finished bowl, not the steps: one blended band (stirred), three layers in an order (striped), or two stirred with the third on top (half and half), each band beside its pots' pictures; a round pairs two different shapes (81 rounds, never the same pair twice in a row). A one-portion blend counts and draws as a layer. A failed Serve names what differs: a pot stirred that should be a layer, a stirred bottom not mixed yet, a layer put on before the bottom was stirred, or layers in another order. When both are served the pots fade, each bowl's strip appears and both bowls rebuild one step at a time in step before the companion compares them.

Misses and hints: adding, mixing and Undo are always free; only a Serve that does not match the card is a miss (an empty Serve at level 1 is free). Two misses on one bowl glow the next step and count one hint; Show a hint counts at most one per bowl. Drags (a pot, topper or spoon onto either bowl) act there and select it; a missed drag floats home.

- Level 4, *Mend the bowl*, and level 5, *Same ingredients, different result*, built 2026-12-07 (school 3–5; [definition](../definitions/recipe-workshop-school.md)). The friend who made the bowl stands on its left and the companion on its right; the card adds the topper after the spoon.
- Level 5's five new lines (`recipe.instruct.5`, `recipe.stirred`, `recipe.mixfirst`, `recipe.order`, `recipe.compare`) have rendered clips; they shipped first as `recipesame.*` on device speech. The bot makes the striped bowl first (only one order makes it), then the stirred one. Upright, the pots go to the top and the picture cards grow to 330 × 200 under them; sideways each card sits over its bowl. The replay plays once and the round then finishes; there is no tap-to-replay.
