# Bubble Cannon, level 6: Fewest shots (definition)

**Defined 2026-12-04, not built.** Grown-up level 6, *Fewest shots*, from the proposals under [Bubble Cannon's build slices](bubble-cannon.md#build-slices) ("a grown-up rung that brings every friend down in as few shots as a reference player, like Memory Match's par course"). Level 6 is the next free level ID, so no saved level or pin moves. The [first definition](bubble-cannon.md) owns the board, path, sticking, popping, dropping, loading and layout this rung reuses, and the [game page](../games/bubble-cannon.md) records what levels 1–5 ship; neither is repeated here.

## Why this rung

Levels 1–5 ask her to make *a* good shot: the right colour, the post, the neck that holds a bunch. A grown-up playing on a phone soon finds every board finishes; what is left to want is finishing it **well**. This rung keeps the same boards, cannon and path and adds one quiet number: how many shots a careful player needed. The learning is **planning a sequence**: which group to pop first so a later shot drops more, when a neck shot beats three small pops, when a bounce saves a shot. It is the same thinking as levels 3–5, asked a step further ahead.

It is a **touch rung on the island**, not a couch course. The current focus is phone play by the two grown-ups, Bubble Cannon has no controller input (`control()`), demo bot over `control()` or place in `COUCH_IDS`, and controller aiming would be a new interaction of its own. Memory Match's The Card Tables lends the idea (frozen boards, a reference player's par that a person can beat, no clock); Gem Swap's grown-up trays lend the touch shape (a frozen bank drawn per round, the count and "best" shown beside the board, nothing saved). A couch course on the same bank is [open decision 2](#open-decisions).

## What she does

- **Bands:** `grownup: { min: 5, max: 6 }` is added to `LEVELS` and `'grownup'` to `bands`, so a grown-up warms up on level 5 and steps to 6 after two smooth rounds (or pins it). The child bands are unchanged; no child band reaches level 6. Bubble Cannon stays in Bubble Beach, which a grown-up profile already sees.
- **A round** is two boards (`BOARDS_PER_ROUND`), drawn with `ctx.rng` from a frozen bank of twelve, never the same board twice in a round. Each board has four colours, up to five rows and four friends, and mixes the earlier levels' shapes: a pocket only a bounce reaches, a neck that holds a bunch, groups that join once a middle colour is cleared.
- **The screen** is level 1–4's: the dotted path to the landing ghost, bounces included (level 5's short path is not used: the question here is the order of shots, not the bounce), the waiting bubble beside the cannon, the tide pool. One line of plain text is added, the **tally**: "Shots 3 · par 6". Grown-ups read; nothing a child needs depends on it.
- **A shot** is every bubble fired: one that pops, one that sticks, one that drifts away below row 5, and a rainbow. A press that leaves the board or is cancelled fires nothing and costs nothing, as at every level.
- **Start this board again** is a button (at least 64 across, the grown-up size) that restores the board as it was drawn, the cannon's queue to its start, and the tally to 0. Nothing is saved, so a restart cannot improve any record; it is a fresh try.
- **A board ends** when every friend is down, with the usual splash and ripple. The tally stays a moment with a soft word beside it, **under par**, **on par** or **over par**, and the pet says "Five shots. Par was six." Over par is said in the same voice as under: no sound or colour marks it as worse.
- **The round ends** after both boards: `ctx.finish({ misses, hints })` gives one ordinary sticker, under, on or over par, with or without help. No score, best or record is kept anywhere (`RoundResult.score` is for couch face-offs and is not set).

## Misses, help and what is free

- **Misses** are levels 2–5's: a shot that sticks touching no bubble of its own colour, once per shot, with the soft boing and "That's a yellow one. Find the yellows!" Building a pair, a drift-away, a rainbow and a dropped aim are never misses. A grown-up may deliberately park a colour for later; that still counts as a miss, which only nudges the ladder, and it still counts as a shot, which is the real cost.
- **The glow after two misses** on a board shows the reference player's next aim (below), path and landing ghost, with the group it pops shimmering; `hints++` once per board. She still aims and lets go. The glow does not change the tally or the par.
- **Free:** every aim before letting go, restarting a board, and finishing over par.

## The model (`logic.ts`, `par.ts`)

