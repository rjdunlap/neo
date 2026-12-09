# Animal Charades, level 4: Family charades (definition)

Built 2026-12-09 ([PR #3056](https://github.com/rjdunlap/neo/pull/3056)): `board.ts` and `boardLayout`; the family lines play as rendered clips since the voice-clips pass ([PR #3061](https://github.com/rjdunlap/neo/pull/3061)), and the how-to card's demonstration plays the solo path (the ghost finger), not the hand pick. Defined 2026-12-09 from the grown-up family mode that [level 1's definition](animal-charades.md#the-level) lists among the later levels ("a grown-up family mode where a person acts from several cards") and the [movement study](../deep-dives/subjects/movement-exercise.md)'s row (preschool to grown-up: "one person interprets a pictured clue and another guesses"). Checked against `origin/main` at `d282f093b`. **Docs only:** no code or device evidence. It extends the built game ([game page](../games/animal-charades.md)) and keeps level 2's two-part performance (a motion, then an action), its animal-and-action cards and wrong-card lines, the Peek card's silence, the accounting and the finish unless this page says otherwise.

**Fun action and purpose.** A grown-up's turn at a family table. The actor peeks at a private **hand of three** animal-and-action cards, picks the one they think they can show best, and acts it any way they like, without saying its name. Everyone else watches and finds it on a **board of all eighteen** cards (six animals, each eating, sleeping or playing). The learning purpose has two sides. The actor has to **show what tells their card apart from the seventeen others**: both how the animal moves and what it is doing, since either one alone leaves several cards. The guessers **read two clues and use the board's columns and rows** (an animal's column, an action's row) to narrow it down. It claims no social, motor, fitness or language benefit.

**What it asks beyond level 3's *Two of us* seat.** At levels 1–3 the guessers choose between three or four dealt cards, and the card to act is handed to the actor. Here the actor chooses from a hand the others never see, and the guessers choose from every card the game has, so a one-clue performance cannot win; the actor has to think about what the others can and cannot yet tell apart.

## Identity and overlap

Rechecked 2026-12-09 against the catalog, `git log origin/main` and the open pull requests: no touch game has a grown-up acting round. [Dream Cards](dream-cards.md) is the nearest family round, but its picture clues have several fair readings and no wrong guess; an acted animal still has one right card. Pond Charades ([IDEAS](../IDEAS.md#candidates)) stays a separate, unreserved idea (any picture, a draw pad). This stays in Animal Charades because the action and the cards are the same ones (act, watch, tap a card, try again); what grows is who chooses the card and how many cards there are to choose from. [OBSERVATIONS](../OBSERVATIONS.md) has no Animal Charades note yet.

### How it differs from couch play

| | [Couch play](../COUCH-PLAY.md) | Family charades |
| --- | --- | --- |
| Device and input | A TV with controllers (or the couch screens on touch) | One phone or tablet on the table, by touch |
| Who sees what | Everyone sees the shared screen | The actor's hand is private behind Peek; the board shows nothing that gives the card away |
| Tally | Trips and a face-off with a scoreboard | No tally, no record of who acted or who guessed |
| Save | Couch play's own save | The ordinary touch round of the profile on the device |
| Catalog | The couch catalog | Never in the couch catalog: a TV would show everyone the card |

## The band and the level

| Level | Name (`describeLevel`) | What it is |
| --- | --- | --- |
| 1–3 | unchanged | Three or four dealt cards, the pet or a person acts |
| 4 | *Family charades: pick a card from your hand, act it out, and the others find it among all eighteen* | A private hand of three for the actor, the board of eighteen for the guessers; the pet acts when one person plays |

**Bands.** `bands` gains `grownup`, and `LEVELS` gains `grownup: { min: 4, max: 4 }` (the [Pack & Unpack](pack-unpack-grownup.md) shape); `preschool: { min: 1, max: 2 }` and `prek: { min: 1, max: 3 }` are unchanged, and no level is renumbered. A grown-up profile plays level 4 only (today it plays pre-K's 1–3 through `playBand`). `school` still plays at `prek` (`playBand(['preschool', 'prek', 'grownup'], 'school')` picks the nearest band below, `prek`), so a school-age child does not meet this level on their own profile; a child joins it as a guesser at a grown-up's table. `lap` and `toddler` stay out.

**Land.** Barnyard, unchanged: a grown-up's land page already lists every game in the land, so the lands test sees no new card.

**Today's six.** Listing `grownup` puts the game in the grown-up pool ([R3](todays-six.md#r3-the-pool-games-that-make-sense-for-the-band)). `daily: false` is a whole-game flag and would also drop levels 1–3 from the preschool and pre-K six, so the game stays in, and level 4 keeps a **solo path** (below) so a grown-up alone with a phone who is dealt it has a real round.

## The cards (`logic.ts`)

- **The board:** all 18 (animal, action) pairs of the existing pool (6 animals × eat, sleep, play), in a **fixed order**: one column per animal in pool order (`frog`, `duck`, `fish`, `bird`, `snail`, `bear`) and one row per action (eat, sleep, play). It is not shuffled, so a guesser can find a column or a row again, and it never marks the chosen card before the reveal.
- **The hand:** three distinct pairs dealt by the seeded RNG from the 18: `C(18, 3)` = **816 hands**. Any three are allowed; the choice is the actor's, and a hand of three similar cards (the same animal, or the same action) is as fine as a mixed one.
- **The target** is the card the actor taps in the hand. Until then the round state has no target, so nothing on the board can show it (the privacy rule of level 1, made stronger).
- **A wrong card** on the board is classed against the target: the same animal doing something else (2 cards: level 2's `wrong-doing`, "watch what it does"), another animal doing the same thing (5 cards: `wrong-who`, "watch how it moves"), or neither (10 cards: a new `wrong-neither`, "watch both"). Each line names the tapped card, never the target.
- **No new art.** The board and hand use level 2's card art (`cardArt(animal, size, action)`); the action pictures (a leaf, closed eyes and a moon, a ball) carry the rows.

## What happens

### Family (*Two of us* seat, read as "two or more")

1. The seat chooser is unchanged. *Two of us* starts the family round; its line says the actor takes the phone and everyone else looks away.
2. **Peek** opens the hand: three cards side by side with the closed-eye cue, no speech and no sound, as at levels 1–3. The actor taps one card; it lifts, the other two fade, and Peek closes on the next tap of *Peek* (the first tap on a hand card only selects it, so a slip is not final; tapping another card moves the choice).
3. The actor acts, any way they like. The board waits; the stage shows the closed-eye picture until a guesser taps, and the game draws nothing that moves.
4. A guesser taps a card on the board (first tap selects, *This one* guesses, as in the two-person seat). A wrong card boings softly, dims and gets its line; the guessers try again. After two misses the target's **animal column** glows (three cards) with the hint line; *Show me* reveals at any time.
5. **Reveal:** the target slides forward with level 2's two-part performance and `reveal-both`; then *Finish*. *Swap* is not offered: the next person takes the next round, through the shell's play-again, with a fresh hand.

### Alone (*Me and the pet*)

The pet plays level 2's two-part performance of one seeded card of the 18 and the grown-up finds it on the board (wrong-card lines, the column glow and *Show me* as above). *Swap* is offered once: the grown-up peeks at a hand of three, picks one and acts it for the pet; the pet guesses **the three hand cards** in a fixed seeded order with *Yes!* and *Not yet*, as level 3's pet guesses its dealt cards. Nothing in that turn is a miss.

### First round

Two grown-ups at the table, seat *Two of us*. The hand is the duck sleeping, the bear playing and the bear eating. The first picks the bear playing and closes Peek, stomps heavily round the table and then bats an invisible ball. The other taps the bear eating: a soft boing, "This bear is eating. Watch what it does!" She taps the bear playing: it slides forward, stomps, nudges its ball, "It was the bear, playing! The bear stomps." *Finish*; the next round is hers to act.

## Screen and controls (`layout.ts`)

- **The board** is 6 across and 3 down in both orientations: 670 by 328 units at the 100-unit minimum with level 3's 14-unit gap. Upright it sits under the stage (on the 768 by 1024 upright design area: 80 + 340 + 40 + 328 = 788 units, clear of the buttons' row at about 868). Sideways the stage shrinks to about 260 units on the left and the board fills the right (about 1024 − 320 − 20 = 684 units for 670), as level 3's open decision 3 allowed. If a design area cannot fit 100-unit cards, the stage shrinks, never the cards. The `grownup` band's 64-unit allowance is **not** used: guessers may be children.
- **The hand** in the Peek card: three cards of at least 150 units in a row.
- **Buttons:** *Peek*, *This one*, *Show me*, *Finish* (and *Swap*, *Yes!*, *Not yet* alone), each at least 100 units along the bottom edge from the right, so the corner pet stays clear.
- A layout test at every band in both orientations and on the phone view: 18 board cards and every button at least 100 units, none overlapping, the stage and corner pet clear of the board.

## Accounting, help and finishing

- **Misses:** a wrong board card is a miss, as in the guessing turns of levels 1–3. Nothing in Peek, the acting, the reveal or the pet's guessing turn is a miss.
- **Hints:** the column glow after two misses and *Show me* each count one hint (count with `src/progress/coach.ts`). The glow narrows to three cards rather than lighting the target, so the actor's performance still decides.
- **Finish:** `ctx.finish({ misses, hints })` once, after the reveal; one sticker. **No scores** means no tally between the people at the table and no record of who acted or guessed. The grown-up band's shells for a finished round come from the shell as for every grown-up game ([progression loop](progression-loop.md#who-gets-what)) and are unchanged; the game adds none of its own.
- **Seat credit:** none; the round belongs to the profile on the device, the level 1 default ([FAMILY-EXPERIENCE](../FAMILY-EXPERIENCE.md) keeps the family-role questions).
- **Adaptation:** one level at `grownup`, so nothing steps.

## Speech (`voice.ts`)

The family round's actor and guessers are not the profile's owner, so its new instructions are slot-free and need rendered clips (rendered in [PR #3061](https://github.com/rjdunlap/neo/pull/3061); device speech remains the fallback). Reused unchanged: `ask-both`, `wrong-doing`, `wrong-who`, `reveal-both`, `show-me-both`, `pet-guess-both`, `pet-reveal-both`, `finish`. Peek still says nothing.

| Key | When | Line |
| --- | --- | --- |
| `animal-charades.family-start` (instructed) | *Two of us* at level 4 | "Actor, take a peek and pick a card. Everyone else, look away!" |
| `animal-charades.family-act` | Peek closes on a chosen card | "Act it out, no names! Everyone, find it on the board." |
| `animal-charades.wrong-neither` | a card matching neither clue | "A {a} {does}, and this one is {doing}. Watch both!" |
| `animal-charades.hint-column` | the column glow | "It is one of these. Watch what it does!" |
| `animal-charades.swap-hand` | *Swap* when alone | "Your turn, {name}. Peek, pick a card and show me." |

No line says right, wrong, correct or mistake.

## Rule tests (`logic.test.ts`, `layout.test.ts`)

- The board: 18 distinct pairs, every animal in one column and every action in one row, the same order for every seed.
- Hands: over 200 seeds, three distinct pairs from the board; enumerating gives 816.
- Before a hand card is chosen the state has no target, and a render of the board before and after the choice is identical.
- Classing: for every target, exactly 2 `doing`, 5 `who` and 10 `neither` wrong cards; the right card always reaches `reveal`; any tap sequence reaches `reveal` within 18 taps.
- Accounting: wrong (same animal), wrong (neither), right is 2 misses and 1 hint (the glow); *Show me* at once is 0 misses and 1 hint.
- The pet's *Swap* turn visits the three hand cards in a fixed seeded order and reveals after at most three *Not yet*; no miss.
- `LEVELS`: `grownup` is 4–4, the other bands unchanged; `playBand` for `school` is still `prek`.
- The layout test above.

## Ghost finger and how-to

- **How-to card** (level 4): a hand of three, a finger picks one, the eye closes; then the board, a finger taps a card in the right column and it slides forward.
- **Ghost finger:** `autotouch()` at level 4 takes *Me and the pet* and taps a wrong card in the target's column, then the right one, then *Finish*; 50 seeds reach `finish` with 1 miss and 0 hints. The family seat is not driven by the bot.

## Check tier

A new interaction on an existing game (the hand picker and the board): typecheck, the game's rule and layout tests, **one** filtered browser play of level 4 in the family seat (Peek, a hand card, a wrong card, the column glow after a second miss, the right card, *Finish*) and the solo seat's *Swap*, one portrait screenshot of the board, then `fingerdemo` at level 4. `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts`; no build unless shared files change. Whether a table of grown-ups enjoys it on a phone, and whether 100-unit cards read from across a table, are playtest questions, not gates.

Expected files: `src/games/animal-charades/` (`logic.ts`, `logic.test.ts`, `game.ts`, `layout.ts`, `layout.test.ts`, `index.ts`, `howto.ts`, `voice.ts`), the content barrels, `docs/games/animal-charades.md` (`npm run game-docs`), the README tables and a verification entry.

## Open decisions

1. **Band.** Default: `grownup` only, level 4. A `school` band (about 6–8) was set aside for now: the school ladder would need its own levels between 3 and 4, and the family seat already lets a child guess.
2. **The cards.** Default: a private hand of three, guessed on a fixed board of all eighteen. Rejected: (a) the actor picks one of four dealt cards that the guessers also see, which is level 3's *Two of us* with a picker and asks nothing new; (b) guessing aloud with the screen as a card deck, which loses the card-specific lines and the board's columns and rows; (c) new animals for a bigger pool, which costs art the 18 pairs do not yet need.
3. **Couch play.** Default: touch only, never a couch catalog entry, for the privacy and tally reasons in the table above.
4. **Hint.** Default: the animal column glows after two misses. If play shows grown-ups find it gives too much, a later change can glow after three misses at level 4 only; the accounting does not change.
5. **Today's six.** Default: the game stays in the six and a dealt level 4 opens on the seat chooser, so a grown-up alone plays with the pet.
