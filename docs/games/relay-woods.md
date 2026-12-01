# Relay Woods

<!-- generated: from src/games/relay-woods; edit the text below the end mark (npm run game-docs) -->

**ID:** `relay-woods` · **Land:** Cozy Village · **Ages:** toddler–grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** connections, route-planning, comparing-hops

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1–2 |
| preschool | 1–4 |
| pre-K | 2–6 |
| school | 4–10 |
| grown-up | 10–12 |

| Level | Plays like |
| --- | --- |
| 1 | Pass it along — tap the next connected friend |
| 2 | Two ways — follow either connected route |
| 3 | Fallen log — find a clear path around a log |
| 4 | The short way — deliver with the fewest hops |
| 5 | In pieces — send three numbered pieces and put each in its numbered space |
| 6 | Lost piece — send the missing piece again |
| 7 | Did it get there? — a tick comes back for each piece; send the one without a tick |
| 8 | Postcard or envelope — friends on the way can read a postcard; send the surprise in an envelope |
| 9 | Whose lock? — lock a surprise with the receiver's open padlock, not your own |
| 10 | Keep everyone joined — add one path so a washed-out path never cuts a friend off |
| 11 | Who saw it? — ask friends one at a time until you know exactly who carried a postcard |
| 12 | Fewest new paths — build on dotted lines until no washed-out path cuts a friend off, with as few as you can |

<!-- end generated -->

**Starts as:** pass a picture along three connected friends

**Grows into:** either route, a visible log with retracing, then fewest hops; then a picture sent as three numbered pieces dragged into numbered spaces, then resending the piece a bird bumped into the pond, then resending the one piece whose tick never came back from behind a hill; then a hello and a surprise where friends on the way can read a postcard, so the surprise goes in an envelope, then locking the surprise with the receiver's padlock, not the pet's, then adding one path so no single washed-out path cuts a friend off, then asking friends who carried a postcard until the carriers are known (levels 12–13 follow, defined); optional picture Keep

**Upright on a phone (2026-11-19).** `layout()` in `logic.ts` was already pure; held upright (under 900 wide) the receiver's stump now sits at the view's centre plus 24 (it was 4 units off the right edge), and on views under 1,100 tall the two sides of a reflected graph squeeze (`cy = (h + 130) / 2`, `ry = (h - 510) / 2`) so no friend sits under Home, the request or the ribbon; taller views centre at `max(620, min(0.55h, 800))`. `upright.test.ts` covers levels 1–4, both graph shapes, both reflections and five-plus views. Sideways keeps its layout.

## Design notes

Tap a connected friend to pass an actual6×6 mosaic toward the waving receiver. Level1 has three friends in a line;2 offers two equal routes;3 places a visible log across one edge, with retracing back through the sender always possible;4 compares a two-hop route with a three- or four-hop route. Toddler1–2, preschool1–4, pre-K2–4, school4. Finite seeded graphs have3–6 carriers, all still reachable by clear paths. The sender is the customized companion; the receiver remains pictured in the request.

Every clear adjacent hop is allowed, including revisits. Level1 unjoined exploration is free; at2–4 deliberate unjoined taps count one miss. Crossing the visible log counts one miss, visiting that arm does not. At4 a longer arrival celebrates, compares actual/fewest hop ribbons, counts one miss, then retries the same graph and picture. Start over clears the walk for free and preserves errors/help. Help is capped at one per round, including automatic glow after two errors; BFS from the holder suggests a clear next friend or Start over when a shortest finish is no longer possible. Repeated Help can finish through ghost-finger inputs. Cancellation, outside releases, holder/busy/stale taps do not count. Down feedback is immediate, inside release commits one hop; reduced motion transfers immediately.

Flower, cake, kite, a captured-color toy-face portrait and a musical-note picture are five fixed bounded mosaics. One accepted delivery finishes through the shell once for one sticker and optional Keep in the existing shared picture slot; arrival alone changes no picture ownership. No tune recording, real contact, network access, mailbox, inventory, privacy/lock lesson or later levels. Voice, a level-scoped card and four public-input demos are included. Level4’s instructional demo shows one longer arrival/retry before its shortest route. Device speech/reach and child recognition/enjoyment remain open.

**Level 5 *In pieces* (2026-11-30).** The round's 6×6 mosaic is cut into three row-strip pieces numbered 1–3 (`pieces`), which leave the pet in a seeded shuffled order that is never 1-2-3. She routes each piece by the level-2 hop rule (revisits allowed, no fewest-hops rule, no log), then drags it from the receiver's stump into the space with its number in a three-space frame (`Relay.place`, `piecesLayout`; each space is 300×100 units). A wrong space is one miss and the card floats back; dropping off the frame is free and counts nothing. Help is one per round and glows the correct space. Start over returns the loaded piece to the pet. Bands now pre-K 2–5 and school 4–5. `upright.test.ts` covers level 5 on upright and sideways views.

**Level 6 *Lost piece* (2026-11-30).** The three pieces travel by themselves, one after another along alternating arms (`Relay.autoArrive`, `autoRoute`); the receiver puts each in its space. The second piece sent (`plan.lost`, fixed at round start) is bumped by a friendly passing bird into a pond between the arms, leaving a gap in the frame. Taps while the pieces travel count nothing. Then the pet's three copies become tap targets: a copy the receiver already has is one miss ("{friend} has that one already"); the missing one is routed by hand and dragged into the gap (`Relay.choose`, then the level 5 route and place). Help glows the missing copy while she chooses. A resize restarts the piece in flight from the pet. Bands then pre-K 2–6 and school 4–6.