- **The bank** lives in `src/games/bubble-cannon/par.ts` with a `version` (1). Each board is its rows in `parseBoard`'s text form (`R B Y G`, a friend's initial after its colour, `.` empty) and a **queue**: twelve colour letters, the order the cannon offers colours on that board. The text is the source; a build may keep the throwaway search that found the boards (as Gem Swap keeps `scripts/gem-swap-trays.mjs`), but the game reads only the frozen text.
- **The loading rule** (`parLoad(board, queue, at)`, pure): the cannon takes the next colour in the queue, from position `at`, that is on the board and has a working aim (`useful` at some aim), skipping the others and wrapping round; when no colour in the whole queue works it loads the rainbow, as at every level. The **waiting bubble** shows the colour that rule gives on the board as it stands; after a shot, the cannon loads it if it still works (`keepOrLoad`'s test) and otherwise applies the rule again. `ctx.rng` is never used for loading at level 6, so two players who fire the same shots see the same colours, and the reference player sees them too. This is the one change the rung makes to the model; levels 1–5 keep `loadNext`.
- **The reference player** (`parShots(entry)`): from the board's start, it repeatedly takes the aim that brings the most friends down, then the most bubbles, then the fewest bounces (the order `solve` uses), but **only among outcomes reachable over a stretch of aims at least 6° wide** (the precision floor of levels 3 and 5), aiming at the middle of that stretch, and counts its shots until every friend is down. So par never asks for a hair's-breadth aim. **Par is `parShots`, worked out from the bank, never typed in** (the October 23 rule); a test pins the twelve values so a change to the model that moves a par fails loudly and the version is bumped.
- **Board filter** (rule test, and the search's acceptance test): well formed (every bubble connected to the beam, four colours, four friends, rows 0–4 only); the reference player always has an outcome 6° wide that pops something (it never has to fall back to a narrow one); it finishes within 12 shots; par is **4–9**; and at least one aim on the board's first shot is useful for the first loaded colour. The bank should also include boards where a smarter order beats par (see the estimates), so "under par" is a real target, but no board is required to be beatable.
- **The glow's aim** is `parAim(board, load)`, the reference player's choice on the board as it stands, so the hint always leads toward finishing; it is not promised to be the best possible next shot.

### Sampled estimates

Made with a throwaway vitest file against the built `logic.ts` while writing this definition (deleted; the build's tests replace it). Boards came from `makeBoard` at levels 2–5, 40 seeds each, with a random twelve-colour queue and the loading rule above:

- **Par** with the 6° reference: level 2-style boards 1–6 shots, level 3-style 2–6, level 4-style 1–4, level 5-style (four colours) 2–8 (median 4). The bank's richer boards (four friends, mixed features) should land in 4–9.
- **How often par can be beaten:** a player that looks two shots ahead (one aim per distinct outcome, then the reference's next shot) beat the reference on 6 of 40 level 2-style boards, 13 of 40 level 3-style, 5 of 40 level 4-style and 10 of 40 level 5-style, by 1–3 shots. So par is a fair, beatable mark, and the screens say par, never "fewest possible".
- **Why the 6° restriction:** the unrestricted `solve` often picked an outcome only 0.5° wide (its widest stretch for the top outcome can still be tiny). With the restriction, some shots had no outcome 6° wide (over each set of 40 boards: 9 shots at level 2-style, 16 at level 3-style, 8 at level 4-style and 34 at level 5-style); the board filter rejects such boards rather than lowering the floor.

## Tests, demo, card, voice and registration

- **Rule tests** (`par.test.ts`): every bank entry parses, meets the board filter and matches its pinned par; `parLoad` only returns a colour on the board with a working aim, or the rainbow when none has one, and is the same for the same board and position; the same shots give the same loads; replaying the reference player's aims through `shoot` and `parLoad` finishes in exactly par; a restart restores the drawn board and queue position; the draw never repeats a board in a round. `logic.test.ts` gains level 6's plan and band rows.
- **Layout:** the tally and the restart button are placed by `boardLayout` (upright: in the strip above the board, right of the Home and "?" column; sideways: in the left column under the Home and "?" buttons) and `upright.test.ts` checks them at the upright views, the captioned view and 1024 × 768: inside `view`, clear of the pet corner, the shell buttons and the board, the button at least 64 across.
- **Ghost finger:** `autotouch()` at level 6 aims at `parAim` (so the demo plays par exactly, as Memory Match's bot does).
- **How-to card** (`howto.ts`): the "Three of a colour pop" and "Point where the bubble should go and let go" steps widen to `{ from: 1, to: 6 }`; a level 6 step "Bring every friend down in as few shots as you can" `{ from: 6, to: 6 }`; the level 6 note: "Every bubble fired is a shot, even one that drifts away; letting go off the board is free. Par is a careful player's count, and you can beat it. Start this board again starts the count over." Finish: unchanged ("Every friend is in the tide pool.").
- **Voice** (`bubble-cannon.*`): `instruct-par` ("Bring every friend down in as few shots as you can!"), `par-board` ("{shots} shots. Par was {par}."). Both slotted or short, so device speech is the fallback until clips are rendered.
- **Registration:** `describeLevel(6)` is "Fewest shots"; level 6's `Plan` gets a new kind `'par'` (floor 6, counts misses, four friends, `instruct-par`); the grown-ups' page lists it under the grown-up band. `npm run game-docs` and `node scripts/content-barrels.mjs` after the edits.

## Build slice and check tier

One slice, **new rules on the existing interaction**: `par.ts` with its twelve boards and queues, `parLoad`, `parShots` and `parAim` in `logic.ts`, level 6's plan and bands, the tally, the restart button and its layout, the board and round endings, the glow's aim, voice, how-to and the rule and layout tests. Checks: typecheck, Bubble Cannon's rule and upright tests, one filtered browser play of level 6 upright at 390 × 844 (both boards, one miss into the glow, one restart, under or on par by the bot), and `fingerdemo` at level 6.

## Open decisions

1. **Bank size and board count.** Twelve boards and two a round follow the game's other levels; a grown-up may want three. The build keeps two unless the phone playtest asks otherwise ([OBSERVATIONS](../OBSERVATIONS.md)).
2. **A couch course on the same bank** (a `courses.ts` entry with `reference: true`, records and badges) needs Bubble Cannon on the couch first: stick aiming, a `control()` bot and a catalog entry. That is its own definition and waits for couch work to resume.
3. **A swap between the loaded and waiting bubble** (the other build-slice proposal) would make par lower and change every pinned value; if it is built, it comes with a version 2 bank.
