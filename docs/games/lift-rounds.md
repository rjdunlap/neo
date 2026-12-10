# Lift Rounds

<!-- generated: from src/games/lift-rounds; edit the text below the end mark (npm run game-docs) -->

**ID:** `lift-rounds` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Count the distance between stops above and below the water, across zero, Plan a route that delivers every rider in the fewest stops, a few seats at a time, At level 6 two lifts share the riders and one count of stops

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–6 |

| Level | Plays like |
| --- | --- |
| 1 | Two at a time: three riders, two seats; take everyone to their stop in as few stops as you can. |
| 2 | Who gets on first: four riders, three of them on one landing, and still only two seats. |
| 3 | Three seats: plan a route for six riders and make room for all of them. |
| 4 | Going my way: carry riders toward their stops and let off the nearest rider before going farther. |
| 5 | Step off to wait: a rider may get off to wait so a seat can be lent for a short trip. |
| 6 | Two lifts: two lifts share the riders and one trip meter; send each where it saves the most stops. |

<!-- end generated -->

**Starts as:** Sea Lift's glass lift on the pier, stops from five above the water to five below, with three riders waiting on landings each holding their stop's tag and only two seats: tap landings to ride and riders to let them on, and every stop the lift travels counts on the meter.

**Grows into:** Choose who boards first at a busy landing, plan for six riders with three seats, then carry riders headed the same way. Later, let a rider step off to wait and coordinate two lifts to deliver four riders with one shared trip meter.

## Design notes

- The [definition](../definitions/lift-rounds.md) pairs distance on a number line below zero with route planning under a seat limit. Grown-ups only, in Lantern Lake's lake scene; Sea Lift levels 1–5 are the child's version of the same stops and distances.
- Two actions: tap a landing to ride there (the meter adds the distance, across the water too) and, at the lift's landing, tap a waiting rider to let them on if a seat is free. Riders get off by themselves at their stop. In levels 1–3 they can get off on the way. Riders on other landings are part of their landing, so tapping them sends the lift. A full car makes the rider shake their head, free.
- Level 4 fades landings that would take the lift away from or past an onboard rider's stop. A rider can board when a seat is free and all onboard riders are going the same way. The spoken ride cue names the direction and asks the player to let the nearest rider off first. Refusals leave the lift, riders and meter in place, and every round records zero misses. **Back** undoes the last action and **Start over** restores the case.
- **Help** lights the first action of a shortest finish (a bucket-queue search over positions that only tries rides to stops where something happens), with a spoken reason. One hint counts once per position; asking again replays it free. The ghost finger plays the same actions and waits while the lift moves.
- The finish compares the stops used with the fewest for the case. The comparison belongs to that round.
- Level 5, *Step off to wait* ([definition](../definitions/lift-rounds-5.md)): with the lift at rest, a rider in the car is a tap target on their seat; tapping one steps them off onto the lift's landing to wait ("I'll wait here."), and tapping them there later lets them back on, both free. Stepping off at the water is refused, free, and said once a round. Help may light a rider in the car ("Let the rider for … wait here."). The car takes the three-seat width (168 units) and a landing's height, so its two seats are 70 units wide on the phone: 35.5 CSS pixels, at the grown-up minimum and under the comfortable thumb, because the car must fit between landings that each hold three riders. During a ride the riders are drawn inside the car as at levels 1–4.
- Build departures from the level 5 definition: the step-off option is a `stepOff` flag on the case (as `directional` is for level 4) rather than an argument to `solve`, so `fewest` and `hintFor` read it from the case; a rider who gets back on has their waiting stop reset to their own landing, so one position has one key. The how-to card is text, like levels 1–4's, with the ghost finger showing the step-off.
- Level 6, *Two lifts* ([definition](../definitions/lift-rounds-6.md)), starts two lifts with two seats each on opposite sides of the water. Choose **Left lift** or **Right lift**, then tap a landing to send it there. If waiting riders cover a landing that the other lift is already serving, the selected shaft shows a numbered arrow to send the selected lift there. A waiting rider takes a free seat in the selected lift if it is there, or in the other lift if it is the only one there. Boarding selects that lift. Both lifts add their travel to the same meter. Selecting a lift is free, **Back** selects the lift whose action it undid, and **Start over** selects the left lift again. Help names the lift aloud and lights the next action.
- On the 390 × 844 upright layout, the lift selectors and shared-landing arrow are 64 logical units high (32.5 CSS pixels). The waiting-rider hit areas are 36.9 CSS pixels wide. Both shafts fit around the staggered landings, which preserve three rider targets per landing.
- The round seed selects from 48 checked cases each at levels 3, 5 and 6. At level 5, stepping off saves at least two stops. At level 6, two lifts save at least two stops compared with a single four-seat lift starting at either lift's original stop. Regenerate the pool with `node scripts/lift-rounds-pool.mjs`. Levels 1, 2 and 4 draw from the seed until the case meets its definition. Every case has at most three riders waiting at a landing, which keeps each rider reachable as a separate tap target.
- Reuses Sea Lift's `STOPS`, `stopName`, `numeral`, `path` and `friendArt`; land friends wait above the water and sea friends below; below-water tags and landings carry a bubble mark so the minus sign is never the only cue. The unrendered `lift-rounds.*` lines use device speech and name each stop relative to the water.
- In levels 1–5, upright on a phone the shaft runs down the middle at Sea Lift's pitch of 110 with landings 300 wide (three riders side by side); short captioned screens shrink the pitch to no less than 40. Sideways the shaft stands at the right with the bar, note and buttons in a column on the left.
