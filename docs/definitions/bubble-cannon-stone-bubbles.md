# Bubble Cannon, level 7: Stone bubbles (definition)

**Defined 2026-12-06, built 2026-12-07** ([PR #2892](https://github.com/rjdunlap/neo/pull/2892)) ([game page](../games/bubble-cannon.md)). School level 7, *Stone bubbles*, from the proposals under [Bubble Cannon's build slices](bubble-cannon.md#build-slices) ("stone bubbles that never pop and only come down in a drop"). Level 7 is the next free level ID, so no saved level or pin moves. The [first definition](bubble-cannon.md) owns the board, path, sticking, popping, dropping, loading and layout; [level 6's definition](bubble-cannon-fewest-shots.md) owns the par bank. Neither is repeated here.

## Why this rung

Level 4, *Drop the bunch*, teaches that a bubble holds up everything hanging from it, but she can still pop most friends directly, and on the sampled level 4 boards only 7 of 60 had every friend reachable **only** by a drop. A stone bubble removes the shortcut. It never pops, so a friend wrapped in stone comes down only when she finds and pops the coloured bubble that holds the whole clump to the beam. The learning is **support: what holds what up**. She traces a chain from the friend, through the stones, to the one bubble she can pop. This is the same idea a child meets stacking blocks or pulling the bottom card from a house of cards, here as a cause she can test, and it builds on level 4's neck.

## What she does

- **A stone** is a hex cell like any bubble, the same 100 units across, drawn as a matte grey-brown pebble with speckles and two short cracks and no shine (all from `src/art/palette.ts`). It reads as "not a bubble" by its texture as well as its colour, so it never depends on colour vision. A friend never rides in a stone.
- **Stones stop a flying bubble** like any bubble, and a shot sticks beside them. They **never pop**: a colour group never includes a stone, and no shot or rainbow removes one directly.
- **Stones connect.** A stone counts as holding on, exactly as `anchored()` already treats any bubble. A stone holds up whatever hangs from it, and it comes down only when nothing joins it to the beam any more. Then it falls with the rest, sinks into the tide pool with a low pentatonic *clunk* (`src/audio/notes.ts`), and the friends it held splash in as usual.
- **A board** is level 4's shape: row 0 full; two **necks** in row 1, each the only bubble holding a bunch of five below it; a friend in each bunch's lowest row; three colours. The stones are added to each bunch (see [the model](#the-model-logicts)): a **shelf** of stones hung under each friend, and up to two stones beside the friend inside its bunch. So no single shot can pop either friend's own bubble, and every friend comes down in a drop. The intended shot is level 4's: send the neck's colour beside the neck, pop three, and the bunch, its stones and its friend come down together.
- **A board ends** when every friend is down, with the usual splash. Stones left on the beam stay put; they never need clearing. **The round** is two boards, then `ctx.finish({ misses, hints })` and one ordinary sticker.
- **The screen, path, cannon, waiting bubble and loading** are level 4's (full dotted path, `loadNext`/`keepOrLoad`), with no tally or restart button: this is not a par rung.

## Misses, help and what is free

- **Misses** are levels 2–6's rule unchanged: a shot that sticks touching no bubble of its own colour, counted once per shot. A shot that sticks against stones and nothing of its colour is therefore a miss, and the pet says the new **`stone`** line ("Stones never pop. What holds it up?") instead of `find`, because the useful hint here is the chain, not the colour.
- **The glow after two misses** on a board shows the solver's path (`solve`, stone-aware as below), counted as one hint per board, as at levels 2–5.
- **Free:** building a pair of a colour, a drift-away, a rainbow shot, a rainbow that bursts on a stone, a dropped aim, and the "let go" below.

## The model (`logic.ts`)

- **The stone.** `Bubble` gains a stone form; the build may write it as `colour: Colour | 'stone'` with a `STONE` constant, or as a separate `stone: true` kind, whichever keeps the types honest. `parseBoard` reads `S` as a stone. `coloursOn` never lists it, so the cannon never loads it, and `group` never grows through it. `anchored` already counts any occupied cell, so nothing changes there.
- **The rainbow.** The rainbow takes the colour of the first bubble it touches. A rainbow whose first contact is a **stone bursts against it**, like a rainbow that only touches the beam: nothing sticks, nothing pops, and it is not a miss. `useful`, `windows`, `solve` and the solver all go through `shoot`, so this one rule in `shoot` keeps them stone-aware.
- **Let go (the no-jam rule, every level).** The first definition promises that nothing runs out. Stones can break that: random play can leave a board where no colour and no rainbow aim pops or drops anything while a friend remains (measured below). When the cannon would load and **no load has a useful aim**, the beam **lets go**: everything still on the board drifts down into the tide pool, friends splash, the pet says **`let-go`** ("Everything lets go! Down they come."), and the board ends. It counts as **one hint** (assisted, not independent) and never as a miss. It applies at **every level**, because the same jam already exists without stones (see [a jam found at every level](#a-jam-found-at-every-level)). At level 6 it ends the board with the tally as it stands and says nothing about par.
- **The generator** (`seededStone`, after `seededBunch`): grow level 4's board exactly as `seededBunch` does with `plan.rows` 5 (bunches in rows 2–4); then, for each friend, turn every empty cell in the row below it that touches it into a stone (the shelf, which may sit in row 5, one below `plan.rows`), and turn up to two non-friend bunch bubbles that touch the friend, in its own row or above and at row 2 or lower, into stones.
- **The board filter** (`meetsPlan` for kind `'stone'`): two friends; **every friend is drop-only**, meaning no single shot of a colour on the board pops that friend's own bubble; the first colour has a neck window at least 10° wide (`neckAims`, which must stay stone-aware through `shoot`); and the solver brings every friend down within the cap (6) from `first`. A board that fails is redrawn (at most 50 tries, then the authored board, as at every level).
- **The authored first board** (level 4's, with stones):

  ```text
  R Y B R Y B Y
  . B . . . B
  R Y . . . R Y
  S S . . S S
  . Bm . . B Yd .
  S S . . S S
  ```

  `first` is blue, and `necks` are `(1,1)` and `(1,5)`. Measured with a throwaway test while writing this definition: neither friend can be popped directly, the blue neck window is 11° wide, and the solver brings both friends down in 2 shots without a rainbow.
- **Level 7's plan:** `{ level: 7, name: 'Stone bubbles', kind: 'stone', rows: 5, colours: 3, floor: 10, cap: 6, counts: true, friends: 2, instruct: 'bubble-cannon.instruct-stone' }`. `rows` keeps its meaning for bunch boards (the deepest bunch row + 1); only the shelf goes one row lower.

### Sampled estimates

These come from a throwaway vitest file against the built `logic.ts` (deleted). Stones were stood in by an unused colour value, and the rainbow was patched to burst on a stone as defined. There were 60 seeded level 4 boards per variant, with the solver capped at 6 shots, and three runs of 40 random shots per board for jams:

| Variant | Every friend drop-only | Neck window ≥ 10° | Solver ≤ 6 shots | Passes the whole filter | Jams in random play |
| --- | --- | --- | --- | --- | --- |
| Level 4 as built (no stones) | 7 | 60 | 60 (1–3 shots) | 7 | 1 |
| Shelf only | 17 | 33 | 51 | 9 | 17 |
| **Shelf and up to two beside the friend** (chosen) | 53 | 31 | 48 (1–4 shots, median 2) | **28** | 13 |

- The chosen variant passes about 47% of tries, so 50 tries leave the fallback board at about 10⁻¹⁴. The rule test still asserts that the fallback is never used.
- Shelves often block a straight path to the neck, which is why fewer boards keep a 10° neck window. Lowering the floor is not allowed; redrawing is.
- 13 of 60 stone boards jammed in at least one random run, which is why the let-go rule exists. The solver needed a rainbow on 5 of 60 boards, and none jammed in the solver's own play.

### The par bank and the band

The line asked for a check against level 6's par bank before choosing a band. Each of the twelve bank boards got three random non-friend bubbles turned to stone, five ways each (60 boards). The reference player was run stone-aware, with the bank's queues:

- 38 of 60 still had a par of 4–9. The other 22 lost a 6° outcome or passed the cap. Par usually **fell** (many 3s against the bank's 4–6), because a stone is one fewer bubble to clear, and random play never jammed.
- So stones scattered into par boards add no support puzzle and would move every pinned par, which forces a version 2 bank. Stones belong on boards **built around them**, which is level 4's shape and a child's band.

**Band: school only,** `school: { min: 2, max: 7, order: [2, 3, 4, 7, 5] }`. Stones come straight after *Drop the bunch*, which they deepen, and *Guess the bounce* stays the school top, since predicting a bounce from a short path is the harder ask. A school player saved at 5 stays at 5 (it is listed). Pre-K stays `1–4`, preschool `1–2`, and the grown-up band `5–6`; no level is renumbered. A grown-up stone rung would be a version 2 par bank with boards built around stones ([open decision 2](#open-decisions)).

### A jam found at every level

While sampling, plain level 4 boards (no stones) jammed once in 180 random runs: random shots had filled row 5 edge to edge, so every aim met row 5 from below and drifted away, and no load (not even the rainbow) could pop anything. The first definition's rule test ("the rainbow always has a working aim while any bubble remains") did not catch it: it draws aims the same way, and its seeds simply never filled row 5. The let-go rule above fixes it at every level. Because levels 1–6 can hit it today, the fix has its own Next ten line at the existing-game bug-fix tier (let-go at levels 1–6 and a rule test built on the full-row-5 board), ahead of this rung's build; if it lands first, the level 7 build only extends it to stones. It landed first, for levels 1–6, on 2026-12-06 ([PR #2887](https://github.com/rjdunlap/neo/pull/2887); `jammed` and `letGo` in `logic.ts`).

## References

| Reference | What it shows | What Bubble Cannon takes or rejects |
| --- | --- | --- |
| Arkadium's Bubble Shooter ([player support page](https://support.arkadium.com/en/support/solutions/articles/44002181916-arkadium-s-bubble-shooter-tips-tricks-scoring), read 2026-12-06) | **Steel bubbles** cannot be colour-matched; they are obstacles removed by clearing the bubbles around them so they fall. Its ice bubbles melt beside a match instead. | Takes the steel bubble's rule (never matched, comes down only when unsupported) and gives it a stone's look. **Rejects** the score, multipliers, power-ups and shots-as-score; no ice (a second blocker rule would blur the one idea). |
| Mobile bubble shooters' "stone" blockers (search summaries only: the Ilyon/Miniclip help page answered 403 and a Witch Tower page 404, so neither was read) | Some games clear stone only with bombs or fireballs | **Rejected:** a bomb would let her skip the support chain, which is the whole point. |
| [Bubble Cannon level 4](bubble-cannon.md) (built) | Necks that hold a bunch; `neckAims`; `seededBunch` | The board shape, the neck filter and the intended shot, unchanged. |
| [Block Topple](../GAMES.md#block-topple) (built) | Support and toppling as cause and effect | The same "what holds it up" idea in another land; the two games share no code. |

## Tests, demo, card, voice and registration

- **Rule tests** (`logic.test.ts`, or a new `stone.test.ts`):
  - `parseBoard` reads `S`, and `coloursOn` and `loadNext` never return a stone.
  - A colour group never includes a stone, and no shot's `popped` ever holds one.
  - A stone joins the drop when its holder pops, and a stone held by the beam stays.
  - A rainbow whose first contact is a stone bursts and leaves the board unchanged.
  - The authored board meets the filter, with the measurements above.
  - Seeded boards over 50 seeds meet the plan and never fall back.
  - The solver finishes within the cap.
  - **Let-go:** the full-row-5 board, and stone boards after random play, end with every friend down and one hint, and random play over 100 seeds at levels 1–7 never leaves a friend unreachable without the beam letting go.
  - `logic.test.ts` gains level 7's plan, the `order` rows and the band ranges.
- **Ghost finger:** `autotouch()` at level 7 aims at `solve`, as at level 4.
- **How-to card** (`howto.ts`):
  - The "Point where the bubble should go" and "Three of a colour pop" steps widen to `to: 7`.
  - A level 7 step `{ from: 7, to: 7 }`: "Stones never pop. Pop the bubble that holds them, and they fall with everything below."
  - The miss note widens to `to: 7`.
  - A note for every level: "If nothing can pop any more, the top lets go and everything comes down; that counts as a hint."
  - The finish is unchanged.
- **Voice** (`bubble-cannon.*`):
  - `instruct-stone`: "Stones never pop. Pop what holds them up!"
  - `stone`: "Stones never pop. What holds it up?"
  - `let-go`: "Everything lets go! Down they come."
  - `bubble-cannon` is not one of the voice-clip prefixes in `scripts/voice-clips/clips.mjs`, so these lines play through device speech, the build needs no clip render (as for level 6), and CI's clip test stays green.
- **Registration:** `describeLevel(7)` is "Stone bubbles"; `Plan.kind` gains `'stone'` and `instruct` gains `instruct-stone`; the grown-ups' page lists level 7 under school. Run `npm run game-docs` and `node scripts/content-barrels.mjs` after the edits.

## Build slice and check tier

One slice, **new rules on the existing interaction**: the stone in the model, the rainbow burst, the let-go rule at every level, `seededStone` and the filter, the authored board, level 7's plan and the school `order`, stone art and its *clunk*, voice, the how-to card and the rule tests. Checks: typecheck, Bubble Cannon's rule and upright tests, one filtered browser play of level 7 upright at 390 × 844 (both boards, one miss against a stone, one hint), and `fingerdemo` at level 7.

## Open decisions

1. **Stones elsewhere in the ladder.** This rung keeps stones at level 7. Stones on pocket boards (levels 3 and 5) would ask for a bounce around a stone, a different idea from support; that waits for the phone playtest ([OBSERVATIONS](../OBSERVATIONS.md)).
2. **A grown-up stone rung** would be a version 2 par bank of boards built around stones, with every par re-pinned. It is proposed, not planned, and would come after open decision 3 of level 6 (the swap) is settled, since both bump the bank's version.
3. **Pre-K reach.** The support idea suits pre-K too, but level 4 is pre-K's top. A pre-K stone board (one bunch, a shelf only) is left until school play shows how quickly the idea lands.
