# Memory Match, level 15: Picture friends (definition)

**Built:** level 15 (PR #2984); nothing further to build here. Voice lines use the unrendered prefix `memfriend.*` until the voice pass renames them (see “Speech, how-to, ghost and registration”).

Defined 2026-12-03 from the [Memory Match dive](../deep-dives/memory-match.md#levels-below-level-1-waiting-on-the-level-order-decisions)'s first sketch, *Picture friends, toddler*. The level-order question that held it is settled by the [2026-10-23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S8: adopt the stated lean) and by the entry-level pattern the island now uses for easy rounds with high IDs (`entryLevels`, as in Lift It level 10 and Feelings Faces level 9). It extends the built game and keeps its cards, art, picture families, speech pattern and accounting unless this page says otherwise.

**Fun action and purpose.** Four cards lie on the table **face up**: an apple, a pear, a pear, an apple. "Find the friends! Tap a picture, then the one just like it." She taps an apple; it lifts and the pet says "Apple." She taps the other apple; both wiggle, sparkle and settle as a pair. The learning purpose is **visual matching of identical pictures before any hiding**: noticing that two pictures are the same, and that a pair is two of one thing. Remembering where a hidden card was is level 1's job, which stays the next step up.

## Identity and overlap

Rechecked 2026-12-03 against the catalog and `git log origin/main`: no toddler round in Puzzle Peaks asks her to pair two identical pictures she can see. Shape Sorter matches a shape to a hole, Feelings Faces names a feeling, Peekaboo Barn reveals one animal at a time; the dive's third sketch (*Peek and pat*) stays with Peekaboo Barn and the second (*Find its friend*) is not built here. This is the same game because it uses the same cards, picture families, tap, speech and pair rule; only the hiding is gone.

## Bands and ladder

- **Level ID 15**, the next free stable ID (`PLANS` ends at 14). No saved level or pin is renumbered.
- `toddler: { min: 1, max: 15, order: [15, 1] }`: a new toddler starts at 15, steps up to hidden level 1, and steps down from 1 back to 15. Levels 2–14 stay outside toddler's order, so a carried save lands on the nearest listed ID, as Feelings Faces does.
- `entryLevels: [15]` on the module, so preschool, pre-K and school do not list it and a saved 15 carried into an older band starts at that band's easiest level. Preschool's range and order are unchanged.
- `PLANS[14]`: `{ pairs: 2, mode: 'pictures', faceUp: true, name: 'Four cards face up: two picture pairs' }`. `faceUp` is the visible-mode flag the dive asked for; every other plan leaves it out.

## The round

- The deck is level 1's: `makeDeck(2, rng)` over `selectPictures(2, rng)`, so the same seeded families (shapes, island friends, familiar objects, vehicles) and the 2×2 `boardLayout`. One round, one board, no course or face-off.
- Every card is drawn **face up from the start** and never shows its back. All four indices go into `seen` at deal time.
- **First tap** lifts the card (the selection ring, slightly raised) and speaks its name with the existing `memory.card` line. Tapping it again replays the name and keeps it selected; nothing is charged.
- **Second tap on its friend**: both cards stay up, dim to the matched alpha and sparkle, `memory.pair-card` ("Apple. A pair!"). The first pair takes one of two; the second finishes through the usual shell with one sticker, including with help.
- **Second tap on a different picture**: a gentle boing, both are named with a new line `memory.friend-wrong` ("Apple and pear. Find the apple's friend!"), the selection clears and **nothing flips**: the cards were never hidden. It counts as a miss (the partner was in plain sight, so `knownMismatch` already returns true when every index is seen).
- **Two misses since the last match** glow the first card's partner with the existing yellow ring and `memory.hint`'s face-up variant `memory.friend-hint` ("Look at the glowing card. It is the same!"), counting one hint. A match clears the glow, as now. `hintPartner` needs no change: the partner is always in `seen`.
- A tap on a matched card does nothing; input is blocked during the short sparkle as it is during comparison now.

**Voice.** Instruction `memory.friend` ("Find the friends! Tap a picture, then the one just like it."), through `ctx.instruct` so the pet repeats it. New lines `memory.friend-wrong` and `memory.friend-hint` go in `voice.ts` with slots; none over 180 characters. The comparison pause for a face-up miss is shorter (0.6 s) because nothing has to be remembered.

## Model and rule tests (`logic.ts`, `logic.test.ts`)

1. `planFor(15)` is two picture pairs with `faceUp: true`; no other plan has `faceUp`.
2. Band table: toddler starts at 15 (`firstLevel`), stepping up from 15 gives 1 and from 1 gives 1, stepping down from 1 gives 15; preschool still starts at 1 and does not list 15; the module's `entryLevels` is `[15]`. Update any hand-kept order asserts in `registry.test.ts` and the game's own tests.
3. Over a fixed seeded sample: four cards, two distinct pictures, exactly one partner per card, deterministic for a seed, every picture family reachable.
4. With every index seen, any nonmatch is a known miss, and two misses give `hintPartner` the first card's partner; a match resets the count.
5. The bot (`nextCard` with all indices seen) picks a card and then its partner, so it finishes in four taps with zero misses and zero hints.

## Scene (`game.ts`)

`create()` reads `plan.faceUp`: deal with fronts visible and backs hidden, seed `seen`, and in `choose()` skip the flip-back on a miss (only the selection clears) and use the friend lines. The selection lift is the existing ring plus a small scale-up on the chosen card. Everything else (layout, matched alpha, hint ring, finish) is shared. Keep the cards clear of the pet's bottom-left 160×170 corner on a narrow upright phone, as level 1 already does.

## Speech, how-to, ghost and registration

- **How-to.** Steps 1 and 3 become level-scoped: from 1 to 14 as now; for 15, "Tap a picture to hear its name, then tap the one just like it." and "Pairs stay together; a picture that does not match just goes back down." The finish line for 15: "Find both picture friends to finish." Level 15 takes the familiar-pictures step (extend its `to` to cover 15 or add a 15-only copy) and no number, letter or clock steps. The note gains: "On level 15 every card is face up; a different picture is a miss."
- **Ghost finger.** `autotouch` already follows `nextCard`; with every card seen it taps a picture and then its friend. Run `fingerdemo` filtered to level 15 in toddler.
- **Guided first play** uses the same `showMove`.
- **describeLevel**: the plan name. Run `npm run game-docs` for the game page and inventory.
- Couch play, courses and face-off are untouched: courses build their own tables, and a face-off never runs level 15.

## Build batch

One build line, after this definition merges: `memory-match` level 15 *Picture friends* (toddler entry), rules, scene branch, voice, how-to, band table and docs.

## Check tier

New-level tier: typecheck, Memory Match rule and how-to tests, registry tests, one filtered browser play of level 15 in toddler (a miss, a second miss bringing one glow, both pairs, one saved sticker), and `fingerdemo` at 15. One 390×844 portrait screenshot with all four faces showing. A child's reaction, real speech and whether she treats it as "same" rather than tapping at random stay with the phone playtest.

## Open decisions

None: the lean (toddler only, high ID with `entryLevels`, no change to preschool) follows the standing rules and the dive's sketch. Whether preschool should also start face up is a phone-playtest question, not a blocker.
