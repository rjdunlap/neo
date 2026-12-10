# Pollinator Post level 5, *Guess first* (definition)

**Status:** built 2026-12-09 (PR #3074); its five lines are rendered clips as `pollen.guess.*` since the voice pass of 2026-12-09 (PR #3084). The badges stay guess buttons, in level 3's choose-button look, until the first run starts, so the guess can move (open decision 2). A new level on [Pollinator Post](pollinator-post.md)'s built interaction ([game page](../games/pollinator-post.md)), from that packet's settled later rung ([open decision 3](pollinator-post.md#open-decisions): "a free prediction before level 3's runs … never a miss and never counts a hint, whatever she picks").

**Fun action and purpose:** level 3's two bees and two plan cards, with one new first move. Before either bee flies, Pip asks which bee she *thinks* will help more flowers, and she taps a bee. A little thought cloud pins to that card. Then she watches both runs exactly as at level 3, counts the pollen marks and taps the bee that really helped more. At the end, Pip says whether the marks agreed with her guess, warmly either way. The learning goal is level 3's (a bee that keeps visiting one kind of flower carries pollen that fits, so it helps more flowers) plus the habit the study asks for at school age: **predict, then test, then trust what you watched over what you guessed**. Her guess is never graded; only the watched runs are.

## Overlap

- **Level 3, *Two bees, two plans*:** same deal, same runs and the same scored answer. Level 5 adds only the prediction step and the closing comparison, so it extends level 3 instead of becoming a new game (AGENTS: the meaningful action is the same). Level 3 stays as it is, so a school player who has not met plan cards first meets them without the guess.
- **Other prediction steps:** [Sink or Float](../games/sink-float.md)'s guess-then-test levels use the same rule (guesses are never wrong answers); Pollinator Post follows it and adds nothing shared.

## Bands and levels

`LEVELS.school` becomes `{ min: 2, max: 5 }`; preschool (`1–1`) and pre-K (`1–2`) are unchanged, and no `order` is needed. Level 5's name is *Guess first*. Levels 1–4 keep their deals exactly. Level 5 sits after level 4 because the guess asks her to reason about a plan before seeing it, which is harder than level 3's watch-and-count; a school player who steps down from 5 lands on 4, then 3.

## The deal and the round (`logic.ts`)

- **Level:** `LEVEL_NAMES` gains *Guess first* and `levelFor` gains 5 (today it maps any unknown level to 1, so a missed case would silently deal level 1).
- **Deal:** level 3's `dealPlans` unchanged: six flowers (three of A, two of B, one of C), a steady plan (two kinds, **2** helped) and a hopping plan (three kinds, **1** helped), four distinct stops each, which card is steady seeded half and half. No new randomness.
- **New state:** `guessed?: 0 | 1`, the card she predicted. `guess(index)` sets it while neither plan has run; once a plan has started, `guess` does nothing, so the guess is fixed for the comparison.
- **Runs:** `startPlan` refuses at level 5 until `guessed` is set. Otherwise runs, `finishPlan` and `readyToCompare` work as at level 3.
- **Answer:** `choose(index)` exactly as level 3: the bee with more pollen marks is correct; the other is a miss.
- **Comparison:** a getter `guessAgreed` (true when `guessed === winningPlan`), read only by the finish line. It never touches the counts.
- **Restart:** Start again clears the runs **and** the guess (back to the guess step), with counts already made kept, as level 3.

## Accounting, help and finishing

- **Free, whatever she picks:** the guess itself; tapping the other bee before any run to move the guess; tapping a plan card before guessing (Pip says `pollen.guess.hint`, nothing runs); repeated runs; the key-free card taps level 3 already allows; Start again.
- **A miss:** only level 3's: choosing the bee that helped fewer flowers ("Count the pollen marks on each card."). Choosing the bee she guessed, when it helped fewer, is the same one miss, no more.
- **Glow after two misses:** level 3's, the right choose button.
- **Show a hint** (the pause sheet): **during the guess step it is free** (the logic returns a `guess` move without calling `hinted`; today `hint()` calls `hinted` first, so the build moves that call below the guess case; the shell's pause sheet only calls `askForHint` and records nothing itself): both bee badges glow and Pip says "Any guess is fine. Tap the bee you think will help more." After the guess, level 3's ladder (run a plan not yet run; with both run, replay and count the marks aloud, then glow the right choose button), each request counting one hint. Repeated hints still reach the end.
- **Finish:** after the correct choice, one comparison line, then level 3's `pollen.done.steady`, the later picture and `ctx.finish({ misses, hints })` once; one sticker, also with help. The comparison line is `pollen.guess.same` when her guess agreed and `pollen.guess.other` when it did not. Neither is a boing, and neither says *wrong*.

## Screen

No new layout room: level 5 uses level 3's `patchLayout` (flowers, perch, cards, `cardWidth`) unchanged, so `patchLayout(view, 5)` returns level 3's.

- **Guess step:** each card's bee badge, already in place at level 3 as the card's identity, becomes a 120×120 tappable panel (`CHOOSE`) for the guess, and both card trails are dimmed (about 50% alpha) until a guess is made. Touch-down feedback is level 3's card dip.
- **The thought cloud:** a small cloud mark (a puff with three rising dots, about 48 units, decorative and never tappable) drawn **inside** the guessed card's corner beside its badge, so it adds nothing to clear on short phone views. It stays until the round finishes or Start again.
- **After the guess:** the badges go back to level 3's look (plain bee, not tappable) until both runs are done, then become level 3's choose buttons.
- The build adds level 5 to `upright.test.ts` and the layout test with the guess badges active: every badge, card and flower on screen at their sizes, at least 100 units, clear of Home, `?`, Start again, the pet's corner and the caption bubble on short upright views (the side-by-side cards).

## Rule tests to add (`logic.test.ts`)

1. For seeds 0–199 a level 5 round deals as level 3: six flowers, two plans of four distinct stops, counts 2 and 1, no `heart`.
2. Before a guess, `startPlan` refuses both cards and `choose` refuses both; after a guess, both plans run as at level 3.
3. `guess` can move between the two bees until a plan starts, and is fixed after; Start again clears it.
4. Accounting: for every guess (either bee) and every order of runs, the guess, moving it, pre-guess card taps and the free guess-step hint leave misses and hints at 0; the only miss is choosing the bee with fewer marks.
5. From any reachable state, at most five hint requests leave one glowing tap that finishes the round (the free guess-step request, then level 3's four); the round finishes once.
6. `guessAgreed` matches `guessed === winningPlan` and does not change the tally.
7. Levels 1–4 deal exactly as before for seeds 0–199.
8. Every new line exists in `voice.ts`.

## How-to, voice, ghost finger

- **How-to:** level 4's two steps and its finish line gain `to: 4`, so the fly-on help never shows at level 5. Level 3's two card steps and its finish line are duplicated with `from: 5` (a step range cannot skip level 4), after one new first step, `from: 5`: "Before they fly, tap the bee you think will help more. Any guess is fine." That is three steps, within the card's four; if the level 5 card passes `MAX_CARD_CHARS` in `src/content/howto.test.ts`, the build shortens the duplicated lines rather than dropping one.
- **Ghost finger:** at level 5, taps a seeded bee to guess, runs both cards and taps the winning bee.
- **Voice:** level 5's five slot-free lines are `pollen.guess.*`, rendered clips. Because `pollen` is a rendered prefix, the build first shipped them on device speech as `pollenguess.*` (as level 4 did with `pollennone.*`); the voice pass of 2026-12-09 renamed them and rendered all five.

| ID | Line |
| --- | --- |
| `pollen.guess.ask` | Before they fly, which bee do you think will help more flowers? Tap a bee to guess. |
| `pollen.guess.set` | That's your guess. Now tap each card to watch. |
| `pollen.guess.hint` | Any guess is fine. Tap the bee you think will help more. |
| `pollen.guess.same` | Your guess and the pollen marks agree. |
| `pollen.guess.other` | The pollen marks showed something new. Watching is how we find out. |


**Claims:** no new biology. Level 5 rests on level 3's claims and source check ([levels 1–3 verification](../verification/2026-11-30-pollinator-post-levels-1-3.md)); the build re-cites it.

## Check tier

New level on an existing interaction: typecheck, this game's `logic.test.ts` and `upright.test.ts`, the how-to, voice and game-docs tests; the `pollinator` browser case extended with a level 5 run (guess the hopping bee, request one hint during the guess step and check the hint count stays 0, run both, one wrong choice, then the right one) and one phone screenshot of the guess step with the thought cloud; `fingerdemo` at level 5.

### Expected files

`src/games/pollinator-post/{logic.ts, logic.test.ts, game.ts, layout.ts, art.ts, upright.test.ts, voice.ts, howto.ts}`, the barrels (`node scripts/content-barrels.mjs`), the `pollinator` browser suite; at closeout `docs/games/pollinator-post.md` and `npm run game-docs`, this packet's status line, the Next ten line, a verification entry and its coverage row.

## Open decisions

Each has a default, and the build proceeds on it.

1. **Guess required before the runs.** Default: yes, the cards wait for a guess (free, one tap). Alternative: an optional guess; rejected, since level 5 would then play exactly as level 3 for a child who skips it.
2. **Moving the guess.** Default: free until the first run starts, then fixed. Alternative: fixed at the first tap; chosen if a playtest shows her flipping between bees as a game in itself.
3. **The comparison line.** Default: spoken on every finish. Alternative: only when the guess disagreed; chosen if the agreeing line feels like praise for guessing, which the level does not mean to reward.
