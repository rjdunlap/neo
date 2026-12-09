# Animal Charades, level 3: Four cards (definition)

Built 2026-12-09 (`claude/animal-charades-four-cards`). Defined 2026-12-09 from the four-animal round that [level 2's definition](animal-charades-action.md#open-decisions) (open decision 4) and [level 1's](animal-charades.md#the-level) list of later levels left to their own page. Checked against `origin/main` at `184f8621c`. **Docs only:** no code or device evidence. It extends the built game ([game page](../games/animal-charades.md)) and keeps level 2's two-part performance (the motion, then an action), its animal-and-action cards, wrong-card lines, seats, Peek card, acting turn, accounting, sticker and finish unless this page says otherwise.

**Fun action and purpose.** As at level 2, the pet's plain shape moves the way an animal moves, then eats, sleeps or plays, and she taps the card that is both. Now there are four cards: the right one, the same animal doing something else, and **two other animals doing the very same thing**. Seeing *what* it does leaves three cards, so she has to tell its way of moving from two others. The learning purpose stays **holding two clues at once**, with the motion clue asked a little harder: picking one way of moving out of three. It claims no motor, fitness, social or language benefit.

## Identity and overlap

Rechecked 2026-12-09 against the catalog and `git log origin/main`: no other preschool or pre-K round asks her to match a picture on two clues shown one after the other, so the [level 2 overlap check](animal-charades-action.md#identity-and-overlap) stands. This stays in Animal Charades as level 3 because the action is unchanged (watch, tap a card, try again, act for the pet); only the number of cards and what the fourth one asks grow. [OBSERVATIONS](../OBSERVATIONS.md) has no Animal Charades note yet.

**Depth, not clutter.** A fourth card earns its place only if it asks for something new. Here it does: at level 2 the action alone narrows three cards to two, and one look at the motion picks between two very different animals. At level 3 the action leaves three cards, all doing the same thing, so the motion has to be told apart from two others. The pick is still one tap, with no timer and the same gentle help.

## What the fourth card is (the deal)

A card is still an (animal, action) pair. A level 3 round has a target **(A, X)** and three wrong cards:

- **(A, Y):** the same animal doing another action (its line is level 2's `wrong-doing`, "watch what it does");
- **(B, X)** and **(C, X):** two other animals doing the target's action (each gets level 2's `wrong-who`, "watch how it moves").

So the target is the only card that matches both clues, and every wrong card matches exactly one, which is how a wrong card's line still says which clue to watch: the existing two lines cover all three wrong cards and no new line is needed. Count: 6 animals × 3 actions × 2 other actions × C(5, 2) = 10 pairs of other animals = **360 deals** (8,640 with the left-to-right order). A throwaway enumeration confirmed all 360 have four distinct cards, exactly one two-clue match and three one-clue matches. The seeded RNG picks the deal and the order. Because the six motions are distinct, the three animals doing X always move three different ways.

Rejected for this level (recorded so a later page need not redo them):

- **Four distinct animals on level 1's single clue** (C(6, 4) × 4 = 60 deals): the literal reading of "four-animal round", but it only adds a card to scan, is easier than level 2 for a player who has mastered it, and asks nothing new.
- **A two-by-two square** (A, X), (A, Y), (B, X), (B, Y): the fourth card matches neither clue, so either clue alone rules it out, and its miss would need a third line that names both clues.
- **Three cards of the same animal** (A, X), (A, Y), (A, Z), (B, X) (90 deals): it moves the extra work onto the action, the newer clue whose legibility at card size (closed eyes and a moon) is still a phone playtest question, and makes three of four cards the same animal.

## The level

| Level | Name (`describeLevel`) | What it is |
| --- | --- | --- |
| 1 | *Who is moving?* (unchanged) | Three animals, one motion |
| 2 | *An animal with an action* (unchanged) | Three animal-and-action cards, each wrong one matching one clue |
| 3 | *Four cards: watch how it moves and what it does; three animals do the same thing* | Four cards: the right one, the same animal doing something else and two other animals doing the same thing |

**Bands.** `LEVELS` becomes `preschool: { min: 1, max: 2 }` (unchanged) and `prek: { min: 1, max: 3 }`. Pre-K still starts at 1 and steps up after two smooth rounds, as `difficulty.ts` already does; a grown-up can pin level 3. Preschool stays at 1–2: a fourth card and a three-way choice on the motion is more than a three-year-old's round needs (depth before pressure keeps younger modes simple). Toddler and lap stay out, as level 1 decided.

### First round

Pre-K, solo, the pet acts. The cards are the bear sleeping, the frog sleeping, the frog playing and the duck sleeping. The shape hops in arcs, then sinks low, its eyes close and it breathes slowly. She taps the duck sleeping: a soft boing, "A duck waddles. Watch how it moves, {name}!" and the performance replays. She taps the frog sleeping: it slides forward, hops, then curls up, "It was the frog, sleeping! The frog hops." She taps *Finish*, or *Swap*.

## Screen and controls (`layout.ts`)

The four cards go **in one row**, in both orientations, with the layout's existing 14-unit gap. `charadesLayout(v, n)` takes the number of cards (3 at levels 1–2, 4 at level 3) and places them at offsets of −1.5, −0.5, 0.5 and 1.5 card-plus-gap from the centre, with the card size from the same formula divided by `n` instead of 3. The views the layout test already uses give (measured 2026-12-09 from `charadesLayout` on `origin/main`, then the four-card formula worked by hand):

| View (logical units) | Three cards now | Four cards | Notes |
| --- | --- | --- | --- |
| Phone upright (390 × 844 → 768 × 1662) | 190 | 166 | every phone held upright is 768 wide in layout units, so this is the upright answer |
| iPad upright (768 × 1024) | 190 | 166 | rows' height unchanged, so the stage, cards and buttons keep their places |
| Landscape (1024 × 768) | 148 | **107** | the tight case: (512 − 40 − 42) / 4 ≈ 107.5; the row runs from about 481 to 953, clear of the stage's right edge (about 426) and inside 1024 |
| Phone landscape (844 × 390 → 1662 × 768) | 190 | 187 | |

So four cards fit a phone held upright at **166 units each**, well over 100; landscape on a 4:3 screen is what binds, and it still clears 100. A two-by-two grid was rejected: upright on an iPad its second row would reach past the top of the buttons. Each card draws its animal and its action's badge inside its own square, as level 2 does, so nothing grows. The layout test runs the four-card layout on all four views with the existing checks (every card at least 100 units, inside the view, clear of the stage, above the buttons and out of the pet's corner).

The buttons, seats, stage and the pet's corner are unchanged.

## Accounting, help and finishing

As level 2: a wrong card in the guessing turn is a miss; the glow and *Show me* are hints; *Show me* is a supported finish with its one sticker; the acting turn, Peek and the reveal are never misses. With four cards a round can hold up to **three misses** and reaches the reveal within **four taps**. The glow still comes after two misses (`HINT_AFTER` unchanged): at that point two cards are left, the target glows and the performance replays, so the hint shows the answer rather than leaving a forced last card as level 2's does; it counts as a hint either way. A round with three misses and the glow is struggling by the hint count only if *Show me* is also used (the step-down rule's four misses cannot happen with four cards); that matches level 2, where two misses is the most, and needs no change.

