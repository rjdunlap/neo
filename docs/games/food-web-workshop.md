# Food Web Workshop

<!-- generated: from src/games/food-web-workshop; edit the text below the end mark (npm run game-docs) -->

**ID:** `food-web-workshop` · **Land:** Rainbow Meadow · **Ages:** school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** science, models, reasoning

| Band | Levels, easiest first |
| --- | --- |
| school | 1, 2, 3, 4, 6 |

| Level | Plays like |
| --- | --- |
| 1 | Make the picture: two cards, a food chain of three |
| 2 | Turn the arrow: one arrow arrives pointing the wrong way |
| 3 | One food, two eaters: the arrows branch |
| 4 | Another food: one eater with two foods, four on the board |
| 6 | Plan four meadow patches so the bird keeps a food path in a dry week and a mowing week |

<!-- end generated -->

**Starts as:** watch two picture cards replay what was seen eating what (a food symbol floats into the eater's mouth), drag a food's badge onto its eater to draw an arrow from food to eater, then press Show our web

**Grows into:** turn a backward arrow, branch from one food to two eaters, then build a four-station web that shows two foods going to one eater

## Design notes

*After food-web models in early-grade science and the study's feeding-record idea; [definition](../definitions/food-web-workshop.md).* Three big stations sit in the meadow, each a plant or creature (clover, caterpillar, bird; dandelion, snail, bunny and others across rounds), with two picture cards along the top, each one thing that was seen ("We saw the caterpillar eat clover leaves"). Tapping a card replays it for free: a small food symbol floats from the food into the eater's mouth. She drags a food badge (just under its station) onto the eater and an arrow grows from food to eater with dots flowing along it. A drag that makes an arrow not on the cards is allowed; building is exploring until she presses Show our web. Undo (the round arrow, top right) takes back her last change.

**Levels.** Level 1 *Make the picture*: no arrows, two cards of a chain; make both arrows. Level 2 *Turn the arrow*: the same kind of chain arrives with one arrow pointing backwards; she drags the food's badge onto the eater and the arrow swings round. Level 3 *One food, two eaters*: one plant feeds two creatures, so two arrows leave the plant. Level 4 [*Another food*](../definitions/food-web-workshop-4.md) has four stations and three cards from the same reviewed records. The bird or bunny has two foods, shown on the first two cards. She can build the three arrows in any order. The guide names the eater in the instruction and calls out the two arrows once both are in place. Those two lines use device speech.

**Misses and help.** Show our web (green button, bottom right) is the only thing that counts a miss: one per failed check, with the boing, one spoken line naming the fault (an arrow the wrong way, a card with no arrow yet, an arrow no card showed) and that fault's card replaying; after two failed checks the fault's card and stations glow. The pause sheet's "Show a hint" mends one fault (the arrow grows, turns or fades) and counts one hint; repeated hints always reach a passing web. A passing check plays the web once, says "Our food web! The arrows show where the food goes.", then one sticker. A drag refused during the miss line ticks. The round records its sticker and result. School plays levels 1–4, and a younger child finds the game behind Rainbow Meadow's signpost. The six feeding records passed the 2026-10-24 source check ([VERIFICATION](../VERIFICATION.md)). The same sticker art serves all four levels. The ghost-finger bot plays every level. Co-play: ask which way the food goes before she drags, and let her tell what each card showed. Off-screen: watch a garden together and say who ate what, then draw a food arrow for each.

**What the guide repeats.** Pressing Show our web with no arrows repeats the level's ask through the guide (same words), so the caption shows it again.

**Board layout.** Levels 1–3 retain their triangle. Level 4 places the stations on a diamond and brings the three cards closer together. Upright, the cards sit below the top controls and the bottom station sits above the short-phone caption. Seeded placement keeps the vertical diagonal free of required arrows so the top station's badge cannot cover an arrowhead. This also prevents the completed web's arrows from crossing.

**Level 6, Meadow Plans.** Four always-full patch spaces (one seeded dry patch) and a two-card tray on its own shelf under the grid; dragging any card onto a space swaps the two, so Try, Show our plan and the hint are always defined. Try both weeks is free; only a failed Show our plan counts a miss. All 14 of 60 plans that keep the bird fed in both weeks are accepted (the bunny never decides a week); seeded starts pass exactly one week. The hint swaps at most two cards, and its swaps go on the undo stack as in levels 1–4. One extra slotted voice line, `web.plan.ready`. The how-to has two level-6 steps (drag or swap, try both weeks) and a level-ranged finish and note. Level 5 stays reserved; school order is `[1, 2, 3, 4, 6]`. See the [definition](../definitions/meadow-plans.md).
