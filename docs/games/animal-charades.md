# Animal Charades

<!-- generated: from src/games/animal-charades; edit the text below the end mark (npm run game-docs) -->

**ID:** `animal-charades` · **Land:** Barnyard · **Ages:** preschool–pre-K, grown-up · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** animal words, movement words, watching

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–3 |
| grown-up | 4 |

| Level | Plays like |
| --- | --- |
| 1 | Who is moving?: watch how it moves and name the animal. The pet or a friend acts; then, once, she acts for the pet |
| 2 | An animal with an action: watch how it moves and what it does, then find both |
| 3 | Four cards: watch how it moves and what it does; three animals do the same thing |
| 4 | Family charades: pick a card from your hand, act it out, and the others find it among all eighteen |

<!-- end generated -->

**Starts as:** the pet (or a friend on the same device) acts out an animal with a plain shape that hops, waddles, swishes, flaps, slides or stomps; she watches and taps the animal she thinks it is. A wrong card is a soft boing and "A duck waddles. Watch again!"; after two misses the right card glows. The animal then slides forward and moves its own way. Once, she can act for the pet, which guesses with *Yes!* and *Not yet*.

**Grows into:** level 2, *An animal with an action* ([definition](../definitions/animal-charades-action.md)): the shape moves like an animal, then eats a leaf, sleeps or plays with a ball; three cards each show an animal doing something, and she taps the one that is both. One wrong card is the right animal doing something else ("This frog is eating. Watch what it does!"), the other another animal doing the same thing ("A bear stomps. Watch how it moves!"). Then level 3, *Four cards* ([definition](../definitions/animal-charades-four.md), pre-K only, built 2026-12-09): four cards in one row, the right one, the same animal doing something else and two other animals doing the very same thing, so she picks one way of moving out of three. Then level 4, *Family charades* ([definition](../definitions/animal-charades-family.md), grown-up only, built 2026-12-09): the actor peeks at a private hand of three cards, picks one and acts it, and everyone else finds it on a board of all eighteen; alone, the pet acts and the grown-up finds it. Toddler and lap are not included until a phone has shown the guessing turn reads.

## Design notes

[Definition](../definitions/animal-charades.md). The pet's motion is a pure pose function in `motion.ts` (tested to be pairwise different), with a short pentatonic phrase per motion that never says a name. The two-person seat has a silent pictured Peek card with a closed-eye cue; nothing is spoken or played while it is open. A wrong card is a miss; the acting turn, Peek and the reveal never are. No camera, no microphone and no judging of anyone's acting. Whether a preschooler can tell hop from flap and swish from slide stays a phone playtest question.

Level 2 keeps level 1 exactly as it was: its seeded rounds are snapshotted in a test, and the action, its prop and the closed eyes only appear when a deal carries actions. Each card shows its action as a badge in its own corner (a leaf at the front, a moon above, a ball at the feet), so two cards with the same animal never look alike; whether the moon and closed eyes read as sleeping at card size on a phone is a playtest question. The definition's seeded shape colour is not built yet: the shape keeps its one colour.

Level 3 keeps levels 1 and 2 exactly as they were: both have their seeded rounds and the pet's guessing orders snapshotted in a test. Its 360 deals are the target, the same animal doing another action and two other animals doing the target's action, so every wrong card still matches exactly one clue and the two existing wrong-card lines cover all three; it adds no voice line. The four cards sit in one row (`charadesLayout(view, 4)`), about 166 units on a phone held upright and 107 on a 4:3 screen held sideways, and the layout tests run three and four cards on every view. The pet guesses all four dealt cards in one of the 24 orders of four when she acts. The ghost finger's choice is a pure `botCard` in `logic.ts`: at level 3 it first taps another animal doing the same thing, so the demonstration shows the motion clue this level stretches (level 2's demonstration still shows the action clue first). The glow still comes after two misses, when two cards are left.

Level 4 is its own round in `board.ts`, so levels 1–3's `game.ts` is unchanged apart from choosing it; the performance loop is the same code in both files. The board is all eighteen cards in a fixed order (a column per animal, a row per action, `boardDeal`), never shuffled. In the family seat the round has no target until the actor closes Peek on a lifted hand card, so nothing can be guessed, shown or glowed before then (`NO_TARGET`). A wrong card is classed against the target as the same animal (2 cards), the same action (5) or neither (10, the new "Watch both!" line). The hint after two misses glows the target's animal column, three cards, never the card itself; the pause sheet's Help does the same. Alone, the pet acts one seeded card of the eighteen, and *Swap* opens the hand so the grown-up picks a card and acts it; the pet guesses the three hand cards. The board keeps 100-unit cards in both orientations (the grown-up band's 64-unit allowance is not used, because guessers may be children); the stage shrinks instead. The family lines are slot-free and play as rendered clips (the `animal-charades` prefix in `scripts/voice-clips/clips.mjs`); every other line carries a slot and stays on device speech. Whether a table of grown-ups enjoys it, and whether the cards read from across a table, are phone playtest questions.
