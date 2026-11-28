# Pattern Train

<!-- generated: from src/games/pattern-train; edit the text below the end mark (npm run game-docs) -->

**ID:** `pattern-train` · **Land:** Puzzle Peaks · **Ages:** preschool–school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** patterns, sequencing, listening

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–6 |
| pre-K | 3–9 |
| school | 8–21 |

| Level | Plays like |
| --- | --- |
| 1 | AB: alternate two shapes |
| 2 | AAB: two of one, then another |
| 3 | ABB: one, then two of another |
| 4 | ABC: repeat three shapes |
| 5 | Continue a pattern of animals |
| 6 | Find the missing car in the middle |
| 7 | Listen and continue two bell notes |
| 8 | Listen and continue three bell notes |
| 9 | Fill two cars in an AAB pattern |
| 10 | Count the cars in the tunnel |
| 11 | Color and shape on their own cycles |
| 12 | Count numbered cars by 2, 5, or 10 |
| 13 | Find the car that does not belong |
| 14 | Find the wrong car and fix the train |
| 15 | Find the row with the same pattern in new pieces |
| 16 | Build the same pattern in new pieces |
| 17 | Make your own pattern and watch it go round |
| 18 | Stairs: stacks that grow by one |
| 19 | Up and down: stacks that step by one or two |
| 20 | Start anywhere: numbered cars that do not start at the step |
| 21 | Add three, add four: find the rule, then the next number |

<!-- end generated -->

**Starts as:** AB patterns

**Grows into:** AAB, ABB, ABC, animals, missing cars, bells, two gaps, a tunnel of hidden cars, color and shape on their own cycles, counting by 2, 5 or 10, the car that does not belong, fixing a swapped car, the same pattern in new pieces (pick the row, build it), a pattern she makes herself, stacks of counters that grow by one or step up or down, and numbered cars that start anywhere

## Design notes

On a phone held upright, levels 8–21 play (`uprightLevels`; the preschool and pre-K levels below 8 do not yet). Level 10's tunnel arch is a 100-unit target (`TUNNEL_SIZE` in `logic.ts`), wide in every view; tapping it says the hidden-car count again.

Level 18 (Stairs) is a counter-stack train: four cars hold one more counter each (starting at 1 to 4), drawn as a five-frame (two rows of five rings, filled row one first) so a stack is seen, not only counted; she taps which of three stacks goes in the glowing car (the answer, the same as the last car, and one too many, in a shuffled order; nine counters at most). Tapping a car says its count, and after two misses the train counts each car aloud. It is school only for now.

Level 19 (Up and down) reuses the stack car and lets the step be one or two, up or down (stacks 1 to 10, so the five-frame's two full rows): the four cars show the step and she taps the stack for the glowing car among the answer, the step the other way and one off the answer. Its spoken reason says the step ("two fewer each time: 9, 7, 5, 3, 1!"); the first descending pattern in the game. The ladder now ends at 19; level 20 (Start anywhere) is next.

Level 20 (Start anywhere) is the level 12 numbered train with a first car that is not a multiple of the step (13, 15, 17, 19 by twos; steps 2, 3, 4, 5 and 10, values to 100), six cars and the empty car any car after the first. The wrong numbers are two of: the car before, that car plus one (the common error), the answer one too big or too small, and the car after the answer; so the answer is sometimes the smallest and sometimes the largest. The how-to and spoken reason ("They count by 2: 13, 15, 17, 19!") are the level 12 ones.

Level 21 (Add three, add four) asks for the rule before the number ([definition](../definitions/pattern-train-add-three-add-four.md)). Six numbered cars add 3 or 4 from a start of 1 to 20 (values under 41), the last car empty. The three choice tiles first show jump chips (+3 and +4 every round, plus 2 or 5), each under a small hop arc; a wrong chip is a miss with "count on from one car to the next", and after two the right chip glows and the first hop arc counts on across the first gap ("From 4: 5, 6, 7. That is 3 more!"). The right chip draws a marked hop over every gap (dashed onto the empty car), and the tiles turn into numbers: the answer, the last car plus the other step (always one off) and one of the car before, one step too far or one off the other way. A wrong number says "add 3 to 13". Misses add up over both questions and each question can give one hint (at most two). The couch bot and the ghost finger pick the chip, then the number.

Advances from AB through AAB/ABB and ABC, animal patterns, missing middle cars, bell patterns, and two-car gaps. The three school follow-ons ask for the car that comes out of a tunnel of hidden cars, then follow color and shape on their own cycles (the color alternates while the shape holds for two cars, so the pair repeats every four; four choices are every mix of the two colors and two shapes, and a wrong pick says whether the color or the shape was right), then count numbered cars by 2, 5 or 10. Two spot-the-mistake levels follow: 13 (an extra car has crept into an AB train; tap it and it hops off) and 14 (one car of a nine-car ABC train shows a wrong piece; tap it, then choose the piece that belongs). Two levels then ask about structure rather than the next car: 15 (a model train of shapes on top and three rows of animals below; tap the row that repeats the same way, the other rows repeat other units) and 16 (build it: fill an empty train from a tray of three animals so cars that match on top match below and cars that differ differ; any animals that keep that structure are right, and each placed car lights its partners on the model). Tapping a car that fits is a gentle miss with a reason, and two misses glow the wrong car and read the train; on level 14 the tap and the choice are each their own question. Bell choices can be auditioned before confirming; tapping a shown car is always free exploration. A train shows two full repeats and then runs on part of the way into the next, so the empty car can be any place in the repeat (not always a copy of the first car); level 6's gap sits in either repeat. Numbered trains start off the step (such as 14, 16, 18…), may hide a middle car, and offer the answer among near misses (a step back, a step on, one off) in a shuffled order. Each shape round is made of shapes, fruit or flowers, and each animal round of one of four animal trios; a tapped animal car makes its own voice. After two misses the right choice glows and the train reads itself (each car lights and sounds in turn, then the repeating unit hops once). Level 11 draws two of five colors and two of three shapes each round, and its empty car is anywhere after the first. Level 10 shows two repeats, then a tunnel with a dot for each of 4 to 7 hidden cars (tap it to hear the count); she keeps the pattern going through them and picks the car that comes out, and after two misses the hidden cars roll through one by one.

**Says why at the end (2026-11-21).** The answer that ends a round at levels 1–14 and 18–21 is followed by one spoken line of the rule: the unit once, the bells by pitch, a numbered train's step, both cycles of a color-and-shape train, or the extra car named and the train without it (`patternSaid` in `logic.ts`). Levels 15–17 do not. The lines have slots, so they use device speech.

**The pet's lesson (2026-11-28, [pet lessons](../definitions/pet-lessons.md)).** The level preschool starts on (1, AB) and the one pre-K starts on (3, ABB) open with a `guided` lesson on the round's own train: the pet reads it aloud, each car hopping, sounding and named ("circle", "square"), then the repeating part hops together ("Circle, square. That part comes again, over and over!"). Then she reads the first two repeats with the pet by tapping the cars in order, each named as she taps; a car out of order only sounds, and six quiet seconds glow the next car. The empty car is never filled by the lesson: "Now you try! What comes in the empty car?" hands over to the round. Preschool, who reach level 3 later, do not hear it again there; "Show me how" plays it at either level. School starts on the bell trains and has no lesson; the best `explain` candidate is level 18 (stairs, one more each time). See why was left as it is: the second miss already reads the train aloud and hops the repeating part. The `patternlesson.*` lines use device speech until rendered.
