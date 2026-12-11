# Harbor Orders, Could it take fewer mornings? (definition)

**Status:** defined 2026-12-10; built 2026-12-10 ([PR #3155](https://github.com/rjdunlap/neo/pull/3155)), from the [levels 1–4 definition](harbor-orders.md#build-batches)'s later proposal: "the study's optional 'could it take fewer mornings?' as a soft question after any filled plan, in place of the counted miss, if phone play shows the miss feels harsh". It changes how one send is answered on levels that are already built; it adds no level and renumbers nothing.

**Fun action and purpose:** the moment a player first fills the order is the moment they feel finished. Today, if that plan has mornings to spare, sending it costs a counted miss and the explanation gives away the fewest number ("Three mornings are enough"). This definition turns that first send into a question the player answers themselves: the boat waits, the pet asks "Could it take fewer mornings?", and nothing is counted. The learning stays the same, and is sharper for it: the player has to find out whether a shorter plan exists rather than being told how short it is.

## The decision

- **Build it now, without waiting for a playtest note.** No phone playtest note about Harbor Orders exists ([OBSERVATIONS](../OBSERVATIONS.md) has none on 2026-12-10), so this definition does not claim the miss feels harsh. It rests on two other reasons. First, the [money and economy study](../deep-dives/subjects/money-economy.md#build-slices-in-order) framed the question as something asked "after success": filling the order is a real achievement, and the first full plan is the player's honest claim to have finished. Second, Puddle Island already treats the same kind of moment softly elsewhere: Sense Detective's *Not yet* answers a guess that is not yet justified with a question and no miss. The change is small, keeps the round's goal, and is easy to reverse if play shows it makes the level too easy.
- **The round still finishes only at the fewest mornings.** The study's wording could be read as "any full plan completes the round, and fewer mornings is an optional extra". This definition does not take that reading. The game's learning is the shortest plan, its finish line "No plan fills it sooner." must stay true, and a round that could end on any full plan would make the fewest mornings optional at every level. The question replaces only the first counted miss.
- **Only the first distinct spare plan in a round is a question.** A second, different plan sent with mornings to spare is answered as today: the gentle boing, one counted miss, and the full explanation with the fewest number. So the player gets one free, unhelped try at "is this the shortest?", and the number is still there for anyone who needs it, through a counted miss or through Help.

## Which levels

The question can only arise where `send()` can return `spare`, that is, where the board can have more mornings than the fewest.

| Level | Mornings | Question? |
| --- | --- | --- |
| 1 · *Two workshops* | Given, fixed at the fewest | No: every full plan finishes the round, and the level counts no miss |
| 2 · *Better at both* | Added by the player | Yes |
| 3 · *Three workshops* | Added by the player | Yes |
| 4 · *Lanterns too* | Added by the player | Yes |
| 5 · *Three mornings* (school) | Given, fixed at three | No, for the same reason as level 1 |
| 6 · *Two boats* | Added by the player | Yes, when both boats are full |
| 7 · *Four workshops* | Added by the player | Yes |

The study's row M also suggested the question on the school form. Built level 5 gives its three mornings and draws no morning buttons, so it can never send a spare plan; the question there is moot unless a later school level gains **Add a morning**.

## Sending, feedback and credit

Everything in [Planning, sending, feedback and credit](harbor-orders.md#planning-sending-feedback-and-credit) holds except the answer to a plan that fills with mornings to spare (and, at level 6, fills both boats with mornings to spare):

- **The first distinct spare plan in a round: the question.**
  - Play two soft rising pentatonic notes (`sfx.bell` on two steps from `src/audio/notes.ts`), not the boing. The plan stays on the board and the boat stays at the jetty.
  - The pet speaks one new whole line: "This plan fills the order. Could it take fewer mornings?"
  - The on-board note says what is true without the fewest number and without naming a square: "This plan fills the order in four mornings. It makes 6 crates and 2 boats extra. Could it take fewer mornings?" The surplus is kept because it is the player's own working and points at where a morning might be saved; the fewest number is left out because it is the answer.
  - Count nothing: no miss, no hint, and it does not bring the assisted hint closer.
- **The same plan sent again** (same counts, by the [counts rule](harbor-orders.md#the-workshops-the-order-and-the-plan); level 6's two-part counts) replays the question, free, as resending any plan already does.
- **A second, different spare plan, and every later one:** unchanged. The boing, one counted miss per distinct plan, the `harbor-orders.spare` line, and the full explanation ending "Three mornings are enough." The second counted miss still gives the assisted hint, so a player who keeps sending longer plans meets it on their third distinct spare plan.
- **Help** is unchanged and counts as before. Its *Take a morning away* hint says how many mornings are enough, so the number is never more than one counted step away.
- **Short plans** ("The order still needs 3 boats.") are free and unchanged.

**Why the question cannot be farmed.** Only one distinct plan per round is free, and it never states the fewest number, so the player cannot fill a big board, send it and read the answer for nothing. Every later spare send is counted as today.

**Difficulty.** The step rule is unchanged: a round with at most one miss and no hints is smooth. A round that asked the question and then counted one miss is smooth, where today the same play (two distinct spare plans) counts two misses and is not. This eases step-up a little at levels 2–4, 6 and 7; it does not ease step-down, which needs four misses or two hints. If later play shows grown-ups racing to the top level without meeting the idea, the first thing to revisit is this rule, not the question.

## Code the building session changes

- **`logic.ts`, `RoundCredit`.** Add an `asked` plan key. `miss(plan, result)` becomes a method that returns what the send was: `'ask'` for the first distinct spare plan (record its key as asked; no tally), `'again'` for any plan already sent (asked or counted), and `'miss'` for a new spare plan after the question (record it, call `missEvery`, and return whether the assisted hint is due). The keys are `planKey(plan, goods, split)` as now, so level 6's two-part counts apply.
- **`logic.ts`, `sendWorking`.** Take whether the send is the question; in that case end with "Could it take fewer mornings?" in place of the fewest-mornings sentence.
- **`game.ts`, `sendOrder`.** Play the two notes for the question and the boing only for a counted miss; speak `harbor-orders.fewer` for the question and `harbor-orders.spare` otherwise. A replayed send replays its own sound and line. Levels 1 and 5 never reach this branch, and a test keeps it so.
- **`voice.ts`.** One new whole line with no slots: `'harbor-orders.fewer': ['This plan fills the order. Could it take fewer mornings?']`. Run `node scripts/content-barrels.mjs`. Device speech speaks it until the clips are next rendered.
- **How-to cards.** The level 2 card adds one line under **Add a morning**: "Filled it? Ask whether it could take fewer mornings." No new picture.
- **Grown-ups' wording** and `describeLevel` are unchanged; the game still asks for the fewest mornings.

## Checks

The tier is an existing-game change to rules and feedback, with no new interaction.

- **Unit tests** in `logic.test.ts` and `two-boats.test.ts`:
  - the first distinct spare plan returns `'ask'` and leaves the tally at no misses and no hints, at levels 2, 3, 4, 6 and 7;
  - the same plan sent again, before or after a later counted miss, returns `'again'` and changes nothing;
  - a second distinct spare plan counts one miss, and a third gives the assisted hint (the second counted miss);
  - two arrangements with the same counts are one plan for the question, and at level 6 two plans that differ only in the first morning are two plans;
  - the question's note states the true mornings and surplus, ends with the question, and contains neither the fewest number nor a workshop name;
  - levels 1 and 5 never return `spare`, so never ask;
  - voice coverage includes `harbor-orders.fewer`.
- **Browser:** one filtered `harbororders` play at level 2, upright at 390 × 844: send a spare plan (the question, no miss), send it again (free), send a different spare plan (one miss and the full explanation), then finish at the fewest mornings with one sticker. Typecheck, format, lint and the game's tests; `npm run build` only if shared files change.

## Source check

Nothing new was opened. The study's row M is the source of the question and its "after success" wording; the Sense Detective precedent is that game's [definition](sense-detective.md). The rule that the first spare plan is free and later ones count is a game rule, not a finding, and no count on this page needs a measurement.