**Level 7 *Did it get there?* (2026-11-30).** The receiver's frame is behind a hill; only the receiver's stump stays in view. A picture that cuts into four eligible quarters (cake, kite or portrait; `QUARTERED`) travels over the diamond only. The four pieces travel by themselves along alternating arms and go behind the hill; for each one the receiver gets, a tick flies back along its route to the pet's copy. The third piece sent (`plan.lost`, fixed at round start) goes behind the hill too, but no tick comes back. After the last tick, a quiet 1.5 s pause (the `waiting` phase; nothing ends and input counts nothing) opens choosing: a ticked copy is one miss, the unticked one is routed by hand, and its arrival (`settle` returns `ticked`; no drag at 7) sends its tick back and slides the hill aside on the whole picture. Help glows the unticked copy while she chooses. A resize drops ticks in flight and redraws every received piece's tick. Copies sit in a 2 × 2 grid in send order. Bands then pre-K 2–6 and school 4–7.

**Levels 8–9 *Postcard or envelope* and *Whose lock?* (2026-11-30).** Built from the [definition](../definitions/relay-woods-8-10.md). At 8 the request sign shows two messages in send order (seeded): a hello (a second, different picture) and the surprise (the round's picture, with a pink bow). For each in turn two 110 choice cards, a postcard and an envelope, wait while stump taps count nothing; she then routes it as at level 2 (either shape). Every carrier on the route (`Relay.carried()`, each once) shows a thought bubble, the picture for a postcard and a closed envelope otherwise, inside its arm toward the empty middle; the bubbles stay while the receiver answers. A surprise that arrives as a postcard is one miss at arrival: "everyone on the way saw", the envelope card bounces, and the same surprise waits to be wrapped again; a hello either way and a surprise in an envelope count nothing. At 9 (the diamond only) the surprise is in its envelope and two open padlocks wait in seeded order, the pet's colour with a smiling tag and the receiver's colour with a bunny-eared tag; the receiver holds a key of their colour. The receiver's padlock finishes; the pet's is one miss at arrival, and the envelope flies back along its route by itself (`returning`, input ignored; a resize brings it home at once) before she chooses again. Help glows the envelope for a surprise (the postcard for a hello) or the receiver's padlock, then the BFS next friend while routing; the ghost finger taps the same. Keep offers the surprise picture. Upright, levels 8–9 use `mailLayout`: `piecesLayout` without the frame, the two choices in one row above Start over and Help and the graph given the frame's height, so the bubbles fit inside the arms on the 768 × 1024 upright view too (sideways it is `piecesLayout` with its first two card places). Bands now school 4–10; level 10 is built (below). Levels 11–13, Relay Cases (who saw it, fewest new paths, two locks), with a `grownup` registration, are defined to follow level 10 ([definition](../definitions/relay-cases.md)).

**Level 10 *Keep everyone joined* (2026-12-01).** Built from the [definition](../definitions/relay-woods-8-10.md) with its own scene (`join.ts`, routed from `game.ts` `create()`), `Joiner` and `joinLayout` at the end of `logic.ts` (checked on every upright and sideways view), and `rainCloud`/`rainDrops` in `art.ts`. Three frozen boards; she taps two stumps to add one path, and every accepted answer is taken. Departures from the definition: the voice lines (`relay-woods.ten`, `pick-two`, `joined-already`, `cut-off`, `safe`, `join-hint`) carry slots (`{friend}`, `{n}`, `{friends}`, `{other}`), so they stay on device speech; a selected stump with no accepted partner glows itself and Help drops it, so help never points into a wrong path; the cloud sits low (44 above the path's middle) at 0.75 scale so it clears the end stumps; the spark is a burst of dots along the new path. An already-joined pair counts nothing, a wrong path counts one miss, Help glows the path that finishes.

**Level 11 *Who saw it?* (2026-12-01).** Built from the [definition](../definitions/relay-cases.md) (cases 11a, 11b) with its own scene (`ask.ts`, routed from `game.ts` `create()`), `Asker`, `askPar`, `bestAsks` and `askLayout` in `logic.ts` (layout checked on every upright and sideways view). She taps a friend (not the pet or receiver) to ask; the answer keeps the larger group of remaining candidate routes (a tie keeps *not me*), so the par is a true minimax. A first ask counts one; a repeat is free; an ask whose answer was already certain is wasted but never a miss. Nothing at this level is a miss. The receiver's stump asks nothing. Help glows a best friend to ask (`bestAsks`). This adds the `grownup` band (levels 10–11; `school` stays 4–10). Departures from the definition: every new voice line carries a `{friend}` slot ("{friend} says: I carried it!", "No way uses fewer asks, {friend} says.") so they stay on device speech, plus a `relay-woods.ask-hint` line; the how-to's blue-arrow line covers 1–10 with a Help line from 11. Levels 12 *Fewest new paths* and 13 *Two locks* are not built; `grownup` rises to 13 when 13 lands.
