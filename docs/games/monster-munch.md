# Monster Munch

<!-- generated: from src/games/monster-munch; edit the text below the end mark (npm run game-docs) -->

**ID:** `monster-munch` · **Land:** Counting Cove · **Ages:** lap–school · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** counting, one-to-one, sharing

| Band | Levels, easiest first |
| --- | --- |
| lap | 9, 1, 2 |
| toddler | 2, 3, 10, 4 |
| preschool | 4–6 |
| pre-K | 5–7 |
| school | 6, 7, 12, 8, 11, 13 |

| Level | Plays like |
| --- | --- |
| 1 | Tap cookies (or the monster) to feed it while it counts them |
| 2 | Feed three, then five cookies while the monster counts them |
| 3 | Give each monster one cookie |
| 4 | Feed 1 to 4 of one food (number and dots), then ring the bell |
| 5 | Feed 3 to 7 of one food (number only; extras come back at the bell), then ring the bell |
| 6 | Feed two foods at once, like "2 carrots and 1 apple" |
| 7 | Share one food fairly, then say how many each monster got |
| 8 | Share fairly when it does not come out even: how many each, and how many left over? |
| 9 | Tap three big cookies (or the monster) and its belly grows |
| 10 | Give each monster a cookie and an apple |
| 11 | Call friends for groups of 2 or 3 cookies, then count friends and leftovers (including zero) |
| 12 | Share cookies and apples fairly, then count how many of each per monster |
| 13 | Move food from monster to monster until everyone has the same, then say how many each |

<!-- end generated -->

**Starts as:** tap food (or the monster) into a hungry monster; five foods, five monster colours, three places

**Grows into:** big bites that grow its belly (lap entry, level 9), count along, one cookie each, one cookie and one apple each (toddler, level 10), feed exactly N then ring the bell, cookies and apples, fair sharing, sharing with leftovers, share both kinds fairly (school 12), call friends for groups of 2–3 and count friends/leftovers including zero (school 11), even out uneven tummies by moving food between monsters (school 13)

## Design notes

A code-drawn monster gapes, chews, burps, and shows eaten food in a tummy window. It complements Duck Pond rather than repeating it: lap levels feed by tapping, toddler levels count along and give one cookie to each monster, and preschool levels ask for an exact order (cookies, or cookies and apples) that the child completes by ringing a bell, deciding for herself when to ring. A full monster refuses another of that food, which counts as a miss, except at level 5: there a monster takes extras, and at the bell the extras go back to the tray with a spoken hint, not as a miss, and she rings again (a bell with too few is still a miss). Pre-K shares cookies fairly among two or three monsters; unequal shares hand the extras back to the tray, then the child says how many each monster got. Lap level 9 (*Big bites*, the lap entry before level 1) is two rounds of three big cookies: a touch anywhere feeds the monster the next cookie (a tap on the monster or the cookie does too; 300 ms cooldown), only one big cookie waits on the tray and the next pops in after each bite, the belly grows with each bite, and nothing can be missed. A touch during the burp only beams and giggles. The shell's grown-up tip card takes a touch at the top centre for its first seconds; the rest of the room answers. Toddler level 10 (*One of each*, after level 3) gives two, then three, monsters a cookie and an apple each; a second of the same food to a monster is refused and counts as a miss. **Foods, monsters and places.** Levels 4–5 and 7–8 pick one food per round from a pool of five (cookie, apple, carrot, strawberry, cracker; never the same first food twice running); level 6 picks two that do not look alike (never cookie with cracker, or apple with strawberry); levels 1–3 and 9 stay cookies and levels 10 and 12 stay cookie and apple; level 11 stays cookies. Each monster is one of five colours (green, purple, orange, blue, pink; distinct within a round) with horns or a fuzzy crest and one big eye or two. A visit is set on the beach, at a cave mouth or on a picnic blanket, and the sticker draws its look and food from the same pools. The spoken sharing and leftover lines name the food. Level 8 (leftovers): the tray holds one or two more cookies than share evenly, and the bell says "I think it's fair". Uneven shares hand the extras back; ringing while everyone could still have one more is a gentle miss. Then two questions: how many each, and how many left over (those go to the pet). **Counting and answers.** Levels 1 and 2 play two rounds (4 then 6 cookies; 3 then 5). Level 1 counts each bite aloud, and a tap on the monster feeds it the next cookie; levels 4–6 count each bite of its kind ("2 cookies!"). A wrong number pad counts one monster's tummy together, ringing each icon as it is counted; at level 8's leftover question it counts the cookies on the tray. The hint line follows the glow (a cookie, the bell, a monster or a pad). A drop short of any monster is still no miss: it says "Hm?" and the nearest monster leans toward it. The level-7 card no longer mentions a bell, since the tray emptying triggers the fairness check. Whether per-bite counting keeps pace with quick feeding on device speech is unjudged.

