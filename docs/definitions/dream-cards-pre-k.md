# Dream Cards, level 4: Little dreams (definition)

Defined 2026-12-08 from the [Dream Cards definition](dream-cards.md#open-decisions)'s decision 4 and the [social-emotional study](../deep-dives/subjects/social-emotional.md#dream-cards-turn-the-existing-seed-into-a-definition)'s "pre-K considered separately". **Built 2026-12-08** ([PR #3023](https://github.com/rjdunlap/neo/pull/3023)); no device evidence. It extends the built game ([game page](../games/dream-cards.md)) and keeps level 1's pictures, clues, fit table, deals, reveal, Help, *Show me*, seats, Swap and finish unless this page says otherwise. Checked against `origin/main` at `aad0396ef`.

**Fun action and purpose.** The same round as level 1, made for a pre-K player who cannot read the clue words: the pet names the three dream pictures out loud, says its clue, and a cloud hides its dream. She points to the picture the clue makes her think of, the cloud's dream turns over and they look at both picks together. On her turn the pet reads her the three clues aloud before she chooses, and she gives one with a tap and the tick. The learning purpose is level 1's, at a younger entry: **one word can make two people think of different pictures, and a clue is a way of sharing what you see.** Nothing is wrong, nothing is scored, and it claims no social-skills, empathy or reading benefit.

## Why a level, not a new game

The action (one person gives a clue about a hidden picture, the other points, the picture is revealed) is level 1's. Pre-K changes only how the round is heard and how a clue is confirmed, so this is a new level of Dream Cards. The [level 1 overlap table](dream-cards.md#overlap) still holds. The pre-K games nearest to it are [Thought Bubbles](../games/thought-bubbles.md) and [Not Always](../games/not-always.md), both pre-K games in Story Grove: there one card is the answer (what a friend thinks, or the card that breaks a claim). Here no picture is the answer.

## What the old gate asked, and how this answers it

Decision 4 said pre-K waits "until the blanket and six clues have been seen on a phone". That is a person check on a younger child, which is [parked](../DEVICE-CHECKS.md), so this level does not wait on it. It answers the gate by design instead:

- **The clues are never read by her.** Every clue is spoken when it appears and on every tap, and the clue for her turn is said again by `ask-point` (as built).
- **The pictures have names she has heard** before the reveal uses them.
- **The cloud is narrated** when it falls on the pet's dream, so it reads as a game ("my dream is hiding"), not as something taken away.
- **Giving needs no double tap.** Level 1 confirms a clue with a second tap on the same token, which a four-year-old is likely to miss or do by accident. Level 4 confirms with the tick, as pointing already does.

Whether a pre-K child enjoys it stays a person check on a phone, not a gate.

## Bands and ladder

- **Level ID 4**, the next free stable ID (`LEVELS` ends at 3). No saved level or pin is renumbered.
- `LEVELS = { prek: { min: 4, max: 4 }, school: { min: 1, max: 3 } }`. Pre-K plays only level 4, as Word Code's [pre-K entry](word-code-pre-k.md#bands-and-ladder) does; it does not step up into level 1, which has the double-tap give and no read-aloud pictures.
- **School is unchanged** (1–3). Putting 4 first in school's order would start every school player one rung below the level 1 they manage.
- `entryLevels: [4]` on the module (`GameModule.entryLevels` in `src/games/types.ts`), so a saved 4 carried into school (a birthday, a pin) starts at school's easiest level, not "above the top".
- `bands: ['prek', 'school']`. Still no `preschool`, `toddler`, `lap` or `grownup`.
- `describeLevel(4)`: *Little dreams: hear the clues, point to a picture*.

## Code traps the build must fix

Places where the built code assumes levels 1 to 3:

- `game.ts` sets `this.level3 = ctx.level >= 3`, so level 4 would open level 3's build screen. Make it `=== 3`, and add `this.little = ctx.level === 4`. `this.twoClues = ctx.level === 2` is already right.
- `describeLevel` returns level 3's name for `level >= 3`. Check 4 first.
- The tick button (`tickBtn`, named *This one*) calls `pointNow()`, which only handles `point` and `again`. At level 4 a tick in the giver's `choose` phase calls `confirmGive()`.
- `tapToken` confirms a give on the second tap of the same token. At level 4 a second tap only says the word again; the tick confirms.
- `howto.ts`: the two `from: 3` steps would show on level 4. Give both `to: 3`. The `to: 1` pointing step and the `to: 2` giving step already stop below 4; level 4 gets its own steps (below).
- `autotouch()` gives by tapping a fitting clue twice. At level 4 it taps the picture, a fitting clue, then the tick.
- `logic.test.ts` checks `LEVELS.school` only, so it needs no change, but add the pre-K range to it.
- The sticker (`pictureSticker`), the layout (`dreamLayout`) and the deals (`dealRound`) need no change: level 4 uses level 1's board.

## The round

- **Seats:** the pictured chooser as built, *Me and the pet* first. Two-person play (a grown-up beside her) is the natural co-play here and keeps *Pass it*.
- **Deal:** `dealRound`, level 1's 28 valid deals of 400 unchanged, so every dealt clue fits at least two dealt pictures and every dealt picture fits one dealt clue. No new counts.
- **Names first.** When the cards appear, each of the three pictures pulses in turn and is named with the built `dream-cards.word` line. A tap on a card names it again at any time (as built).
- **The pet gives first** (turn 1, as built). It says `dream-cards.pet-clue`, then the cloud falls and the pet says the new `dream-cards.little-cover`. In solo play the cloud lifts by itself after the scene's fixed wait (as built), and `ask-point` says the clue again.
- **She points:** tap a picture (named), then the tick; *Show me* reveals without pointing, as built. The reveal plays level 1's `same`, `both-fit` or `new-view` line.
- **Swap, her turn to give:** before she chooses, each of the three clue tokens pulses in turn and is said with `dream-cards.word`, then `dream-cards.little-give` is instructed. She taps a picture (named, selected), taps a clue (said, selected), and the tick appears at full strength once both are chosen. Tapping another picture or clue changes the choice. The tick confirms and the cloud falls, as built.
- **The pet points** with `petPoint` and the round reveals as built. Swap is offered once; the second round ends with *Finish* alone.

## Accounting, help and finishing

As level 1: **no misses** (`ctx.finish({ misses: 0, hints })` always reports 0), Help counts one hint and glows a picture the clue fits (listener) or a clue the picked picture fits (giver), never the hidden picture, and *Show me* is a supported ending. One level only, so `difficulty.ts` has nothing to step. One sticker per round. Nothing is saved, scored or compared.

## Speech (`voice.ts`)

Two new lines, each with a `{name}` slot so they stay on device speech (CI requires a rendered clip for every slot-free line). Picture and clue names reuse `dream-cards.word`. No line says right, wrong, correct or mistake, or what anyone feels.

| Key | When | Line |
| --- | --- | --- |
| `dream-cards.little-cover` | the cloud falls on the pet's dream | "My dream is hiding under the cloud, {name}." |
| `dream-cards.little-give` (instructed) | her turn to give, after the clues are read | "Tap a picture, then a clue about it, then the tick, {name}." |

Run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts` change.

## How-to card (`howto.ts`)

- New level-4 step (`from: 4`): "When it is your turn to point: tap the picture the clue makes you think of, then press the tick. Show me turns the picture over without pointing."
- New level-4 step (`from: 4`): "When it is your turn to give: the pet says the clues. Tap a picture, tap a clue, then press the tick. The cloud hides your picture."
- The two level-3 steps become `from: 3, to: 3`.

## Rule and registry tests

1. `LEVELS.prek` is `{ min: 4, max: 4 }`, `LEVELS.school` is still `{ min: 1, max: 3 }`, and `describeLevel(4)` is level 4's own name while 1 to 3 keep theirs.
2. The module lists `bands: ['prek', 'school']` and `entryLevels: [4]`; a saved 4 lands on school's level 1.
3. Level 1's deal, fit-table and `revealKind` tests already cover level 4's board; no new counts.
4. The existing layout test already checks the board at every band and both orientations; the registry and lands tests pick up the new band.

## Land

Dream Cards stays in **Story Grove**. Its pre-K side lists 19 games today (counted from the modules' `bands` on `origin/main`), so it already pages: `landPages` leaves room for the host, both arrows and the signpost, which is 9 games a page, so 19 games are three pages (7, 6, 6). With Dream Cards it lists 20 and stays at three pages (7, 7, 6). The lands test confirms this at the build. School is unchanged, since Dream Cards is already there.

## Settled and open

**Settled here:** level 4, pre-K only; level 1's board, deals and reveal; pictures named and clues read aloud when they appear; a tick, not a second tap, to give; two new spoken lines; Story Grove.

**Open, not blocking:** a two-clue choice instead of three for a younger giver (would need its own deal count); preschool; whether the read-aloud names and the tick-to-give should also come to school level 1 once level 4 is played.

## Build batch

One build line, after this definition merges: `dream-cards` level 4 *Little dreams* (pre-K entry): `LEVELS.prek`, `entryLevels`, `bands`, `describeLevel`, the code traps above, the read-aloud pulses, tick-to-give, two voice lines and the how-to steps, the tests above, then `npm run game-docs`. New-level tier: typecheck, the game's rule tests, one browser play of level 4 (pet gives, she points, Swap and she gives with the tick, then *Finish*) and `fingerdemo` at it.
