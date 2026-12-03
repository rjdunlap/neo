# Word Hop

<!-- generated: from src/games/word-hop; edit the text below the end mark (npm run game-docs) -->

**ID:** `word-hop` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** reading three-letter words, changing one letter to make a new word, planning a route before hopping it, comparing routes to find the shortest

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4–6 |

| Level | Plays like |
| --- | --- |
| 1 | One letter at a time, with the next hops shown |
| 2 | Look ahead: one way stops short |
| 3 | A long climb with a rest ledge |
| 4 | Two ways up: one is shorter |
| 5 | A hop down can be the shortcut |
| 6 | Two parts, a short way in each |

<!-- end generated -->

**Starts as:** a frog on CAT at the foot of a climb of floating word platforms, and a friend waiting on DOG at the top. She taps platforms in order to plan the hops, each word changing just one letter of the one before (CAT, COT, DOT, DOG; the changed letter turns yellow), with the platforms one letter away shown pale green. Then she taps Jump once per hop, at her own pace.

**Grows into:** three levels at school, two climbs each: a short climb with the next hops shown (1); a longer climb without the preview, where one valid first hop (CAT to MAT, MAP, MOP) stops short of the friend, so it pays to look ahead (2); and a long climb in two parts with a rest ledge between them, planned one part at a time (3).

## Design notes

- The third of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)), to compare a word ladder with Word Trails' shared tile rack. The question for the phone playtest is whether players look ahead to see where a word change can take them.
- Platforms carry only reviewed everyday three-letter words, the list Word Trails also uses (`src/content/everyday-words.ts`). Any route of one-letter hops is accepted, however long.
- A tap on a word that changes two or more letters is one miss, with a boing and a spoken explanation ("cot to dig changes three letters"); every second miss lights the next hop and counts a hint (`progress/coach.ts`). Show a hint counts one. Hopping into a way that stops short is free: the frog says so and the back arrow hops it back.
- The back arrow takes the last planned hop off; with nothing planned it hops the frog back. Tapping a planned platform cuts the plan back to it. There is no undo across the rest ledge.
- Rules, boards, the solver and hints are in `logic.ts` (`HopRound`, `distances`, `nextMove`); the hint and the ghost finger follow a shortest way to the goal, taking a planned hop off first when it leaves that way.
- The climb goes up the screen in both orientations, with Jump and the back arrow below it when upright and beside it when sideways.
- Lines use the unrendered `word-hop.*` prefix and stay on device speech; spoken words are passed in lower case so speech says them rather than spelling them.
- Left for later: a grown-up rung with branches that land in different places and routes to the exit ([proposal](../IDEAS.md#word-and-arcade-hybrids)).
