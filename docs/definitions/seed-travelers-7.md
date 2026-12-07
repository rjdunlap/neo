# Seed Travelers level 7: What would tell us? (definition)

**Status: defined 2026-12-06; build claimed 2026-12-07 on `claude/seed-travelers-7`.** The build is queued in [READY](../READY.md) as its own Next ten line. This is the last rung of the study's proposed ladder; more mystery cases wait until older players have tried this one (the study: "Try rungs 6–7 with older people before expanding their content pool").

*Game `seed-travelers` · school · defined 2026-12-06 as rung 7 of slice 6 of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order), from the rung 7 row of its [proposed ladder](../deep-dives/subjects/life-science.md#seed-travelers-first-games-proposed-ladder) ("Two mechanism explanations fit the first observation; select an additional trial, then mark which explanations still fit. An uninformative trial is an experiment, not a miss. 'Both still possible' is correct when appropriate; supported finish can reveal and explain the discriminating trial"), under the decisions delegated on 2026-10-23 (the study's [decided paragraph](../deep-dives/subjects/life-science.md#decisions-for-the-developer)). It reuses level 5's three seeds, three helpers and seed–helper table, and three paths of [level 6](seed-travelers-6.md)'s map, unchanged; levels [1–3](seed-travelers.md), [4](seed-travelers-change-one-thing.md), [5](seed-travelers-5.md) and 6 are unchanged.*

**Fun action and purpose.** It is night on the hill. Last night a **mystery seed** went from the hill along one path of level 6's map, and two helpers were on that path: say the wind and the critter. In the dark nobody saw its coat, so either helper could have carried it. She runs night **tests** on the same path, choosing which helpers go (both again, only one, or none); a lantern at each end then shows where the seed ended up. After each test she answers **What still fits?** with three picture cards: one helper, the other helper, or **Both still possible**. When a test has told them apart and she picks the helper that fits, the pet brings the lantern close and the seed's coat shows which seed it was. Learning goal: **two explanations can both fit what we saw; a useful test is one where they predict different results**, and "both still possible" is a real answer, not a failure (the study's [anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits): NGSS 2-LS2-2's models of seed movement and 3-LS4-3's evidence that supports one explanation over another).

**Source check.** None needed: no new seed, structure, helper or path. The table is level 5's, which [its packet](seed-travelers-5.md) checked, and the paths are level 6's toy map. The mystery seed is always one of the three known seeds. Every claim is said "in this game".

## Overlap and identity

Checked against `origin/main` at `df399f234` (GAMES.md and IDEAS.md for evidence, explanation, hypothesis, test and *can't tell*; the definitions folder).

| Neighbour | What it asks | How this differs |
| --- | --- | --- |
| Seed Travelers 4, *Change one thing* ([definition](seed-travelers-change-one-thing.md)) | With a known seed, run a test and claim it answers "is it the helper?" when only the helper changed | Level 4 has one question about a known seed and checks whether a comparison is fair. Here the seed is unknown and there are **two rival explanations**; she picks a test that tells them apart, uninformative tests are free experiments, and she marks which explanations remain |
| [Photo Safari 16](photo-safari-field-notes.md), *Field notes* | Find the photo that rules out one of two flower visitors; *Can't tell* while both fit | The same reasoning with photos. Its page asks this rung to share its accounting; it does, rule for rule (below). Here the evidence is a run she chooses, not a photo she finds |
| [Trackway Tales](../games/trackway-tales.md) 3, *Can we tell?* | Replay movement cards against a fixed trackway; *Can't tell* when two fit | Its evidence is given. Here she chooses the next test |
| [Forecast Detective](forecast-detective.md) | Open clue flaps and decide which weathers remain possible | Its clues are fixed records of one world, and claiming one answer while others remain is a miss once no clue is left. Here a deciding test is always still available, so naming one explanation while both fit stays free, as in Photo Safari |
| [Sense Detective](sense-detective.md) B3 (defined, not built) | Choose an investigation, then mark every toy still possible | Several candidates and a multi-select. With two explanations, *Both still possible* is the set of both, so three cards cover every state without a multi-select |

**Identity: a new level of this game**, because the seeds, helpers and table are this game's and the action is still running seeds with helpers. What is new is choosing a test for its power to tell two explanations apart.

## The cases and their evidence table

**The game's rule, stated in its own terms (and already true at levels 5–6):** each seed has one helper that carries it (the wind the fluffy seed, the critter the hooky seed, the stream the corky seed), and a seed goes along a path whenever its helper is on that path, whether or not another helper is there too. So "the wind carried it" means "the mystery seed is the fluffy seed", and each explanation predicts the result of every test.

**Three authored paths, all with two helpers in level 6's frozen map:**

| Case path | Map | Helpers on it | Explanations (claim cards) | Possible seeds |
| --- | --- | --- | --- | --- |
| hill → stump | board A | wind, critter | the wind, the critter | fluffy or hooky |
| hill → bank | board A | critter, stream | the critter, the stream | hooky or corky |
| hill → bank | board B | wind, stream | the wind, the stream | fluffy or corky |

Each path has two possible truths, so the pool is **six cases**, authored, never generated. Call the path's two helpers *a* and *b* (in the order wind, critter, stream). On every path the four test cards are:

| Test | Predicted if *a* carried it | Predicted if *b* carried it | Informative |
| --- | --- | --- | --- |
| Last night (given: *a* and *b* both on the path) | got there | got there | no |
| *a* and *b* together again | got there | got there | no |
| only *a* | got there | stayed on the hill | **yes** |
| only *b* | stayed on the hill | got there | **yes** |
| no helper | stayed on the hill | stayed on the hill | no |

**What still fits** after a set of tests is the explanations whose predictions match every result. Because the truth's predictions always match, the set is never empty: it is {*a*, *b*} until an *only a* or *only b* test has run, and then exactly {truth}. Two different tests decide it (only *a*, only *b*), and two never can (together, none), on every path.

## The model (`why.ts`)

Its own file beside level 6's `plan.ts`; levels 1–6 and their tests are unchanged. `travels`, `ALL_UNITS` and `ALL_CARRIERS` (from `logic.ts`) and `MAPS` (from `plan.ts`) are reused as they are.

- `WHY_PATHS`: the three case paths above, each `{ board, to: 'stump' | 'bank', pair: [Carrier, Carrier] }`, with `pair` read from `MAPS` (a rule test checks it matches). A case is a path plus a `truth: Unit` with `travels(truth, h)` for exactly one `h` in `pair`.
- `type TestCard = 'together' | 'onlyA' | 'onlyB' | 'none'`; `helpersOn(card)` gives its helper set. `resultOf(case, card)` is `'got'` when some helper in the set `travels` for the truth, else `'stayed'`.
- `type Mark = Carrier | 'both'` (the three claim cards).
- **State** (`WhyState`): the case, the seeded order of the four test cards, `step: 'first' | 'test' | 'done'`, the tests run (each card at most once in the record; a repeat replays it), `misses`, `hints`, `hintCounted` (at most one hint per round, as level 4), the glow target, and a count of tests in a row that ruled nothing out.
- `stillFits(state)`: the pair's explanations whose predictions match last night and every recorded test.
- **Actions:**
  - `runTest(card)`: only in `test` (in `first` it is ignored and the outcome is `first`). Records the card if new and returns its result. Never a miss.
  - `mark(m)` returns an outcome:
    - In `first` (only last night): `both` is **right** and moves to `test`. Either helper **might**: free, stays in `first`.
    - In `test` while both still fit: `both` is **still right** (free); either helper **might** (free).
    - In `test` once one fits: that helper **finishes** (`done`). The other helper is **one miss**, and so is `both`; each outcome names the first deciding test in the record.
  - `restart()`: back to `first` with only last night in the record; misses and hints stay.
- **Hint target** `hintAction`: the *Both* card in `first`; in `test` while both fit, the first of `onlyA` and `onlyB` in the seeded card order; once one fits, that helper's card.

### Rule tests

1. `WHY_PATHS` matches `MAPS`: each named path exists on its board with exactly those two helpers; every case's truth travels with exactly one of them (`travels` gives level 5's nine answers unchanged).
2. **The evidence proof:** for each of the six cases and every sequence of tests (each of the four cards run zero or more times, in any order), `stillFits` equals the explanations consistent with every result, is never empty, always holds the truth, and is a single explanation exactly when the record holds `onlyA` or `onlyB`.
3. `together` always gets there and `none` always stays, for every case; `onlyA` and `onlyB` give opposite results.
4. In `first`, `both` moves to `test` and counts nothing; either helper counts nothing and stays; `runTest` changes nothing.
5. In `test` before a deciding test, every mark is free and none finishes; after one, the truth finishes, and the other helper and `both` each add exactly one miss and never finish.
6. Following `hintAction` from any reachable state finishes in at most one mark, one test and one mark, and never counts a miss.
7. Accounting: the second miss starts the glow and counts one hint; a requested hint counts one hint at most once per round and nothing while a glow is up; the free glow counts nothing; hints survive `restart`.
8. Seeds 0–199 reach all six cases and put each of the four cards first at least once; the same seed gives the same round. `planFor(7)` and `roundFor` at 7 do not alter levels 1–6's plans or rounds.
9. Every spoken line the level uses exists in `voice.ts`.

## Level ID and play order

Appended to `PLANS` as **level 7**, *What would tell us?*; the `level` type widens to include 7. If another change takes 7 first, this takes the next free ID and this page's number is read as a name.

| Band | Window | Change |
| --- | --- | --- |
| toddler | 1–2 | none |
| preschool | 1–3 | none |
| prek | 2–4 | none |
| school | **3–7** | max 6 → 7 |

The study places rung 7 at school's top and older; the 2026-10-23 decision routes older content to school's top and `grownup` only, and this game has no grown-up window, so none is added. No saved level or pin is renumbered. `describeLevel(7)`: "What would tell us?".

## A round, step by step

1. **Night on the hill.** The diorama is tinted dusk-blue: the hill on the left with the mystery seed (a round dark shape with a pale question mark, the same for every case, so its outline gives nothing away), the case's path with its two helper badges (level 6's puff, pawprint and ripple), and the stop (level 6's stump or bank) on the right. A small lantern hangs at the hill and one at the stop. The evidence strip shows card 1, *Last night*: a moon, both helper badges on the path, the seed at the stop. The pet asks (`ctx.instruct`) the case's line, for example "Last night, a seed went from the hill to the stump. The wind blew, and the critter walked by. Can we tell which one carried it?"
2. **Can we tell yet?** The three claim cards rise: the first helper, the second helper, and *Both still possible* (both badges side by side with a question mark). The test cards are dimmed and say "First: can we tell yet?" if tapped (free).
   - *Both still possible*: a soft pentatonic rise, "Right! Both could have carried it. It's too dark to see its coat, so pick a test." The test cards brighten.
   - A helper: "It might have. But the other one could have too. Can we tell yet?" (free).
3. **A test.** She taps one of the four test cards (pictured: both badges, one badge, the other badge, an empty path with a crossed-out circle). The hill and stop lanterns dim, the chosen helpers go along the path (the wind as a drifting puff, the critter walking, the stream as a flowing strip), and the seed is not drawn on the way: in the dark we only see where it ends up. Both helpers leave the hill together, so a *together* test never shows which one took it. Then both lanterns brighten: the seed is at the stop ("The seed got there!") or still on the hill ("The seed stayed on the hill."). A new card joins the evidence strip (helpers on top, the seed at the stop or on the hill below); a repeated test replays and pulses its card instead. Then: "What still fits?"
4. **Marking again**, any time in `test`:
   - *Both* while both still fit: "Right, still both." with the reason for the latest test: "Both helpers were there again, so either one could have carried it." / "With no helper, any seed stays. This test can't tell them apart." (or "Try a test that could tell them apart." before any test).
   - A helper while both still fit: the "might" line (free).
   - The helper that fits, after a deciding test: the deciding card pulses and the pet says its line ("With only the critter, it got there. So the critter carried it." or "With only the wind, it stayed. So it wasn't the wind."). Then the **reveal**: the pet carries the lantern to the seed, the dark shape becomes level 5's close-up of that seed's coat, and "Let's look! It's the hooky seed! Its hooks hold on to fur." Each card in the strip then shows, under it, a small badge for each explanation with a ring (fits) or a cross line (ruled out), so the deciding test is explained by shape, not colour. "A test with just one helper told us. In this game, each seed has its own helper." Then `ctx.finish({ misses, hints })`.
5. One case is one round and one sticker.

No timer and no score. Every test is an experiment, the seed is always back on the hill for the next test, and nothing is lost.

## Misses and hints

The [Photo Safari 16](photo-safari-field-notes.md#misses-and-hints) and Trackway Tales rule, so the two evidence levels agree: naming an explanation that still fits while the other also fits is **free**; claiming against the evidence is a miss.

- **Free, never a miss:** every test, in any order, any number of times; tapping a test card in `first`; *Both* while both fit; either helper while both fit; Restart.
- **A miss:** after a deciding test, marking the ruled-out helper (a gentle boing, the deciding card pulses, its line: "With only the wind, it stayed. So it wasn't the wind.") or *Both* ("This test tells us. Look where the seed ended up.").
- **Glow after two misses:** the truth's card glows, the deciding card pulses and the strip shows its fit marks: one hint.
- **Free glow:** after two tests in a row that rule nothing out, `hintAction`'s test card glows on its own (levels 3, 5 and 6 do the same after stays); it counts nothing.
- **Show a hint** (pause sheet): glows `hintAction`'s target with "Both fit so far. Tap this one." / "Try a test with just one helper." / "Look at this test. Which one still fits?" One hint at most per round in total (the two-miss glow included), none while a glow is up, and it survives Restart.
- **Adaptation:** the shell's rule. No miss is possible before a deciding test, so a round that marks *Both*, runs one deciding test and marks the truth is a smooth round.

## Screen and controls

Its own layout function, `whyLayout(view)`, beside `planLayout`, from `view` in `resize()`. The build's layout test checks every number below at 1024×768, 1366×768, a wide phone landscape and the 768×1024 upright phone area (the game is already `upright`): all targets at least 100, none overlapping another target, the pet's bottom-left square (x up to 220, y from the bottom 220 up), or the shell's top controls.

| Thing | Upright 768×1024 | Sideways 1024×768 |
| --- | --- | --- |
| Diorama (not targets): hill, path, stop | hill (200, 230), stop (568, 230), y 120–340 | hill (170, 210), stop (520, 210), y 110–320 |
| Evidence strip, up to five cards (not targets) | 132×150, centres x 92, 238, 384, 530, 676, y 370–520 | 112×130, centres x 96, 220, 344, 468, 592, y 340–470 |
| Test cards (four, targets) | 160×130 in a row, centres x 120, 296, 472, 648, y 560–690 | 150×130 in a 2×2 block, centres x 765, 925 and y 180, 330 |
| Claim cards (three, targets) | 150×150, centres x 320, 490, 660, y 730–880 (x from 245, clear of the pet's square, which ends at x 220) | 150×150, centres x 420, 590, 760, y 570–720 (x from 345) |

Positions scale from these as fractions of `view` (upright rows at about 22%, 43%, 61% and 79% of the height; sideways the test block's left edge at about 67% of the width). The strip holds last night plus the four tests, so it never grows past five cards. **Input:** ordinary taps through `onTap` with touch-down feedback; no drags. A test is a short chain of scene-owned tweens recomputed from the current layout each frame, so a resize mid-test keeps the helpers on the path; taps other than the pause sheet are ignored while a test plays.

**Art (paper cut-out, crayon outline, [ART-STYLE](../ART-STYLE.md)):** the night tint is a translucent dusk-blue layer over the level 6 hill and stop art, with a paper moon; the lanterns are small paper lamps with a warm glow disc. The mystery seed is a round dark-ink shape with a pale question mark. Evidence cards are cream paper with a moon corner for last night. The reveal reuses level 5's three coat close-ups. Results never depend on colour alone: a seed shape at the stop or on the hill, a ring or a cross line for fit.

## Ghost finger, how-to card and voice

- **Ghost finger (`autotouch`):** taps the first helper's claim card (the "might" line), *Both*, the *no helper* test, *Both* again, then `hintAction`'s deciding test and the helper that fits.
- **How-to card:** one level-scoped block, `from: 7, to: 7`: "Which helper carried the seed? Pick a test." / "A test helps when the two answers say different things." / "Both still possible is a real answer." The note gains nothing new.
- **Co-play:** before each test, one person says what the wind (or the critter, or the stream) would make happen and the other says what the other helper would; if they say the same thing, try a different test.

### Voice

New lines in `src/games/seed-travelers/voice.ts` under `seedwhy.*`, their own prefix and not the rendered `seeds` prefix, so they stay on device speech until clips are made (as `seedtest.*`, `seedfloat.*` and `seedplan.*` did; a feature run cannot render Kokoro clips, and three drafts are stuck on exactly that). Slot each line if the clips test asks. Then `node scripts/content-barrels.mjs`.

| ID | Line |
| --- | --- |
| `seedwhy.ask.breeze-fur` | Last night, a seed went from the hill to the stump. The wind blew, and the critter walked by. Can we tell which one carried it? |
| `seedwhy.ask.fur-stream` | Last night, a seed went from the hill to the bank. The critter walked by, and the stream flowed. Can we tell which one carried it? |
| `seedwhy.ask.breeze-stream` | Last night, a seed went from the hill to the bank. The wind blew, and the stream flowed. Can we tell which one carried it? |
| `seedwhy.right` | Right! Both could have carried it. It's too dark to see its coat, so pick a test. |
| `seedwhy.might` | It might have. But the other one could have too. Can we tell yet? |
| `seedwhy.first` | First: can we tell yet? |
| `seedwhy.got` | The seed got there! |
| `seedwhy.stayed` | The seed stayed on the hill. |
| `seedwhy.what` | What still fits? |
| `seedwhy.still` | Right, still both. Try a test that could tell them apart. |
| `seedwhy.still.together` | Right, still both. Both helpers were there again, so either one could have carried it. |
| `seedwhy.still.none` | Right, still both. With no helper, any seed stays. This test can't tell them apart. |
| `seedwhy.alone.got.breeze` | With only the wind, it got there. So the wind carried it. |
| `seedwhy.alone.got.fur` | With only the critter, it got there. So the critter carried it. |
| `seedwhy.alone.got.stream` | With only the stream, it got there. So the stream carried it. |
| `seedwhy.alone.stayed.breeze` | With only the wind, it stayed. So it wasn't the wind. |
| `seedwhy.alone.stayed.fur` | With only the critter, it stayed. So it wasn't the critter. |
| `seedwhy.alone.stayed.stream` | With only the stream, it stayed. So it wasn't the stream. |
| `seedwhy.tells` | This test tells us. Look where the seed ended up. |
| `seedwhy.hint.both` | Both fit so far. Tap this one. |
| `seedwhy.hint.test` | Try a test with just one helper. |
| `seedwhy.hint.mark` | Look at this test. Which one still fits? |
| `seedwhy.reveal.plume` | Let's look! It's the fluffy seed! Its fluff catches the wind. |
| `seedwhy.reveal.burr` | Let's look! It's the hooky seed! Its hooks hold on to fur. |
| `seedwhy.reveal.corky` | Let's look! It's the corky seed! Its thick, airy coat floats. |
| `seedwhy.done` | A test with just one helper told us. In this game, each seed has its own helper. |

Reused: `seeds.hint` for the free glow. The reveal wording follows levels 1–5's ("fluff to catch the wind", "hooks to hold on", "a thick, airy coat").

## Left for later

More mystery cases (other two-helper paths, such as level 6's bank → garden), a case where last night's record holds two runs, and any grown-up window wait until older players have tried this one, as the study asks. Nothing here adds a seed, helper or path.

## Build checks

**Tier: a new interaction** (choosing a test for its power to tell two explanations apart, then marking the remaining set; level 4's test pick has one question and no rival explanations): `npm run typecheck`; this game's rule tests plus the registry, lands, how-to, barrels and game-docs tests (append the level to any hand-kept order asserts); one filtered scripted play (`BROWSER_SUITE=seeds`, extended: level 7 on one case with a free "might" mark, *Both*, an uninformative test, *Both* again, one miss after a deciding test, one requested hint, then the truth; level 6 regression unchanged) and one upright 390×844 screenshot of level 7 with three cards in the evidence strip; `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers FINGER_LEVELS=7`. `npm run build` because the voice barrel is shared.

**Expected files:** `src/games/seed-travelers/{why.ts, why.test.ts, why-scene.ts, logic.ts, upright.test.ts, game.ts, art.ts, voice.ts, howto.ts}`, the regenerated content barrels, the `seeds` browser suite; at closeout `docs/games/seed-travelers.md` (`npm run game-docs`), this page's status line, the study's slice 6 row, and a verification entry.
