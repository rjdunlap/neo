# Sample Safari, levels 1–3 (definition)

Defined 2026-11-30 as slice **D6** of the [data and AI literacy study](../deep-dives/subjects/data-ai-literacy.md#build-slices-in-order), from its [Sample Safari case](../deep-dives/subjects/data-ai-literacy.md#sample-safari-a-bounded-older-investigation) and [candidate row](../deep-dives/subjects/data-ai-literacy.md#candidates-and-overlap-decisions). This is a new game, `sample-safari`, with one authored twelve-card case and three school levels.

**Built:** levels 1–3 (PR #2569), level 4, [*Counted twice*](#level-4-counted-twice-school-defined-2026-12-07) (2026-12-07, PR #2958), level 5, [*A path report that turns out right*](#level-5-a-path-report-that-turns-out-right-school-defined-2026-12-08) (2026-12-08, PR #2970), and level 6, [*A window that changes*](#level-6-a-window-that-changes-school-defined-2026-12-08) (2026-12-08, PR #2982). Every later case in “Open decisions” item 4 is now built. A [grown-up window](#grown-up-window-defined-2026-12-08) on levels 3–6 is defined (2026-12-08) and not built yet.

**Fun action and purpose:** a meadow of twelve critters hides under big leaves, half of the meadow sunny and half shady. Each critter wears a made-up mark, a **leaf** or a **star**. She chooses where to take a look (the sunny side, the shady side or the middle path), the leaves lift there, and then she stamps a claim from a friend: **Yes**, **No** or **Can't tell yet**. The sunny side is mostly leaves and the shady side mostly stars, so a look in one place makes a claim about the whole meadow tempting and wrong. The learning goal is the study's: **a conclusion only reaches as far as where you looked**, and "can't tell yet" is an honest answer (CCSS 7.SP.A.1's "generalizations about a population from a sample are valid only if the sample is representative", which the [chance study](../deep-dives/subjects/chance-statistics.md) leaves to this game, brought down to exact claims about twelve cards; the [study's anchors](../deep-dives/subjects/data-ai-literacy.md#anchors-and-evidence-limits)). It is a puzzle about these invented cards: no real species, no real habitats, and no chance or probability words anywhere.

## Who owns what (rechecked 2026-11-30)

- **Picture Graph** (Counting Cove) owns counting critters she can already see and reading a finished graph. Its school level 11 stamps yes, no or "the graph can't say" about a graph whose every count is shown, so the unknown there is outside the graph. In Sample Safari the cards are hidden until she chooses where to look, and every claim's answer depends on that choice. A round that only counts critters already showing belongs in Picture Graph, and none is defined here.
- **Photo Safari** (Story Grove) owns photographing named friends and, at school 16–17, choosing the close-up that separates two named ideas about one friend, with Can't tell as a right answer until it does. That is a two-idea pick about one animal. Sample Safari's claims are about how many of a group, on one side or the whole meadow, and its choice is which part of the group to look at.
- **Example Express** (Tinker Lab), the study's first game, owns choosing training examples for a sorter. Sample Safari shares no engine with it.

## The case

- **Board:** twelve positions in a 4 × 3 grid. Two columns are the **sunny side** and two the **shady side**; which side is on the left is seeded (a mirror only, the rules are the same). The **middle path** is the middle row: two sunny positions and two shady ones.
- **Marks:** the sunny side holds five leaves and one star, the shady side one leaf and five stars, so the whole meadow is **six and six**. Which sunny position holds the star and which shady position holds the leaf are seeded: 6 × 6 = **36 layouts** (72 with the mirror). The middle path always holds two sunny and two shady positions; it shows two leaves and two stars when the odd cards are both on it or both off it, otherwise three and one either way (corrected at build, 2026-12-01).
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

1. Layouts: 36 per mirror; every layout has five leaves and one star on the sunny side, one and five on the shady side, two sunny and two shady positions on the path.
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

## Level 4, *Counted twice* (school; defined 2026-12-07)

**Built 2026-12-07** ([PR #2958](https://github.com/rjdunlap/neo/pull/2958)) as written. From “Open decisions” item 4's first later case, a duplicated observation. Pip looked everywhere this time, but counted one critter twice where two looks overlapped, and a tie became "most". She judges the claim from the cards themselves, finds the critter Pip counted twice, and fixes the note. The lesson extends levels 1–3's: a conclusion reaches only as far as the looks, and **each critter counts once**, however many looks reach it.

**Who owns what (rechecked 2026-12-07):** `grep -rliE 'counted twice|double.?count|tally'` over `docs/definitions` and `docs/GAMES.md` finds the phrase only as accounting rules (a miss or a step not counted twice) and Bond Beads' double bonds; no game asks a player to find a sighting that was counted twice. Picture Graph still owns counting critters already showing and reading a finished graph. Here the count to check is a friend's tally of three looks that overlap, and the answer is which critter it counted twice, so the round stays in Sample Safari.

### The case

- **Pip's three looks:** the sunny side, the shady side, then the middle path. All twelve cards are face up from the start and the three windows show dimmed with a paw print (spent, as after any look). The path overlaps both sides: every path critter was already counted on its side.
- **Pip's report** (on the claim card and spoken): "On the sunny side I saw five leaves and one star. On the shady side, one leaf and five stars. Then on the path I found one more leaf! Seven leaves: most meadow critters have leaves!" (`sample.report.twice`; the star mirror swaps the last two sentences to "one more star", "Seven stars", `meadow-most-star`). Pip says the path critter was a new find, which is why only that one was added: Pip thought it had not been counted, and it had.
- **The authored cases:** the layouts where the path holds **exactly one** critter of Pip's mark, so the doubled critter is the only one it can be. For leaves, the sunny star sits on the path and the shady leaf does not (2 × 4 = 8 layouts a mirror), and the path's one leaf is a sunny critter; for stars, the shady leaf sits on the path and the sunny star does not (8 a mirror), and the path's one star is a shady critter. Seeded: the mirror, Pip's mark (leaf or star), then one of its 8 layouts, so **32 cases** in all.
- **Enumeration** (a scratch script over the real `logic.ts`, 2026-12-07; `logic.test.ts` re-derives it). Over all 72 layouts the path holds one leaf in 16, two in 40 and three in 16, and the same for stars. In all 32 cases: Pip's tally is 13 sightings (7 and 6) for 12 critters (6 and 6); the doubled critter is on the path and inside Pip's side look; Pip's claim judged with every card seen is No; and of the three fix chips below exactly one, `meadow-half-leaf`, is Yes.

| Pip's mark | Cases (both mirrors) | The doubled critter | Pip's tally | The cards | Pip's claim, every card seen |
| --- | --- | --- | --- | --- | --- |
| leaf | 16 | the path's one leaf, a sunny critter | 7 leaves, 6 stars | 6 and 6 | `meadow-most-leaf`: No |
| star | 16 | the path's one star, a shady critter | 6 leaves, 7 stars | 6 and 6 | `meadow-most-star`: No |

`judge` is unchanged: it reads the cards, never Pip's tally. The tally is the report's own record (a pure `pipTally(plan)` that adds the doubled critter's mark once more), shown and spoken but never used for an answer.

### The three steps

1. **Is Pip right?** Pip's claim waits for a stamp. Every card is seen, so the answer is **No** (six and six). Yes is a miss: "Six leaves and six stars: neither is most." (`sample.miss.tie`); Can't tell yet is a miss: "Pip looked everywhere, so we can tell." (`sample.miss.everywhere`). Tapping a card here is free and says its mark, as in levels 1–3.
2. **Which critter did Pip count twice?** "But Pip counted seven leaves. Which critter did Pip count twice?" (`sample.twice.ask`). The stamps go away and **tapping a card is the answer** at this step only. The doubled critter is right: its card shows two paw prints for a moment, the extra one lifts away, and Pip's tally drops to twelve, six and six: "That's it! Pip counted it on the sunny side, then again on the path." (`sample.twice.found`). A wrong card is one miss with its reason: a card off the path, "Pip's extra leaf was on the path." (`sample.twice.offpath`); a path card with the other mark, "That one has a star. Pip's extra was a leaf." (`sample.twice.othermark`). Tapping the claim card stays free (it repeats Pip's report).
3. **Fix Pip's note:** "Help Pip fix the note. Which one is true?" (`sample.fix.ask`) with three chips, seeded order: Pip's claim (No), the other "most" claim (No) and "Half the meadow critters have leaves." (Yes). A false chip is one miss, spoken with `sample.fix.wrong` and the tie line. The true chip finishes. The half chip keeps its leaf wording in the star mirror, as level 3 does: half the leaves is half the stars, and the pool keeps nine claims.

**Accounting, help and finishing:** free are a card tap at steps 1 and 3, a claim-card tap and every look Pip already took. A miss is a wrong stamp, a wrong card at step 2 or a false chip, each with its reason; two misses on one step light its answer (the No stamp, the doubled card, the true chip). Show a hint (one hint each) lights the same: from a fresh round at most **three hints** reach the finish (No, the card, the chip). The true chip finishes once, `ctx.finish({ misses, hints })`, with its own line, "Count each critter once." (`sample.done.twice`), in place of level 3's "We can only say what we looked at."

### Screen

No new layout: steps 1 and 2 use the ordinary layout (claim card, the 150 × 140 cards, the dimmed windows' row and the stamps' row; at step 2 the stamps are hidden and the cards are the targets) and step 3 the fix layout (130 × 120 cards and three chips), the same boxes `safariLayout` gives level 3, which `upright.test.ts` checks on every upright view, the short one (1206 tall: 140 + 170 + 480 + 130 + 140 = 1060 before the fix step, 140 + 170 + 420 + 370 = 1100 at it) and the sideways views. The claim card keeps its 600 × 150 box: Pip's claim on top and Pip's tally drawn small under it in three groups (sun: five and one; cloud: one and five; path: "+1" and the mark), pictures only, no targets. Every card is a target at step 2 and already measures at least 100 units clear of Home and the guide. Sideways, the column right of the meadow holds the stamps at step 1, nothing at step 2 and the chips at step 3.

### Voice and how-to

New lines (device speech until a voice session renders them; none says *probably*, *likely*, *chance* or *random*):

| ID | Line |
| --- | --- |
| `sample.instruct.4` | Pip looked everywhere. Is Pip right? |
| `sample.report.twice` | On the sunny side I saw five leaves and one star. On the shady side, one leaf and five stars. Then on the path I found one more {mark}! Seven {marks}: most meadow critters have {marks}! |
| `sample.miss.everywhere` | Pip looked everywhere, so we can tell. |
| `sample.twice.ask` | But Pip counted seven {marks}. Which critter did Pip count twice? |
| `sample.twice.offpath` | Pip's extra {mark} was on the path. |
| `sample.twice.othermark` | That one has a {other}. Pip's extra was a {mark}. |
| `sample.twice.found` | That's it! Pip counted it on the {side}, then again on the path. |
| `sample.done.twice` | Count each critter once. |

How-to: a level 4 step "Find the critter Pip counted twice, then fix the note."; the finish line for levels 3–4 "Choosing a true note for Pip finishes the round."; the note adds "At level 4 a wrong card is a miss, since the card is the answer."

### Placement and ladder

`LEVELS.school` becomes `{ min: 1, max: 4 }` (no `order`); `describeLevel(4)`: "Find the critter a friend's report counted twice, then fix the claim". Same land (Rainbow Meadow) and sticker. Adaptation is the shell's ordinary rule over 1–4. Co-play: one person counts the twelve paper cards from the off-screen game and secretly counts one twice; the other finds which.

### Rule tests (added to `logic.test.ts`, `upright.test.ts`)

1. The case set: 8 layouts per mirror for each mark, 32 in all, each with exactly one path critter of Pip's mark; `planRound(4, rng)` over seeds 0–199 draws only from it, deterministically.
2. `pipTally` is 13 sightings with 7 of Pip's mark; removing the doubled critter gives the cards' own 6 and 6; the doubled critter is on the path and on Pip's side for that mark (sunny for leaves, shady for stars).
3. Step 1: `judge` with every card seen says No for Pip's claim in all 32 cases; Yes and Can't tell yet are one miss each.
4. Step 2: only the doubled card is accepted; every other card is one miss with the right reason (off the path, or the other mark); card taps at steps 1 and 3 never count.
5. Step 3: exactly one chip is true (`meadow-half-leaf`) in every case; a false chip is one miss; a duplicate finishing tap cannot finish twice.
6. Hints: from a fresh round in every case, following hints finishes within three, lighting No, the doubled card, then the true chip.
7. `demoNext` (ghost finger) finishes level 4 from every case.
8. Voice: the new lines exist and none uses the banned words; the level 4 how-to step sits inside the school window; `describeLevel(4)` is set.

### Check tier

New levels on an existing interaction (cards, stamps and chips are all existing controls; the card becomes an answer only at step 2): typecheck, the game's rule and upright tests (with barrels, how-to, voice and game-docs), one filtered browser play of level 4 (`BROWSER_SUITE=samplesafari`: one wrong stamp, one wrong card, one hint, then the fix), and `BROWSER_SUITE=fingerdemo FINGER_ONLY=sample-safari` at level 4. No build (no shared files or assets change), no world, couch or offline suite.

**Expected files:** `src/games/sample-safari/{logic.ts, logic.test.ts, game.ts, art.ts, voice.ts, howto.ts}` (and `index.ts` if the ladder text lives there), the content barrels, the `samplesafari` browser case; at closeout `docs/games/sample-safari.md` (with `npm run game-docs`), this packet's Built line, the verification entry and coverage row.

## Level 5, *A path report that turns out right* (school; defined 2026-12-08)

**Built 2026-12-08** ([PR #2970](https://github.com/rjdunlap/neo/pull/2970)) as written, with one reading of the Screen section: the claim card keeps the claim's own meadow picture and draws the path small beside Pip's paw (where Pip looked), rather than replacing the meadow with the path.

From “Open decisions” item 4's last later case. Pip looked only along the middle path, saw two leaves and two stars, and says "Half the meadow critters have leaves!" The cards make that true, but Pip's look could not tell it. She stamps Pip's claim **Can't tell yet** from Pip's look, looks on both sides in turn, and stamps **Yes** only once the looks settle it. Levels 1–4 teach that a claim reaches only as far as the looks; level 5 adds the harder half: **a claim that turns out true was still not settled by a look that could not tell it.** Being right and having looked are different things.

**Who owns what (rechecked 2026-12-08):** `grep -rliE 'turns out right|turned out|right for the wrong'` over `docs/definitions` and `docs/GAMES.md` finds no game that asks whether a true claim was settled by its evidence. Photo Safari's school Can't tell turns on which close-up separates two ideas about one friend; Picture Graph's "the graph can't say" is about a finished graph. Here the claim is about a hidden group, it ends Yes, and the round turns on which looks could say so, so it stays in Sample Safari.

### The case

- **Pip's look:** the middle path only. Pip's four path cards start face up with paw prints, and the path window shows dimmed with a paw print (spent, as after any look). The sunny and shady sides are hidden.
- **Pip's report** (on the claim card and spoken): "On the path I saw two leaves and two stars. Half the meadow critters have leaves!" (`sample.report.path`; the claim is `meadow-half-leaf`). There is no star mirror: half the leaves is half the stars, and the pool keeps its nine claims.
- **The authored cases:** the layouts whose path shows **two leaves and two stars**, so Pip's "half" matches what Pip saw. The path always holds two sunny and two shady positions, so this happens when the sunny star and the shady leaf are **both on the path** (2 × 2 = 4 layouts a mirror) or **both off it** (4 × 4 = 16): **20 a mirror, 40 in all**. Seeded: the mirror, then one of its 20 layouts.
- **Enumeration** (a throwaway scratch script, 2026-12-08, that imported the real `src/games/sample-safari/logic.ts`, its constructor's parameter property stripped so Node could load it, and ran the real `judge` and `seenBy`; `logic.test.ts` re-derives it). Over all 72 layouts the path shows one leaf in 16, two in 40 and three in 16. In all 40 cases, for `meadow-half-leaf`:

| Seen | Answer (of 40) |
| --- | --- |
| the path (Pip's look) | Can't tell yet, 40 |
| the path and the sunny side | Can't tell yet, 40 |
| the path and the shady side | Can't tell yet, 40 |
| the path and both sides (every card) | Yes, 40 |

`judge` is unchanged and reads only the cards she has seen, so the claim's truth never leaks into an answer before the looks settle it.

### The three stamps

1. **Is Pip right?** Pip's claim waits for a stamp from Pip's look. **Can't tell yet** is right and never counted ("Right, our looks can't tell yet. Where else could we look?", `sample.cant.ok`), and the sunny and shady windows come out. Yes and No are each a miss with one reason: "Pip only looked along the path." (`sample.miss.path`). The reason names the look, never the answer: **an early Yes must not be called wrong because the claim is false**, since it is true. The build must not say or imply "that's not right" for it.
2. **Look on one side, stamp again.** After either side the answer is still **Can't tell yet** in every case, which is right and not counted; the last window comes back. Yes or No here is a miss: "We haven't looked on the {side} yet." (`sample.miss.notyet`, naming the side still hidden).
3. **Look on the other side, stamp again.** Every card is seen, the meadow shows six and six, and the answer is **Yes**. No is a miss: "Six leaves and six stars: exactly half." (`sample.miss.half`); Can't tell yet is a miss: "We looked everywhere, so we can tell." (`sample.miss.seenall`). The correct Yes finishes, with its own line, "Pip was right, and now our looks can tell." (`sample.done.right`), in place of level 3's "We can only say what we looked at."

There is no fix-the-note step: Pip's note is true and needs no fixing. Its lesson is in step 1, and the round ends on the Yes the looks earn.

**Accounting, help and finishing:** free are every look, a card tap (it says its mark, or "Not looked at yet"), a claim-card tap (it repeats Pip's report) and a correct Can't tell yet. A miss is a wrong stamp, each with its reason; two misses on one stamp light its answer. Show a hint (one hint each) lights the right stamp while a stamp is due and the deciding window while a look is due (the side not yet seen, sunny before shady, as level 2's rule for a meadow claim). From a fresh round at most **five hints** reach the finish: Can't tell yet, a window, Can't tell yet, the other window, Yes. The correct Yes finishes once, `ctx.finish({ misses, hints })`. One sticker per round.

### Screen

No new layout: level 3's ordinary layout before its fix step (the claim card, the 150 × 140 cards, the windows' row and the stamps' row), which `upright.test.ts` already checks on every upright view, the short one (1206 tall: 140 + 170 + 480 + 130 + 140 = 1060) and the sideways views. The claim card keeps its 600 × 150 box with the path picture, the word *half* and a leaf. The four path cards carry Pip's paw prints for the round. Every target is an existing control at its existing size.

### Voice and how-to

New lines (device speech until a voice session renders them; none says *probably*, *likely*, *chance* or *random*, and none says *lucky*, *guess* or *happened to*, which would make Pip's right answer sound like chance):

| ID | Line |
| --- | --- |
| `sample.instruct.5` | Pip looked along the path. Is Pip right? |
| `sample.report.path` | On the path I saw two leaves and two stars. Half the meadow critters have leaves! |
| `sample.miss.path` | Pip only looked along the path. |
| `sample.miss.notyet` | We haven't looked on the {side} yet. |
| `sample.miss.half` | Six leaves and six stars: exactly half. |
| `sample.miss.seenall` | We looked everywhere, so we can tell. |
| `sample.done.right` | Pip was right, and now our looks can tell. |

How-to: a level 5 step "Check where Pip looked. Stamp yes only when our looks can tell."; the note adds "A claim can be true before our looks can tell it."

### Placement and ladder

`LEVELS.school` becomes `{ min: 1, max: 5 }` (no `order`); `describeLevel(5)`: "Check a friend's claim that turns out true, stamping it only once the looks can tell". Same land (Rainbow Meadow) and sticker. Adaptation is the shell's ordinary rule over 1–5. Co-play: with the paper cards from the off-screen game, one person peeks only along the middle row and makes a claim about all twelve; the other says whether that peek can tell, then they turn the rest over together.

### Rule tests (added to `logic.test.ts`, `upright.test.ts`)

1. The case set: 20 layouts per mirror, 40 in all, each with two leaves and two stars on the path (4 with both odd cards on it, 16 with both off); `planRound(5, rng)` over seeds 0–199 draws only from it, deterministically.
2. `judge('meadow-half-leaf', …)` gives Can't tell yet from the path, from the path and the sunny side and from the path and the shady side, and Yes with every card seen, in all 40 cases.
3. Step 1: Can't tell yet is accepted and not counted, and only then do the side windows come out; Yes and No are one miss each with `sample.miss.path`.
4. Step 2: after either side, Can't tell yet is accepted and not counted; Yes and No are one miss each naming the side still hidden.
5. Step 3: Yes finishes once; No and Can't tell yet are one miss each with their reasons; a duplicate finishing tap cannot finish twice.
6. Hints: from a fresh round in every case, following hints finishes within five (Can't tell yet, the sunny window, Can't tell yet, the shady window, Yes).
7. `demoNext` (ghost finger) finishes level 5 from every case.
8. Voice: the new lines exist and none uses the banned words (the four above, plus *lucky*, *guess* and *happened to* for these lines); the level 5 how-to step sits inside the school window; `describeLevel(5)` is set.

### Check tier

New levels on an existing interaction (stamps and windows are existing controls, and the round reuses level 3's look-and-stamp loop): typecheck, the game's rule and upright tests (with barrels, how-to, voice and game-docs), one filtered browser play of level 5 (`BROWSER_SUITE=samplesafari`: one early Yes, one hint, then the two looks and the Yes), and `BROWSER_SUITE=fingerdemo FINGER_ONLY=sample-safari` at level 5. No build (no shared files or assets change), no world, couch or offline suite.

**Expected files:** `src/games/sample-safari/{logic.ts, logic.test.ts, game.ts, art.ts, voice.ts, howto.ts}`, the content barrels and the `samplesafari` browser case. In `logic.ts` the level clamps (`Math.min(4, …)` in `describeLevel` and `planRound`) go to 5, `RoundPlan.level` gains 5, and Pip's look needs a way to say "the path" (today `pip` is a side or null). At closeout: `docs/games/sample-safari.md` (with `npm run game-docs`), this packet's Built line, the verification entry and coverage row.

## Level 6, *A window that changes* (school; defined 2026-12-08)

**Built 2026-12-08** ([PR #2982](https://github.com/rjdunlap/neo/pull/2982)) as written. The round keeps Pip's four cards face up in a `kept` list when the branch moves, since Pip's window leaves the spent looks so it can be offered again.

From “Open decisions” item 4's last later case, a window whose coverage changes. Pip looked on one side while a fallen branch lay across two of its cards, saw four critters, all of Pip's mark, and says "Every sunny critter has a leaf!" The branch hid the one star. She stamps Pip's claim **Can't tell yet** from what Pip's look showed, the wind rolls the branch away, the same window opens again and now shows all six, and she stamps **No**. Levels 1–5 teach that a claim reaches only as far as where you looked; level 6 adds that **a look reaches only the critters it showed**: the same window can show fewer critters one time and all of them the next, so a stamp is judged from what the look showed, not from which window was opened.

**Who owns what (rechecked 2026-12-08):** `grep -rliE 'branch hid|coverage changes|window that changes|hid two'` over `docs/definitions` and `docs/GAMES.md` finds only this game's own open decision; Photo Safari's *Outside the frame* (school 19) is about what one photo's frame leaves out of a scene, with no window opened twice. Level 3 here compares one whole side with a claim about the meadow; level 6 is about one side and one window whose reach grows between two looks, so it stays in Sample Safari.

### The case

- **Pip's look:** Pip's side (seeded: sunny with Pip's mark leaf, or shady with stars). A **branch** lies across one non-path row of that side (seeded: the top row or the bottom row, side indices 0–1 or 4–5), covering its two cards. Pip's four other cards on that side start face up with paw prints; the two under the branch stay hidden, and the window shows dimmed with a paw print and a small branch on it (spent, as after any look). The other side and the path are hidden.
- **Pip's report** (on the claim card and spoken): "On the sunny side I saw four critters, and all four had leaves. Every sunny critter has a leaf!" (`sample.report.branch`; the shady mirror says "shady", "stars", "Every shady critter has a star!", claim `shade-every-star`). Pip's report is honest about seeing four; the slip is the claim about all six.
- **The authored cases:** the layouts where the side's one odd card (the sunny star, or the shady leaf) is **under the branch**, so Pip's four all carry Pip's mark. Seeded: the mirror, Pip's side, the branch row, which of the two covered cards is the odd one, then the other side's odd card (any of six): 2 × 2 × 2 × 2 × 6 = **96 cases**. Left out: the layouts where the odd card is one of Pip's four (Pip's look already shows it, so Pip's claim is settled No and there is nothing to notice; 4 of the 6 positions, 192 of the 288 mirror × side × row × layout choices), and a branch on the path row (the path window would lift it, so the cover would come off by a different window; the branch never lies there).
- **Enumeration** (a throwaway scratch script, 2026-12-08, run on an esbuild bundle of the real `src/games/sample-safari/logic.ts`, calling the real `judge`, `marksOf`, `sidePositions` and `windowPositions`; `logic.test.ts` re-derives it). In all 96 cases Pip saw four of Pip's mark. For Pip's side's three claims (counts per Pip's side, 48 each):

| Seen | `every` (Pip's claim) | `most` | `some` (the other mark) |
| --- | --- | --- | --- |
| Pip's four | Can't tell yet, 48 | **Yes, 48** | Can't tell yet, 48 |
| Pip's four and the path | Can't tell yet, 48 | Yes, 48 | Can't tell yet, 48 |
| Pip's four and the other side | Can't tell yet, 48 | Yes, 48 | Can't tell yet, 48 |
| Pip's four, the path and the other side | Can't tell yet, 48 | Yes, 48 | Can't tell yet, 48 |
| the whole side (after the branch moves) | **No, 48** | Yes, 48 | Yes, 48 |

So only the side's own window, once the branch is gone, settles Pip's claim, and it settles it No in every case. Pip's claim is pinned to **every**: the **most** claim is already Yes from Pip's four (four of six is more than half), so the build must never pair a *most* claim with a "the branch hid two" reason. Every meadow claim and every claim about the other side is Can't tell yet from Pip's four (48 of 48 each).

**Recording Pip's look (`logic.ts`):** today `seenBy(sunLeft, looks)` turns window IDs into positions, so Pip's look cannot go into `looks` as a plain `'sun'` (that would count the two covered cards as seen). The plan gains `covered: number[]` (the two positions under the branch; empty at levels 1–5), and the seen set is the looks' positions minus `covered` while the branch lies there. When the branch moves, `covered` empties and Pip's window is **un-spent**: it is offered again with the windows not yet used, and looking through it lifts the two cards. `judge` is unchanged and reads only the cards seen.

### The three stamps

1. **Is Pip right?** Pip's claim waits for a stamp from Pip's look. **Can't tell yet** is right and never counted: "Right, the branch hid two. Pip's look can't tell yet." (`sample.cant.branch`). Then the wind rolls the branch off (a short slide and a soft whoosh, not a target), and "The wind moved the branch. Now the {side} window can show all six." (`sample.branch.gone`); Pip's window comes back un-dimmed with the windows not yet used. Yes and No are each a miss with **the same reason, naming the look**: "Pip's look showed only four {kind} critters. The branch hid two." (`sample.miss.branch`). Pip's claim turns out No, so an early No is false-but-unsettled exactly as level 5's early Yes is true-but-unsettled: the build must not say or imply that No is right but early, or that it is wrong; the reason is only about the look.
2. **Look again.** She chooses a window. Through Pip's window the two cards lift and the odd card shows; the stamp is due at step 3. Through the path or the other side the answer is still **Can't tell yet** (48 of 48), which is right and not counted (`sample.cant.ok`), and the windows not yet used come back; Yes or No here is a miss: "We haven't seen the two the branch hid." (`sample.miss.hidtwo`). At most three looks reach the finish.
3. **Stamp again.** The whole side is seen and the answer is **No**. Yes is a miss with level 1's count reason ("We saw five leaves and one star on the sunny side.", `sample.miss.seen`); Can't tell yet is a miss with "We looked at every sunny critter." (`sample.miss.all`). The correct No finishes, with its own line, "A look only tells about the critters it showed." (`sample.done.window`), in place of level 3's "We can only say what we looked at."

There is no fix-the-note step (see “Open decisions” item 6): the round ends on the No the second look earns.

**Accounting, help and finishing:** free are every look, a card tap (a lifted card says its mark; a covered or hidden one says "Not looked at yet"), a claim-card tap (it repeats Pip's report) and a correct Can't tell yet. The branch is a drawing and not a target. A miss is a wrong stamp, each with its reason; two misses on one stamp light its answer. Show a hint (one hint each) lights the right stamp while a stamp is due and **Pip's window** while a look is due. From a fresh round at most **three hints** reach the finish: Can't tell yet, Pip's window, No. The correct No finishes once, `ctx.finish({ misses, hints })`. One sticker per round.

### Screen

No new layout: level 5's ordinary layout (the claim card, the 150 × 140 cards, the windows' row and the stamps' row), which `upright.test.ts` already checks on every upright view, the short one (1206 tall: 140 + 170 + 480 + 130 + 140 = 1060) and the sideways views. The branch is drawn in `art.ts` across the two covered cards of its row (about 320 × 60, brown with two leaves, drawn over the cards and under the hint glow) and slides off the meadow's outer edge when it moves; it is never a target, so the two cards under it keep their own tap areas. The claim card keeps its 600 × 150 box with the side's picture, the word *every* and Pip's mark, and draws a small branch beside Pip's paw while it lies on the meadow. Every target is an existing control at its existing size.

### Voice and how-to

New lines (device speech until a voice session renders them; none says *probably*, *likely*, *chance* or *random*). `{side}` fills as the game's `PLACE` does ("sunny side"); `{kind}` fills "sunny" or "shady"; `{mark}` and `{marks}` as levels 3–4:

| ID | Line |
| --- | --- |
| `sample.instruct.6` | Pip looked on the {side}. Is Pip right? |
| `sample.report.branch` | On the {side} I saw four critters, and all four had {marks}. Every {kind} critter has a {mark}! |
| `sample.miss.branch` | Pip's look showed only four {kind} critters. The branch hid two. |
| `sample.cant.branch` | Right, the branch hid two. Pip's look can't tell yet. |
| `sample.branch.gone` | The wind moved the branch. Now the {side} window can show all six. |
| `sample.miss.hidtwo` | We haven't seen the two the branch hid. |
| `sample.done.window` | A look only tells about the critters it showed. |

`sample.instruct.6` says the same words as `sample.instruct.3` and gets its own ID so level 6 can be rendered and changed alone. How-to: a level 6 step "Count what Pip's look showed. Look again when the window can show more."; the finish line "Stamping no once the whole side shows finishes the round."; the note "Every means all of them. Looking, tapping a card and a right Can't tell yet never count; a wrong stamp is a miss, and two misses light the answer. A window can show fewer critters one time and all of them the next."

### Placement and ladder

`LEVELS.school` becomes `{ min: 1, max: 6 }` (no `order`); `describeLevel(6)`: "Check a friend's claim from a look that missed some critters, then look again once the whole side shows". Same land (Rainbow Meadow) and sticker. Adaptation is the shell's ordinary rule over 1–6. Co-play: with the paper cards from the off-screen game, lay a book across two cards on one towel; one person peeks at the rest and makes a claim about the whole towel, the other asks "How many did you see?", then they lift the book.

### Rule tests (added to `logic.test.ts`, `upright.test.ts`)

1. The case set: 96 cases (2 mirrors × 2 sides × 2 branch rows × 2 covered odd cards × 6), each with the branch on a non-path row of Pip's side and the side's odd card under it; `planRound(6, rng)` over seeds 0–199 draws only from it, deterministically.
2. `judge` matches the table above in all 96 cases: Pip's claim Can't tell yet from Pip's four, with the path, with the other side and with both, and No once the whole side is seen; Pip's side's *most* claim Yes from Pip's four.
3. Pip's look counts only four cards: the two covered positions are not in the seen set until the branch moves, and Pip's window is offered again only after it moves.
4. Step 1: Can't tell yet is accepted and not counted, and only then does the branch move; Yes and No are one miss each with `sample.miss.branch`.
5. Step 2: after the path or the other side, Can't tell yet is accepted and not counted; Yes and No are one miss each with `sample.miss.hidtwo`.
6. Step 3: No finishes once; Yes and Can't tell yet are one miss each with their reasons; a duplicate finishing tap cannot finish twice.
7. Hints: from a fresh round in every case, following hints finishes within three (Can't tell yet, Pip's window, No).
8. `demoNext` (ghost finger) finishes level 6 from every case.
9. Voice: the new lines exist and none uses the banned words; the level 6 how-to step sits inside the school window; `describeLevel(6)` is set.

### Check tier

New levels on an existing interaction (stamps and windows are existing controls; the change is a window offered again and a branch drawing): typecheck, the game's rule and upright tests (with barrels, how-to, voice and game-docs), one filtered browser play of level 6 (`BROWSER_SUITE=samplesafari`: one early No, one hint, the path look and Can't tell yet, then Pip's window and the No), and `BROWSER_SUITE=fingerdemo FINGER_ONLY=sample-safari` at level 6. No build (no shared files or assets change), no world, couch or offline suite.

**Expected files:** `src/games/sample-safari/{logic.ts, logic.test.ts, game.ts, art.ts, voice.ts, howto.ts}`, the content barrels and the `samplesafari` browser case. In `logic.ts` the level clamps (`Math.min(5, …)` in `describeLevel` and `planRound`) go to 6, `RoundPlan.level` gains 6 and `covered`, the seen set leaves out covered positions, and Pip's window is un-spent when the branch moves; `game.ts` draws and slides the branch and re-offers the window. At closeout: `docs/games/sample-safari.md` (with `npm run game-docs`), this packet's Built line, the verification entry and coverage row.

## Grown-up window (defined 2026-12-08)

From “Open decisions” item 1, whose default (no window) waited on later cases; levels 4–6 are now built. **Decided:** `grownup` plays the existing levels **3–6**, the four Pip reports, with no new case and no new layout. The objection in item 1 was that three levels of one case is small for Lantern Lodge; there are now six levels and four distinct report slips, and the game stays in Rainbow Meadow, so Lantern Lodge's capacity is not involved.

**Why 3–6, not 4–6 or a new case.** Level 3, *Fix the report*, is the study's central case: Pip looks on one side and claims the whole meadow, the unrepresentative sample of CCSS 7.SP.A.1, aimed at about twelve to thirteen, which is where `grownup` begins. Levels 1–2 are the scaffold (stamp what one look showed; choose a look), which a teenager does not need. Levels 4–6 each add one slip a grown-up can make: a critter counted twice, a report that turns out right although its look could not settle it, and a look that showed fewer cards than its window. A new grown-up case was the other option, but nothing in the study asks for one, and chance or probability words, the obvious grown-up step, stay excluded (item 3); a fresh case would only re-skin these four slips. The window opens on level 3 so its first round has a report to judge, and a grown-up who struggles there replays level 3 instead of dropping to the scaffold.

### What changes

- **Bands and ladder.** `bands: ['school', 'grownup']`; `LEVELS.grownup = { min: 3, max: 6 }` (no `order`). `describeLevel` and the how-to steps are unchanged: the same words already describe levels 3–6, and no line speaks to a child by age. Adaptation is the shell's ordinary rule over 3–6. A grown-up's saved level from before (played through `playBand` at school, 1–6) is clamped into 3–6 by `levelFor`; no level is renumbered.
- **Stamps** (`goalsFor` over the ladder 3, 4, 5, 6): first round; middle, level **4** or harder; top, level **6**; clean, level 6 with no misses and no hints. Nothing is written by hand.
- **Today's six.** The game is already in a grown-up's pool as an early-school game without `lap`; with `grownup` in its bands it moves into the grown-up-first slots (`GROWNUP_FIRST`) and plays at `grownup`, so its first grown-up round is level 3 instead of level 1. The build reruns `src/content/daily.test.ts`, whose pinned days (the ready-game and band checks) must still hold; a reshuffled deal on a day the tests do not pin is expected.
- **Land.** Rainbow Meadow, unchanged. A grown-up already sees every school game there (`visibleIn` keeps games at the person's age or younger), so the land's grown-up page count does not change; the lands test confirms it.
- **Caption.** A grown-up always sees the written question (`captionShows('grownup')`), as a school child does with the sound off. On every phone view the caption takes a strip under an upright screen or a rail beside a sideways one, and the game lays out in what is left.

### Layout check (64 allowed, 100 kept)

`grownup` allows 64-unit targets, but one layout serves both bands, so it stays at **100**; nothing shrinks. Measured 2026-12-08 with a throwaway vitest file on the real `safariLayout` and `captionPlace(view, true)` (the round's layout and the fix step's):

| View (units) | Caption | Smallest target | Lowest target edge / caption top | Targets under 100 apart or out of view |
| --- | --- | --- | --- | --- |
| upright small, 768 × 1366 | strip | 105 | 1120 / 1206 | none |
| upright tall, 768 × 1498 | strip | 105 | 1220 / 1338 | none |
| upright phone, 768 × 1662 | strip | 105 | 1295 / 1502 | none |
| sideways phone, 1662 × 768 | rail | 105 | (rail at the left) | none |
| sideways notch phone, 1561 × 768 | rail | 105 | (rail at the left) | none |
| sideways wide, 1366 × 768 | rail | 105 | (rail at the left) | none |

(105 is the fix step's chips; the round's smallest target is 110.) On a 4:3 sideways screen (1024 × 768) the caption is a bubble over the bottom-left of the view, across the grid's lower two rows; that is how the bubble behaves at school with the sound off today, it is not a phone view, and the build's test checks bubble overlap only on upright views, as Box Balance's does.

### Rule tests (added)

1. `registry.test.ts`: a line in the per-game band checks, `bands` equal to `['school', 'grownup']` and `levels('grownup')` equal to `{ min: 3, max: 6 }`.
2. `upright.test.ts`: every upright and sideways view it already checks, laid out in `captionPlace(view, true).game`, for the round and the fix step: every target at least 100 units, apart, in view and clear of Home and the guide; on an upright view in bubble mode, no target below the bubble's top.
3. Stamps, in the game's `logic.test.ts`: `goalsFor(LEVELS.grownup)` gives first, middle at 4, top at 6 and clean at 6.
4. `daily.test.ts` passes unchanged, or any pinned day it changes is re-derived and named in the PR.

### Check tier

New levels on an existing interaction (no new level, only a new band on built ones): typecheck, the game's rule and upright tests, `registry.test.ts`, `daily.test.ts`, the stamps tests, `game-docs` (the Ages line and the README's grown-up count change, through `npm run game-docs`), and one filtered browser play on a grown-up profile (`BROWSER_SUITE=samplesafari` at level 3 with the caption on: one wrong stamp, one hint, through the fix step). No build (no shared files or assets), no world, couch or offline suite.

**Expected files:** `src/games/sample-safari/{logic.ts, index.ts, upright.test.ts}`, `src/games/registry.test.ts`, the `samplesafari` browser case if it needs a grown-up profile, and at closeout `docs/games/sample-safari.md` (with `npm run game-docs`), this packet's Built line and item 1, the verification entry and coverage row.

## Open decisions

Each has a default; the build takes the defaults unless a check shows otherwise.

1. **Grown-up window.** The study says school to grown-up. The first build had none (three levels of one case was small); [decided 2026-12-08](#grown-up-window-defined-2026-12-08): `grownup` plays levels 3–6, not built yet.
2. **Name.** *Sample Safari* sits on the map with *Photo Safari*. Default: keep it (different lands, and the study names it); the phone playtest can say if the two confuse.
3. **Chance samples and probability words.** Excluded. A random-draw window or "likely" language needs the separately reviewed model the study asks for.
4. **Later cases.** The study's deeper ideas: a report that counts one critter twice (a duplicated observation; [defined as level 4](#level-4-counted-twice-school-defined-2026-12-07) 2026-12-07), a path report ("two and two, so half the meadow!") that turns out right ([defined as level 5](#level-5-a-path-report-that-turns-out-right-school-defined-2026-12-08) 2026-12-08), and a window whose coverage changes ([defined as level 6](#level-6-a-window-that-changes-school-defined-2026-12-08) 2026-12-08). Each is its own level with the same evaluator and a re-run enumeration.
5. **Mirror.** Default: the sunny side's position is seeded left or right, with the same rules; the build may fix it to the left if the layout tests prefer one.
6. **A fix step at level 6.** Default: none; the round ends on the No. A later level could add chips after the second look (Pip's claim, No; the side's *most* claim, Yes even from Pip's four; the side's *some* claim for the other mark, Yes), but two true chips and a claim Pip's look already settled would need their own wording check first.
