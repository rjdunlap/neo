# Lift Rounds

<!-- generated: from src/games/lift-rounds; edit the text below the end mark (npm run game-docs) -->

**ID:** `lift-rounds` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Count the distance between stops above and below the water, across zero, Plan a route that delivers every rider in the fewest stops, a few seats at a time

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–5 |

| Level | Plays like |
| --- | --- |
| 1 | Two at a time: three riders, two seats; take everyone to their stop in as few stops as you can. |
| 2 | Who gets on first: four riders, three of them on one landing, and still only two seats. |
| 3 | Three seats: plan a route for six riders and make room for all of them. |
| 4 | Going my way: carry riders toward their stops and let off the nearest rider before going farther. |
| 5 | Step off to wait: a rider may get off to wait so a seat can be lent for a short trip. |

<!-- end generated -->

**Starts as:** Sea Lift's glass lift on the pier, stops from five above the water to five below, with three riders waiting on landings each holding their stop's tag and only two seats: tap landings to ride and riders to let them on, and every stop the lift travels counts on the meter.

**Grows into:** Choose who boards first at a busy landing, plan for six riders with three seats, then carry only riders headed the same way and stop for the nearest drop-off.

## Design notes

- The [definition](../definitions/lift-rounds.md) pairs distance on a number line below zero with route planning under a seat limit. Grown-ups only, in Lantern Lake's lake scene; Sea Lift levels 1–5 are the child's version of the same stops and distances.
- Two actions: tap a landing to ride there (the meter adds the distance, across the water too) and, at the lift's landing, tap a waiting rider to let them on if a seat is free. Riders get off by themselves at their stop. In levels 1–3 they can get off on the way. Riders on other landings are part of their landing, so tapping them sends the lift. A full car makes the rider shake their head, free.
- Level 4 fades landings that would take the lift away from or past an onboard rider's stop. A rider can board when a seat is free and all onboard riders are going the same way. The spoken ride cue names the direction and asks the player to let the nearest rider off first. Refusals leave the lift, riders and meter in place, and every round records zero misses. **Back** undoes the last action and **Start over** restores the case.
- **Help** lights the first action of a shortest finish (a bucket-queue search over positions that only tries rides to stops where something happens), with a spoken reason. One hint counts once per position; asking again replays it free. The ghost finger plays the same actions and waits while the lift moves.
- The finish compares the stops used with the fewest for the case. The comparison belongs to that round.
- The round seed selects level 3 from 48 checked cases. Regenerate the pool with `node scripts/lift-rounds-pool.mjs`. Levels 1, 2 and 4 draw from the seed until the case meets its definition. Every case has at most three riders waiting at a landing, which keeps each rider reachable as a separate tap target.
- Reuses Sea Lift's `STOPS`, `stopName`, `numeral`, `path` and `friendArt`; land friends wait above the water and sea friends below; below-water tags and landings carry a bubble mark so the minus sign is never the only cue. The unrendered `lift-rounds.*` lines use device speech and name each stop relative to the water.
- Upright on a phone the shaft runs down the middle at Sea Lift's pitch of 110 with landings 300 wide (three riders side by side); short captioned screens shrink the pitch to no less than 40. Sideways the shaft stands at the right with the bar, note and buttons in a column on the left.
