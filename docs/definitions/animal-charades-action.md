# Animal Charades, level 2: An animal with an action (definition)

Defined 2026-12-08 from the later levels named in the [Animal Charades definition](animal-charades.md#the-level) ("an animal with an action", the [movement study](../deep-dives/subjects/movement-exercise.md)'s "later combine an animal with an action"). Checked against `origin/main` at `7ea468311`. **Docs only:** no code or device evidence. It extends the built game ([game page](../games/animal-charades.md)) and keeps its six animals and motions, the plain shape, seats, Peek card, acting turn, miss and hint accounting, sticker and finish unless this page says otherwise.

**Fun action and purpose.** The pet's plain shape moves the way an animal moves, then stops and does something: it munches a leaf, curls up to sleep or nudges a ball. Three cards each show an animal doing something, and she taps the one that is both. One wrong card is the right animal doing the wrong thing; the other is the right thing done by the wrong animal. The learning purpose is **holding two clues at once**: who it is (from how it moves) and what it is doing (from the action), with the action words *eating*, *sleeping* and *playing* beside level 1's movement words. It claims no motor, fitness, social or language benefit.

## Identity and overlap

Rechecked 2026-12-08 against the catalog and `git log origin/main`: no preschool round asks her to match a picture on two features shown one after the other. [Peekaboo Barn](../games/peekaboo-barn.md), Who Am I? and Photo Safari find an animal by one clue; [Pet Says](../games/pet-says.md) has her copy actions, not name them. This stays in Animal Charades because the action (watch the pet act, tap a card, try again, then act for the pet) is unchanged; only the clue and the cards grow. [OBSERVATIONS](../OBSERVATIONS.md) has no Animal Charades note yet.

## The model (`logic.ts`, `motion.ts`)

- **Three actions, one per round, open to every animal:** `eat` (a leaf appears beside the shape; it leans in and munches, squashing twice), `sleep` (it sinks low and wide, its eyes become closed arcs and it breathes slowly) and `play` (a ball drops beside it and bounces off it twice; the shape itself only tilts). None names or suggests one animal (no swimming, flying or burrowing), so the action never gives the animal away.
- **The performance** is the level 1 motion for `MOTION_SECONDS` (3 s), then the action for `ACTION_SECONDS` (2 s), one after the other on the same shape, never mixed. *Again* replays both. A pure `actionPose(action, t)` sits beside `pose(motion, t)` and returns the shape's pose plus where the prop is (none, leaf, ball); a test checks the three actions differ from each other and from all six motions at sampled times, as level 1's motion test does.
- **Action sound:** each action has a short pentatonic phrase from `src/audio/notes.ts` played with it (eat: two quick equal notes; sleep: two slow falling notes; play: three bouncing notes), each different from every motion phrase. Like the motions, it never says a word.
- **A card is an (animal, action) pair**, drawn as the level 1 animal with the action's prop or eyes on the card (a leaf at its mouth, closed eyes and a small moon, or a ball at its feet).
- **A round** has a target (animal A, action X) and two wrong cards: **(A, Y)**, the same animal doing another action, and **(B, X)**, another animal doing the same action. So the target is the only card that matches both clues, and each wrong card matches exactly one. That is 6 × 3 targets × 5 other animals × 2 other actions = **180 deals** (1,080 with the left-to-right order); a throwaway enumeration confirmed all 180 have exactly one two-clue match and two one-clue matches. The seeded RNG picks the deal and the order.
- **Guessing is level 1's `guess`**: unlimited tries, a wrong card is a miss, the right card reaches the reveal, at most three taps. The two wrong cards get **different lines**, so a miss says which clue to watch again (Speech below).
- **Hints:** level 1's `hintAction` unchanged: after two misses the target glows and the performance replays; *Show me* reveals at any time. Both count as a hint. With three cards, two misses leave only the target, as in level 1.
- **The Peek card** (two people) shows the target card with its action, still with no speech or sound while open.
- **The acting turn (`Swap`, once):** she sees one dealt card that is not the target (`actedCard`, unchanged), an animal doing something, and shows it any way she likes. The pet guesses the three dealt cards in its fixed seeded order ("Is it a duck, sleeping?"). Nothing in this turn is a miss, as in level 1.
- **Seeded appearance only:** the deal, the card order and the shape's colour. Nothing else changes with the seed.

## The level

| Level | Name (`describeLevel`) | What it is |
| --- | --- | --- |
| 1 | *Who is moving?* (unchanged) | Three animals, one motion |
| 2 | *An animal with an action: watch how it moves and what it does, then find both* | The motion, then an action; three animal-and-action cards, each wrong one matching one clue |

`LEVELS` becomes `preschool: { min: 1, max: 2 }` and `prek: { min: 1, max: 2 }`. Both bands start at 1 and step up after two smooth rounds and down after two struggling ones, as `difficulty.ts` already does; a grown-up can pin either level. Toddler and lap stay out (the level 1 decision stands).

### First round

Solo, the pet acts. The cards are the frog eating, the frog sleeping and the bear sleeping. The shape hops in arcs, then sinks low, its eyes close and it breathes slowly. She taps the frog eating: a soft boing, "This frog is eating. Watch what it does, {name}!" and the performance replays. She taps the frog sleeping: it slides forward, hops, then curls up, "It was the frog, sleeping! The frog hops." She taps *Finish*, or *Swap*.

## Screen and controls

Unchanged from level 1: the same stage, three cards of at least 100 units with 10-unit gaps, the same buttons and seats, upright and landscape from `view`. The prop or closed eyes are drawn inside the card's own square, so no card grows and the layout tests stand as they are. The stage is wide enough for the shape plus a leaf or ball beside it; the prop stays inside the stage rectangle the layout already returns (a layout test samples the play action's ball at its highest and widest point).

