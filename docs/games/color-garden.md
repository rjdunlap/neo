# Color Garden

<!-- generated: from src/games/color-garden; edit the text below the end mark (npm run game-docs) -->

**ID:** `color-garden` · **Land:** Rainbow Meadow · **Ages:** lap–pre-K · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** colors, sorting, fine-motor

| Band | Levels, easiest first |
| --- | --- |
| lap | 10, 9 |
| toddler | 9, 1, 2, 3, 4, 5 |
| preschool | 3–8 |
| pre-K | 4, 5, 6, 7, 8, 11, 12 |

| Level | Plays like |
| --- | --- |
| 1 | One basket: practice dragging |
| 2 | Sort 6 fruits into 2 colors |
| 3 | Sort 6 fruits into 3 colors |
| 4 | Sort 8 fruits into 4 colors |
| 5 | Sort 10 fruits into 5 colors |
| 6 | Sort 12 fruits, balloons and flowers into 6 colors |
| 7 | Sort 8 balloons and flowers into light blue and dark blue |
| 8 | Sort 8 fruits and balloons by color or by kind, as the sign says |
| 9 | Tap four fruits: each hops to its own color basket |
| 10 | One big fruit: a touch anywhere hops it to its color basket, and the next one grows |
| 11 | Sort 9 balloons and flowers into light, middle and dark of one color |
| 12 | Sort 10 fruits and balloons into a 2×2 grid of baskets by color and kind at once |

<!-- end generated -->

**Starts as:** tap four fruits into their own two color baskets; lap opens with one big fruit, where a touch anywhere sends it hopping

**Grows into:** lap opens at level 10, one big fruit at a time; six colors with balloons and flowers; light and dark blue; color or kind, by a sign; light, middle and dark of one color; two ways at once, color and kind in four baskets

## Design notes

Level 10, *One big fruit*, is the lap entry (lap order `[10, 9]`; an entry level, so a saved 10 carried into toddler plays 9): one big fruit (1.6×, about 175 units) in the middle of the canopy, and a whole-view layer takes every touch. The fruit hops into its own color's basket with a tick, the color word, then the bell and stars, and the next fruit grows from nothing on that touch. Six fruit, two colors taking turns. After about six quiet seconds the fruit wiggles, and no hint is counted; no misses or hints are possible. The ghost finger touches the grass.

Level 9, *Tap and it hops*, is the toddler entry (lap opened here before level 10): tap any of four fruits in two colors and it hops into its own basket while the pet names the color. Every choice works; no misses or hints are possible. Lap plays only 9; toddler follows 9 → 1 → 2 → 3 → 4 → 5, preserving old saved IDs and pins. Sort fruit, balloons and flowers into baskets by color; level 1 is dragging practice with one basket, growing to six colors. Level 6 mixes fruit (the color's own fruit), balloons and flowers in one round, with all three kinds in every round, so the kind of thing no longer gives the color away. Level 7 (preschool and pre-K) has two blue baskets, a light one and a dark one, and eight balloons and flowers to sort by shade; a wrong basket gets the usual boing and a spoken hint naming the shade, with a glow after two misses. Level 8, *Color or kind* (preschool 3–8, pre-K 4–8; toddler uses 9, then 1–5), sorts eight items made from two rainbow colors, each as a fruit and a balloon. A sign at the top right says the rule for the round, shown as two swatches or as a fruit and a balloon icon: sort by color into two color baskets, or by kind into a fruit basket and a balloon basket (icon on a plain cloth). The rule is random per seed. A wrong basket gets the usual boing and a spoken hint naming the rule (`garden.kind.wrong` for kind), with a glow after two misses.

Level 11, *Light, middle, dark*, is the pre-K top (pre-K order 4, 5, 6, 7, 8, 11): three baskets of one color's tones (blue, red, green or purple, picked per round) and nine balloons and flowers. Tones come from the palette: light is the white prop tinted `swatch.light`, middle the color's own prop, dark the prop multiplied by `0x808080`; level 7's two blues keep their exact look. A wrong drop boings and says "That one is {shade} {hue}. Find the {shade} basket!", with a glow after two misses. Rule tests assert every tone is present, one hue per round, all four hues across seeds, adjacent tones at least 1.5 contrast ratio with each item nearest its own basket, and level 7's fixed-seed deal.

Level 12, *Two ways at once*, is the pre-K top (pre-K order 4, 5, 6, 7, 8, 11, 12): four baskets in a 2×2 grid, two colors as columns with a fruit row behind and a balloon row in front; each basket's band shows its own fruit or a balloon of its color on a cream disc. Ten fruits and balloons; `gridBasketAt` is a 2D drop hit test so front and back baskets are told apart. A wrong drop names only the mismatched property ("Right color! But that one is a balloon…", "Right kind! But that one is red…", or both), with a glow after two misses. Rule tests assert four baskets, grid order, every color-kind pairing present and one basket per item across 200 seeds, `mismatch` for all 16 pairs, and `gridBasketAt` at three views including front-versus-back drops and ghost-finger targets.
