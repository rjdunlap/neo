# Word Herd

<!-- generated: from src/games/word-herd; edit the text below the end mark (npm run game-docs) -->

**ID:** `word-herd` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling the words CALL and WAIT from a rack of letters, reading which call does what, planning a path around rocks before calling, moving two herds at once, holding one with a WAIT while the other crosses

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4 |

| Level | Plays like |
| --- | --- |
| 1 | Call the herd around a rock |
| 2 | WAIT on a stump to stop halfway |
| 3 | Two rocks: walk first, then WAIT |
| 4 | Two herds: one waits while the other crosses |

<!-- end generated -->

**Starts as:** three sheep in a grassy pen with a bell on each side of the fence, a rock in the way and a red barn on the far side. She taps letter tiles to spell CALL in the tray (each letter is said and plays a rising note), then taps a bell, and the sheep walk toward that bell until a rock or the fence stops them, or they walk into the barn.

**Grows into:** three levels at school, two pens each: two CALLs around one rock, either way round (1); a pen where the sheep would always walk past the barn, so she spells WAIT, sets it on a stump and the sheep stop there before the last CALL (2); and a pen with two rocks where the sheep must walk somewhere first before a WAIT can help, one with a second stump that does not (3). At grown-up, level 4 has two herds, white and brown, in the same pen: both walk on every CALL and stop each other, so she uses a WAIT to hold one herd while the other crosses, with only one WAIT standing at a time.

## Design notes

- The fifth of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)). The question for the phone playtest is whether players use the layout to choose a call: which bell, and where a WAIT has to stand.
- The word she spells is the command itself (CALL pulls the herd toward a bell, WAIT holds it on a stump), unlike Word Trails and Word Hop, where the words are places. The rack also holds letters no call uses (T and B), so reading what the tray spells matters.
- The proposal's single shared A is not kept at school: both calls are spelled one at a time from the same rack and the letters come back after each call, so there is no letter to save. Letter scarcity between two calls, and WAIT holding one group while another crosses, are left for a grown-up rung.
- A letter that no call goes on with is one miss, with a boing and a spoken hint ("T does not come next. Spell call or wait."); every second miss lights the next step and counts a hint (`progress/coach.ts`). Show a hint counts one. A bell tapped before CALL is spelled, a bell with a rock or the fence right there (nothing moves and the call stays in the tray), a walk the long way round, a WAIT that does not help and any undo are all free.
- The back arrow takes the last letter out of the tray; with the tray empty it undoes the last move: the sheep walk back, and a WAIT the walk used up is put back on its stump.
- The sheep move only when she taps a bell, a cell at a time, and never on a timer.
- Rules, pens, the solver (fewest moves to the barn, breadth-first) and hints are in `logic.ts` (`HerdRound`, `walk`, `solve`, `nextMove`). The hint and the ghost finger follow a fewest-moves way from wherever the herd stands, taking a letter off first when the tray spells something that way does not need.
- Upright, the pen fills the top of the screen, with the tray beside the bottom bell, the back arrow at the right and the rack below. Sideways, the back arrow, tray and rack (three tiles a row) sit in a column right of the pen.
- Lines use the unrendered `word-herd.*` prefix and stay on device speech. Calls are written in lower case in the lines so speech says the word rather than spelling it.
- The grown-up rung (level 4, added 2026-12-03): two herds and one barn. On a CALL the herd nearer the bell walks first and each herd stops the other like a rock; a herd in the barn is inside and stops nothing, and the round ends when both are in. A WAIT stops the first herd to reach its stump while the other walks on. The rack is exactly C A L L W A I T, and a standing WAIT keeps its four tiles (shown used) until a herd stops on it or the back arrow takes it off, so only one WAIT stands at a time. Both pens were found by search and are tested to need that rule: with letters coming back after every call each would take fewer calls by standing two WAITs at once.
- Departure from the proposal: it had both calls share the rack's single A. With one A, no CALL could be spelled while a WAIT stands, so a WAIT could never hold one herd while the other crosses; the rack has two As and the scarcity is the tiles a standing WAIT keeps.
- A bell where every herd has a rock, the fence or the other herd right there moves nothing and is free, like a blocked bell at school. Level 4 lines (`word-herd.start.4`, `word-herd.blocked.herd`, `word-herd.onehome`) stay on device speech like the rest.
