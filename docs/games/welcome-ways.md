# Welcome Ways

<!-- generated: from src/games/welcome-ways; edit the text below the end mark (npm run game-docs) -->

**ID:** `welcome-ways` · **Land:** Tinker Lab · **Ages:** toddler–grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** engineering design, testing and revision, considering different needs

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1–2 |
| preschool | 1–3 |
| pre-K | 2–4 |
| school | 3–8 |
| grown-up | 6–9 |

| Level | Plays like |
| --- | --- |
| 1 | Place a ramp for Roly |
| 2 | Try a step or a ramp |
| 3 | One entrance for Bunny and Roly |
| 4 | Two ramps and a wide door for Roly and Bear |
| 5 | Turn at the pond: ramps and a big landing for Roly and Bear |
| 6 | A rail and a perch: one entrance for Roly, Teeter and Duck |
| 7 | Fix it for Roly: change a working entrance for a new friend |
| 8 | Two doors, one pile: spend ramps where a friend needs them |
| 9 | Plaza Cases: a guest list and a plank pile |

<!-- end generated -->

**Starts as:** drag a wooden part, or tap part then socket, and Try the same entrance with every visitor

**Grows into:** levels 1–4: one ramp for Roly; step or ramp; Bunny then Roly; two ramps and a wide door for Bear; 5–7 (school): turn at the pond (small or big landing for Bear), a rail and a perch (Teeter, Duck), fix it for Roly; 8 (school): two doors, one pile of planks; 9 (grown-up): Plaza Cases, three frozen cases (picnic, birthday, rainy), a near and a far side strip, and the fewest planks. Try is always free; Show me repairs wrong parts, Undo restores one edit; in Tinker Lab

## Design notes

*Fictional toy engineering, in Tinker Lab.* Drag a wooden part into a rise/door socket, or tap a part then a socket, and tap Try. The same entrance carries every pictured friend, in order: level 1 one ramp for Roly; level 2 step or ramp; level 3 Bunny hops over either but Roly rolls only over a ramp; level 4 two ramps admit Roly and a wide door also admits Bear. Toddler 1–2, preschool 1–3, pre-K 2–4, school 3–8, grown-up 6–9. Levels 5–7 (school only): 5 *Turn at the pond*, a switchback board (lower ramp, a small or big landing corner, upper ramp, the fixed wide door) where Roly rolls and Bear needs the big landing (accepted: gentle, big, gentle); 6 *A rail and a perch*, two rises and a narrow door with near and far side strips taking a rail or a perch, where Teeter (a small pig) needs a rail on two ramps in a row and Duck needs a perch (two accepted designs); 7 *Fix it for Roly*, which starts as step, step with a near perch so Teeter and Duck already come in, and Roly needs the ramps; keeping the perch earns the praise line. When distances tie, the suggested repair prefers the accepted design that meets the stopped friend's need at its socket (level 7 with no sides: Duck stops at the near socket and the hint is a perch, not a rail). A failed Try pauses at the first blocking part with a spoken reason and a pulse; the next Try starts everybody outside again. Every building action and Try is free (misses always zero). Two identical stops since the last edit, or Show me, suggest a part and destination from the nearest accepted design; wrong installed pieces can be replaced. Each distinct socket/part repair counts once, including across Undo. Removing a selected part restores a gap; Undo restores the last building edit. Cancelled drags and invalid drops preserve the board. One successful parade finishes once through the shell, including after help. Level 8 (school only) *Two doors, one pile*: a plaza with two fixed doors (the house, wide; the bandstand, narrow), a shared trunk of two rises to a plaza landing and one branch rise per door; Roly and Bear go to the house and Bunny to the bandstand. A pictured pile of 13 planks (ramp 3, step 2, small landing 1, big landing 2) is the budget; the one accepted design spends the step on Bunny's bandstand branch. A Try that would go over the pile stops before anyone walks: the pile pulses and the line `wwplaza.over` plays (never a miss, no one is blamed); a hint after an over-pile stop always suggests a part that saves planks. A small landing still stops Bear on the walk. New lines use the `wwplaza.*` prefix (Kokoro clips since 2026-12-08, [PR #3026](https://github.com/rjdunlap/neo/pull/3026)). The ghost finger demonstrates the step/Roly and narrow-door/Bear revisions, then the pond landing, rail and perch and Roly repairs at levels 5–7. No saved construction or later parts, human disability representation or practical building advice. [Rules and scope](../definitions/welcome-ways.md).

**Level 9, Plaza Cases (PR #2550).** Three frozen cases (picnic, birthday, rainy), picked by the seeded rng exactly as in the definition's table. Departure from the proposed geometry: the near and far side strips are drawn stacked above the bridge, not below the trunk. Tray cells are 100 units at level 9 only, so six parts fit one row upright and one column sideways (sideways, Try moves to the end of the card row). Show me suggests taking a part out: it selects the socket so Out is ready and pulses Out. Lines `wwplaza.nine`, `hintTakeOut`, `hintSmall`, `fewest` and `fewer` sit under the `wwplaza.*` prefix (Kokoro clips since 2026-12-08, [PR #3026](https://github.com/rjdunlap/neo/pull/3026)); the closing line is said after the parade and does not delay the finish. The how-to card has a step for 9. The `grownup` band registers 6–9 (school stays 3–8); the registry and grown-up thumb tests put Welcome Ways at 50.8 px smallest, a socket.

<a id="grown-up-puzzles-couch-only"></a>
