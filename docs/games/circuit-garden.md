# Circuit Garden

<!-- generated: from src/games/circuit-garden; edit the text below the end mark (npm run game-docs) -->

**ID:** `circuit-garden` · **Land:** Tinker Lab · **Ages:** pre-K–grown-up · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** complete-circuit, cause-and-effect, observation

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1–3 |
| school | 1–5 |
| grown-up | 4–6 |

| Level | Plays like |
| --- | --- |
| 1 | A way back: join the return gap |
| 2 | A switch changes it: see the lantern on and off |
| 3 | Mend the lantern: fill both gaps, then check it lights |
| 4 | Two ways to switch: compare which lantern lights |
| 5 | Build for either friend: switch A or B lights the lantern |
| 6 | Find a useful test: which circuit is in the covered box |

<!-- end generated -->

**Starts as:** drag a broad connector into the gap in a toy flower lantern's wire and watch the lantern light

**Grows into:** a switch that turns the lantern on and off (level 2); a lantern with both gaps to fill and then check (level 3); for school and grown-ups, comparing two lanterns with the same switches (level 4) and a two-branch workshop where switch A or switch B lights the lantern, checked against all four tests (level 5)

## Design notes

*Levels 1–3 · [definition](../definitions/circuit-garden.md) · energy/waves slice E2.* A toy flower lantern sits on a toy battery. Level 1 "A way back": the supply wire is drawn but the way back has a gap; she drags (or taps, then taps) one broad connector into it and the lantern lights; Undo takes back one step, Put back returns a piece to the tray, and Done is there once a lit state has been seen. Level 2 "A switch changes it": she taps the switch and watches the light go off and on; Done appears once both states have been seen, and she may finish on either. Level 3 "Mend the lantern": two empty bridges (supply P–L, return R–N) and two tray connectors; a magnifier Check button sits between Help and Done, and Done appears only after a correct Check of the current board (any real edit, Undo or removal clears it); an early Done points at Check. The lantern is plainly a manufactured toy, never a claim that a living flower runs on a battery.

Rules (`src/games/circuit-garden/logic.ts`): a terminal graph where the lamp lights when the positive side reaches one lamp terminal and the negative side the other with the lamp itself removed, and any positive-to-negative bypass is rejected. Ranges are pre-K 1–3, school 1–5 and grown-up 4–5.