## Accounting, help and finishing

As level 1: a wrong card in the guessing turn is a miss; the glow and *Show me* are hints; *Show me* is a supported finish with its one sticker; the acting turn, Peek and the reveal are never misses. The sticker stays pinned to the pool animal by the shell's seed. Nothing is saved but the shell's usual round record.

## Speech (`voice.ts`)

`{doing}` is *eating*, *sleeping* or *playing*. Every new line has a slot, so it stays on device speech and needs no clip follow-up. No line says right, wrong, correct or mistake.

| Key | When | Line |
| --- | --- | --- |
| `animal-charades.ask-both` (instructed) | the level 2 guess begins | "Watch how it moves and what it does, {name}. Who is it?" |
| `animal-charades.wrong-doing` | a wrong card with the target's animal | "This {a} is {doing}. Watch what it does, {name}!" |
| `animal-charades.wrong-who` | a wrong card with the target's action | "A {a} {does}. Watch how it moves, {name}!" |
| `animal-charades.reveal-both` | the reveal | "It was the {a}, {doing}! The {a} {does}." |
| `animal-charades.show-me-both` | *Show me* | "Here it is, {name}. A {a}, {doing}." |
| `animal-charades.pet-guess-both` | the pet guesses | "Is it a {a}, {doing}, {name}?" |
| `animal-charades.pet-reveal-both` | after three pet guesses | "It was the {a}, {doing}, {name}!" |

The start, friend, hint, swap, pet-found and finish lines are reused unchanged; the swap line already says "any way you like" and gives no body instruction.

## Code traps in the built game

Each of these assumes one level today and needs the level read through:

- `LEVELS` (`{ min: 1, max: 1 }` in both bands) and `describeLevel`, which ignores its argument.
- `game.ts` never reads `ctx.level`: the deal, performance, card art, Peek card, wrong-card line choice, reveal and pet-guess lines all need a level branch (level 1 behaviour must stay byte-for-byte the same, so its saved levels and pins mean what they did).
- `Deal` holds animals only; add an `actions` triple that is absent (or ignored) at level 1, and keep `dealRound` at level 1 drawing the same seeded rounds as now.
- `animalCard` and the Peek card draw only the animal; they take an optional action.
- `howto.ts` is one card for all levels; add a level 2 card (the shape hops, then sleeps; a finger taps the frog-sleeping card).
- `autotouch()` knows level 1 only.

## Rule tests (`logic.test.ts`)

- Every level 2 deal (all 180): three distinct cards, exactly one matching both the target's animal and action, one sharing only the animal and one sharing only the action; over 200 seeds `dealRound` at level 2 is always such a deal and the targets rotate over animals and actions.
- `dealRound` at level 1 gives the same rounds as before for a fixed set of seeds (a snapshot), so level 1 is unchanged.
- `guess` and `hintAction` at level 2: any tap sequence reaches the reveal within three taps; wrong-then-right is 1 miss, 0 hints; two wrong then *Show me* is 2 misses, 1 hint.
- The wrong-card line choice: the same-animal card picks `wrong-doing`, the same-action card picks `wrong-who`, for every deal.
- `actionPose`: the three actions differ pairwise and from every motion at sampled times; every action phrase differs from every motion phrase.
- The pet's guessing order at level 2 visits the three dealt cards and has no miss, whatever she taps.
- The Peek privacy test at level 2: the cards drawn before and after *Peek* are identical, and no voice or sound call happens while it is open.

## Ghost finger and how-to

`autotouch()` at level 2 taps the same-animal wrong card first, then the right one, then *Finish*; a unit test runs 50 seeds and each reaches `finish` with 1 miss and 0 hints. `fingerdemo` plays level 2 once.

## Check tier

New interaction (a two-part performance and a new card kind): typecheck, unit tests, **one** filtered scripted play of level 2 (the same-animal wrong card, then the right one, then *Swap* with a *Not yet* then *Yes!*, then *Finish*), one portrait screenshot of the level 2 cards, and `fingerdemo` at level 2. No build unless shared files or assets change. Whether a preschooler on a phone can hold both clues, and whether the closed eyes read as sleeping at card size, are phone playtest questions, not gates.

## Open decisions

1. **Actions.** Default: eat, sleep and play, each open to every animal. If a playtest shows *play* reads as another motion (the ball's bounce against the hop), swap it for *wash* (droplets shaken off); the tests do not change.
2. **Two-part clue order.** Default: motion first, then action. The alternative (both at once) was rejected for preschool because the action would hide the motion.
3. **Bands.** Default: preschool and pre-K 1–2, both starting at 1. If pre-K playtests find level 1 too easy, a later change can start pre-K at 2.
4. **Four cards.** Not here: the four-animal round is its own page, [level 3, *Four cards*](animal-charades-four.md) (defined and built 2026-12-09, pre-K only).
