# Sample Safari, levels 1–3 (definition)

Defined 2026-11-30 as slice **D6** of the [data and AI literacy study](../deep-dives/subjects/data-ai-literacy.md#build-slices-in-order), from its [Sample Safari case](../deep-dives/subjects/data-ai-literacy.md#sample-safari-a-bounded-older-investigation) and [candidate row](../deep-dives/subjects/data-ai-literacy.md#candidates-and-overlap-decisions). **Built 2026-11-30** ([PR #2568](https://github.com/rjdunlap/neo/pull/2568)), with the build notes at the end. This is a new game, `sample-safari`, with one authored twelve-card case and three school levels.

**Fun action and purpose:** a meadow of twelve critters hides under big leaves, half of the meadow sunny and half shady. Each critter wears a made-up mark, a **leaf** or a **star**. She chooses where to take a look (the sunny side, the shady side or the middle path), the leaves lift there, and then she stamps a claim from a friend: **Yes**, **No** or **Can't tell yet**. The sunny side is mostly leaves and the shady side mostly stars, so a look in one place makes a claim about the whole meadow tempting and wrong. The learning goal is the study's: **a conclusion only reaches as far as where you looked**, and "can't tell yet" is an honest answer (CCSS 7.SP.A.1's "generalizations about a population from a sample are valid only if the sample is representative", which the [chance study](../deep-dives/subjects/chance-statistics.md) leaves to this game, brought down to exact claims about twelve cards; the [study's anchors](../deep-dives/subjects/data-ai-literacy.md#anchors-and-evidence-limits)). It is a puzzle about these invented cards: no real species, no real habitats, and no chance or probability words anywhere.

## Who owns what (rechecked 2026-11-30)

- **Picture Graph** (Counting Cove) owns counting critters she can already see and reading a finished graph. Its school level 11 stamps yes, no or "the graph can't say" about a graph whose every count is shown, so the unknown there is outside the graph. In Sample Safari the cards are hidden until she chooses where to look, and every claim's answer depends on that choice. A round that only counts critters already showing belongs in Picture Graph, and none is defined here.
- **Photo Safari** (Story Grove) owns photographing named friends and, at school 16–17, choosing the close-up that separates two named ideas about one friend, with Can't tell as a right answer until it does. That is a two-idea pick about one animal. Sample Safari's claims are about how many of a group, on one side or the whole meadow, and its choice is which part of the group to look at.
- **Example Express** (Tinker Lab), the study's first game, owns choosing training examples for a sorter. Sample Safari shares no engine with it.

## The case

- **Board:** twelve positions in a 4 × 3 grid. Two columns are the **sunny side** and two the **shady side**; which side is on the left is seeded (a mirror only, the rules are the same). The **middle path** is the middle row: two sunny positions and two shady ones.
- **Marks:** the sunny side holds five leaves and one star, the shady side one leaf and five stars, so the whole meadow is **six and six**. Which sunny position holds the star and which shady position holds the leaf are seeded: 6 × 6 = **36 layouts** (72 with the mirror). The middle path always shows two leaves and two stars, wherever the odd cards are.
- **A look:** tapping a window (Sunny side, Shady side, Middle path) lifts the leaves over its positions; cards stay face up for the rest of the round, and a window already looked at is spent. Looking is free and never counts, but it is **one look per stamp**: after a look the unused windows are put away until she stamps, and they come back only after a correct Can't tell yet (level 2, and level 3's step 2). She can never open every window before judging.
- **Claims** use three words with fixed meanings, said the same way every time and never changed between rounds:
  - **most**: more than half of the critters in that place (three of six is not most; six of twelve is not most);
  - **every**: all of them;
  - **some**: at least one;
  - **half**: exactly half (used only for the whole meadow).
- **The claim pool** (scope, word, mark), with the answer once its place is fully seen:

| ID | Claim (spoken) | Answer when seen |
| --- | --- | --- |
| `sun-most-leaf` | Most sunny critters have leaves. | Yes |
| `sun-every-leaf` | Every sunny critter has a leaf. | No |
| `sun-some-star` | Some sunny critter has a star. | Yes |
| `shade-most-star` | Most shady critters have stars. | Yes |
| `shade-every-star` | Every shady critter has a star. | No |
| `shade-some-leaf` | Some shady critter has a leaf. | Yes |
| `meadow-most-leaf` | Most meadow critters have leaves. | No |
| `meadow-most-star` | Most meadow critters have stars. | No |
| `meadow-half-leaf` | Half the meadow critters have leaves. | Yes |

"Some meadow critter has a star" is left out: any one look settles it, so it teaches nothing about where to look.

## The evaluator (`logic.ts`)

`judge(claim, truth, seen)` returns `yes`, `no` or `cant`. It treats every hidden card as **either mark**, independently: the consistent populations are all 2^(hidden) ways to fill the hidden positions, and the answer is `yes` if the claim holds in all of them, `no` if in none, and `cant` if they disagree. It must **not** use the authored five-and-one split: she has not been told it, and knowing it would let one look settle the other side. The answer key for a stamp is always `judge` on the round's actual cards and the positions seen at that moment, never a fixed table per window.

**Enumeration** (scratch node script over all 36 layouts, every claim and every set of looks; `logic.test.ts` re-derives every count). Before any look every claim is `cant`. Settled answers:

| Claim | Settled by one look | Settled by two looks | Depends on the layout |
| --- | --- | --- | --- |
| `sun-most-leaf`, `sun-every-leaf`, `sun-some-star` | Sunny side (36 of 36) | any pair with the sunny side | path alone, and shady + path: `sun-every-leaf` and `sun-some-star` settle in 12 of 36 (the sunny star is on the path), else `cant` |
| `shade-most-star`, `shade-every-star`, `shade-some-leaf` | Shady side (36 of 36) | any pair with the shady side | path alone, and sunny + path: `shade-every-star` and `shade-some-leaf` settle in 12 of 36, else `cant` |
| `meadow-most-leaf` | never | sunny + shady (No, 36) | shady + path: No in 12 of 36 (the sunny star is on the path, so at most six leaves), else `cant`; sunny + path: `cant` in all 36 |
| `meadow-most-star` | never | sunny + shady (No, 36) | sunny + path: No in 12 of 36, else `cant`; shady + path: `cant` in all 36 |
| `meadow-half-leaf` | never | sunny + shady only (Yes, 36) | every other set: `cant` in all 36 |

`sun-most-leaf` and `shade-most-star` never settle without their own side: the path shows only two of the six. Every claim is settled once all three windows are open, so every round can finish.

## The three levels

Stamps appear only **after a look**, so "Can't tell yet" is never the answer with nothing seen. Wrong stamps are the only thing that counts.

### Level 1, *What we saw*

One window is offered: the side named by the round's claims (seeded sunny or shady). She taps it, the six cards lift, and two claims about that side follow in turn (two of its three from the pool, seeded order). Each is settled by the look, so the answers are Yes or No; "Can't tell yet" here is a miss ("We looked at every sunny critter."). Exact claims about cards she can see, with the words *most*, *every* and *some*.

### Level 2, *Where should we look?*

One claim, all cards hidden, all three windows offered. She chooses a look, then stamps. A correct **Can't tell yet** is praised, never counted ("Right, our looks can't tell yet. Where else could we look?") and the windows return for another look; the claim finishes on a correct Yes or No. The seeded claim comes from the whole pool, two in three rounds a side claim and one in three a meadow claim, so choosing the claim's own side settles a side claim in one look while a meadow claim never settles in one look (usually it needs both sides; one side plus the path settles some layouts, as the table shows). At most three looks; every claim is settled after them.

### Level 3, *Fix the report*

Pip the friend reports from one look (seeded: the sunny side, "I saw six critters and five had leaves. Most meadow critters have leaves!", or the shady side's mirror with stars). Pip's six cards start face up with paw prints on them.

1. **Stamp Pip's claim** from Pip's look: **Can't tell yet** is right (Yes is a miss: "Pip only looked on the sunny side.").
2. **Look somewhere new** (her choice of the two windows left) and stamp again. After the other side: **No**, six and six ("Six leaves and six stars: neither is most."). After the path: still Can't tell yet in every layout (Pip's side plus the path never settles Pip's claim; see the table), which is correct and not counted, then one more look.
3. **Fix Pip's note:** three claim chips. One is Pip's claim (now No); one is too strong ("Every sunny critter has a leaf.", No); and two true ones can appear, of which the round shows one, seeded: the scoped claim ("Most sunny critters have leaves.") or the whole-meadow one ("Half the meadow critters have leaves."). Choosing a true chip finishes; a false chip is a miss with its reason spoken. Every true chip shown is accepted.

## Accounting, help and finishing

- **Free:** every look, tapping a card (a lifted card says "a leaf" or "a star"; a hidden one says "Not looked at yet"), tapping the claim card (it repeats the claim), and a correct Can't tell yet.
- **A miss:** a wrong stamp or a false chip. One gentle boing and one spoken reason naming the place looked or the count ("We saw five leaves and one star on the sunny side."). After two misses on the same claim its right answer glows.
- **Show a hint** (the pause sheet's, counts one hint): before a look, it glows the **deciding window**, the claim's own side, or for a meadow claim the side not yet seen (sunny before shady); after a look, it glows the right stamp; at the fix step, a true chip. Each hint leads to a settled claim: from a fresh claim, a side claim needs at most two hints, a meadow claim at most four (window, Can't tell yet, window, stamp), and level 3 at most four (Can't tell yet, window, No, a true chip).
- **Finishing:** the last claim stamped right (level 3: the true chip) finishes once: `ctx.finish({ misses, hints })`. The finish line names the boundary: "We can only say what we looked at." One sticker per round, as everywhere.
- Adaptation is the shell's ordinary rule over levels 1–3.

## Screen and controls

Phones come first; every target stays at least 100 units ([AGENTS rule](../../AGENTS.md#rules-for-every-activity)).

- **Upright (768 wide, 1206–1662 tall):** the claim card (600 × 150, tap to hear it, with pictures: a sun, cloud or whole-meadow icon, the word's picture and the mark) near the top; under it the 4 × 3 grid of cards, 150 × 140 with 20 between (660 × 460), the sunny two columns washed warm and the shady two cool, the path a pale strip across the middle row; then a row of the three windows (220 × 110, 24 apart) and a row of the three stamps (220 × 120: a green tick for Yes, a cross for No, a magnifier with a question mark for Can't tell yet). On the shortest upright view: 140 (Home, Undo) + 170 + 480 + 130 + 140 = 1060 of 1206. Stamps show only after a look; while a stamp is due the unused windows are hidden, and spent windows stay dimmed. At level 3's fix step the window and stamp rows give way to the three chips (700 × 110, 20 apart) with their pictures, and the grid shrinks to 130 × 120 cards (580 × 400), 140 + 170 + 420 + 370 = 1100.
- **Sideways:** the grid left of centre; the claim card, windows and stamps in a column to its right.
- The pet's corner stays clear; the build tunes positions under the layout tests. Taps use `onTap`; nothing is dragged.
- No Undo is needed (a look cannot be taken back, and nothing she does is lost); Start again is unnecessary for the same reason. The Undo slot stays empty.

## Art and sound

Pixi `Graphics` in palette colours: one invented round critter drawn once and tinted by position, with a leaf or a star on its back, no real species. Leaves lift with a short pentatonic rustle per card; a stamp thumps; Can't tell yet plays a soft two-note rise. Music: a quiet existing style, chosen at build.

## Voice and how-to

New prefix `sample`; lines stay on device speech until a voice session renders them. No line says *probably*, *likely*, *chance* or *random*.

| ID | Line |
| --- | --- |
| `sample.ask.look` | Where should we look? |
| `sample.claim.{id}` | The claim table's spoken lines, one each. |
| `sample.card.leaf` / `.star` / `.hidden` | A leaf. / A star. / Not looked at yet. |
| `sample.cant.ok` | Right, our looks can't tell yet. Where else could we look? |
| `sample.miss.seen` | We saw {leaves} and {stars} on the {side}. (Each count fills as "one leaf" or "five leaves", singular or plural by the number.) |
| `sample.miss.only` | We only looked on the {side}. |
| `sample.miss.tie` | Six leaves and six stars: neither is most. |
| `sample.report` | I saw six critters and five had {marks}. Most meadow critters have {marks}! |
| `sample.fix.ask` | Help Pip fix the note. Which one is true? |
| `sample.done` | We can only say what we looked at. |

How-to steps: level 1 "Look, then stamp yes or no."; level 2 "Pick where to look. Can't tell yet is a fine answer."; level 3 "Check where Pip looked, then fix the note." The note adds "Most means more than half."

## Placement: game, bands and land

- **New game** `sample-safari`, grown-up name *Sample Safari*, spoken title "Sample Safari", `challenge: 'logic'`, skills `['choosing where to look', 'claims and evidence', 'most, every and some']`.
- **Bands:** `school` only, `{ min: 1, max: 3 }` (no `order`). `describeLevel`: 1 "Look on one side of the meadow, then stamp claims about it yes or no"; 2 "Choose where to look before stamping a claim about one side or the whole meadow"; 3 "Check a friend's report against where they looked, then fix the claim".
- **Land: Rainbow Meadow** (`LANDS`, after `pollinator-post`), region `rainbow-meadow`. The `landLayout` capacity check, counted 2026-11-30 with `visibleIn` and `landPages` over the registry: Rainbow Meadow holds 17 games at school in 2 pages and goes to 18, still 2 pages (9 and 9). The alternatives were fuller: Tinker Lab, the study's first idea, 31 (4 pages); Story Grove 22 (3); Counting Cove 14 (2), but its land is numbers and the meadow is this game's picture. Music Mountain (8) and the Treehouse (11) have room but no fit.
- Sticker and hub icon: a magnifier over a leaf-marked critter.
- **Co-play:** take turns choosing where to look and saying what the look can tell. **Off-screen:** twelve paper cards face down on a sunny towel and a shady towel; one person peeks at one towel only and makes a claim, the other asks "Where did you look?"

## Rule tests (`logic.test.ts`, `upright.test.ts`)

1. Layouts: 36 per mirror; every layout has five leaves and one star on the sunny side, one and five on the shady side, two and two on the path.
2. `judge` over all 36 layouts, every claim and every set of looks matches the enumeration table, count for count; nothing seen gives `cant` for every claim; all three windows seen settles every claim.
3. `judge` treats hidden cards as either mark: a test proves a sunny look alone leaves `meadow-most-leaf` `cant`, though the authored split would decide it.
4. *Most* is more than half (a 3-of-6 side and the 6-of-12 meadow are not most); *half* is exactly half.
5. Stamps are refused before the first look; Can't tell yet is never accepted with nothing seen; a second look is refused while a stamp is due, and the windows return only after a correct Can't tell yet.
6. Level 1 claims are always settled by the one look; level 3's Pip claim is `cant` from Pip's look in every layout, and No after the other side.
7. Hints: from every layout and claim, following hints reaches a settled, correctly stamped claim within the stated bounds from a fresh claim (two for a side claim, four for a meadow claim, four for level 3: Can't tell yet, window, No, a true chip), and the deciding window is the one named above.
8. Level 3 chips: exactly the chips judged `yes` on the full meadow are accepted, and every round shows at least one.
9. Accounting: looks, card taps, claim taps and a correct Can't tell yet never count; a wrong stamp or chip is one miss; a duplicate finishing tap cannot finish twice; seeds 0–199 give valid, deterministic rounds.
10. `demoNext` (ghost finger) finishes every level from every seed: it looks at the deciding window and stamps.
11. Layout, upright on every upright view and the short one, sideways on the standard views: every card, window, stamp, chip and the claim card at least 100 units, apart, in view and clear of Home and the guide.
12. Voice lines exist and none uses the banned words; how-to steps sit inside the school window.

## Check tier

A **new game**: typecheck, unit tests (the game's logic and upright tests, registry, lands, barrels, how-to, voice, game-docs), **one** filtered scripted play (a new `samplesafari` suite: level 1, one wrong stamp, one hint, then level 3 through the fix step), `BROWSER_SUITE=fingerdemo FINGER_ONLY=sample-safari`, and one 390 × 844 portrait screenshot; `npm run build` because the registry and lands change. No world, couch or offline suite.

### Expected files

`src/games/sample-safari/{index.ts, logic.ts, logic.test.ts, upright.test.ts, game.ts, art.ts, voice.ts, howto.ts}`, `src/content/lands.ts`, the content barrels, `scripts/browser/suites/` (the `samplesafari` case); at closeout `docs/games/sample-safari.md` (with `npm run game-docs`), this packet's status line, the study's D6 row, RECOMMENDATIONS, STUDY-BACKLOG, IDEAS, READY, the verification entry and coverage row.

## Open decisions

Each has a default; the build takes the defaults unless a check shows otherwise.

1. **Grown-up window.** The study says school to grown-up. Default: none in the first build; three levels of one case is small for Lantern Lodge. A later case (below) would come first.
2. **Name.** *Sample Safari* sits on the map with *Photo Safari*. Default: keep it (different lands, and the study names it); the phone playtest can say if the two confuse.
3. **Chance samples and probability words.** Excluded. A random-draw window or "likely" language needs the separately reviewed model the study asks for.
4. **Later cases (not defined).** The study's deeper ideas: a report that counts one critter twice (a duplicated observation), a window whose coverage changes, and a path report ("two and two, so half the meadow!") that turns out right. Each would be its own level with the same evaluator and a re-run enumeration.
5. **Mirror.** Default: the sunny side's position is seeded left or right, with the same rules; the build may fix it to the left if the layout tests prefer one.

## Build notes

- **The middle path is not always two and two.** The case section said the path always shows two leaves and two stars; it shows two and two only when neither odd card is on it, or both are (the sunny star on the path makes it one leaf and three stars). The enumeration table already assumed this (its 12-of-36 rows), and `logic.test.ts` re-derives the table from the real layouts.
- **Spoken lines added at build:** each window's name when it opens, a praise line for a right Yes and for a right No, `sample.miss.pip` for Pip's one-side look, `sample.miss.all` and `sample.miss.settled` for a Can't tell yet when the looks already tell, and `sample.glow` for Show a hint. The glow after two misses on one claim is not counted as a hint; Show a hint counts once per new glow.
- **Level 3's fix step** says the ask, then each note's claim in turn; the claim card steps aside while the notes show.
- **Defaults taken:** no grown-up window; the name kept; the mirror seeded.