Misses and help: no misses at levels 1–2. At level 3 a wrong Check is one miss each, with a boing, "There is a break…" and the named break (supply first) plus a red pulsing outline on that bridge; after two wrong Checks that bridge glows and counts as its help identity once. Show me (the hand button, also the pause sheet's hint) counts one hint per help identity (return, show-on, show-off); at level 3 it fills supply then return, then points at Check or Done without a new hint; with nothing new it only points at Done. Touch demonstration on the how-to card (`touchDemo`); challenge `noticing`; no off-screen suggestion, since practical electrical cards need a named reviewer. In Tinker Lab.

**Upright on a phone (2026-11-19).** `layout.ts` holds the placing as pure functions (`layoutFor`, `boardBottom`, `HALF`). The board is no longer fixed at y 235–545: `boardBottom(v)` = clamp(`v.h` − 530, 545, 1000), so on a tall phone it stretches down (the lamp end up to y 1,000) to meet the tray instead of floating above a gap. `upright.test.ts` covers levels 1–3, both board mirrorings and four views (phone, small, tall, captioned). Sideways is unchanged.

**Pet lesson (level 1; [pet lessons](../definitions/pet-lessons.md)).** Level 1 is the first level for both bands and where the loop idea starts, so its first round opens with her pet running a light round the real board (`loopPath` and `joinedOf` in `logic.ts`): out of the battery, along the wire, through the lantern, and stuck at the gap ("no way back, so the lantern stays off"); the pet carries the connector in and the light goes all the way round and back (lit), then it takes the piece out (off again). Pre-K (`guided`): "Now you! Give the lantern a way back", she drags (or taps, then taps) the piece into the gap, and the light runs round once more; a quiet board glows the gap. School (`explain`): the pet first names the rule (a loop out of one end of the battery, through the lantern and back to the other; any break stops it) and she finishes the loop. While it plays nothing is seen, ticked or counted (`started` is off), Undo, Put back, Help, Check, Done and the ghost finger wait, and the board goes back to empty for her turn. No new see-why: level 1 has no misses, and level 3's wrong Check already names and flashes the break. The `circuitlesson.*` lines use device speech until rendered.

**Level 4, *Two ways to switch* (2026-11-29; [lantern workshop definition](../definitions/circuit-garden-lantern-workshop.md#level-4-two-ways-to-switch), slice E5b).** Two prebuilt boards share switches A and B. Their order and the question (which lantern lights with either switch alone, or only with both closed) are seeded. One branch needs both switches closed. The other board gives each switch its own branch and shows the split and rejoin with junction dots. Each tap updates both lamps and records the results on one of four replay cards. The switches have tilted and flat levers, and rays mark a lit lamp. The replay cards use shape to show the switches and each lamp's result. Sideways they sit on the same row as the tools, below the short-phone caption bubble.

Choose a board, then Check. A Check without a choice or before seeing one switch closed alone is free. A wrong choice after that costs one miss and shows the A-only counterexample on both boards. After two misses the matching board glows, counting once as the same hint as asking for help with the choice. Asking for help before seeing a distinguishing state shows A alone and counts once on its own. A passing Check enables Done for one sticker. Changing the choice calls for another Check and replaying a switch state leaves the choice checked. The how-to demonstration closes A, chooses the matching board, Checks and finishes. Level 4 uses device speech for its `circuitws.*` lines and shares the switch drawing with level 5.

**Level 5, *Build for either friend* (2026-11-29; [lantern workshop definition](../definitions/circuit-garden-lantern-workshop.md), slice E5a).** A separate scene (`workshop-game.ts`, chosen in `game.ts`'s `create` for level 5) with its rules in `workshop.ts` and its placing in `workshopLayout` (`layout.ts`). The battery sits left and the lantern right; between them the supply splits at a junction dot into a top and a bottom branch of two sockets each and rejoins before the lamp, with the return wire drawn along the bottom. She drags (or taps, then taps) switch A, switch B and two plain wires into the sockets; a piece dropped on another swaps them, Undo takes back one move and Put back returns a selected piece. The four tests (both open, A alone, B alone, both closed) are a row of pills above the board held upright and a column at the right sideways: each shows the two switches open or closed and the lantern wanted, and tapping one sets the switches, never a miss. Switch pieces draw their lever flat when closed and tilted when open; a lit lantern outlines the trunk and only the branch that carries the loop. The magnifier runs all four tests in order and marks each pill with a tick or a cross. A wrong Check is the only miss: the board jumps to the first failing test, that pill and the cause pulse (the branch of two plain wires for *always on*; the other, open switch for *series*; the empty socket for a gap; the tray place of a switch not yet on the board) and the pet says which, with A and B variants (`circuitws.*`). After two wrong Checks the next helpful edit glows; Help carries it (`nextWorkshopEdit`: toward the closest of the eight working boards, never moving a piece that already fits), each counted once by the number of sockets left to change. Done waits on a passing Check, which any edit clears. The ghost finger builds A, a wire, B, a wire, then Checks and finishes. Same 100-unit targets for school and grown-ups, checked upright on four views and sideways in `upright.test.ts`.

Deviations from the definition: the two plain wires are the same kind to the rules, so "all eight parallel routings" counts arrangements by kind (with W1 and W2 told apart there are sixteen, all accepted); levels 1–3 keep their clamping `planFor` and the workshop levels are named by `levelName`, rather than one `PLANS.find`; the spoken fault lines are `missing-a/b`, `series-a/b`, `gap-a/b` and `always-on` for level 5. Level 6 (E5c) is queued.
