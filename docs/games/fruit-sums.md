# Fruit Sums

<!-- generated: from src/games/fruit-sums; edit the text below the end mark (npm run game-docs) -->

**ID:** `fruit-sums` · **Land:** Counting Cove · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** adding, taking-away, number-sense, operations

| Band | Levels, easiest first |
| --- | --- |
| school | 1, 5, 2, 4, 3, 6, 7 |
| grown-up | 7–8 |

| Level | Plays like |
| --- | --- |
| 1 | Make a number up to 10 by adding two fruit, two different ways |
| 2 | Make a number up to 20 by adding two fruit, two different ways |
| 3 | Make a number up to 15 by adding or taking away, two different ways |
| 4 | Add two fruit to make the same as the sum on the sign, two different ways |
| 5 | Clear the tree: pair up all six fruit so each pair adds to a number up to 10 |
| 6 | Make a number from 11 to 18 by adding three fruit, two different ways |
| 7 | Make a number up to 24 by adding, taking away or multiplying, two different ways |
| 8 | Join all four fruit into the number with plus, take away, times or divide, on two trees |

<!-- end generated -->

**Starts as:** tap two numbered fruit (and, later, a plus or take-away leaf) and the check to make the number on the sign; any way that works counts, and the round asks for two different ways

**Grows into:** add to 10, add to 20, plus or take away to 15, then make the same as a sum on the sign, then clear a tree of six fruit pair by pair into a basket, then add three fruit in three boxes to make a number up to 18, then choose a plus, take-away or times leaf to reach a number up to 24; then (grown-ups, level 8) join all four fruit into the number with plus, take away, times or divide, two trees a round ([definition](../definitions/fruit-sums-8.md)); three looks (orchard, cove, autumn), fruit that drop in, and a hint that glows step by step

## Design notes

*Levels 1–6 · after Donkey Kong Jr. Math's.* Calculate *mode (the notebook's "Make Twelve").* A hanging sign names a number and the tree drops five or six numbered fruit. Tap two fruit and they hop into the two boxes (tap a fruit in a box to put it back, or tap a third fruit to swap the newest), then tap the green check. **Any way that makes the number counts**, and a round asks for **two different ways**: the first is celebrated aloud ("7 plus 5 makes 12!") and listed under the sign, then "can you make 12 a different way?". The same sum the other way round, or the same one again, is "the same way" and is not a miss; a tray is built around two ways, so a round can always be finished. A try that makes another number is a miss and the check shows what it made ("8"), spoken as "3 plus 5 makes 8. We need 12."; the fruit stay in their boxes so she can swap one and check again, and after two misses on a sum the first fruit of a way she has not found glows (one hint). Levels: 1 add to make 4 to 10 from five fruit; 2 add to make 11 to 20; 3 a plus leaf and a take-away leaf choose the sign (the fruit tapped first is the one to start from), targets 5 to 15 from six fruit up to 20, and the tray always allows both a sum and a take-away. Taking away more than she has says so and is not a miss. Rules, tray generation and layout are in `logic.ts`: a test checks every seeded tray at every level has at least two distinct ways, stays inside the level's numbers, and keeps every target at least 100 units clear of the pet corner in upright and sideways views. The second way is the whole point: many routes reach one answer. The grown-up "make 24" remains a notebook sketch; two people sharing the tray is a co-play prompt only, since seat modes wait on the family-table decisions.

**Looks, drop and hint (slice 1).** Each round has one of three looks: an orchard morning (round fruit), a cove palm at sunset (coconuts ringed in the tray colour) or autumn (pears and plums alternating). The fruit fall in from above the top edge, one after another, landing on falling pops, and take taps once landed; a found way's two fruit hop. The hint follows through: it glows the fruit that starts a way (preferring the one already in the first box), then its partner, the needed leaf at level 3, then the check; a first-box fruit that leads nowhere glows so a tap sends it home. Still one hint per sum.

