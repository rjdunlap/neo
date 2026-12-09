# Animal Charades

<!-- generated: from src/games/animal-charades; edit the text below the end mark (npm run game-docs) -->

**ID:** `animal-charades` · **Land:** Barnyard · **Ages:** preschool–pre-K · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** animal words, movement words, watching

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | Who is moving?: watch how it moves and name the animal. The pet or a friend acts; then, once, she acts for the pet |
| 2 | An animal with an action: watch how it moves and what it does, then find both |

<!-- end generated -->

**Starts as:** the pet (or a friend on the same device) acts out an animal with a plain shape that hops, waddles, swishes, flaps, slides or stomps; she watches and taps the animal she thinks it is. A wrong card is a soft boing and "A duck waddles. Watch again!"; after two misses the right card glows. The animal then slides forward and moves its own way. Once, she can act for the pet, which guesses with *Yes!* and *Not yet*.

**Grows into:** level 2, *An animal with an action* ([definition](../definitions/animal-charades-action.md)): the shape moves like an animal, then eats a leaf, sleeps or plays with a ball; three cards each show an animal doing something, and she taps the one that is both. One wrong card is the right animal doing something else ("This frog is eating. Watch what it does!"), the other another animal doing the same thing ("A bear stomps. Watch how it moves!"). Then level 3, *Four cards* ([definition](../definitions/animal-charades-four.md), pre-K only, not built yet): four cards in one row, the right one, the same animal doing something else and two other animals doing the very same thing, so she picks one way of moving out of three. A grown-up family mode is a separate later definition. Toddler and lap are not included until a phone has shown the guessing turn reads.

## Design notes

[Definition](../definitions/animal-charades.md). The pet's motion is a pure pose function in `motion.ts` (tested to be pairwise different), with a short pentatonic phrase per motion that never says a name. The two-person seat has a silent pictured Peek card with a closed-eye cue; nothing is spoken or played while it is open. A wrong card is a miss; the acting turn, Peek and the reveal never are. No camera, no microphone and no judging of anyone's acting. Whether a preschooler can tell hop from flap and swish from slide stays a phone playtest question.

Level 2 keeps level 1 exactly as it was: its seeded rounds are snapshotted in a test, and the action, its prop and the closed eyes only appear when a deal carries actions. Each card shows its action as a badge in its own corner (a leaf at the front, a moon above, a ball at the feet), so two cards with the same animal never look alike; whether the moon and closed eyes read as sleeping at card size on a phone is a playtest question. The definition's seeded shape colour is not built yet: the shape keeps its one colour.
