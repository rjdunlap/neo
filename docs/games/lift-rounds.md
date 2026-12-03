# Lift Rounds

<!-- generated: from src/games/lift-rounds; edit the text below the end mark (npm run game-docs) -->

**ID:** `lift-rounds` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Count the distance between stops above and below the water, across zero, Plan a route that delivers every rider in the fewest stops, a few seats at a time

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | Two at a time: three riders, two seats; take everyone to their stop in as few stops as you can. |
| 2 | Who gets on first: four riders, three of them on one landing, and still only two seats. |

<!-- end generated -->

**Starts as:** Sea Lift's glass lift on the pier, stops from five above the water to five below, with three riders waiting on landings each holding their stop's tag and only two seats: tap landings to ride and riders to let them on, and every stop the lift travels counts on the meter.

**Grows into:** Four riders with three on one landing (level 2), where which two get on first changes the route. Levels 3–4 (a third seat with a prebuilt case pool, and the *Going my way* rule) follow in batch `lift-rounds 2` of [the definition](../definitions/lift-rounds.md).

## Design notes

- Built from [the definition](../definitions/lift-rounds.md), batch `lift-rounds 1`: distance on a number line that goes below zero, and route planning under a seat limit. Grown-ups only, in Lantern Lake's lake scene; Sea Lift levels 1–5 are the child's version of the same stops and distances.
- Two actions: tap a landing to ride there (the meter adds the distance, across the water too) and, at the lift's landing, tap a waiting rider to let them on if a seat is free. Riders get off by themselves at their stop, on the way or at the landing. Riders on other landings are part of their landing, so tapping them sends the lift. A full car makes the rider shake their head, free.
- Nothing is ever wrong, so misses are always 0. **Back** takes the last ride (and its stops) or get-on away and **Start over** restores the case; both are free and uncounted.
- **Help** lights the first action of a shortest finish (a bucket-queue search over positions that only tries rides to stops where something happens), with a spoken reason. One hint counts once per position; asking again replays it free. The ghost finger plays the same actions and waits while the lift moves.
- The finish says the stops used and the fewest for the case, worked out once from the start; nothing is saved.
- Cases are drawn from the round's seed until they meet the level's row: level 1 three riders, fewest 8–20, at least two crossing the water, and the seats must matter; level 2 four riders with three on one landing, fewest 12–22, the choice of two there must matter, and the nearest-first plan must be longer than the fewest.
- Reuses Sea Lift's `STOPS`, `stopName`, `numeral`, `path` and `friendArt`; land friends wait above the water and sea friends below; below-water tags and landings carry a bubble mark so the minus sign is never the only cue. Voice lines use the unrendered `lift-rounds.*` prefix (the definition wrote `liftrounds.*`), so they stay on device speech with every stop slotted.
- Upright on a phone the shaft runs down the middle at Sea Lift's pitch of 110 with landings 300 wide (three riders side by side); short captioned screens shrink the pitch to no less than 40. Sideways the shaft stands at the right with the bar, note and buttons in a column on the left.
