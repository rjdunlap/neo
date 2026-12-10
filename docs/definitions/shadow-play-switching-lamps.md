# Shadow Play, Lamps that take turns: level 8 (definition)

**Status:** defined 2026-12-10 (docs only, branch `claude/define-shadow-play-switching-lamps`, [PR #3123](https://github.com/rjdunlap/neo/pull/3123)) from [level 5's](shadow-play-second-lamp.md#open-decisions) later proposal "lamps that switch one at a time". Built 2026-12-10 (branch `claude/nightly-shadow-play-8-take-turns`, [PR #3127](https://github.com/rjdunlap/neo/pull/3127)).

**Built:** level 8 (PR #3127); no further level of this definition is open.

**Voice clips:** level 8’s instruction, hop explanation and twelve mark hints were rendered with Kokoro in [PR #3135](https://github.com/rjdunlap/neo/pull/3135). Wrong Light reuses the existing rendered rail comparisons.

**Fun action and purpose:** the same two lamps as level 5 stand side by side at the end of the table, but tonight they **take turns**: the left lamp glows, fades, then the right lamp glows, over and over while the show is lit. Each lamp throws one plain shadow, exactly like the single lamp at level 3, so she never has to pull a dark core and a pale edge apart. What she sees instead is the shadow **hop sideways** each time the lamps change over. The hop is the new thing to read: a cut-out at mark *d* hops 24 ÷ *d* − 2 squares, so **10 squares at mark 2, 6 at mark 3, 4 at mark 4 and 2 at mark 6**. The nearer the cut-out is to the lamps, the bigger the hop. The learning goal is **one cut-out, two lights, two shadows in two places, and the distance between them grows nearer the light**. This is straight-line light and similar triangles again, now read sideways as well as up. It is the same geometry as holding up a thumb and closing one eye, then the other.

## Why it sits before level 5

Each lamp's shadow on its own is a level-3 shadow moved sideways, which is easier to read than level 5's mixed dark core and hatched half-shadow. So the grown-up ladder plays this rung **after level 4 and before level 5**: two lamps first one at a time, then both together. The level takes the next free ID, **8**, and is placed by `order`. No saved level or pin is renumbered. A player who steps down from level 5 now lands on level 8 rather than level 4, the gentler two-lamp board.

## The light model (`logic.ts`)

Nothing new. Level 8 plays [level 5's model](shadow-play-second-lamp.md#the-light-model-logicts) unchanged: two point lamps one square each side of centre, each lamp's part shifted *s* = 12 ÷ *d* − 1 squares to the opposite side, the 24 × 12 grid, spots 6, 12 and 18, the twelve cut-outs and the turn. Level 5 already compares the two lamps' shadows **per lamp**, column by column, so its acceptance, its pool and its one-answer check are exactly this level's.

- **The hop.** The two shadows of one part are 2*s* = 24 ÷ *d* − 2 squares apart, centre to centre. A new pure helper `hopAt(mark)` returns it (10, 6, 4, 2). It is always a whole number of squares, and reading it back gives the mark: *d* = 24 ÷ (hop + 2).
- **Level routing.** `rulesOf(8)` returns 5, so every rule that already reads a level through `rulesOf` (turns, pool, start position, hints) plays level 5's rules. `lampsAt` must read `rulesOf(level) === 5` instead of the raw `level === 5`, so level 8 also gets the lamps at −1 and +1. A new `takingTurnsAt(level)` (true only for 8) switches the drawing, the mark hint and the voice. `litAt(8)` stays false: the lamps are out until Light.
- **Every raw level-5 test today.** Several checks in `game.ts` read `this.ctx.level === 5` directly and must change, or level 8 is drawn as level 5. The **two-lamp geometry** reads `rulesOf(level) === 5`: `lampsAt` in `logic.ts`, the hint glow's `spread` in the screen drawing, and the pair of lamps drawn at each rail's lamp end. The **level-5-only look and voice** stay on level 5 alone and gain a level-8 branch through `takingTurnsAt`: the opening instruction (`shadowtwo.start`, or `shadowhop.start` at 8), the done line (`shadowtwo.done`, or `shadowhop.done`), and the heights helper that draws level 5's dark core and hatched pale edge, which at 8 draws one lamp's plain shadow at a time. `poolCandidate` and `demoBoard` in `logic.ts` already read `rulesOf`, so they need no change, and `missLine` keeps level 5's fault lines.

## The level

**Numbering and bands.** ID 8, `grownup` only:

```ts
export const LEVELS: BandLevels = {
  school: { min: 6, max: 7 },
  grownup: { min: 1, max: 8, order: [1, 2, 3, 4, 8, 5] },
};
```

`entryLevels` stays [6, 7], and school's range stays 6–7 and never reaches 8. The grown-up range now spans 1–8, so 6 and 7 fall inside its numbers, but `order` does not list them: a 6 or 7 carried into `grownup` still starts at level 1 through `landing` (`src/progress/difficulty.ts`), and the rule test checks it. `describeLevel(8)`: "Lamps that take turns: two lamps light one at a time, so each cut-out's shadow hops; set the marks and turns so each lamp's shadow fills its outline".

**What she sets.** As at levels 3 and 5: each cut-out stays on its own rail, and she sets its mark (2, 3, 4 or 6) and its turn. That is 512 arrangements per board.

**The pool.** Level 5's pool, unchanged: the **17,928** joined level-3 boards whose shadows from both lamps lie wholly on the screen, each with one answer among its 512 arrangements. The rule test asserts that `inPool(8, b)` equals `inPool(5, b)` for every candidate board; it does not need a second count.

**Round.** One board a round, sampled with `ctx.rng` by rejection as at levels 2–5, never repeating the previous board. Each cut-out starts face-on at a seeded mark that is not its solution mark, as now.

**Lamps out until Light.** The outlines are on the screen and no shadow shows. **Light** starts the lamps taking turns, left first. They keep taking turns until she moves or turns a cut-out, which puts both out, as any change does at levels 2–5.

## Screen and controls

- **Unchanged:** the screen's place, the rails, handles, numbered marks, Help and Light from level 3, and level 5's pair of lamps at each rail's lamp end on a phone. No new control and no new gesture. She does not switch the lamps herself, because a lamp switch would be a new control and a new thing to manage. The automatic turns show both shadows without asking anything of her.
- **The turns.** Each lamp is lit for 1.6 seconds, including a 0.4-second cross-fade into the next one, so the screen changes less than once a second. That is far under the three-flashes-a-second limit for flashing content, and only the shadow area changes, never the whole screen. The turns run on scene-owned timing (a `ctx.tw` chain or the round's `update(dt)`), so they stop when she moves a cut-out and are released in `destroy()`. Acceptance never depends on which lamp is lit, so scripted play and the ghost finger stay deterministic.
- **Two outlines.** Before and after Light the screen shows **both** lamps' outlines at once: the left lamp's as a dashed line and the right lamp's as a dotted line, each tinted to match its lamp. The tint comes from `palette.ts`; the dash and dot alone tell them apart, so no colour vision is needed. Lines may cross, but they are only lines, so nothing mixes. A small lamp mark at the top end of each outline names its lamp. While a lamp is lit, its outline is drawn solid and the other one faint, so she compares the lit shadow against one line.
- **The shadow when lit:** one plain soft dark fill, as at level 3, with no hatching and no half-shadow. Wrong-lit feedback keeps the level-3 marks: upright strokes where shadow falls outside the lit lamp's outline and level strokes where that outline is left uncovered. The marks change over with the lamps.
- **Upright phone and sideways:** the 24 × 12 grid and level 5's layout stand. The building session checks one 390 × 844 phone screenshot of a lit level-8 board and one sideways frame, to confirm the two outline styles read apart at phone size.

## Accounting, help and finishing

As at level 5, except the mark hint reads the hop:

- **Light on a wrong arrangement** starts the turns, shows each lamp's real shadow against its outline as it comes round, and names the first rail from the left whose part differs, with the level-3 fault (too tall, too short, too wide, too narrow) from the existing `partFault`. One miss per distinct wrong arrangement; relighting is free.
- **Help** and the second counted miss walk left to right, mark then turn, as at levels 3 and 5. The **mark** hint at this level works from the hop between the two outlines, a second route to the same answer as the height: "The middle outline hops 6 squares between the lamps. 6 and 2 make 8, and 24 divided by 8 is 3. Slide it to mark 3." The **turn** hint is level 3's, unchanged. The hint walk reaches the solution in at most 6 steps.
- **On acceptance** both lamps glow together for a moment, the windows light as now, and the pet says one new line about the hop (below). The round finishes through the normal shell with misses and hints, one sticker.

## Rule tests (`logic.test.ts`)

- `hopAt` gives 10, 6, 4 and 2 at marks 2, 3, 4 and 6, equals twice `lampShift`, and 24 ÷ (hop + 2) returns the mark;
- `rulesOf(8)` is 5, `lampsAt(8)` is [−1, 1], `litAt(8)` is false, `takingTurnsAt` is true only for 8;
- the level-8 pool equals the level-5 pool board for board (no second count);
- `LEVELS.grownup.order` is [1, 2, 3, 4, 8, 5], and stepping up from 4 reaches 8 and from 8 reaches 5 (`src/progress/difficulty.ts`), and a saved 6 or 7 lands on level 1 in `grownup`;
- the level-8 mark hint names the hop of the rail's solution mark, and the hint walk on sampled boards finishes in at most 6 steps;
- the how-to board below is in the level-8 pool;
- `describeLevel(8)`.

## Ghost finger, how-to card, voice and registration

**How-to card (level 8):** level 5's demo board (a turned block 2 by 1 at mark 3, a tent 2 by 2 at mark 3 and a dome 2 by 2 at mark 4), already in the pool with one answer. The card shows the lamps taking turns while the tent slides from mark 6 to mark 3: its hop grows from 2 squares to 6. The card text says "two lamps that take turns" and never mentions other levels (`howto.test` refuses "later", "earlier" and "levels").

**Ghost finger:** as at level 5, following the hint order, then Light.

**Voice.** Level 8 uses rendered `shadowhop.*` lines:

- `shadowhop.start`: "Two lamps that take turns. Watch each shadow hop. Set the marks and turns, then tap Light."
- `shadowhop.mark.{rail}.{mark}`: twelve lines, one per rail and mark, in the form of the hint above. The hop and the sum are fixed for each mark (10 and 12, 6 and 8, 4 and 6, 2 and 4).
- `shadowhop.done`: "The nearer a cut-out is to the lamps, the further its shadow hops."

Everything else reuses the rendered `shadow.*` lines: sizes, `shadow.check.{rail}.{fault}`, the turn hints, `shadow.hint.done`, `shadow.done`.

**Registration:** none new; the game is already on Lantern Lake. The game page's level table regenerates with `npm run game-docs`.

## Co-play and off-screen

**Co-play:** one person calls out each hop as the lamps change over; the other works out the mark from it and slides the cut-out. **Off-screen:** hold a thumb up at arm's length and close one eye, then the other: the thumb hops against the wall behind it. Bring it closer to the face and the hop grows. Or switch two torches on and off in turn behind a hand and watch its shadow hop.

## Source check

Nothing new was opened: the model is [level 5's](shadow-play-second-lamp.md#the-light-model-logicts), shown one lamp at a time. The hop table is twice level 5's shift table. The lamp timing keeps well under the WCAG 2.1 "three flashes or below" threshold (success criterion 2.3.1) by changing less than once a second and only inside the shadow area. The wording says "hop" and "take turns", never "parallax" or "flash" to the child, and never that the game is a physics simulation.

## Check tier

**New level on an existing interaction** (level-5 rules routed to a new ID, a timed lamp change-over in drawing only, a second outline style, fourteen new lines): typecheck; `npx vitest run src/games/shadow-play src/content/howto.test.ts src/content/game-docs.test.ts scripts/voice-clips/clips.test.mjs src/games/upright-catch-up.test.ts`; the filtered `shadowplay` browser suite extended with one level-8 case (one wrong lighting, one hint, finish); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_LEVELS=8`; one 390 × 844 phone screenshot of the lit level-8 board.

### Expected files

`src/games/shadow-play/logic.ts` (`LEVELS` with `order`, `rulesOf`, `lampsAt`, `takingTurnsAt`, `hopAt`, description, level-8 mark hint), `game.ts` (two outline styles, lamps taking turns on scene-owned timing), `howto.ts`, `voice.ts`, `logic.test.ts`, `voice.test.ts`, the shadow-play browser suite, `docs/games/shadow-play.md`.

## Open decisions

None blocking. Later, not here: a lamp that slides (needs its own marks; see [level 5](shadow-play-second-lamp.md#why-not-a-lamp-that-slides)); two lamps at level 4's swap rung.
