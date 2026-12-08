# Truth Bridge

<!-- generated: from src/games/truth-bridge; edit the text below the end mark (npm run game-docs) -->

**ID:** `truth-bridge` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** checking that statements are consistent, deduction from one settled fact to the next

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–5 |

| Level | Plays like |
| --- | --- |
| 1 | Two at the gate: two islanders, one sentence each; mark who speaks straight and who is Topsy |
| 2 | Three on the bridge: three islanders, where one sentence’s result is needed to read another |
| 3 | Try it both ways: rule out a possible mark by seeing which sentence stops fitting |
| 4 | Which plank? Mark three islanders and work out which plank is sound from what they say |
| 5 | Either way: one speaks straight, one is Topsy, and one goes either way; mark who is who |

<!-- end generated -->

**Starts as:** (school, about 10 and up) two islanders at the gate each say one sentence; tap each to mark them Straight or Topsy until both sentences fit, then tap Cross.

**Grows into:** three islanders on the bridge (`school` stops here), then (grown-up) trying a mark to see what it would contradict, using what the islanders say to choose the sound plank, and finally one islander who goes either way (level 5, Either).

## Design notes

On Lantern Night a Topsy islander says the opposite of what is so, and everyone else speaks straight. A sentence fits when it is so and its speaker is marked Straight, or not so and its speaker is marked Topsy. Every board has exactly one marking where every sentence fits. The cast is Cat, Duck and Bear; the seeded board picks who appears and where they stand. Levels 1–2 open to the top of `school` (about 10 and up, direct deduction only, home stays Lantern Lake and Wonder Woods lists it by subject); levels 3–5 stay `grownup` only. A level 1 round is two boards: one where each sentence settles someone by itself, then one where the first result is needed to read the second. A level 2 round is one three-islander board of that chained kind. The boards are drawn from the 26 two-islander and 1,191 three-islander boards the rule tests count.

Tapping an islander cycles blank, Straight (an upright lantern) and Topsy (the lantern upside down); tapping a bubble repeats its sentence. Both are always free. Cross with a blank mark names the first unmarked islander, also free. Cross on a wrong complete marking shows and says the first sentence, in seat order, that does not fit, and counts one miss for each distinct wrong marking; the same marks again replay the explanation. Help, and the second counted miss, point to a sentence and the islander it settles, starting from the marks that are already right. A hint counts once until the marks change. When every sentence fits, the islanders cross in seat order, a lantern lights for each, and the round ends with one sticker.

Level 3 adds supposition hints: Help names a mark to try, the sentence that would stop fitting, and the mark that follows. Level 4 adds three tappable planks. Tap the selected plank again to clear it. Cross asks for a missing plank for free and counts a wrong complete combination of marks and plank once. The islanders take the chosen plank after every sentence fits. The solver keeps all remaining plank choices, so two separate rotten-plank clues can leave the sound one.

Level 5 adds a third kind, Either (Smullyan's normal): an Either islander's words always fit, true or false. The rule is one of each, so a board has one Straight, one Topsy and one Either islander. Each seat has 15 possible sentences (is / is not / I am, over the three kinds), and the pool is the 1,086 boards with exactly one solution and no supposition needed (3,375 patterns, 1,182 unique solutions, 96 needing one supposition, none flat). Tapping cycles blank, Straight, Topsy, Either, blank at level 5 only; levels 1–4 keep the two marks. Cross on a complete marking that is not one of each is a `need-one-each` miss: counted once per distinct marking, with a boing and the rule spoken. The Either lantern hangs sideways. Help walks every board in at most three steps (a 64-state walk over all 1,086 boards passes).

Level 5's voice lines use the unrendered `eitherway.*` prefix (start, miss.one-each, s.*, miss.*, hint.*), because `bridge` is a rendered clip prefix and cloud sessions cannot render Kokoro clips; a sentence whose text already has a clip still plays it, since clips are found by text. The voice pass in READY renames them to `bridge.*` and renders the clips.

Every sentence, miss explanation and hint is a whole spoken line with a rendered clip. The script enumerates the lines the pools can ask for, including the current cast order. [Definition](../definitions/truth-bridge.md)
