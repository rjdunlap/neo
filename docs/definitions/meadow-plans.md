# Food Web Workshop, level 6: Meadow Plans (definition)

Defined 2026-11-30 as slice **F7** of the [ecosystems study](../deep-dives/subjects/ecosystems.md#build-slices-in-order), from its [Meadow Plans follow-up](../deep-dives/subjects/ecosystems.md#bounded-follow-ups), its [proposed ladder](../deep-dives/subjects/ecosystems.md#first-games-proposed-ladder-food-web-workshop) row 6 (*Two changes, one plan: arrange supplied patches to retain requested paths under each scenario; all valid plans accepted*) and its [older placement decision](../deep-dives/subjects/ecosystems.md#decisions-for-the-developer). Docs only: nothing is built. Levels 1–3 ([definition](food-web-workshop.md)) are built; level 4 is [defined](food-web-workshop-4.md) with its build line in READY; level 5 (*What remains connected?*) stays reserved and waits on the study's exploration-accounting decision. This is one case, fully enumerated.

**Built:** school level 6, *Meadow Plans*, 2026-11-30 (branch `claude/nightly-food-web-meadow-plans`, [PR #2561](https://github.com/rjdunlap/neo/pull/2561)); level 5 stays reserved, and nothing further is defined here.

**Fun action and purpose:** the meadow has four empty patch spaces to fill, and one of them is marked as the **dry patch**, a cracked, sunny square. Six patch cards wait: a clover lawn, a dandelion bank, long grass, a log pile, stepping stones and a bird bath. She drags four cards into the spaces, then tries her plan in two weeks that change the meadow: in the **dry week** whatever sits on the dry patch is gone for the week, and in the **mowing week** the clover is cut short everywhere. Each try draws the food arrows from the reviewed cards among whatever is left, and dots flow from the plants to the eaters. The plan works when **the bird still has a food path in both weeks**. She swaps cards and tries again as often as she likes; when she thinks it works she taps **Show our plan**. The learning goal is the study's older one: **a plan that keeps food paths when the place changes, with more than one good answer** (NGSS 5-LS2-1's food-web model and MS-LS2-5's "evaluate competing design solutions", kept to what the cards show; the [study's anchors](../deep-dives/subjects/ecosystems.md#anchors-and-evidence-limits)). It is a puzzle about these cards, never a forecast that a real meadow's animals survive.

## The records and patches: no new ones

The case uses only the six records already reviewed and source-checked for levels 1–3 ([record table](food-web-workshop.md#the-records-reviewer-checklist)): `r1` clover → caterpillar, `r2` caterpillar → bird, `r3` dandelion → snail, `r4` snail → bird, `r5` clover → bunny, `r6` dandelion → bunny. The one pairing this case leans on, one bird eating both caterpillars and snails, was source-checked for level 4 (the song thrush; [level 4 packet](food-web-workshop-4.md#the-records-no-new-ones)). So no new record, organism or source check is needed, and READY's Queued note that a grown-up rung "waits for reviewed feeding records beyond the six" no longer holds for this case (updated with this packet).

Each patch card brings at most one organism, drawn on the card with the level 1–3 art:

| Patch card | Brings | Spoken when tapped |
| --- | --- | --- |
| `clover-lawn` | clover | The clover lawn has clover. |
| `dandelion-bank` | dandelion | The dandelion bank has dandelions. |
| `long-grass` | caterpillar | The long grass has a caterpillar. |
| `log-pile` | snail | The log pile has a snail. |
| `stepping-stones` | nothing | The stepping stones: no food on our cards. |
| `bird-bath` | nothing | The bird bath: no food on our cards. |

The bird and the bunny always visit (they are not on cards). The two decoys are described only as "no food on our cards", never as useless: a bird bath is plainly good for a bird, and a card set this small says nothing about the rest of nature.

## The case

- **Board:** four patch spaces in a fixed shape; which space is the dry patch is seeded. Spaces are **always full**: a round starts with four cards placed and two in the tray, and dragging any card onto a space swaps the two (tray ↔ space or space ↔ space). There is never a half-filled board, so Try, Show our plan and the hint are always defined.
- **Weeks:** the **dry week** removes the card on the dry patch; the **mowing week** removes clover (the clover lawn's organism) wherever it is. In each week the organisms present are the bird, the bunny and whatever the remaining cards bring.
- **Fed:** an organism is fed in a week if a chain of records runs to it from a plant present that week. The request is that **the bird is fed in both weeks**.
- **Why only the bird is requested** (a change from the study's plural "each requested consumer"). With these six records the bunny can never be the reason a week fails: a fed bird needs a plant, and either plant feeds the bunny. The enumeration confirms it (no week, in any placement, has the bird fed and the bunny not). Asking for two animals would send her hunting for a bunny problem that cannot exist, so the request names the bird only. The bunny still visits, is drawn fed in each week it is, and the rule test pins the property; a later case whose records let the bunny fail on its own may request both.

## Enumeration

Every arrangement was counted by a script (the build's `logic.test.ts` re-derives every number below; the script itself was a scratch file). Six cards in four spaces with one marked space give **360 placements**. What matters is a **plan**: the dry-patch card plus the set of the other three (where the other three sit makes no difference), so there are **60 plans**.

| Result | Placements | Plans |
| --- | --- | --- |
| Works in both weeks (accepted) | 84 | 14 |
| Dry week only | 60 | 10 |
| Mowing week only | 60 | 10 |
| Neither | 156 | 26 |

**The rule a test can state:** a plan works in both weeks exactly when it holds the **dandelion bank and the log pile** (the mowing week leaves only dandelion → snail → bird), and **either neither of those two is on the dry patch, or all four food patches are placed** (then whichever is dry, the other chain still reaches the bird). Every one of the 14 plans is accepted; there is no best one.

Two accepted plans that look different:

- **Every food patch:** clover lawn, dandelion bank, long grass and log pile, any of them on the dry patch. In the dry week the other chain feeds the bird; in the mowing week the snail does.
- **Few patches, a decoy on the dry patch:** bird bath on the dry patch, with dandelion bank, log pile and stepping stones. Only one chain, but neither week touches it.

**Tempting plans that pass one week only** (the round's starts):

- Stepping stones on the dry patch; clover lawn, long grass and dandelion bank elsewhere. The dry week passes (clover → caterpillar → bird), the mowing week fails: no snail, so the dandelions feed only the bunny.
- Dandelion bank on the dry patch; clover lawn, log pile and stepping stones elsewhere. The mowing week passes (dandelion → snail → bird), the dry week fails: the snail is there but has no dandelions that week.

## Rules (`logic.ts`)

The level reuses the game's organisms and `RECORDS`; the plan board is a separate small model beside the web model, because nothing is drawn by hand on this board (the arrows come from the cards).

- **Data:** `PATCHES` (the six cards above with `brings: Organism | null`), `WEEKS = ['dry', 'mowing']`, and the request `{ eater: 'bird' }`.
- **State:** `spaces` (four card IDs), `drySpace` (0–3, seeded), the tray (the two cards not placed, derived), the undo stack (her own swaps only), the checks made and the hints given.
- **Actions:**
  - `place(card, space)`: swaps the card with whatever is in that space (from the tray or another space). Dropping a card on its own space changes nothing. Every change is pushed on the undo stack.
  - `undo()` reverts her last swap; `startAgain()` restores the round's start (free, as at levels 1–3).
  - `tryWeek(week)`: returns the organisms present, the record arrows among them, which are fed, and, if the bird is not fed, the bird's **missing paths**: for each record chain that ends at the bird (`r1`+`r2` and `r3`+`r4`), the organisms of that chain absent this week. Free; never counts.
  - `check()`: runs the dry week, then the mowing week. `ok` if the bird is fed in both; otherwise the **first failing week** in that order. One check is one miss.
  - `hintAction(state)`: the **Show one useful patch** move. Score every accepted plan by its agreement with the board (1 if its dry card is on the dry patch, plus how many of its other three cards are on the other spaces), take the highest, breaking ties by the fixed order of the accepted-plan table (dry card ID, then the other three sorted by ID), and make one swap toward it: put its dry card on the dry patch if it is not there, else replace a non-matching card on another space with one of its missing cards. Agreement rises by at least one each time, and a card already agreeing with the target never moves. With the board already accepted it returns `check`.
- **Hint bound:** measured over all 360 placements with that tie-break: 84 need no hint, 228 need one, 48 need two; **never more than two**.
- **Starts:** each round starts from a seeded plan that passes **exactly one** week (20 plans, 120 placements), with a seeded dry space and seeded positions for the other three, so the first Try shows something working and something not.

## Accounting, help and finishing

- **Free:** tapping a card (it speaks its line), every drag and swap, Try dry week, Try mowing week, Undo and Start again. A swap that breaks a week is never a mistake until she asks for a check.
- **Show our plan** that is not `ok` is **one miss**, with one line naming the failing week ("In the mowing week, the bird has no food on our cards."), and that week's Try plays. After two failed checks the next hint's card and space glow (free).
- **Show a hint** (the pause sheet's Show a hint, as at levels 1–3) makes the hint swap and counts **one hint**; with nothing left it glows Show our plan and counts nothing.
- **An `ok` check** plays both weeks one after the other, the bird bouncing at the end of each, then finishes once: `ctx.finish({ misses, hints })`. The finish line says it is a plan on our cards ("Both weeks, the bird still finds food on our cards."). Duplicate checks cannot finish twice.
- Adaptation is the shell's ordinary rule.

## Screen and controls

Phones come first. All targets stay at least 100 units ([AGENTS rule](../../AGENTS.md#rules-for-every-activity)).

- **Upright (768 wide, 1206–1662 tall):** the bird and bunny small at the top (pictures, not targets); the four spaces as a 2 × 2 grid of 220 × 180 cards, 30 apart, centred, starting near `0.30 h`; the tray's two cards (200 × 160) in a row under the grid; then one row of three buttons, **Try dry week** (a sun over cracked ground), **Try mowing week** (a mower over grass) and **Show our plan**, each 220 × 110 with 24 between them (708 of 768). On the shortest upright view the stack is about 140 (Home and Undo) + 120 (visitors) + 390 (grid) + 190 (tray) + 130 (buttons) = 970 of 1206, leaving the pet corner clear; the build tunes positions under the layout tests.
- **Sideways:** the four spaces in a 2 × 2 grid left of centre, the tray as a column to its right, the three buttons in a row along the bottom.
- **The dry patch** wears a cracked-earth tint and a small sun all round, not only while trying. During a Try the removed card fades, record arrows draw between present organisms with flowing dots (the level 1–3 arrow art), and a missing chain shows as a faint dashed arrow to a faint outline of the missing creature or plant.
- Undo stays at (`w − 80`, 80), Home and `?` as elsewhere. Drags use `src/engine/drag.ts`; drops resolve to the nearest space or the tray within the drop radius.

## Voice and how-to

`web` is a rendered clip prefix, and a feature slice does not render clips, so every new line carries a slot (`{eater}`, `{week}`, `{patch}`) and stays on device speech, as at level 4.

| ID | Line |
| --- | --- |
| `web.ask.plans` | Fill the meadow so the {eater} finds food in the dry week and the mowing week. |
| `web.patch.food` | The {patch} has {food}. |
| `web.patch.none` | The {patch}: no food on our cards. |
| `web.week.ok` | In the {week}, the {eater} still finds food. |
| `web.week.missing` | In the {week}, the {eater} has no food on our cards. |
| `web.plan.done` | Both weeks, the {eater} still finds food on our cards. |

`{week}` is "dry week" or "mowing week"; `{food}` is "clover", "dandelions", "a caterpillar" or "a snail", so the card table's spoken lines are these two lines with the slots filled. Wording may be tuned; the slots stay. How-to card: one step, `{ from: 6, to: 6, text: 'Try both weeks: the bird needs food in each.' }`; the note adds "There are many good plans."

## Placement: level, band and land

- **Level 6 of Food Web Workshop**, Rainbow Meadow, region unchanged. The study's ladder already places it there; a separate game would duplicate the organisms, records and arrow art. Level 5's ID stays reserved.
- **School window:** `{ min: 1, max: 6, order: [1, 2, 3, 4, 6] }`, so adaptation steps from 4 straight to 6 until level 5 lands, when `order` is dropped. The build therefore comes **after the level 4 build**; if level 4 has not landed, it waits.
- **No grown-up window in the first build** (see [open decision 2](#open-decisions)).
- `describeLevel(6)`: "Plan four meadow patches so the bird keeps a food path in a dry week and a mowing week". Sticker and hub icon unchanged.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

1. Enumeration: 360 placements, 60 plans; 84 / 14 accepted, 60 / 10 dry only, 60 / 10 mowing only, 156 / 26 neither.
2. The stated rule (dandelion bank and log pile, and either neither dry or all four food patches) agrees with `check` on every placement.
3. The bunny never decides: in every placement and week where the bird is fed, the bunny is too.
4. Both example accepted plans pass and both tempting plans fail exactly the stated week; every accepted plan is accepted whatever the positions of its other three cards.
5. `hintAction` from every placement reaches `ok` in at most two hints, never moves a card that already agrees with its target plan, and is deterministic under the tie-break.
6. Seeds 0–199: the start passes exactly one week, the same seed gives the same round, and `drySpace` is in range.
7. Accounting: Try, swaps, Undo and Start again never count; one failed check is one miss; Undo restores the exact previous spaces; duplicate `ok` checks cannot finish twice.
8. `demoNext` (ghost finger) finishes every start: one Try of the failing week, the hint swaps as drags, then Show our plan.
9. Layout, upright on every upright view and the short one, sideways on the standard views: every space, tray card and button at least 100 units, apart, in view and clear of Home, Undo and the guide.
10. Every new line exists in `voice.ts` and carries a slot; the how-to step's range is inside the school window; the registry's school window equals the table above.

## Check tier

The build is a **new interaction inside an existing game** (a swap board and week trials, not the arrow drag): typecheck, the game's logic and upright tests, how-to, voice, registry and game-docs tests. Then one filtered scripted play, `BROWSER_SUITE=foodweb` gaining a level 6 case (one Try of each week, one failed Show our plan, one hint, then a different accepted plan from the hint's and Show our plan), `BROWSER_SUITE=fingerdemo FINGER_ONLY=food-web-workshop` at 6, and one 390 × 844 phone screenshot of level 6 after a Try. `npm run build` only if shared files change. No world, couch or offline suite.

### Expected files

`src/games/food-web-workshop/{logic.ts, logic.test.ts, upright.test.ts, game.ts (or a new plans.ts for the board), art.ts, voice.ts, howto.ts, index.ts}`, `scripts/browser/suites/` (the `foodweb` case); at closeout the game page (generated table), this packet's status line, the ecosystems study's F7 row, READY, the verification entry and coverage row.

## Open decisions

Each has a default; the build takes the defaults unless a check shows otherwise.

1. **Request the bird only.** Default: yes, for the reason [above](#the-case). Alternative: name both visitors, saying aloud that the bunny is fine whenever the bird is; rejected as a constraint that never acts.
2. **Grown-up window.** The study proposes 13+ on `grownup` subject to a range audit. Default: none in the first build; a later line adds `bands: ['school', 'grownup']` with a grown-up window of level 6 only, its `registry.test.ts` entry and a `grownup-thumbs.test.ts` row, after the phone playtest says whether grown-ups enjoy one case. One case is likely too small for Lantern Lodge's audience on its own; a second case (other records, other masks) would come first.
3. **Start.** Default: a seeded plan that passes one week. Alternative: empty spaces with all six cards in the tray, rejected: Try, Show our plan and the hint would need rules for a half-filled board, and starting on the study's tempting counterexample gives the first Try something to show.
4. **Where the other three sit.** Default: positions never matter. Alternative: adjacency rules (a snail must sit next to its dandelions), rejected for this case: it adds a spatial constraint the records do not support.
5. **Second case.** Not defined here. A later packet may add a case with a different mask (a rainy week, say) only from reviewed records, and must re-run the same enumeration and the bunny check.
