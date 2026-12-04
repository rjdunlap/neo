# Pack & Unpack

<!-- generated: from src/games/pack-unpack; edit the text below the end mark (npm run game-docs) -->

**ID:** `pack-unpack` · **Land:** Story Grove · **Ages:** school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** adding the word parts UN (the opposite) and RE (again) to PACK, planning a delivery in order, one action at each stop, changing the plan after watching what each card does

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Pack, then unpack |
| 2 | Pick up and drop off |
| 3 | Pack it again |

<!-- end generated -->

**Starts as:** a little cart with one crate at the start of a road, a stall with goods and a friend thinking of what it wants. She taps the PACK stamp and a stop to put a card there, taps UN and a PACK card to make UNPACK (each card shows a tiny crate with an arrow in or out), then taps Go and watches the cart drive: PACK fills the crate at the stall, UNPACK empties it for the friend.

**Grows into:** three levels at school, two roads each: two stops with PACK and UN (1); three or four stops, still PACK and UN, where each card goes decides who gets what, two pick-ups for one picnic or a drop-off between two pick-ups (2); and RE with a bumpy bridge, where a market's two goods go to two friends, so what came out for the first friend must be repacked before the bridge or it falls off (3).

## Design notes

- The eighth of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)). The question for the phone playtest is whether players revise the plan after seeing what a word part does: UN takes things out, RE puts them back.
- The word parts are stamps, not letters: UN and RE go only onto a PACK card, so the word is always PACK, UNPACK or REPACK, with the part in its own colour (blue UN, purple RE). Each card previews its effect (an arrow into the crate, out of it, or curling back in), which is the "preview" the proposal asks for at school.
- The trip is pure rules (`runTrip` in `logic.ts`): PACK puts a stall's goods in the crate; UNPACK takes everything out, a friend takes only what it wants, and the rest lies loose; REPACK puts the loose things back; anything loose falls off at the bridge. Each board has exactly one plan that delivers (checked over every plan in `logic.test.ts`).
- Go always runs. The cart stops at the first stop where something goes wrong, says why ("The crate is empty, so there is nothing to unpack."), and rolls back with every card kept. A trip that stops at a stop holding a card is one miss, with a boing; every second miss lights the next step and counts a hint (`progress/coach.ts`). Show a hint counts one. A trip that stops at a stop with no card yet (including goods falling off a bridge with no card), a word part tapped on an empty stop, picking or putting down a stamp, and changing or taking off a card are free.
- With no stamp in hand, tapping a card says it; a second tap takes its word part off, then the card. A picked stamp stays in hand until tapped again, so several stops can be stamped in a row.
- The hint and the ghost finger work through the stops in order, stamping PACK and then the word part where it is needed, then tap Go (`nextMove`).
- Departures from the [proposal](../IDEAS.md#word-and-arcade-hybrids), for the playtest to judge: one verb (PACK) carries both word parts rather than several verbs, and the stops' order is fixed, so the plan is which card goes at each stop rather than reordering the stops.
- Upright, the stops grow into the phone's height with their cards under them and the stamps and Go below; sideways the rows sit right of Home and the button row moves clear of the guide. Lines use the unrendered `pack-unpack.*` prefix and stay on device speech; spoken words are passed in lower case.
- Left for later: a grown-up rung where the same actions in a different order change what arrives ([proposal](../IDEAS.md#word-and-arcade-hybrids); defined as [level 4, *Which way round*](../definitions/pack-unpack-grownup.md), not built), and more verbs for the word parts (LOCK, TIE, ZIP).
