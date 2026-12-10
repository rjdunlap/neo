# Crossword on the couch, levels 5–6 (definition)

Documentation packet, 2026-12-09, branch `claude/define-crossword-couch`, [PR #3087](https://github.com/rjdunlap/neo/pull/3087), source base `ae062c20e`. From the [Crossword definition](crossword.md#what-comes-next)'s later proposal ("the couch version of levels 5–6") and the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md). **Built 2026-12-10** ([PR #3093](https://github.com/rjdunlap/neo/pull/3093)). Built differently from the plan below: the how-to goal line and control rows are shorter than drafted, so the how-to screen fits (the goal drops its last sentence; the top button's keyboard column says the arrows choose); the controller reminder covers the bottom of the wheel for the round's first ten seconds; the couch text-size setting does not reach the game, so the clue sizes are fixed (a follow-up); the three new lines shipped as `cwc.how`, `cwc.five` and `cwc.six` on device speech, a prefix the clip set does not cover, and a voice pass on 2026-12-10 renamed them to `couch.how.crossword` (in `src/content/voice-script.ts`), `cw.five.couch` and `cw.six.couch` and rendered their clips; the key caps still draw P for the top button, which types a letter in this round, so a keyboard closes the wheel only by typing (a Next ten line). On the island, levels 5–6's pause sheet now offers *Reveal a letter* too, because the game has `askForHint` and the couch entry names it.

**Claimed:** `codex/neo-ready-crossword-keyboard-top` takes the keyboard top-button follow-up (READY 4610). Scope: `CouchInput`, key caps and copy in the couch how-to and reminder, controller and Crossword couch regression checks, and the related docs. Depends on the published levels 5–6 and their couch catalog entry.

The fun is the same as on the island: finishing a grown-up crossword where each letter serves two words. On the couch it is a team stop. Two grown-ups (or a grown-up and an older child) share one grid on the TV, one reads a clue aloud and the other spells it. The learning is unchanged: spelling an answer from a written clue, using the letters the crossing words already give.

## What exists today

- **The island game** plays levels 5–6 by touch: tap a square (again to switch Across and Down), type on an on-screen A–Z keyboard or a hardware keyboard, and the grid is checked once every square is full (`src/games/crossword/grownup.ts`, rules in `grown.ts`). Level 5 is a free criss-cross of 7–8 clued words on at most 8 by 8; level 6 is one of eighteen frozen 5 by 5 minis. See the [game page](../games/crossword.md).
- **Couch play** ([COUCH-PLAY](../COUCH-PLAY.md)) offers games listed in `COUCH_IDS` with a `COUCH_INFO` entry (`src/couch/party.ts`, `src/couch/catalog.ts`), drives them through `Game.control(input, dt)`, and plays a "watch me" demo through the game's `autoplay(dt)` bot (`src/couch/demo.ts`). Couch stages take no pointer input.
- **Keys on the couch.** `CouchInput` (`src/engine/controller.ts`) turns arrows into the first player's stick, Enter and Space into the bottom button, Backspace into the left button, Esc into Start, and W and S into the second player's up and down. Letter keys reach a game only through `CouchControls.typed`, and only for a game with the module flag `typing` (Pond Typing). That flag also swaps the how-to diagram for a typing keyboard, hides the help reminder and changes the child's name. It is not right for a crossword that is also played with a controller.

## Couch registration

- **`COUCH_IDS`:** add `'crossword'`. **`UNLOCK_TIERS`:** a new last tier `['crossword']`, after `['jelly-drums']`. A household past that many trips sees it at once; nothing locks again. Not in `keyboardOnly`: the letter wheel plays it on a TV with a controller.
- **`COUCH_INFO['crossword']`:** `band: 'grownup'`, `play: 'together'`, `faceoff: 'team'` (no `score`; the catalog test asks for one only when a face-off compares scores), `demoLevel: 6`, `level: () => 6` for every stop, `hint: 'Reveal a letter'`, no `restart`.
- **Why trips play only level 6.** A mini is 25 squares and ten short clues: a fair length for one stop of a six-stop evening. Level 5's free criss-cross of 7–8 longer words is twice that through a wheel, too long for a shared stop. The couch controls still work at level 5 (the scene is the same, and the tests run the bot there), so a later puzzle-shelf course or island controller play can open it. That is the same split Pond Typing makes with its level 6.
- **The game module:** `crossword` gains `couchLetters: true` (below). It keeps `inputs` unset (touch on the island) and stays without `liveController`: island controller play of levels 5–6 is not part of this definition. A game in `COUCH_IDS` is created with `ctx.couch` set, and only then does the grown-up scene build its couch layout.

## One small shell change: letter keys without the typing flag

A grown-up on a laptop should just type. The build adds one optional `GameModule` field, `couchLetters?: true`: "couch play hands this game the A–Z keys in `CouchControls.typed` while its round is on screen; it is not a typing game." `CouchScene` sets `input.letters` from it in the same place it sets `input.typing` today, and `CouchInput` gains that predicate:

- While `letters()` is true, a single A–Z key (`e.key`, so the letter meant on any layout) goes to `typed` and nowhere else. W and S are letters then, not the second player's up and down.
- Arrows, Enter, Space, Backspace and Esc keep their usual meaning. **There is one path for each key:** Backspace is the left button (erase), never a typed character.
- The module's `typing` flag, the how-to diagram, the help reminder and every other game are unchanged. A test in `controller.test.ts` (or the nearest existing one) checks that with `letters` on a W reaches `typed` and moves no paddle, Backspace still sets `undo`, and with it off a letter reaches nothing.

Under `ctx.couch` the grown-up scene does **not** attach its own `window` keydown listener, so no key is read twice. On the island nothing changes.

## Controls

There is one shared cursor. Either player's pad drives it (`input.players.some(...)`, as Word Search does), and both pressing in the same frame counts once. The grid has two focuses: the **grid** and the **letter wheel**.

**Grid focus**

- **Stick, d-pad or arrow keys:** move to the next letter square in that direction, skipping dark blocks and gaps. If the row or column holds none, move to the nearest letter square on that side (closest along the move, then closest across it). If there is none at all, stay and tick. The axis of the move sets the direction: moving left or right selects the Across word, up or down the Down word, when the square has one that way; otherwise the square's only word. Held directions repeat through the same held-repeat helper Word Search uses.
- **Bottom button (Enter):** open the letter wheel on the selected square. On a square Help has revealed (locked), the wheel opens on the word's next open square instead, or ticks if the word has none.
- **Top button:** switch between Across and Down on a square that has both; otherwise tick. A keyboard does not need it, because the arrows already choose the direction.
- **Left button (Backspace):** erase, with the island's `backspace` rule: clear this square, or step back and clear the one before.
- **Letter keys (laptop):** write the letter with the island's `typeLetter` rule, from either focus, and move along the word. The wheel closes if it was open.
- **Start (Esc):** the couch pause menu, with *Reveal a letter*.

**The letter wheel**

- **The wheel** is a ring of the 26 letters, A at the top and clockwise. The chosen letter is outlined on the ring and shown large in the middle. The five vowels A, E, I, O and U are drawn in a second colour as landmarks.
- **Where it starts:** on the square's letter if it holds one; otherwise on the last letter written this round, which makes double letters quick; otherwise on A.
- **Left and right** turn it one letter, wrapping from Z to A. **Up and down** jump to the previous or next vowel, also wrapping. From any start, every letter is at most **five presses** away, and 2.7 on average. A rule test checks that bound.
- **Bottom button:** write the chosen letter (`typeLetter`) and move to the word's next open square, with the wheel still open. Writing the word's last open square closes the wheel and returns to the grid.
- **Left button:** erase, as in the grid (`backspace`), with the wheel staying open on the square it lands on.
- **Top button:** close the wheel without writing.

The wheel is pure state. `wheelStep(letter, move)` and `wheelStart(...)` go in a small `src/games/crossword/wheel.ts` and the cursor move `moveSquare(puzzle, cursor, dir)` in `grown.ts`, all tested without Pixi.

## Screen

A layout plan in logical units from `view`; the build proves it with one screenshot. These numbers are not proof.

- **Couch layout.** The on-screen keyboard and its `?` key are not built under `ctx.couch`, because there is no pointer. The grid takes their space and grows as large as fits, with squares never under 64 units. A 5 by 5 mini at 1024 by 768 fits at about 110 units below the clue bar. The clue bar keeps its text but not its arrows or speaker, since nothing on a couch stage is tapped.
- **The selected square and the active word** keep the island's highlight. The couch focus ring, the same style other couch games use, is drawn around the selected square while the grid has focus.
- **The letter wheel overlays the middle of the screen** while it is open, over a dimmed grid. Its 26 letter discs are 64 units on a ring of about 273 radius, about 610 across, centred about y450 in landscape (y145–755) and y560 in portrait.
  - Inside the ring sit the active word's clue (at most three lines, 26 points) and a strip of that word's squares (display squares of 48 units, up to 8, with the crossing letters already in them and the square being written outlined). Crossings stay visible while she chooses.
  - The ring stays clear of the pet's corner (x0–160, y548–768) in both orientations.
- **Text size:** the clue bar and the wheel's clue are at least 26 points, the island's size. If the couch's text-size setting reaches the game in `ctx.couch`, the build follows it; otherwise that is noted as a follow-up and not invented here.

## Speech

- **The clue is read aloud whenever the active word changes**, because a couch has no speaker to tap. This uses the existing `cw.clue` line, as level 7 reads its clues on selection. A new line cuts it off.
- **The how-to goal line** is new: `couch.how.crossword`, "Move to a square and press the bottom button to open the letter wheel. Turn it to a letter and press again to write it. On a keyboard, just type. The grid checks itself when every square is full."
- **Controller wording** goes through `COUCH_INFO.lines`. `cw.five` becomes `cw.five.couch` ("Move to a square and write the answer to its clue."), and `cw.six` becomes `cw.six.couch` ("A little crossword: every letter is in two words. Move to a square and write the answer to its clue."). The catalog test's touch-wording check then passes.
- **New lines play on device speech.** Their clips are a later voice pass, queued as its own line, and the build does not run the voice model. (Rendered 2026-12-10.)

## Accounting, help and finishing

These are unchanged from the island:

- **Judging.** Nothing is judged until every square is full. A wrong check is one miss, whatever the number of wrong words; the wrong squares are circled and stay editable, and the grid is checked again only once every circled square has changed.
- **Help.** *Reveal a letter* in the pause menu calls `Game.askForHint`, which is the island's Help: one right letter of the selected word, preferring a crossing, locked. It counts one hint each time.
- **Finishing.** The round finishes once through `ctx.finish({ misses, hints })`, with one couch sticker. It is a team stop, so both players share the result (`winner: 'team'`). There is no restart, no timer and no give-up path; Help can always finish the grid.

## The bot (`autoplay`)

`autoplay(dt)` returns `CouchControls` that play through `control()`, never editing the grid or calling `finish` itself:

1. Move the cursor to the first square not holding its right letter, by the shortest run of moves.
2. Press the bottom button.
3. Turn the wheel to the right letter by the fewest presses.
4. Press the bottom button again, and repeat.

Each press is held for one frame, with about 0.25 s between presses, so the how-to diagram lights each part. On its first pass it writes one wrong letter, to show a circled check and a fix, as Word Search's bot shows a cancelled line. The demo plays a level 6 mini.

## Rule tests

- **Wheel:** `wheelStep` wraps, and the vowel jumps land on A, E, I, O and U. Every letter is reachable from every start in at most five presses.
- **`wheelStart`:** follows the square's letter, then the last letter written, then A.
- **`moveSquare`:** never lands on a block or a gap. Every letter square of every mini and of 200 seeded level 5 grids is reachable from every other by moves. A move's axis selects that direction's word when the square has one.
- **The bot** finishes every one of the eighteen minis and 50 seeded level 5 grids through `control()` alone. It makes exactly one miss (the check after its planted wrong letter) and takes no hints.
- **Couch catalog and party:** the existing `catalog.test.ts` and `party.test.ts` cover the new entry: demo level in the band's range, a part on every controls row, the touch lines replaced, `COUCH_IDS` and `UNLOCK_TIERS` agreeing, and save repair keeping a crossword sticker.
- **Controller:** the `letters` predicate test in the shell section above.

## Controls rows for the how-to

| Parts | Text | Keys |
| --- | --- | --- |
| stick, d-pad | Move around the grid. In the wheel, left and right turn one letter; up and down jump to a vowel. | Arrow keys |
| bottom | Open the letter wheel on a square. In the wheel, write the letter and move along the word. | Enter, or type the letter |
| top | Switch between Across and Down. In the wheel, close it. | Arrows choose the direction |
| left | Clear a square and step back. | Backspace |
| start | Pause menu: reveal a letter. | Esc |

Each row names a pad part, as `catalog.test.ts` requires of every game that is not a typing game. On a laptop, the keyboard row names the letter keys in words.

## Saves

`CouchSave` keeps its version. `stickers` and `seen` take the new ID through their existing repair, which filters by `COUCH_IDS`, and the unlock tier is derived from `trips`, never stored. There is no course, so `courses` is untouched. The island save does not change. As on the island, a trip may draw the mini played last time, because nothing new is stored.

## Not in this definition

- Island controller play of levels 5–6 (`liveController`).
- A puzzle-shelf course of minis.
- Couch play of the children's levels 1–4 or level 7, which are drag games built for touch.
- Clue reading tied to the couch text-size setting, if the setting does not reach the game.

## Check tier

**Shell tier**, because `CouchInput`, `CouchScene` and the `GameModule` type change:

- `npm run typecheck`, unit tests (the crossword folder, `src/couch`, the controller test, and `npm test` through PR CI), and `npm run build`.
- One filtered `BROWSER_SUITE=couchgames` run that reaches the crossword stop: open the wheel, write a letter, type a letter on the keyboard, one wrong check and one *Reveal a letter*.
- One landscape screenshot with the wheel open.
- Not `couch` or `couchcourse` in full: no trip, face-off, finale or course code changes.

## Defaults (October 23 standing rules)

Each default stands under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) unless the developer says otherwise:

1. **A team stop** (`play: 'together'`, `faceoff: 'team'`), because a crossword is talked through together, not raced.
2. **Trips play level 6 only**; level 5 waits for a course or island controller play.
3. **Laptop letters through a narrow `couchLetters` opt-in**, not the typing flag. The alternative, a laptop also using the wheel, was rejected because a grown-up with a keyboard should type.
4. **The letter wheel steps by letters and vowels.** Pointing the stick at a letter by angle was rejected: a d-pad and arrow keys give only eight directions, and steps work the same on every input.
5. **No restart and no course** in this slice.