## Speech (`voice.ts`)

**No new lines.** Level 2's lines carry over unchanged, each with a slot, so the level stays on device speech and needs no clip follow-up: `ask-both` (instructed), `wrong-doing` for the same-animal card, `wrong-who` for each of the two same-action cards, `reveal-both`, `show-me-both`, `pet-guess-both` and `pet-reveal-both` (now after four pet guesses rather than three). No line says right, wrong, correct or mistake.

## The acting turn and Peek

- **Peek** (two people) shows the target card with its action, still silent, as at level 2.
- **Swap** (once): she gets one dealt card that is not the target to act any way she likes; the pet guesses the **four** dealt cards in a fixed seeded order ("Is it a duck, sleeping?") with *Yes!* and *Not yet*, and after four it says "It was the {a}, {doing}, {name}!". Nothing in this turn is a miss.

## Code traps in the built game

Each of these assumes three cards or two levels today:

- `game.ts` sets `this.level = ctx.level >= 2 ? 2 : 1`: level 3 would play silently as level 2. Read the level through (1, 2 or 3).
- `dealRound(rng, level)` has one `level >= 2` branch; add a level 3 branch before it, and keep levels 1 and 2 drawing exactly the same seeded rounds as now (both snapshotted).
- `Deal`'s `animals` and `actions` are three-element tuples; make them arrays of the dealt length (3 or 4).
- `guess` rejects `card > 2`; bound it by the deal's length.
- `petOrder(seed)` returns one of the six orders of three cards, and `game.ts` stops the pet after `petIndex < 3`; give it the card count (a seeded order of four for level 3, the same six orders of three for levels 1–2 so their seeds still give the same guesses).
- `actedCard` is `(deal.target + 1) % 3`; use the deal's length.
- `charadesLayout` places cards at `[-1, 0, 1]` and divides by 3; take the card count.
- `autotouch()` filters `[0, 1, 2]`; use the dealt cards.
- `howto.ts` has level 1 and level 2 cards; add a level 3 card (the shape hops, then sleeps; four cards; a finger taps the frog-sleeping card).

