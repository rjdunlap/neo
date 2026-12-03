# Seed Travelers level 4: Change one thing (definition)

**Built:** level 4 (PR #2421); rung 5 is built (PR #2649) as [*A new way to travel*](seed-travelers-5.md); rung 6 is defined as [*Two patches, several plans*](seed-travelers-6.md); rung 7 stays as the study records it. Departures: voice ids are `seedtest.*`, not `seeds.test.*` (cloud sessions cannot render Kokoro clips and `seeds` is a rendered prefix, so these stay on device speech); upright, the stack moves down to the middle of tall phone views; at most one hint is counted per round in total.

*Game `seed-travelers` · pre-K and school · defined 2026-11-28 as rung 4 of slice 6 of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order), from the rung 4 row of its [proposed ladder](../deep-dives/subjects/life-science.md#seed-travelers-first-games-proposed-ladder), under the decisions delegated on 2026-10-23 (the study's [decided paragraph](../deep-dives/subjects/life-science.md#decisions-for-the-developer)). It reuses the seeds, helpers, trips and tray that [levels 1–3](seed-travelers.md) built. Rungs 5–7 (a floating fruit, two patches, an evidence mystery) stay as the study records them, one definition per later session.*

**Fun action and purpose.** Two little test tables sit one above the other. The top one is the **known trip**: the fluffy seed with the bellows, or the hooky seed with a critter, and it always arrives. A picture question rings the helper on it with a big question mark: "Is it the wind that carries the fluffy seed?" Below, three test cards each show a seed and a helper. She taps a card, it slides into the bottom table, and both trips run side by side. Then she decides whether that test answers the question by tapping the **looking glass**. Learning goal: **a fair test changes only the thing you are asking about.** Every test card ends with the seed on the hill, so the result alone never tells her which card answers the question; what tells her is what changed (the study's [anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits): Head Start P-SCI's comparison and supported investigation, and NGSS 2-LS2's one-variable investigations with matched trials; no new source was opened). Levels 1–3 asked which helper suits which seed; here the pairings are known and the decision is which comparison is fair, which none of them asks.

**Overlap checked** against `origin/main` at `a3e09b3ec` (a search of GAMES.md and IDEAS.md for fair tests, changing one thing and variables, and the definitions folder). [Ramp Race](../games/ramp-race.md) has fair tests of height and floor, but its question is how far and its tests are built by changing a ramp; [Growing Conditions](growing-conditions.md) compares plants given or denied water and light over time. Neither asks her to judge, from pictures of two set-ups, whether a comparison changed one thing or two. The idea notebook's *Plant Lab* (school) changes one slider at a time on a pot, but it is unbuilt and grows a plant, which this game never shows. Seed Travelers level 3's trial board records pairings but never compares two of them. **Identity: a new level of this game**, because the seeds, helpers, trips and table are the same and only the decision is new.

## The model (`logic.ts`)

Additions only; levels 1–3 and their tests are unchanged.

- **A third helper condition, `none`:** no helper at all. `travels(unit, 'none')` is false for both seeds. On screen it is the helper's **dashed empty outline** (a bellows-shaped outline in the wind question, a critter-shaped one in the fur question), so "no helper" is read by shape, never by colour or a word. The `Carrier` type stays `'breeze' | 'fur'`; level 4 uses `Helper = Carrier | 'none'`.
- **A test** is `{ unit: Unit; helper: Helper }`.
- **A question** is the known trip, one of the two travelling pairings, and always asks about **the helper**, as the study's row does ("same unit and same departure… changes the carrier alone"). That gives exactly two questions:

| Known trip | Spoken question |
| --- | --- |
| fluffy seed, bellows | "Is it the wind that carries the fluffy seed?" |
| hooky seed, critter | "Is it the fur that carries the hooky seed?" |

- **The cards** for a known trip are the three tests that differ from it: the same seed with no helper (`none`); the other seed with the same helper; and the other seed with no helper. For the fluffy seed and the bellows they are fluffy seed + none, hooky seed + bellows, hooky seed + none.
- **What changed:** `changed(known, test)` is the set of `{ 'seed', 'helper' }` on which they differ. It is metadata, never read from the animation.
- **A fair test** is one whose `changed` set is exactly `{ 'helper' }`. Each question has **exactly one** fair card (the same seed, no helper), one card that changes only the seed, and one card that changes both. Two cards show the dashed outline, so "pick the empty helper" alone does not find the fair card; she has to see that its seed matches. Because all three cards stay on the hill (none of them is a travelling pairing), no result singles out the fair card; the rule tests check this for both questions.
- **Not in this rung:** a question about the seed (same helper, other seed). It would make the other-seed card fair, but the study's row keeps the unit fixed and changes the carrier alone; a later rung can add it as its own level.
- **A level plan** gains `level: 4`, `name: 'Change one thing'`, `finish: 'claim'`; `units`/`carriers` list what the question's cards use.
- **A round** (`roundFor` at level 4) is one seeded question (seeds 0–199 must reach both) and a seeded left-to-right order of its three cards, plus the critter as now.
- **State:** the question, the card order, the test in the bottom table (or none), whether a comparison is running, whether one has landed, `misses`, `hints`, the support glow, and the record of cards run (for the repeat line and the ghost finger).
- **Actions:** `pick(card)` puts that card in the bottom table and starts a comparison (both trips together); it is ignored while one runs. `land()` ends the comparison: the known seed is in the top tray and the test seed back on its hill, every time. `claim()` is available only after a comparison has landed and before the next one starts: if the bottom test is fair the round is done; otherwise it adds **one miss** and returns which things changed. Picking the same card again runs the same comparison with the same result (**repeatable results**). Restart empties the bottom table; misses and hints already counted stay.
- **Hint target:** `hintAction()` is the fair card while the bottom table is empty or holds an unfair test, and the looking glass once the fair test has landed in it.

### Rule tests

1. Both questions have exactly one fair card, one card changing only the seed and one changing both; `changed` is symmetric and never empty for a card.
2. Every card of every question stays on the hill, and the known trip always arrives, so no outcome differs between cards (the comparison is decided by `changed`, not by the result).
3. Repeating a card gives the identical comparison and outcome; the record of cards run never duplicates a card.
4. `claim` is unavailable before the first landing and while a comparison runs; a claim on the fair test finishes; a claim on either unfair card adds exactly one miss and never finishes.
5. Following `hintAction` from any reachable state reaches the end in at most one pick and one claim, and never counts a miss.
6. Accounting: picking and running any card counts nothing; the second unsupported claim starts the glow and counts one hint; a requested hint counts one hint at most once per round and nothing while the glow is up; misses and hints survive Restart.
7. Seeds 0–199 give a valid question, a permutation of its three cards and a furry critter; the same seed gives the same round; both questions occur.
8. Levels 1–3: every existing test still passes unchanged, and `planFor(4)` does not alter `planFor(1..3)`.
9. Every spoken line the level uses exists in `voice.ts`.

## Level ID and play order

Appended to `PLANS` as **level 4**, *Change one thing*. If another change takes 4 first, this takes the next free ID and this page's number is read as a name. `LEVELS` becomes:

| Band | Window | Change |
| --- | --- | --- |
| toddler | 1–2 | none |
| preschool | 1–3 | none |
| prek | 2–4 | max 3 → 4 (the study's proposed pre-K window) |
| school | **3–4** | new; `bands` gains `'school'` |

**Departure from the first definition's decision 5**, which said the school window would start at level 4: a one-level window cannot step down, so a struggling school player would replay the same comparison. Starting at 3 (*Try both*) gives the ordinary step-down to the pairings this level relies on. A new school player still starts at 3, the window's minimum; no saved level or pin is renumbered (there are none at school yet). Adding `school` means the game shows on Rainbow Meadow for a school profile too; the lands layout test must pass at every band and view, and if the land page fills, it pages as usual rather than shrinking anything.

`describeLevel(4)` (the plan's `name`): "Change one thing".

## A round, step by step

1. The two tables appear with the known trip set up on the top one and the bottom one empty. A ring and a large question mark sit on the top table's helper, and the pet asks the question (`ctx.instruct`).
2. The three cards wait in a row. Each card is a small picture of a seed and a helper (or the dashed empty outline). Touch-down lifts the card at once.
3. Tapping a card slides it into the bottom table and both trips run together, using levels 1–3's own trip paths scaled to the table: the top seed travels to its tray; the bottom seed stays (a burr rocks under a puff, a plume slides off a critter, or with no helper the seed simply waits while the top trip runs).
4. When both land, the pet names what changed and what happened, from the metadata: "Only the helper changed. Without it, the seed stayed." / "Only the seed changed. The other seed stayed." / "The seed and the helper both changed." Small picture marks on the bottom table ring each changed thing (a ring on the seed, a ring on the helper), so the difference is visible without the words.
5. The **looking glass** appears beside the bottom table and gently bobs. She can tap it to say "this test answers it", or tap another card (or the same one) to run another comparison; the looking glass hides while a comparison runs and returns when it lands.
6. **Looking glass on the fair test:** a pentatonic rise and the answer, worded as this game's toy model: "Yes! Without the wind, it stayed. In this game, the wind carries the fluffy seed." Then `ctx.finish({ misses, hints })`.
7. **Looking glass on an unfair test:** a gentle boing, the changed things ringed again, and the reason with a way forward: "Two things changed, so we can't tell which one did it. Try a test that changes only the helper." / "This test changed the seed, but we asked about the helper. Try a test that changes only the helper." The cards stay available.

A round is one question. No timer, no score, and nothing is lost: every seed is back where it started after each comparison.

## Misses and hints

- **Free:** picking and running any card, any number of times, in any order (the study's "trying a confounded comparison is allowed"); tapping a seed, helper or dashed outline on a table (it names itself); tapping the looking glass when it is not out.
- **A miss:** only tapping the looking glass on an unfair test, the study's "explicit unsupported evidence-check". Each such tap counts one miss.
- **Glow after two misses:** after the second miss the fair card glows (or, if it is already in the bottom table and landed, the looking glass) until used, and this counts **one hint**, as the study's rung 4 row says ("two such misses glow a useful comparison and count one hint").
- **Show a hint** (`askForHint`) **returns to the evidence:** it rings the things that differ between the two tables if the bottom table holds a test, says "Look at what changed." and the line for what changed (for the card that changes only the seed, "This test changed the seed, but we asked about the helper."), then glows `hintAction`'s target with "Try this one. Only the helper is different." With the bottom table empty it glows the fair card with that last line alone; once the fair test has landed it glows the looking glass with "Does this test answer it? Tap the looking glass." It counts one hint at most once per round, and nothing while a glow is already up or after the two-miss glow has counted.
- **Adaptation:** the shell's rule. A first-try fair claim, or one miss and no hint, is a smooth round; two unsupported claims already count a hint, so they are not.

## Screen and controls

Two layouts, both from `view` in `resize()`; the build's layout test checks every number below at 1024×768, 1366×768, a wide phone landscape and the 768×1024 upright phone area (the game is already `upright`).

- **Tables:** two strips, each a small patch on the left, the helper's spot in the middle and a tray on the right, drawn with levels 1–3's art at about 0.6 scale. Landscape: from x = 200 to `view.w − 190`, top table y 120–320, bottom table y 340–540. Upright: the top table from x = 40 to `view.w − 40`, y 130–330 (below the home button); the bottom table from x = 40 to `view.w − 200`, y 350–550, leaving its right end for the looking glass. Neither table is a required target; a tap on a seed, helper or dashed outline on them names it.
- **Cards:** three 170×170 cards, hit area the whole card, 30 units apart (the row is 570 wide), centred below the tables (landscape centre y 650, so y 565–735; upright y 690, so y 605–775). In landscape the row is centred at `view.w / 2 + 60`, so at width 1024 it spans x 287–857 and its left card stays right of the pet's bottom-left square (about 220 square); upright it spans x 99–669 and ends above the pet's square (from y 804).
- **Looking glass:** 150×150, level with the bottom table and right of it: landscape centre `(view.w − 95, 440)` (x 834–984 at width 1024, y 365–515, above the cards' top at 565); upright centre `(view.w − 100, 450)` (x 593–743, y 375–525, right of the bottom table's end at 568 and above the cards' top at 605).
- **Question mark:** a large ring plus "?" on the top table's helper; not touchable.
- **Input:** ordinary taps through `onTap`, with touch-down feedback. No drags. Comparisons are scene-owned tweens recomputed from the current layout each frame, so a resize mid-trip keeps both seeds on their paths; glows set `eventMode: 'none'` (the level 1–3 lesson).

## Ghost finger, how-to card and voice

- **Ghost finger (`autotouch`):** taps the card that changes both things and lets the comparison land (so the demonstration shows that a test can look the same and still not answer), then follows `hintAction`: the fair card, then the looking glass. It never taps the looking glass on an unfair test.
- **How-to card:** one level-scoped step block, `from: 4, to: 4`: "Tap a test card to run it beside the known trip." and "Tap the looking glass when only the asked-about thing changed." The goal and note stay; the note gains "A fair test changes one thing."
- **Co-play:** one person points to the card they think is fair, the other runs it and taps the looking glass; then swap. Off-screen stays as it is.

### Voice

New lines in `src/games/seed-travelers/voice.ts`, under `seeds.test.*` (then `node scripts/content-barrels.mjs`):

| ID | Line |
| --- | --- |
| `seeds.test.ask.breeze` | Is it the wind that carries the fluffy seed? Pick a test. |
| `seeds.test.ask.fur` | Is it the fur that carries the hooky seed? Pick a test. |
| `seeds.test.none` | No helper. |
| `seeds.test.changed.helper` | Only the helper changed. Without it, the seed stayed. |
| `seeds.test.changed.seed` | Only the seed changed. The other seed stayed. |
| `seeds.test.changed.both` | The seed and the helper both changed. |
| `seeds.test.glass` | Does this test answer it? Tap the looking glass. |
| `seeds.test.yes.breeze` | Yes! Without the wind, it stayed. In this game, the wind carries the fluffy seed. |
| `seeds.test.yes.fur` | Yes! Without the fur, it stayed. In this game, the fur carries the hooky seed. |
| `seeds.test.not.both` | Two things changed, so we can't tell which one did it. |
| `seeds.test.not.seed` | This test changed the seed, but we asked about the helper. |
| `seeds.test.try` | Try a test that changes only the helper. |
| `seeds.test.look` | Look at what changed. |
| `seeds.test.hint` | Try this one. Only the helper is different. |

"Helper" is spoken only, never a written label, as at levels 1–3. The answers keep the toy-model wording ("in this game"); no species is named.

## Build checks

**Tier: new interaction on an existing game** (the comparison and the looking glass are new; the trips are not): `npm run typecheck`, this game's rule tests plus the registry, lands, how-to, barrels and game-docs tests; one filtered scripted play (`BROWSER_SUITE=seeds`, extended: level 4 with one card that changes both, one unsupported claim, one requested hint, then the fair card and the looking glass; level 3 regression unchanged) and one upright screenshot of level 4 with the changed-thing rings showing; `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers` at level 4. `npm run build` because the lands and voice barrels are shared.

**Expected files:** `src/games/seed-travelers/{logic.ts, logic.test.ts, index.ts, art.ts, voice.ts, howto.ts}`, the regenerated content barrels, `scripts/browser-check.mjs` (the `seeds` case); at closeout `docs/games/seed-travelers.md` (`npm run game-docs`), this page's status line, the [levels 1–3 definition](seed-travelers.md)'s status line, the study's slice 6 row, and a verification entry.
