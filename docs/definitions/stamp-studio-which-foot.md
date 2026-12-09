# Stamp Studio level 17: Which foot made this print? (definition)

**Built:** level 17 (PR #3003, 2026-12-08); its eight `whosefoot.*` lines got Kokoro clips 2026-12-08 ([PR #3011](https://github.com/rjdunlap/neo/pull/3011)); nothing left to build here, read “What it adds” for the rules.

Defined 2026-12-08 on `claude/define-stamp-studio-which-foot` ([PR #2999](https://github.com/rjdunlap/neo/pull/2999)), docs only, from [Trace Prints](trace-prints.md#open-decisions)' decision 1 (*a preschool comparison step, "which foot made this print?", later, which would be a checked answer and needs its own definition and accounting*). It is the "younger comparison mode" the deep-time study keeps out of Trackway Tales: its [candidate row](../deep-dives/subjects/deep-time.md#candidates-and-overlap-decisions) says a trackway game that only asks "which foot matches?" should be a younger comparison mode instead, and [Trackway Tales](trackway-tales.md) rejects that question for itself. **Built 2026-12-08** ([PR #3003](https://github.com/rjdunlap/neo/pull/3003)).

**What it adds:** one appended level of `stamp-studio` (`src/games/stamp-studio/`), ID **17**, for `preschool`. The tray is level 9's mud. A print is already pressed in it (*someone walked here*); below the mud wait three makers, a duck foot, a cat paw and a rain boot. She taps the one she thinks made the print, and it presses its own fresh print **right beside** the waiting one. The same shape is a match; a different shape is a gentle miss, and the two different prints side by side are the explanation. Four prints make a round.

**Learning purpose:** compare two marks by their shape and find the thing that made one: the step after levels 8–9 (*a thing leaves its own shape*), and the seed of reading a trace. Prints are brown dents whatever the maker's colour, so only the shape can match: toes, a pad, a sole. These are **fresh prints only**, as at levels 8–9: nothing is old, nothing turns to stone, and no line says *fossil*, *long ago*, *dinosaur* or a span of time, so the deep-time reviewer is not needed ([Trace Prints' decision 5](trace-prints.md#open-decisions)). The duck foot, cat paw and boot are invented cartoon shapes, not a claim about how a real animal's track looks.

- Levels 1–16, their IDs, rules, kept pictures, stickers and pins do not change. `PLANS` ends at 16 (*Wrapping paper*) today, so this is the next free ID. No band, land, registration, save field, `STAMP_KINDS` entry, journal entry, creation slot or couch entry is added.
- Pre-K and school do not get it (they compare far finer things elsewhere); lap and toddler keep levels 8–9 as free creative play.

## Bands and ranges

| Band | Before | After |
| --- | --- | --- |
| preschool | `{ min: 3, max: 12, order: [3, 4, 5, 6, 12] }` | `{ min: 3, max: 17, order: [3, 17, 4, 5, 6, 12] }` |
| lap, toddler, pre-K, school | unchanged | unchanged |

`entryLevels` becomes `[7, 8, 9, 10, 11, 17]`.

**Why second, not first.** A new preschooler still starts on level 3, a picture, so her first Stamp Studio round is never a test; two smooth rounds there step her to 17, and two smooth rounds at 17 step her on to 4. Two struggling rounds at 17 (four misses or two hints each) step her back to 3, where nothing can be wrong.

**What a saved or pinned level does** (`clamp` and `landing` in `src/progress/difficulty.ts`):

- 17 is an entry level, so a saved 17 carried to pre-K (max 14) or school (max 16) starts that band at its easiest level (4, 5), never at its top; carried to toddler (max 11) it starts at 9. Without the entry, pre-K would read 17 as "above the top" and start her on 14.
- Raising preschool's `max` to 17 changes where an unlisted 13–16 lands: the nearest listed ID, ties to the lower. 13 and 14 still land on 12; **15 and 16 now land on 17**, not 12. Both are preschool levels, and such a save only reaches preschool when a grown-up moves a school-age profile's birth month down, so this is accepted and pinned in a rule test rather than special-cased.
- A preschool save at 3, 4, 5, 6 or 12 keeps its level.

## The screen

Level 9's tray, background, mud blots, and the pet and Home/help places, unchanged (the paper rectangle at 180, 135, `v.w − 350` by `v.h − 290`). There is **no green arrow and no back arrow**: the round ends itself after the fourth match, and nothing she does needs undoing.

| Part | Where and how big |
| --- | --- |
| The waiting print | Centred at `(w / 2 − 100, h / 2)` of the tray, pressed with `sfx.squish()` and no lifting maker (nobody is seen making it). The same dent as levels 8–9 (`printArt`), no tilt and never mirrored, so the comparison is shape against shape |
| The compare spot | `(w / 2 + 100, h / 2)`: where a chosen maker presses its own print. Centres 200 apart, so two 150-across prints leave a 50-unit gap; on the 578-wide upright phone tray they span 114 to 464 |
| Maker buttons | Three `RoundButton`s of radius 60 (120 across) showing the maker in colour (`traceArt`), along the bottom at `spread(3, 185, v.w − 180, 135)`, y `v.h − 77`, always in the order duck foot, cat paw, boot, so a button's place is never the clue |
| Mud taps | The mud takes a tap only to show a small soft dimple that fades (touch feedback); it makes no print and counts nothing |

**A choice.** On touch-down the chosen button bounces and, the first time each maker is chosen in a round, plays its sound (`sfx.animal('quack')`, `'meow'`; the boot a double `sfx.squish()`). The maker then presses at the compare spot, pressed flat and lifting away as at levels 8–9 (0.35 s), leaving its print beside the waiting one.

- **Same shape (a match).** `sfx.sparkle()`, both prints shimmer once, `ctx.say('whosefoot.yes')`. After 1.2 s both prints smooth away (fade 0.3 s) and the next waiting print is pressed with `ctx.instruct('whosefoot.next')`. Buttons ignore taps during that 1.5 s, so one match cannot be counted twice.
- **A different shape (a miss).** `sfx.boing()`, `ctx.say('whosefoot.no')`, and the wrong print **stays** beside the waiting one, so she can see the difference. Tapping another maker replaces it at once (no waiting); tapping the same wrong maker again while its print still shows does nothing and counts nothing.
- **The second miss on one print** glows the right maker's button (the level-11 `choiceGlow` ring) and says its clue line (`whosefoot.lookduck`, `whosefoot.lookpaw` or `whosefoot.lookboot`) instead of `whosefoot.no`. The glow stays until that print is matched.

**Ending.** After the fourth match, `ctx.say('whosefoot.done')` with `sfx.sparkle()`, a 0.9 s wait, then `ctx.finish({ misses, hints })` with the round's real counts and **no `creation`** (nothing is kept, so the treehouse button does not appear). One sticker, as always, with or without help. The buttons do nothing after the finish (the same `done` guard as levels 8–9).

## The makers

`TraceMakerId` gains `'boot'`; `TRACE_MAKERS.boot = { name: 'Rain boot', across: 120, toes: 0 }` (no animal sound). Its shape in `SHAPES` (`logic.ts`): a sole outline 120 wide and 200 long, wider at the toe end with a narrow waist, a separate rounded heel, and four tread lines across the sole as `lines`; `traceArt('boot')` draws it in `swatch.blue` with a darker rim. Duck foot and cat paw are levels 8–9's, unchanged.

**Why a boot, not a hen foot.** With only two makers a guess is right half the time, so two "smooth" rounds would be nearly free; three makers make it a third. The boot is [Trace Prints' decision 4](trace-prints.md#open-decisions) alternative and differs from both feet in outline, not in a detail: a long sole against three long toes and against round pads. A hen foot (thin separate toes against the duck's webbed fan) is the finer pair, left for later in [Open decisions](#open-decisions).

## Accounting

One request per waiting print, counted with `newRequestTally`, `missOnRequest(tally, ASK_HINT_AFTER)` and `hinted` from `src/progress/coach.ts`, exactly as level 11 (*Stamp a duck!*) counts its asks:

- **A miss:** a tap on a maker whose shape is not the waiting print's (one per new wrong choice).
- **A hint:** the glow and clue line after the second miss on one print, counted once for that print.
- **Free:** tapping the mud, tapping the same wrong maker while its print still shows, taps during a match's 1.5 s, the how-to card, and the pet repeating the instruction.

A guessed round is rarely smooth: four first-try matches by chance is 1 in 81. `TracePrints.complete()` keeps its 0/0 for levels 8–9; this level reports its own counts from its own class (below).

## Logic (`logic.ts`)

- `StampPlan` gains `whose?: { makers: readonly TraceMakerId[]; prints: number }`, and `prompt` gains `'whose'`. `PLANS` gains, at index 16 (ID 17): `{ kinds: [], color: false, move: false, transform: false, prompt: 'whose', name: 'Which foot made this print?: tap the foot whose shape matches the print in the mud', whose: { makers: ['duck', 'paw', 'boot'], prints: 4 } }`.
- `whoseRound(rng, makers, prints)`: the round's answers, a seeded pick from every sequence of `prints` makers in which each maker is the answer at least once and no answer comes twice in a row (18 sequences for three makers and four prints).
- `WhoseState = { answers, at, showing: TraceMakerId | null, tally: RequestTally, done }` and `whosePick(state, maker)`, returning `'match' | 'miss' | 'again'` and whether a hint is due and the round finished. `'again'` is the free repeat of the showing wrong maker. Pure, so every accounting rule above is a unit test.
- `WHOSE_GAP = 100`, half the distance between the waiting print's centre and the compare spot's.
- `whoseDemo(state)`: the ghost finger, which also feeds `autotouch`. It taps the right maker for each print, except that on the round's first print it taps one wrong maker first, so the demonstration shows a different print appearing beside and then the match.

## Implementation shape (`whose.ts`, `art.ts`, `game.ts`, `index.ts`)

A separate `WhoseFoot implements Game` class in a new `whose.ts`, so levels 8–9's `TracePrints` and the paper levels' class are untouched: `create` in `game.ts` dispatches `planFor(ctx.level).whose ? new WhoseFoot(ctx) : planFor(ctx.level).trace ? new TracePrints(ctx) : new StampStudio(ctx)`. The mud tray (sheet fill, border and the five blots) moves from `TracePrints.resize` into one `drawMud(sheet, blots, w, h)` in `art.ts` that both classes call, rather than being copied. `WhoseFoot` owns the prints, buttons, glow and tweens through `ctx.tw`, guards its waits with `done` and `destroyed` checks (a destroyed scene's tweens never resolve), and has no drag handles or listeners to release (taps use `onTap`). `levels` and `entryLevels` change as in [Bands and ranges](#bands-and-ranges); `skills`, `region`, music (`STYLES.paint`), sticker, hub icon and `touchDemo: true` are unchanged. `describeLevel(17)` is the plan's `name`.

## Rule tests (`logic.test.ts`, or a new `whose.test.ts`)

1. **Unchanged below.** `PLANS[0..15]` are deep-equal to a pinned copy, and `roundPlan(level, seed)` for levels 1–16 gives the same result as before for fixed seeds; the sticker pin test still passes.
2. **Bands and landing.** `levels('preschool')` is the new range and the other four bands are unchanged; `landing(17, …)` gives pre-K 4, school 5 and toddler 9; preschool's `clamp` sends 13 and 14 to 12 and 15 and 16 to 17; a fresh preschooler's `firstLevel` is still 3.
3. **Fair rounds.** For 500 seeds `whoseRound` gives four answers, each maker at least once, never one twice in a row, and all 18 sequences appear.
4. **Different marks.** No two of duck foot, cat paw and boot share both toe count and print outline: their drawn print bounds differ in aspect by at least 15% pairwise (the level-9 test, widened to three).
5. **Accounting.** A first-try round is 0 misses and 0 hints; one wrong maker then the right one is 1 miss and 0 hints; two different wrong makers on one print are 2 misses and exactly 1 hint, and a third wrong tap on that print adds a miss but no second hint; tapping the showing wrong maker again (`'again'`) counts nothing; the finish comes exactly once, on the fourth match.
6. **The demo** reaches the finish from a fresh round in at most `prints + 1` taps, with exactly one miss and no hint.
7. **It fits.** At four views (landscape and upright phone, landscape and portrait tablet) both prints lie wholly inside the tray with at least 40 units between them; the three buttons are 120 across, inside the screen, at least 15 apart, and clear of the pet's bottom-left corner.
8. **Wording.** No `whosefoot.*` line and no level-17 how-to line matches `/fossil|long ago|dinosaur|million|stone|extinct/i` (Trace Prints' test 7, extended).

## Voice lines (`voice.ts`)

All slot-free, so rendered clips replace device speech without slot fragments (rendered 2026-12-08, [PR #3011](https://github.com/rjdunlap/neo/pull/3011)).

| ID | Line | Said |
| --- | --- | --- |
| `whosefoot.start` | *Someone walked in the mud! Which foot made this print? Tap it.* | `ctx.instruct`, at the start |
| `whosefoot.next` | *Another print! Which foot made this one?* | `ctx.instruct`, for prints 2–4 |
| `whosefoot.yes` | *Yes! The same shape!* | a match |
| `whosefoot.no` | *A different shape! Look at the two prints.* | a miss |
| `whosefoot.lookduck` | *Look for three long toes, joined like a fan.* | the hint, when the duck foot made it |
| `whosefoot.lookpaw` | *Look for one round pad and four round toes.* | the hint, when the cat paw made it |
| `whosefoot.lookboot` | *Look for a long sole with stripes across it.* | the hint, when the boot made it |
| `whosefoot.done` | *You found who made every print!* | the finish |

Run `node scripts/content-barrels.mjs` after adding them.

## How-to card (`howto.ts`)

- Steps: `{ from: 17, to: 17, text: 'Tap the foot that made the print in the mud. It presses its own print beside it, to compare.' }`.
- Finish: `{ from: 17, to: 17, text: 'A different shape is a gentle miss; two misses on one print glow the right foot. The fourth match finishes the round.' }`.
- The back-arrow lines already stop at 16, so none claims 17; check that no green-arrow line without a range now claims 17 either, and give it `to: 16` if one does.
- The goal (*Make a picture with stamps.*) and the `note` (*Every picture is welcome.*) stay: level 17 makes and judges no picture, as level 11 already lives with. Keep the card within the screen: check the level-17 card upright on a phone.
- Off-screen (README and GAMES only): press a fork, a toy car's wheel and a finger into playdough, then take turns guessing which made each mark.

## Build and check tier

A new interaction inside an existing game (a new `Game` class and a checked answer): `npm run typecheck`; Stamp Studio's unit tests and the registry, how-to and voice tests; **one** filtered scripted play of level 17 through the `creative` suite's `CREATIVE_ONLY=stamps` loop (`scripts/browser/suites/creative-batch.mjs`, extended to 17): a first-try match, one wrong maker, a second wrong maker on the same print (the glow and one hint), then the finish, asserting the score; `BROWSER_SUITE=fingerdemo FINGER_ONLY=stamp-studio` at 17; one upright phone screenshot with a wrong print beside the waiting one. `npm run build` only if a shared file changes (it does not, by this shape: voice and how-to live in the game's folder). Only a person can tell whether a three-year-old compares the two prints or just tries every button, and whether *joined like a fan* reads to her.

### Expected files

`src/games/stamp-studio/logic.ts`, `whose.ts` (new), `art.ts`, `trace.ts` (the shared `drawMud` call only), `game.ts`, `index.ts`, `voice.ts`, `howto.ts`, `logic.test.ts` or `whose.test.ts`; `scripts/browser/suites/creative-batch.mjs`; [the game's page](../games/stamp-studio.md) (`npm run game-docs`), the [Stamp Studio dive](../deep-dives/stamp-studio.md)'s slice 18 and [Trace Prints](trace-prints.md)' decision 1.

## Open decisions

Each has a default the build uses; none blocks it.

1. **The makers.** Default: duck foot, cat paw, rain boot. Alternative: a hen foot as a fourth maker (or a second level), making the fine pair *webbed fan against thin separate toes*; that is a pre-K step and needs its own clue line.
2. **Bands.** Default: preschool only, second in its order. Alternative: also first in pre-K's order as a warm-up.
3. **Round size.** Default: four prints. Alternative: three, if a person sees her tire before the fourth.
4. **After the round.** Default: the round ends itself on the fourth match, with nothing kept. Alternative: a free mud spell with all three makers and the green arrow afterwards, as level 11 opens free stamping after its asks.
