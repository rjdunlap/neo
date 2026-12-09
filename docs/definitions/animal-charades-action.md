# Animal Charades, level 2: An animal with an action (definition)

Defined 2026-12-09 from the later levels the [Animal Charades definition](animal-charades.md#the-level) lists ("an animal with an action", the [movement study's](../deep-dives/subjects/movement-exercise.md) "later combine an animal with an action"). **Docs only:** no code or device evidence. It extends the built game ([game page](../games/animal-charades.md)) and keeps its six animals, six motions, motion player, seats, Peek card, act-it-out turn, miss and hint accounting, ghost finger and finish unless this page says otherwise.

**Fun action and purpose.** The pet's plain shape moves like an animal and then **does something**: it falls asleep, munches a berry, spins round or sneezes. Four cards sit in a little 2×2 grid: two animals, each shown doing two things. She watches and picks the card that matches **both** how it moved and what it did. The learning purpose is **holding two things in mind at once** (an animal *and* an action, the pre-K start of sorting by two attributes) and a first set of **action words** (sleeps, eats, spins, sneezes) beside the six movement words. A wrong card tells her which half she already has. No outcome claim beyond that, and no motor, fitness or social claim.

## Identity and overlap

Rechecked 2026-12-09 against the catalog and `git log origin/main`: no preschool round asks her to match a shown clue on two features at once. [Pet Says](../games/pet-says.md) has her copy actions and checks nothing; Peekaboo Barn, Who Am I? and Photo Safari find an animal by one clue; sorting games sort by one attribute per round. This stays in Animal Charades because the action (watch the pet act, point to who it is, then act for the pet) and the seats are the same; only the clue gains a second half and the cards become a 2×2 grid.

## Bands and ladder

| Level | Name (`describeLevel`) | What it is |
| --- | --- | --- |
| 1 | *Who is moving?* (built) | Three animals, one motion |
| 2 | *An animal with an action: watch how it moves and what it does, then pick the card with both* | Two animals × two actions on four cards; the pet moves, then acts |

`LEVELS` becomes `preschool: { min: 1, max: 2 }`, `prek: { min: 1, max: 2 }`. Preschool starts at 1 and steps up through `difficulty.ts` as usual; **pre-K starts at 2** (`entryLevels` for pre-K: `[2]`), because level 1 is one feature and pre-K already plays it fast. A four-animal round and a grown-up family mode stay later definitions; nothing beyond ID 2 is reserved.

## The model (`logic.ts`)

All integers and fixed tables; nothing is random except which round is dealt and the order of the grid's rows and columns.

- **Four actions, original and code-drawn**, `ACTIONS = ['sleep', 'eat', 'spin', 'sneeze']`, each with a verb `ACTS` (*sleeps*, *eats*, *spins*, *sneezes*), a small **badge** for the card (three stacked z's; a round berry with a bite out; a curved arrow round a dot; a little puff cloud) of at least 40 units in the card's lower-right corner, and a two-or-three-note phrase from `src/audio/notes.ts` (sleep: two slow falling notes; eat: three quick ticks on one note; spin: four rising notes; sneeze: two rising notes then a low pop). Sounds never say a word. A test checks the four ids, verbs and badges are distinct.
- **The performance** plays the animal's motion for `MOTION_SECONDS` (unchanged), a 0.5 s pause with one soft "then" chime, then the action for `ACTION_SECONDS = 2`: `actionPose(action, t)` in `motion.ts` returns the same `Pose` plus an optional prop (`sleep`: the shape sinks low and squashes wide, z's rise; `eat`: a berry beside it shrinks in three bites as the shape dips; `spin`: one full turn of `rot` on the spot; `sneeze`: the shape swells for 1 s, jerks back and a puff cloud pops). A test samples each action and checks they differ from each other and from every motion's pose at the same times (so a spin never reads as a waddle).
- **A round** deals two distinct animals and two distinct actions and one target card: `C(6,2) × C(4,2) × 4 = 15 × 6 × 4 = **360 rounds**` (`allDeals2()`, a test enumerates them). The four cards are the grid **rows = animals, columns = actions**, row-major (card `2r + c`). The seeded RNG picks the deal and swaps the two rows and the two columns, so each animal stays in one row and each action in one column: the grid's own structure is part of the help.
- **The phases** are level 1's: `guess` (four cards; *Again* replays motion, pause and action), `reveal` (the target slides forward and plays both halves once), then *Finish* or *Swap*.
- **Unlimited guesses**, as in level 1. A wrong card is a miss, dims and the voice names **what that card shares with the clue**: same animal, other action → *wrong-action*; same action, other animal → *wrong-animal*; neither (the diagonal card) → *wrong-both*. Any sequence of taps reaches `reveal` within four taps (three wrong cards at most).
- **The act-it-out turn (`Swap`, once):** she gets the **diagonal** card of the target (`actedCard2 = 3 − target`, other animal and other action, so the two turns differ) and shows it any way she likes. The pet guesses over all four cards in a fixed seeded order (`petOrder2(seed)`: one of four rotations of a seeded start, so it visits every card once) with *Yes!* and *Not yet*; after four it says "It was the {a} that {acts}!" and reveals. Nothing in this turn is a miss.
- **Two of us:** unchanged. The *Peek* card shows the target card's picture (animal and badge) with no speech and no sound, and the guesser looks at the actor, who now acts an animal and then a thing it does.
- **`hintAction(state)`** keeps level 1's rule: after `HINT_AFTER` (2) misses the target card glows and the performance replays; before that, `look`.

## Code traps the build must fix

Level 1 assumes three cards everywhere: `guess()` bounds `card > 2`; `Deal.animals` is a triple and `target` 0–2; `petOrder` returns triples and `actedCard` is `% 3`; `charadesLayout` places one row of three; `game.ts` builds three cards, stops the pet at `petIndex < 3` and plays only `pose(motion)`; `describeLevel` ignores the level; the sticker pins a pool animal (keep that: a level 2 sticker is still the animal). Make the deal and state level-aware (a `Deal2` with `animals: [a, b]`, `actions: [x, y]`, `target` 0–3 and a `cards` helper) rather than widening the level 1 types, so level 1's 60-round tests stay as they are.

## Screen, controls and layout

- **Upright:** the stage on top, the 2×2 grid under it, each card at least 100 units with a 14-unit gap; the group height becomes `stage + 40 + 2 × card + gap`, and the stage shrinks before a card drops under 100. **Landscape:** the stage on the left, the grid on the right half.
- A card shows the animal drawn at card size and its action badge in the corner; the two cards in a row share an animal, the two in a column share a badge.
- Buttons, seat chooser, corner pet and Peek card as level 1. A layout test at both bands and orientations: four cards and every button at least 100 units, nothing overlapping the stage or the corner pet.

## Speech (`voice.ts`)

Each line carries `{name}`, so all stay on device speech, like level 1's. `{a}` is an animal, `{acts}` the verb. No line says right, wrong, correct or mistake.

| Key | When | Line |
| --- | --- | --- |
| `animal-charades.ask-both` (instructed) | the guess begins | "Watch how it moves and what it does, {name}. Who is it?" |
| `animal-charades.wrong-action` | same animal, other action | "That {a} {acts}, {name}. Watch what it does!" |
| `animal-charades.wrong-animal` | same action, other animal | "That {a} {acts} too, {name}. Watch how it moves!" |
| `animal-charades.wrong-both` | the diagonal card | "A {a} that {acts}. Watch again, {name}!" |
| `animal-charades.reveal-both` | the reveal | "It was the {a} that {acts}, {name}!" |
| `animal-charades.show-me-both` | *Show me* | "Here it is, {name}. The {a} that {acts}." |
| `animal-charades.swap-both` | *Swap* | "Your turn, {name}. Show me how this one moves, then what it does." |
| `animal-charades.pet-guess-both` | the pet guesses | "Is it the {a} that {acts}, {name}?" |
| `animal-charades.pet-reveal-both` | after four guesses | "It was the {a} that {acts}, {name}!" |

`ask-friend`, `hint`, `pet-found` and `finish` are reused unchanged.

## Rule tests (`logic.test.ts`)

- Actions: four distinct ids, verbs, badges and phrases; `actionPose` differs between actions and from every motion at the same sample times.
- Deals: exactly 360; each has two distinct animals, two distinct actions and a target 0–3; over 200 seeds a deal is valid, each animal keeps one row and each action one column, and targets reach all four positions.
- Guessing is total over every (state, card 0–3); the target always reaches `reveal`; any tap sequence reaches `reveal` within four taps; each wrong card maps to exactly one of *wrong-action*, *wrong-animal*, *wrong-both*, and each kind appears once per round.
- Accounting: wrong-then-right is 1 miss and 0 hints; two wrong cards then *Show me* is 2 misses and 1 hint; the glow appears after the second miss.
- Act-it-out: `actedCard2` differs from the target in both animal and action; `petOrder2` visits all four cards once and reveals after four *Not yet*; no miss in that turn.
- Level 1 unchanged: its 60-round and pet-order tests still pass; `LEVELS` and pre-K's entry level read 2 where stated.

## Ghost finger, how-to card and registration

- **How-to card (level 2):** the shape hops, then z's rise; a finger taps the frog-with-z's card, which slides forward.
- **Ghost finger:** `autotouch()` at level 2 taps the same-animal wrong card, then the target, then *Finish*; a 50-seed unit test reaches `finish` with 1 miss and 0 hints. `fingerdemo` plays level 2 once.
- **Registration:** no new game; `index.ts` gains pre-K's `entryLevels`, the co-play hint adds "then something it does (sleeps, eats, spins, sneezes)". Land unchanged (Barnyard).

## Build batch

One build: the actions, `actionPose`, `Deal2` and state, the grid layout, the voice lines, level-aware how-to and ghost finger, tests, a 390×844 screenshot of level 2, game docs (`npm run game-docs`), and a verification entry.

## Check tier

New level on the existing interaction plus a new animation: typecheck, unit tests, **one** filtered scripted play of level 2 (a same-animal wrong card, then the target, *Swap*, one *Not yet* then *Yes!*, *Finish*), one portrait screenshot, and `fingerdemo` at level 2. `npm run build` is not needed unless registration files beyond `index.ts` change. Whether a preschooler can tell *spin* from the waddle and *sleep* from the snail's slide on a phone stays a person check, not a gate.

## Settled and open

1. **Two features, four cards.** Settled: 2 × 2, never 3 × 2 at this level; six cards is a later pre-K step if a playtest shows 2 × 2 is easy.
2. **Grid order.** Settled: rows are animals and columns are actions, so a wrong card's row or column is itself a clue.
3. **The four actions.** Default: sleep, eat, spin, sneeze. If a phone shows spin and waddle look alike, swap spin for *wave* (a small paper hand pops up); the tests do not change.
4. **Pre-K entry.** Default: pre-K starts at 2. If pre-K finds the double clue hard, set its entry back to 1; one line in `index.ts`.
5. Seat credit, Peek and younger bands stay as level 1 decided.
