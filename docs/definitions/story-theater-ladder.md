# Story Theater ladder: a pre-K show and *Which comes first?*

Status: **slice A built** (2026-12-02, [PR #2658](https://github.com/rjdunlap/neo/pull/2658)); slice B **built** (2026-12-02, [PR #2665](https://github.com/rjdunlap/neo/pull/2665)). Two build slices in order, both inside `story-steps`: (A) the picnic show at pre-K, then (B) level 17, *Which comes first?*, at school. This settles [ROADMAP](../ROADMAP.md#chunks) chunk 5's remaining "broader Story Theater" define and the [IDEAS](../IDEAS.md#candidates) row's "younger placement" and "arranged events". More authored stage stories, more viewpoints and kept books stay out of scope (see the end).

## What exists

Story Theater lives in Story Steps ([first slice](story-theater.md), [Two Viewpoints](two-viewpoints.md)); it is never a separate game. School plays 6–14:

- **12** choose Bunny or Bear, Sun or Rain, Blanket or Umbrella; Watch a four-scene picnic (cast, weather, prop, ending); Take a bow. All eight stories are valid.
- **13** the same, then change exactly one of weather or prop against the first show and compare two endings.
- **14** *Two Viewpoints*: hear two friends, choose an ending that keeps both wishes.

The show always plays weather before prop. Nothing in the ladder yet asks what Story Steps is about at its core, **order**, of the stage: whether the same two events, told in a different order, make a different story.

## Slice A: the picnic show at pre-K (existing level 12, no new level)

**Why:** level 12 asks nothing a four-year-old cannot do: three binary picture choices, each confirmed aloud, a stage to tap and a green check. Everything is valid, so there is no wrong answer to fear. "Extend an existing game when the meaningful action is the same": the action is the same, so pre-K gets the same level, not a simpler copy.

- **Placement:** `LEVELS.prek` becomes `{ min: 4, max: 12, order: [4, 5, 6, 7, 8, 12] }` (the [2026-10-23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules): `order`, no renumbering). Level 12 is pre-K's top step: two smooth rounds at 8 reach it, and a grown-up can pin it. Levels 9–11 stay school only. Preschool (2–5) is unchanged; the [IDEAS](../IDEAS.md#candidates) row proposes 4–8 for the theater.
- **Pre-K saves:** a pre-K player saved at 8 stays at 8; nothing above 8 was reachable at pre-K before, so no saved level moves. the range clamp in `src/progress/difficulty.ts` (behind `nextLevel` and `stepLevel`) puts a carried-in 9–11 (a birthday or a pin from school) on the nearest listed ID, 9 and 10 on 8 (a tie keeps the lower) and 11 on 12, which the existing `order` rule already does.
- **No rule changes.** Level 12's logic, art, voice and how-to card are unchanged. Level 13's one-change comparison and 14's viewpoints stay school: holding a first show in mind while changing one event is the step past pre-K.
- **Check before building (one line in the build's verification entry):** the upright layout already lays out level 12 at every band, since layout reads only `view`. Confirm the level-12 how-to card names no school-only idea (it does not today: "pick a friend, the weather and something to bring").
- **Tests:** `logic.test.ts`, `predictions.test.ts` and `theater-logic.test.ts` assert `prek` is `{ min: 4, max: 8 }`; update them to the new range, and add one test that `rangeFor(LEVELS, 'prek')` lists 12 last and that `nextLevel` with no history moves a saved 10 to 8 and 11 to 12.
- **Tier:** new levels on an existing interaction: typecheck, the story-steps rule tests, one filtered browser play of level 12 started at `prek` (watch, take a bow, one sticker) and `fingerdemo` at it. No build unless shared files change.

## Slice B: level 17, *Which comes first?* (school, new interaction)

**Fun action:** two picture cards wait under the stage, one **event** (rain starts) and one **action** (open the umbrella). She taps them into two numbered slots, **1** and **2**, taps the stage and watches the show play them in her order. Then she taps **Swap** and watches the other order. The friend's picnic turns out differently.

**Learning goal:** the same two events in a different order make a different story: an action taken *before* something happens can prevent a problem; taken *after*, it fixes one. This joins Story Steps' sequencing (levels 1–10) to Story Theater's cause and consequence (12–13), and readies the "what happened first?" talk of retelling.

**Band and placement:** school only, the next free stable ID, **17**. `LEVELS.school` becomes `{ min: 6, max: 17, order: [6, 7, 8, 9, 10, 11, 12, 13, 14, 17] }` (15 and 16 are the lap and toddler entries and stay out of school's order). Saved school levels 6–14 keep their meaning.

### Authored pairs (`theater-logic.ts`)

Three pairs, one per round, seeded. Each has an event, an action and two endings, both valid stories; neither is "the right order".

| Pair | Event card | Action card | Action first (the problem is prevented) | Event first (the problem happens, then is fixed) |
| --- | --- | --- | --- | --- |
| `rain` | Rain starts | Open the umbrella | The umbrella is already up when the rain comes; our friend stays dry all picnic. | Rain drips on our friend's ears and the sandwiches; then the umbrella goes up and the rest of the picnic stays dry. |
| `wind` | A gust of wind | Close the basket lid | The lid is shut when the wind blows; the napkins stay inside. | The wind blows the napkins into a bush; our friend fetches them and shuts the lid. |
| `sun` | The sun gets hot | Put on a sun hat | The hat is on before the sun gets hot; our friend stays cool. | Our friend squints and feels hot; then the hat makes shade and they cool down. |

Every ending is gentle: nothing breaks, no one is hurt or scolded, the picnic always goes on. The show is four scenes, as at 12: the cast sets off, slot 1, slot 2, the ending. The cast is seeded per round (Bunny or Bear, said aloud at the start), so the screen holds only the two cards, two slots and the buttons.

### Model (pure, no Pixi)

- `ARRANGE_PAIRS`: the table above as data (`id`, `event`, `action`, scene line IDs, ending line IDs).
- `arrangeRound(rng)` → `{ cast, pair, tray }`: seeded cast, pair and tray order (the event card is not always on the left).
- `Slots = [Card | null, Card | null]`; `place(slots, card)` fills the first empty slot (a card already placed is not placed twice); `unplace(slots, i)`; `swap(slots)` (only when both are filled).
- `orderOf(slots)` → `'action-first' | 'event-first' | null`.
- `canFinishArrange(slots, watched)`: both orders are in `watched` and the current order is the last watched (she bows on a show she just saw, as at 13).
- `nextArrangeAction(slots, watched)`: place the first unplaced card; watch if the current order is unwatched; swap if one order is watched and the slots hold it; finish otherwise. Help and the ghost finger use it; it never prefers one order as the answer.

### Controls and screen

- **Cards:** two 150 × 150 picture cards in a tray, tapped (`onTap`, touch-down squash) to move into the next empty slot; tapping a placed card returns it to the tray. Taps only, no drag, so a toddler sibling's stray touch cannot drop a card somewhere odd.
- **Slots:** two 160 × 160 frames marked with one and two dots (a spoken "first" and "next" when tapped empty), side by side under the stage in both orientations.
- **Buttons** (theater's existing 2×2 grid upright, a row landscape, 148 × 106 or larger): **Watch** (the stage triangle), **Swap** (two curved arrows; dimmed until both slots are filled), **Help** (lightbulb), **Take a bow** (green check; dimmed until `canFinishArrange`). Undo is not needed: every move is one tap to reverse.
- **Comparison:** after the first show, a small thumbnail of its ending stays beside the stage at `compare[0]`; the second show's ending appears at `compare[1]`. A spoken comparison names the difference ("When the umbrella came first, Bear stayed dry. When the rain came first, Bear's ears got wet first.").
- **Layout:** a new `arrangeLayout(v)` in `layout.ts` beside `theaterLayout`, reading only `view`; upright at 390 × 844 scaled stays one screen (stage at 0.85, slots, tray, a 2×2 button grid), with the pet's clearance as for 12.

### Mistakes, help and completion

- **No misses.** Both orders are valid stories; placing, returning and swapping cards are free. Tapping Watch with an empty slot speaks "Put both pictures in the numbered spaces, then tap the stage." and costs nothing. A level with no wrong answer has nothing to glow after two misses; the lightbulb is the help.
- **Help:** each lightbulb request speaks and glows `nextArrangeAction`'s control and counts one hint; there are no automatic hints and no timer.
- **Finish:** Take a bow after both orders have been watched; the shell awards one sticker, including with help. Leaving never awards. Nothing is saved.
- **Difficulty accounting:** a round with no hints is smooth; two hints make it a struggling round, as elsewhere in the game.

### Voice (`voice.ts`)

(Built as `arrange.*`, a prefix of its own on device speech, because every slot-free `theater.*` line needs a rendered clip.) `theater.arrange.start` ("{cast}'s picnic! Put the two pictures in the numbered spaces, then tap the stage to watch. Then swap them and watch again."), one scene line per card (six), one ending line per pair and order (six), one comparison line per pair (three), `theater.arrange.fill`, `theater.arrange.swap`, `theater.arrange.bow`, and help lines for place, watch, swap and bow. All plain spoken sentences; navigation needs no reading.

### Art

Code-drawn on the existing stage (`theater-art.ts`): reuse the critters, the sun, rain and umbrella; add a wind gust (curved lines and a lifted napkin), the basket with an open and a shut lid, napkins in a bush, a sun hat, and a "hot" squint (a small sweat drop and a shimmer). Palette colors only. Two endings per pair are scene states, not new characters.

### Tests (`theater-logic.test.ts`)

1. Every pair has an event, an action and two different endings, and every voice line ID it names exists.
2. `arrangeRound` is deterministic per seed, and over 200 seeds draws every pair, both casts and both tray orders.
3. `place` fills slot 1 then slot 2, never places a card twice; `unplace` and `swap` are reversible; `orderOf` names both orders correctly.
4. `canFinishArrange` is false until both orders are watched and true only when the current order is the last watched.
5. From every reachable state (every slot filling and every watched set), following `nextArrangeAction` reaches finish within six steps; it never asks to swap before one order is watched.
6. Ranges: school lists 17 last and leaves out 15–16; `describeLevel(17)` names *Which comes first?*; `howToFor(storySteps, 17)` is scoped to 17 without changing 12–14's cards.

### Tier

New interaction on an existing game: typecheck, the story-steps rule tests and `howto`/`game-docs`/`voice` tests, one filtered scripted play at level 17 (fill both slots, watch, swap, watch, one Help, bow, one sticker), one portrait screenshot, and a ghost-finger `autotouch()` that plays the same taps. `npm run build` only if shared files change. The voice barrels (`node scripts/content-barrels.mjs`) are regenerated because `voice.ts` and `howto.ts` change.

## Files

Slice A: `src/games/story-steps/logic.ts` (`LEVELS.prek`), the three range tests above, `npm run game-docs`, a verification entry. Slice B: `theater-logic.ts`, a new `arrange.ts` beside `viewpoints.ts`, `theater-art.ts`, `layout.ts`, `game.ts` (route level 17), `index.ts` (`describeLevel`), `howto.ts`, `voice.ts`, tests, the game page, a verification entry.

## Left out on purpose

- **More stage stories** (a second setting beyond the picnic) wait until 17 is played; the arranged-events model takes any event/action pair, so a new setting is content later, not a new rule.
- **Three cards in order** (event, action, a second event) would make the comparison a memory test of six orders; two cards keep it one clear swap.
- **Pre-K at 13, 14 or 17:** each asks her to hold a first show in mind; revisit after a phone playtest of 12 at pre-K.
- **Kept books** stay [Story Weaver](../games/story-weaver.md)'s storage; no story is saved here.
