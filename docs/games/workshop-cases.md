# Workshop Cases

<!-- generated: from src/games/workshop-cases; edit the text below the end mark (npm run game-docs) -->

**ID:** `workshop-cases` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** engineering design, reading a results table, criteria and constraints

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Socket clash: two winners need one socket; swap in a part that does both jobs |
| 2 | Low gate: combine the prototypes and swap out any part too tall for the gate |
| 3 | Fewest parts: combine features; a two-part cart exists on the bench |

<!-- end generated -->

**Starts as:** read three neighbors' tested prototype carts in a results table (a tick or cross for each of four conditions), then build one cart from a six-part workshop tray that passes all four; copying each condition's winner clashes on one socket, so she swaps in the part that does both jobs (school, about 10 and up, and grown-ups)

**Grows into:** the low gate, where any tall winner must give way to its low twin, then (grown-ups) cases where any passing cart counts and an optional comparison says whether it used the fewest parts

## Design notes

*Slice I4 (slice 6) of the [inventions study](../deep-dives/subjects/inventions.md#build-slices-in-order), [definition](../definitions/workshop-cases.md). Levels 1–3 built 2026-12-01.* Each case has three prototypes, four conditions (`bump`, `puddle`, `rain`, `dark`, or the low `gate`) and a six-part tray. Every part works only in its own socket (under, top or front); the flag works nowhere; the gate fails a cart holding any tall part in any socket. The table rows are derived from the prototypes by `evalCase`, never stored, so the table and the track cannot disagree. The six authored cases (1a–3b) and their passing designs are the definition's; the rule tests check the tables literally, enumerate every cart over each tray, and check that every naive copy (one winning part per socket, every choice tried when two collide) fails.

**Levels.** Level 1 *Socket clash* (school and grown-ups): two winners want one socket; the paddle wheels or the storm hood do both jobs. Level 2 *Low gate* (school and grown-ups): a complete copy is always stopped by the gate, so the big wheels, umbrella or paddle wheels give way to the roller belt, flat lid or float skids (tall parts carry a small arrow badge from level 2). Level 3 *Fewest parts* (grown-ups): any passing cart completes the round; a two-part cart exists, and after Give the pet says whether hers was the fewest or that two parts can do it too. No score.

**Controls.** Tap a prototype row to hear its parts (the row turns yellow). Tap a tray part to lift it, then a socket to put it there (a part already on the bench moves); tap a filled socket to take its part off. Try rolls a little cart along the four-condition track, a rising note per pass, with a wobble and a cross where it stops; the socket where the fix belongs pulses (for a job, where the nearest passing cart does it, so a part that is already right never pulses; at the gate, the tall part's). Give runs the same check as the answer. Building chose tap-to-place only (the definition allows dragging as well), and no dedicated arrow-key focus ring: keys and a pad reach the targets through the shell's pad pointer. Every target is at least 100 units, so school and grown-ups share one layout (`layout.ts`); on a 390 × 844 phone the smallest is 100 units, about 51 CSS pixels.

**Misses and help.** Inspecting, placing, Try and Start again are free. A failing Give counts one miss, once per different cart; giving the same failing cart again replays its cause free. After two counted misses the next helpful socket and part glow (one hint); after that, each new failing Give puts in the next helpful part (one hint each). The Hint button (and the pause sheet's Show a hint) puts in the next helpful part, one hint each time it changes the bench. Hints head for the nearest passing cart, keeping parts that are already right, and reach one in at most three steps from any cart. The ghost finger inspects the first prototype, builds the cart one helpful part at a time, tries it, then gives it; a demonstration always plays the level's authored first case.

**Words.** Lines are under `workshopcases.` (the title is `workshopcases.title`), outside the voice-clip `PREFIXES`, so device speech carries them and no clip is rendered. Nothing names a real invention or inventor. The cart, sockets, track tiles and nine familiar parts are Gadget Bench's drawings; the float skids, storm hood and splash prow are drawn in `art.ts`. Music is the quiet style. Home Lantern Lake (region `tinker-lab`), challenge logic.