School order is `[6, 7, 12, 8, 11, 13]`, with existing IDs and pins retained. **Level 12, Share two kinds:** two monsters receive both cookies and apples fairly (1–3 of each per monster, at most ten foods). The first tray has four cookies and two apples. When the tray empties, each overfull kind comes back; an unequal share is one miss. Then two pads ask how many cookies each, and how many apples each; a wrong pad counts only that kind in one tummy. **Level 11, How many friends?:** one monster waits beside a tappable cave and a number/dots sign asks for 2 or 3 cookies each. Call up to four friends and deal whole shares, then ring when another whole share is impossible; answer how many friends ate, then how many cookies remain (zero included). The first tray is seven for two each. Calls reserve food still owed to friends already outside; a friend called without enough looks at the tray and goes inside, freely. An incomplete bell or a refused extra counts a miss, preserving partial groups for retry; two misses glow the next hungry friend, cave, bell or correct pad. Wrong friend-count pads count the visible friends, and wrong remainder pads count the tray (including zero). The ghost finger calls/deals without overfeeding and answers both questions. Four friends keep 145.6-unit circular targets; younger layouts stay as before. **Level 13, Even it out:** two rounds (two, then three monsters; a fair share of 2–3 of one pooled food, 4–9 foods). The monsters open with uneven tummies: each holds at least one, and the most and fewest differ by at least two (`unevenStart`). Tapping a monster takes one food out onto the tray (free, never a miss, and the new count is said); she drags it to a monster with fewer, and a drop on any monster is accepted. She rings the bell when she thinks all are equal. All at the fair share is "Fair and square!" and then the "how many each?" pad question (a wrong pad counts one monster's tummy and is a miss). An uneven bell is a miss with `munch.even-no`; the second miss in a round glows the monsters not at the fair share. The ghost finger takes from an overfull monster, gives to the fewest, rings when even and answers the pad. Levels are pre-set, so the companion-leftover scene and unlocks are not included.

**The friends' cave lines and the fair share never hold the pads (U7 fix batch 9, 2026-11-12).** At level 11 `munch.friend-hi` and `munch.not-enough` start with input open (the visitor fades when its line ends). `munch.fair` (levels 7, 8, 12) starts with the pads shown and input open; the pads' ask `munch.each-how` waits for the line, is said at her first pad tap (the tap is then judged, as in Frog Hop), or by the guide (`Game.sayWaitingAsk`).

On upright phones the layout comes from the pure `layout.ts` (`munchLayout`, `trayRows`; the sideways layout is unchanged and pinned by a test). The tray hangs up from the bottom edge beside the guide's corner in rows of five (three rows for 11–12 foods), the monsters take the full 768 width (friends keep four seats at a 182 pitch), and the sign, the three answer pads (150 pitch), the bell and the cave hang just above the monsters, so a tall phone's spare height is empty sky at the top by design. `upright.test.ts` covers every plan, round and seating (friends seated 1 and all) with and without pads, over five views.

**The pet's lessons (levels 3 and 7; docs/definitions/pet-lessons.md).** Each plays on the round's own table, which is dealt again for her afterwards; they also play from the pause sheet's "Show me how". Level 3, one each (toddler, show): the pet gives each monster a cookie ("One for you, and one for you!"), they beam, "Everyone has one! Yum!". Level 7, fair sharing: pre-K (guided) watches the pet deal round and round, one for each monster, then deals the last round herself; a food given to a monster that already has more comes back with "Give it to a monster with fewer" (never a miss), and a quiet table glows the monster whose turn it is. School (explain) first hears why dealing round and round is fair, deals the last round after the pet, and hears it as a sum ("4 cookies shared by 2 monsters is 2 each"). `shareTurn` and `lessonPasses` in `logic.ts` (rule-tested). Level 7's wrong answers already count one monster's tummy, so it has no separate "see why". Lines `munchlesson.*` (device speech until rendered).
