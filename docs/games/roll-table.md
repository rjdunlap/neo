# Roll Table

<!-- generated: from src/games/roll-table; edit the text below the end mark (npm run game-docs) -->

**ID:** `roll-table` · **Land:** Tinker Lab · **Ages:** pre-K–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** forces, aiming, cause-and-effect

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1 |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Knock the pins down |
| 2 | Stop in the ring |
| 3 | Bump it in |

<!-- end generated -->

**Starts as:** pull back a ball on a wooden table and let go: it rolls the other way and clacks into a rack of six pins

**Grows into:** levels 1–3: knock the pins down (aim), slide three stones to rest in a ring (strength), then bump three coloured balls into corner pockets with the white (the angle of a hit) (level 1 for pre-K, 1–3 for school)

## Design notes

*After bowling, curling and pool; Tinker Lab; levels 1–3 built ([definition](../definitions/roll-table.md)).* A table seen from above, near end at the bottom upright and on the right sideways (the table is drawn turned a quarter so a full pull always fits behind the ball). She presses the ball, pulls back like a slingshot and lets go; a stretchy band shows the pull and a short dotted aim line shows only the direction, so strength is the thing she judges. Every roll is a free try: there is no score, frame, foul, timer or lost ball, and a short pull just gets "pull back a bit farther". Each roll leaves a faint dotted trail until the next.

The rules are in `logic.ts`: a handwritten fixed-step (1/120 s) top-down circle solver with constant rolling friction per level (lane 150, ice 560, cloth 240 units/s²), two contact passes in id order, cushions at restitution 0.6, a soft pit at the lane's far end and corner pockets. It is separate from Pond Merge's pile solver (definition decision 1). The step moves each body by its average velocity over the step, so a straight roll stops at exactly v² / 2·friction, which the hint and the spoken "harder"/"softer" rely on. A pin is down once it moved more than 6 units during a roll; down pins are swept and standing ones slide back to their spots. Level 2 picks a new ring for each stone from six authored spots (never the same twice running); level 3 starts with a near-straight target and then two cut shots.

**Differences from the definition, found by its own tests:** the pockets catch at radius **50**, not 40, and the cut spots need **15° to 23°**, not up to 40°: at radius 40 almost no target spot had a hint shot that still pots a degree off, which the forgiveness test requires, so the build widened the pocket and kept only spots that pass. The hint (a computed first guess, then a local grid of angles and pulls, at most 61 simulated rolls) knocks all six pins of every authored rack in one roll, so the hint player's worst case on level 1 is one roll, not the expected six.

Misses are always 0. The spoken line after a roll that gained nothing says which way to change: left or right on level 1 (from where the ball crossed the front pins' line), harder or softer on level 2 (from whether the stone went past the ring's centre; a side when the weight was right), and on level 3 softer (the white was potted), left or right (the white missed the target) or "hit it on the other side". Hints count one per press of the lightbulb (a pulsing ghost pull for the hint shot), and once per round when three rolls in a row gain nothing; a press during a roll is counted at once and its ghost shows when the table is ready. A finger dragged ahead of the ball is no pull (letting go there only gets the nudge). The two voice lines `intro` and `white-home` in the definition's list were left out: nothing says them. The ghost finger presses the ball and pulls back along the hint shot. Sound: a whoosh on the roll, a knock on each first contact, a clunk into a pocket or the pit, one pentatonic marimba step per pin down and a bell for a stone home or a ball potted.

Not yet: a younger entry (it waits on a phone playtest of the pull), and the idea row's turns, per-player bumpers and full racks, which belong to a later grown-up slice on the same solver.
