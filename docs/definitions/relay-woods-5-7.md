# Relay Woods levels 5–7: pieces and reassembly (NC3 definition)

**Built:** level 5 (2026-11-30, branch `claude/nightly-relay-woods-5`); level 6 is being built on branch `claude/relay-woods-6-7` (claimed 2026-11-29), level 7 is still to build, so to build level 6 read “What she does” (rows 6 and 7) and reuse the level 5 piece model (`pieces`, `Relay.place`, `piecesLayout`).

Defined 2026-11-29, docs only, as the NC3 slice of the [networks and citizenship study](../deep-dives/subjects/networks-citizenship.md#build-slices-in-order), on top of the built [levels 1–4](relay-woods.md). Levels 5–7 reuse the graph, the hop tap, BFS help, the five mosaics and the shell finish in `src/games/relay-woods/`. One build batch, `relay-woods 2`.

## Why these rungs

At levels 1–4 one whole picture travels. Here a picture is **too big for one friend, so it travels in numbered pieces**, and the receiver puts them back together by number. Three ideas, one per level: pieces can arrive in any order, and the numbers say where each goes (5); the sender keeps a copy, so a lost piece can be sent again (6); when you cannot see the receiver, a tick coming back is how you know a piece got there (7). These are the packet, reassembly and acknowledgement ideas in the [CSTA 2017](https://csteachers.org/wp-content/uploads/2025/03/csta-k-12-computer-science-standards-revised.pdf) model that the NC2 review opened; that review also found the 2026 grade 3 boundary leaves packets to middle school, so the game speaks only of friends, pieces, numbers and ticks, never of the internet, data or devices, as at 1–4.

## Pieces

`pieces(creation, n)` cuts the round's 6×6 mosaic: **three** pieces are the row strips 1–2, 3–4 and 5–6, numbered 1–3 top to bottom; **four** are the 3×3 quarters, numbered 1–4 in reading order. A piece keeps its cells in local coordinates and is drawn as a 110-unit card with the cells and a large numeral.

**Eligibility rule** (a rule test, not a list): a picture may be cut into `n` pieces only if every piece has at least two cells and no two pieces of it have the same cells. Measured on the shipped rows: all five pictures pass at three (fewest cells: flower, cake, kite and tune each have a two-cell strip); at four, cake, kite and portrait pass, flower fails (a one-cell quarter) and tune fails (an empty quarter). So levels 5–6 draw from all five pictures and level 7 from cake, kite and portrait.

**The number decides where a piece goes, never the look.** Each piece has exactly one accepting slot, its own number. Two pieces that look alike (cake's lower quarters are shifted copies) are still told apart by number; no arrangement but 1→1, 2→2, 3→3 is accepted.

## What she does

Every level keeps the hop rule of level 2: any open walk delivers a piece, revisits allowed. **Level 4's fewest-hops rule does not carry forward**, and there is no log at 5–7. Graphs come from level 2's pool (the diamond or the six-node 3/3 ring) at 5 and 6, and the diamond only at 7.

| Level / grown-up description | What happens | Her decision |
| --- | --- | --- |
| 5 *In pieces* — send three numbered pieces and put each in its numbered space | The picture splits into three cards stacked on the pet in a **seeded shuffled order that is never 1, 2, 3** (five of the six orders). The top card is the one being sent; she routes it hop by hop. On arrival it waits on the receiver's stump and she **drags it into the matching space** of a three-space frame beside the receiver; then the next card is ready. | Which space, read from the number |
| 6 *Lost piece* — send the missing piece again | "Your pet keeps a copy of each piece." The three pieces **travel by themselves**, one after another, alternating arms, and the receiver puts each in its space. The **second piece sent** is bumped by a passing bird into the pond, drawn falling with a splash. The frame shows a gap. Input then opens: the pet's three copies are tap targets; she taps the missing one, routes it by hand and drags it into the gap. | Which piece is missing |
| 7 *Did it get there?* — a tick comes back for each piece; send the one without a tick | The receiver's frame is behind a hill (the receiver's stump stays visible and tappable). Four pieces travel by themselves; for each one that arrives, a tick flies back along its route to that piece's copy. The **third piece sent** goes behind the hill and no tick comes back. After the last tick and a quiet 1.5 s wait (not a timer: nothing ends), input opens. She taps the copy with no tick and routes it by hand; its tick comes back, the hill slides aside and the receiver holds up the whole picture. No drag at 7: the receiver assembles behind the hill. | Which piece to resend, from the ticks alone |

The lost piece (6) and the missing tick (7) are **fixed at round start** in the plan, not random during play, and always visible as an event; a loss is never her mistake and never a miss. Taps and drags while pieces travel by themselves, a tick flies, or the 1.5 s wait runs are ignored and never counted. Leaving early is always allowed and leaves nothing pending.

The study's tick row asked her to send all four by hand; making the first sends at 6–7 play out on their own keeps a phone round short and puts her hands on the step those levels teach, the resend.

## Accounting, help and ending

| Phase | What counts one miss | Free |
| --- | --- | --- |
| Routing (5; resends at 6–7) | A deliberate tap on a friend with no path to the holder, as at 2–4 | Any open hop, revisits, Start over (returns the loaded piece to the pet) |
| Placing (5–6) | Dropping a piece on a space with another number, including a filled space; the piece wobbles back to the receiver's stump | Dropping off the frame, cancelling the drag, leaving the screen |
| Choosing a resend (6–7) | Tapping a copy the receiver already has (6: in a space; 7: ticked): "{friend} has that one already", and the copy stays | — |

**Help stays capped at one per round**, as at 1–4. The NC1 reason was "one route task"; the new reason is that the round still delivers one picture, and the shell's hint count is a "this round was helped" flag, so one assisted round never reads as two. Automatic help after two errors and the Help button set the same flag. The glow follows the phase: routing, the BFS next friend from the holder (`Relay.next`; at 5–7 a decreasing neighbour always exists, so it never says Start over); placing, the space with the waiting piece's number; choosing, the missing (6) or unticked (7) copy. Asking again runs the ghost finger to the end of the round (taps and drags through public input, never a direct finish).

The round finishes when every space is filled by its own piece (5–6) or every piece is ticked (7). `ctx.finish({ misses, hints, creation })` once, with a deep copy of the **whole** mosaic: Keep stays the existing optional picture slot; pieces are never saved, and a lost piece costs nothing.

## The model (changes to `logic.ts`)

- `NAMES` and `describeLevel` extend to 7 (the descriptions in the table above); `fixture` and `roundFor` take 5–7; `valid()` today rejects levels above 4 and must admit 5–7 with level 2's equal-route property (7: the diamond only), while keeping level 3's single log and level 4's unique-shortest checks to their own levels.
- `Relay.settle()`'s long-arrival grading and `next`'s Start over branch are keyed to `level === 4` and must stay there.
- The plan gains `pieces` (3 at 5–6, 4 at 7), `order` (the seeded send order; never identity at 5) and `lost` (6: `order[1]`; 7: `order[2]`; none at 5). Auto-sent pieces at 6–7 use the BFS route with the stable tie-break, alternating arms where the template has two.
- A small piece state beside `Relay`: per piece `waiting | travelling | arrived | placed | lost`, plus `ticked` at 7; a `place(piece, slot)` that returns `'placed' | 'wrong' | 'ignored'`; a `choose(piece)` for 6–7 that returns `'load' | 'have' | 'ignored'`. Routing a loaded piece reuses the existing hop rule.

**Bands after the build:** pre-K 2–6 and school 4–7; toddler 1–2 and preschool 1–4 stay. No level is renumbered and pins keep their meaning. Levels 8–10 (NC4) stay unregistered.

## Screen and controls

Targets: stumps 120, piece cards 110, the three spaces 300 × 100 each (a 300 × 300 frame of stacked strips, so the assembled picture reads whole), Start over and Help 130 × 100. Drags use `src/engine/drag.ts`; taps `onTap`. The pond (6), the bird, the hill (7), ticks and the flying pieces take no input.

**Candidate coordinates** (a probe, not the shipped `layout()`; levels 5–7 get their own layout function beside it):

- **Upright (768 wide, every height from the captioned 1,206 up):** graph top-anchored instead of centred, S at x = 128 and R at x = 688 on y = 440, arm rows at y = 290 and 590 (six-node carriers at x ≈ 315 and 501); the pet's cards or copies in a 2 × 2 grid at (100, 750), (225, 750), (100, 870), (225, 870), three pieces using the first three; the frame centred at x = 568 with spaces at y = 740, 840, 940; Start over and Help at the bottom as today.
- **Sideways (768 tall):** three cards in a column at x = 75 (y = 260, 380, 500), S at x = 200, the frame at x = w − 190 with spaces at y = 320, 420, 520, and R at min(w − 420, 840); arm rows at y = 280 and 560. At 7 (no frame) four cards sit in a 2 × 2 grid at (95, 300), (215, 300), (95, 420), (215, 420) with S at x = 340.

Measured with `uprightProblems` from `src/games/upright-check.ts` on the four upright views (phone, small, tall, captioned) and a 100-unit, no-overlap and keep-out check on 1024 × 768 and the two 844 × 390 phone-sideways views, levels 5 (both templates) and 7 (diamond): no problems. On 1024 × 768 the six-node carriers end up 135 apart, the tightest fit. The probe left out the request sign and any reflection of the arms; the build's `upright.test.ts` must add the sign, both reflections, the hill and the frame, and lay out every template at every view.

## Speech (`voice.ts`)

| Line id | Words |
| --- | --- |
| `relay-woods.five` | "This picture is big, so friends carry it in pieces. Send each piece to {friend}." |
| `relay-woods.place` | "Match the number. Drag piece {n} to its space." |
| `relay-woods.wrong-space` | "That space is for piece {m}. This is piece {n}." |
| `relay-woods.space-hint` | "Piece {n} goes in space {n}." |
| `relay-woods.six` | "Your pet keeps a copy of each piece. Watch them go to {friend}." |
| `relay-woods.lost` | "Splash! A bird bumped a piece into the pond." |
| `relay-woods.resend` | "{friend} has a gap. Send the missing piece again." |
| `relay-woods.have` | "{friend} has that one already." |
| `relay-woods.seven` | "{friend} is behind the hill. A tick comes back for each piece that gets there." |
| `relay-woods.no-tick` | "One tick didn't come back. Which piece should we send again?" |
| `relay-woods.whole` | "{friend} has all the pieces!" (slotted at the build, so it stays on device speech with no clip to render) |

`ctx.instruct` holds the phase's repeatable line (`five`/`place` at 5, `resend` at 6, `no-tick` at 7); the rest are `ctx.say`. The bird is a friendly accident, never a thief. Run `node scripts/content-barrels.mjs` after the voice and how-to edits.

## How-to card and ghost finger

How-to steps scoped `from: 5`: 5 "Send each piece along a path, then drag it to the space with its number."; 6 "The pieces go by themselves. One falls in the pond: tap its copy, send it, and put it in the gap."; 7 "Watch the ticks come back. Send the piece that has no tick." Finish lines: 5–6 "Every space holds its own piece."; 7 "Every piece has a tick." The note adds that a lost piece is never her mistake.

`autotouch()` reads the phase: waiting on auto-play, it returns nothing; routing, it taps the BFS next friend; placing, it returns a `TouchIntent` drag from the waiting card to its space (as Story Steps' bot drags); choosing, it taps the missing or unticked copy. It recomputes positions after a resize and never mutates state. `destroy()` cancels auto-play, flights, ticks, the 1.5 s wait and drag handles through scene-owned timing.

## Rule tests (`logic.test.ts`)

The eligibility rule over all five pictures at three and four pieces (the counts above), and that `roundFor` at 7 only draws eligible pictures; pieces cover the mosaic exactly, with no cell lost or doubled; level 5's send order is never identity over many seeds; `valid()` admits the 5–7 templates and rejects a log or a level 4 template at 5–7; exactly one lost piece at 6 and one missing tick at 7, never the first sent; only the matching space accepts a piece and a filled space refuses one; `choose` rejects a held (6) or ticked (7) copy with one miss and accepts the missing one; hints stay at most one through every phase; the glow target in every reachable state is a valid next friend, the matching space, or the missing copy; ignored input during auto-play, ticks and the wait counts nothing; exactly-once finish with the whole mosaic.

## Check tier for the build

New interaction (the drag into spaces is new to this game): typecheck, rule tests, the extended `upright.test.ts`, one filtered `relaywoods` scripted play at 5 (one wrong space, one hint) and at 7 (one ticked resend), `fingerdemo` at 5 and 7, one portrait screenshot at 5, and `npm run build` (voice and how-to barrels change).

## Still later

Levels 8–10 (NC4: postcard or envelope, the lock, the extra path) and Relay Cases stay separate. The Mixed-Up Invitations story may be defined once 1–7 are built.