**Same as the sign (slice 2, level 4).** The sign shows a sum of two fruit (such as "7 + 5", pink fruit in the round's look) instead of a numeral, so she finds a different pair with the same total: equal sums, not one answer. The tray holds five fruit (up to 9), targets 6–14, with the sign pair's half and two other pairs planted. The sign's own pair (either order) is "the same as the sign": not a miss, spoken "samesign". Found ways read "x + y = p + q", and a wrong total says both sums ("{a} plus {b} makes {m}. {p} plus {q} makes {n}.").

**Clear the tree (slice 3, level 5).** Six fruit on the tree, a target of 6–10 (fruit 1–9); she taps pairs that make the target and each right pair flies into a woven basket below the tray, leaving the tree. The round ends when the tree is empty after three pairs. Counted by fruit, not by number, so a second 3 + 7 is a new pair with no "same way" verdict; a wrong pair is a miss and the fruit stay. The round always has a wrong pair and always empties, however she orders right pairs. The two-miss glow skips fruit already in the basket. The school levels now run in the order 1, 5, 2, 4, 3.

**Three fruit (slice 4, level 6).** Six fruit (1–9) and a target of 11–18; three boxes joined by two plus signs, and she taps three fruit that add to the number, then a different three. A pair that makes ten (such as 2 + 8, then 2 more) is the natural strategy. The same three in any order is "the same way", not a miss; the check with two fruit says "Tap a third fruit first" and is not a miss; a wrong total is a miss and the fruit stay to swap. After two misses the hint glows a pair that makes ten, then the third fruit, then the check. Taps 100+ units, a 696-unit row that fits 768 portrait.

**A times leaf (slice 5, level 7).** School only, last in the level order. Three leaves (plus, take away, times) sit in a row at a 140 pitch; fruit go up to 12 and the target is a composite number (6 to 24). Every tray holds a times way (both factors at least 2) and a way with another sign, and the round needs two different ways. Times is commutative: 3 × 4 and 4 × 3 are one way, while 2 × 2 is not the same way as 2 + 2. Found ways are written "3 × 4 = 12". The hint prefers a sign she has not used yet. The new voice lines (`fsums.times`, `fsums.start7`) have no generated clips yet and use device speech.

**A found way never holds the next ask (U7 fix batch 8, 2026-11-12).** At every level the way's line (`fsums.right*`) starts; after the fruit's hop (0.34 s), or level 5's basket flight (0.45 s), the boxes clear and input reopens while it plays, and the found sentence stays on screen. `fsums.again*` waits for the line or her first fruit, leaf or Check tap, and a guide tap meanwhile says it (`Game.sayWaitingAsk`). The last way's line is heard out before `fsums.done*`.

**Upright phones.** All seven levels keep the target and equation above one row of five or six fruit. Fruit and operation leaves have 110-unit targets and the check has a 120-unit target. At level 5 the collected pairs sit in a basket below the tray, with room beneath it for short-screen captions. Rotating keeps selected fruit in their boxes and collected fruit in the basket.

**Pet lesson at level 1 (2026-12-04, [pet lessons](../definitions/pet-lessons.md)).** The first tree opens with the pet starting from the bigger fruit of a way, counting on to the sign out loud, finding the fruit that fills the gap and reading the sum; the fruit go home. Then it boxes the bigger fruit of a different way and she finds the partner (a faded example). Show me how replays it. See why at levels 1 and 2: a wrong sum also says how far off it is and keeps the fruit that has a partner on the tree ("That is 2 too many. Keep the 6, and swap the 4 for a smaller fruit."). Lines are `fsumslesson.*`, device speech until rendered.

**Pet lessons at levels 4 and 6 (2026-12-06, [pet lessons](../definitions/pet-lessons.md)).** Level 4: the pet says the sign's sum as one amount, makes it with other fruit by counting on, and reads "3 + 3 = 2 + 4: equals means the same as"; then it boxes the first fruit of another way and she finishes. Level 6: the pet boxes two fruit that make ten, adds the third counting on from ten, then boxes two fruit of a different way and she finds the third. See why at 6 reads a wrong three the make-ten way. Both see-whys are skipped when she changes the boxes or a lesson starts while the miss line plays.