## Rule tests (`logic.test.ts`, `layout.test.ts`)

- Every level 3 deal (all 360): four distinct cards; exactly one matches both the target's animal and action; exactly one shares only the animal; exactly two share only the action, and their animals differ from each other and from the target's. Over 200 seeds `dealRound` at level 3 is always such a deal, and targets rotate over animals and actions.
- `dealRound` at levels 1 and 2 gives the same rounds as before for a fixed set of seeds (snapshots), so saved levels and pins mean what they did.
- `guess` and `hintAction` at level 3: any tap sequence reaches the reveal within four taps; wrong-then-right is 1 miss, 0 hints; two wrong then *Show me* is 2 misses, 1 hint; the glow targets the target after two misses.
- The wrong-card line choice: for every level 3 deal, the same-animal card picks `wrong-doing` and both same-action cards pick `wrong-who`.
- The pet's guessing order at level 3 visits all four dealt cards once, whatever she taps, with no miss; the level 1–2 orders are unchanged.
- The Peek privacy test at level 3: the cards drawn before and after *Peek* are identical, and no voice or sound call happens while it is open.
- The layout test: four cards on every view, with the existing checks.

## Ghost finger and how-to

`autotouch()` at level 3 taps a same-action wrong card first (so the demo shows the motion clue, the one this level stretches), then the right one, then *Finish*; a unit test runs 50 seeds and each reaches `finish` with 1 miss and 0 hints. `fingerdemo` plays level 3 once.

## Check tier

New levels on an existing interaction: typecheck, the game's rule and layout tests, **one** filtered browser play of level 3 (a same-action wrong card, then the right one, then *Swap* with a *Not yet* then *Yes!*, then *Finish*), one portrait screenshot of the four cards, and `fingerdemo` at level 3. No build unless shared files or assets change. Whether a pre-K child on a phone can pick one way of moving out of three animals doing the same thing is a phone playtest question, not a gate.

## Open decisions

1. **What the fourth card is.** Default: a second other animal doing the target's action, so every wrong card matches exactly one clue. The alternatives (four animals on one clue, a two-by-two square, three cards of one animal) are recorded above with why they were set aside.
2. **Bands.** Default: pre-K only (1–3), preschool stays 1–2. If a preschool playtest shows level 2 is easy for her, a later change can open level 3 to preschool; the tests do not change.
3. **Layout.** Default: one row of four in both orientations. If a phone playtest finds the landscape cards on a 4:3 screen (about 107 units) cramped, landscape can shrink the stage instead; upright is not tight.
4. **Hint timing.** Default: the glow after two misses, as at levels 1–2. If play shows the glow comes too early with four cards, a later change can move it to three misses for level 3 only; the accounting does not change.
