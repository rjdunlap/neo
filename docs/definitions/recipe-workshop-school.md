# Recipe Workshop, levels 4–5: the school rung (definition)

**Defined 2026-12-07; levels 4 and 5 built 2026-12-07 (school 3–5).** School levels 4, *Mend the bowl*, and 5, *Same ingredients, different result*, from the [first definition's What comes next](recipe-workshop.md#what-comes-next) and the [cooking-and-recipes study](../deep-dives/subjects/cooking-recipes.md#first-games-proposed-ladder)'s rows 4 and 5 (slice C7). Levels 1–3 and their rules are unchanged. Docs only: no code, voice line, art or save field exists yet.

## Why this rung

Levels 1–3 teach that the bowl is the result of what she did and that the spoon turns separate layers into one blend. Both school levels turn that around. At level 4 she reads a bowl someone else made, with its steps shown, and works out what to change. At level 5 she sees two finished bowls made from the same pots, one striped and one stirred, and has to work out the steps that give each. In both she plans from a result back to the actions, which levels 1–3 never ask. The learning purpose is the study's school row: **explain the visible effect of mixing**, and see that stirring cannot be taken back in the bowl itself (only Undo, which rewinds the steps, brings the stripes back). Nothing claims a real recipe, a taste, or that one bowl is better.

## Identity and band

- **Same game, same model.** The bowl, `act`, `check` reasons, undo stack, bounds (4 portions, 3 of one) and accounting of [levels 1–3](recipe-workshop.md#the-model-logicts) stay as built. Level 4 adds a starting history; level 5 adds a request shape (layers versus blend). No new input.
- **Bands:** `school: { min: 3, max: 5 }`, which [decision 3](recipe-workshop.md#open-decisions) held back until these levels existed. Pre-K stays 2–3. No grown-up or couch window.
- **No save field.** Each round picks its case by the seeded RNG, never the same case twice in a row within a session (kept in the scene, not saved).

## The history strip (both levels)

A row of small step pictures above a bowl, oldest on the left: a pot's picture for an addition, the spoon for a mix, the star or leaf for a topper. It is drawn from the bowl's undo stack plus its current state (each step is the difference between two neighbouring states), so it always matches what Undo will take back: Undo removes the right-most picture. Because the stack truncates on a repeated state, the strip never shows a loop. The pictures are at least 56 units, not touch targets, and are drawn, never read. `stepsOf(slot)` in `logic.ts` returns the strip as a list of actions; a test checks it against the stack after every action.

## Level 4, *Mend the bowl*

**What she sees.** One bowl, made by a friend (`FRIENDS`, seeded; the authored round uses the duck) who stands behind it. The card shows the level-3 request: the fruit pot, the base pot, the spoon and a topper (star or leaf). The counter holds the card's two pots, the spoon, Undo, Serve and the topper tray (star and leaf). The bowl already holds the friend's attempt, and its history strip shows the friend's steps. The bowl does not match the card yet.

**What she does.** Anything levels 1–3 allow, on that bowl: add, mix, put on a topper, Undo (which steps back through the friend's steps too, down to an empty bowl). Serve checks the card with level 3's `check`. Several repairs pass; there is no move limit and no "fewest" judging.

**The five cases.** Each is a template filled with the round's fruit `F` (seeded among berries, apple and orange), the card's topper `T` (seeded) and the other topper `T'`. The history is replayed through `doAction` from an empty slot, so the bowl and the stack are exactly what those steps make. Probed against the built `logic.ts` (breadth-first search over add, mix, topper and Undo):

| Case | Friend's steps | What is wrong (`check`) | Fewest repair | `hintFor` walk |
| --- | --- | --- | --- | --- |
| A, *forgot the fruit* (authored first round) | base, mix, `T` | missing `F` | 3 | add `F`, mix, `T` |
| B, *stirred too soon* | `F`, mix, base, `T` | not mixed | 2 | mix, `T` |
| C, *topping before stirring* | `F`, base, `T'` | not mixed (and the wrong topper) | 2 | mix, `T` |
| D, *one spoon too many* | `F`, base, `F`, mix, `T` | extra `F` | 5 | Undo ×3, mix, `T` |
| E, *base twice, no fruit* | base, base, mix, `T` | extra base | 6 | Undo ×3, add `F`, mix, `T` |

So 30 rounds (5 cases × 3 fruits × 2 toppers). B and C show the level-3 rule from the other side: stirring folds the topper in, so the topper goes back on after the mix. D and E need Undo, because a stirred-in spoonful cannot be taken out any other way; the strip shows exactly how far back to go. Every case's stack has no repeat (stack length equals the number of steps).

**Hints.** Level 3's `hintFor` from the bowl's current state, never from the friend's original plan; the probe's walks above reach `ok` from each starting bowl, and the rule test repeats that from every state reachable from each case. Accounting is level 2's: only a failed Serve counts a miss, two misses glow the next step and count one hint.

## Level 5, *Same ingredients, different result*

**What she sees.** Two bowls side by side, the companion behind the left one and a friend behind the right one (as level 3). Three pots: two fruits and the base. Over each bowl a **picture card** shows the finished bowl it wants, not the steps: a stirred bowl is one blended fill; a striped bowl shows its layers bottom to top. Beside each band of the picture sit the small pictures of its pots, so colour is never the only cue (a blended band shows its pots' pictures joined by a swirl mark). No topper tray at level 5.

**The request shapes.** A request is a list of bands, bottom to top, using each of the three pots exactly once. A band is one pot (a layer) or several pots (stirred together). Only the bottom band can hold more than one pot, because a mix stirs everything in the bowl. Three shapes:

- **S, stirred:** one band of all three pots.
- **Y, striped:** three layers in a given order.
- **H, half and half:** two pots stirred at the bottom, the third as a layer on top.

A round pairs two different shapes over the same three pots: S with Y, S with H, or Y with H. With 3 fruit pairs, 6 layer orders and 3 choices of the top layer, that is 18 + 9 + 54 = **81 rounds**. The authored first round is berries, base and orange: the left bowl S, the right bowl Y with berries at the bottom, then base, then orange.

**Judging.** A bowl's bands are its blend (if anything is mixed) and then each loose portion in order. A blend of a single portion counts as that pot's own layer, because it looks the same: so berries, mix, base, orange still makes the striped bowl, and the build draws a one-portion blend as a flat layer. `check5(bowl, request)` returns the first of: `empty`; `extra(ingredient)`; `missing(ingredient)`; then the shape:

- `notMixed` when the request's bottom band is stirred and part of it is still loose;
- `stirred` when the bowl's blend holds a pot the request wants as its own layer;
- `order` when the layers are all there, unstirred, but in a different order;
- otherwise `ok`.

**Hints.** `hint5` from the current state: Undo while anything is extra or the bowl is off the way to its picture (a pot stirred that should be a layer, or a layer in the wrong place); else add the next pot the picture needs (the stirred band's pots in card order, then the layers bottom up); else mix when the stirred band is all in and loose; else Serve. From the empty bowl the walk is never longer than 4 steps.

**Probe** (the built `act`, every add and mix sequence up to 5 actions from an empty bowl, three pots): 359 distinct bowl states; 18 sequences make S (any of the 6 orders, then a mix, with harmless extra mixes), 2 make Y (its one order, with or without a mix after the first pot) and 4 make H. So S rewards any order and Y only one, which is the contrast the level is for.

**As built (level 5).** Four departures, each kept small. `stirred` is checked before `notMixed`, so a layer pot stirred into a partial blend is named as stirred. `notMixed` is given only when the spoon would finish the picture; a stirred bottom still partly loose under a layer that is already on gets a new verdict, `mixFirst` ("The bottom gets stirred before the top goes on. Undo steps back."), since the spoon would then stir the layer in too. `hint5` follows the shortest add-and-mix path to the picture in the preference order above, and gives Undo when only Undo can get there. The replay plays once and the round then finishes (no tap-to-replay, decision 3's alternative in part); upright, the picture cards are 330 × 200 under the pots, which move to the top.

**Finishing and the replay.** Each bowl has its own Serve and misses, as level 3; Undo and the spoon work on the active bowl. When both are served, the two bowls slide together under their history strips, and the strips play back one step at a time in step: the same pots go in, and the spoon picture in one strip lights while the other bowl keeps its stripes. The companion says `recipe.compare`. The replay is shown once per round; tapping either strip plays it again. It never says which bowl is nicer or tastier.

## Screen and controls

`workshopLayout(view, level)` gains levels 4 and 5, with the same tests as levels 1–3 (four views each way, every target at least 100 units, 30 units apart, Home and the guide's corner clear, null rather than shrink).

- **Level 4:** level 2's one-bowl layout with level 3's item row (two 130 pots, two 110 toppers). The card is level 3's card with the topper picture added. The history strip sits between the item row and the bowl (the 80-unit band there), the friend behind the bowl.
- **Level 5:** level 3's two-bowl layout with three 130 pots in the item row and no tray. The shared card is replaced by two picture cards, each at least 200 × 140, one over each bowl (upright, where level 3 puts its bubbles). The strips are hidden during play and appear in the replay, over the pots row, when no pot is needed any more.

## Speech

Lines use the `recipe.` prefix, which **is** rendered (`scripts/voice-clips/clips.mjs` lists it in `PREFIXES`; corrected 2026-12-07 when level 4 was built), so a new slot-free line needs a Better voice render. Level 4's instruction names the friend with a `{friend}` slot instead, which device speech says and needs no clip. Level 5's lines shipped as `recipesame.instruct`, `recipesame.stirred`, `recipesame.mixfirst`, `recipesame.order` and `recipesame.compare` on device speech (a prefix not yet rendered); a Better voice line renames them to `recipe.*` with clips. Instructions use `ctx.instruct`.

- `recipe.instruct.4` (as built): "{friend} made this bowl, but it doesn't match the card yet. The pictures show what was done. Can you mend it?"
- `recipe.instruct.5`: "Same pots, two different bowls. Make each one look like its picture."
- `recipe.stirred`: "That got stirred in, so the stripes are gone. Undo steps back."
- `recipe.order`: "The stripes are in a different order. Undo steps back."
- `recipe.compare`: "Same pots, different bowls! Stirring made one new color. Leaving them made stripes."
- Level 5's `missing`, `extra`, `notmixed` and the hint lines reuse levels 1–3's.

No line says to eat, taste, cook, cut or heat anything, or calls a food good or bad.

## How-to, ghost finger, registration

- **How-to card:** goal unchanged. Steps: "The pictures over the bowl show what was done; Undo takes the last one back" `{ from: 4, to: 4 }`; "Each picture shows a finished bowl: stripes mean leave them, one color means stir" `{ from: 5, to: 5 }`. Finish: "When Serve matches the card, it's done" widens to `{ from: 2, to: 2 }` and `{ from: 4, to: 4 }`; "When both friends have their bowl, it's done" widens to `{ from: 3, to: 3 }` and `{ from: 5, to: 5 }`. The note on free actions widens to `{ from: 2, to: 5 }`. The how-to test's banned words still apply.
- **Ghost finger:** level 4 follows `hintFor` from the authored case A (fruit, spoon, star, Serve); level 5 makes the striped bowl first (berries, base, orange, its Serve), then the stirred one (the three pots, the spoon, its Serve), and waits for the replay. `fingerdemo` proves both.
- **Registration:** `LEVELS.school = { min: 3, max: 5 }`; `LevelId` becomes 1–5; `PLANS` gains `{ id: 4, name: 'Mend the bowl: fix it from what was done' }` and `{ id: 5, name: 'Same pots, different bowls: stripes or stirred' }`. `bands` adds `'school'`. Skills unchanged.

## Rule tests

1. **Cases:** each level-4 case replays to the table's verdict and stack length; the fewest repair and the hint walk match the table; from every state reachable from each case (actions and Undo, to depth 6), following `hintFor` reaches `ok`.
2. **Strip:** after every action and Undo, `stepsOf` equals the actions that rebuild the bowl from empty along the stack, and its length equals the stack's.
3. **Level 5 judging:** for all 81 requests, every reachable bowl state gets exactly one verdict; `ok` holds exactly when the bowl's bands equal the request's; a one-portion blend counts as a layer; S passes after all six add orders; Y passes only in its order; H passes with its two bottom pots in either order.
4. **Level 5 hints:** from every reachable state of every request, `hint5` is legal and its walk reaches `ok`; from empty it takes at most 4 steps; a `stirred` or `order` bowl's hint is Undo.
5. **Rounds:** level 5's two requests always differ in shape and use the same three pots; seeded rounds stay within the 30 and 81; the authored rounds are A (berries, star) and S + Y (berries, base, orange).
6. **Accounting and layout:** levels 2–3's accounting tests at 4 and 5; `workshopLayout` at levels 4 and 5 in the existing layout and upright tests.

## Check tier and build slices

Two READY lines, built in order, each one PR. **Level 4** (new level plus the history strip: typecheck, rule tests 1, 2 and 6, one filtered play with a failed Serve and the two-miss glow, `fingerdemo` at 4, a 390 × 844 screenshot). **Level 5** (new request shape and the replay: typecheck, rule tests 3–6, one filtered play with a `stirred` miss and both bowls served, `fingerdemo` at 5, a 390 × 844 screenshot of the replay). Browser checks never establish how a child reads the stripes or the strip.

## Open decisions

Each has a default the build uses.

1. **Level 4 starting friend.** Default: a friend made the bowl, so the mend is helping, not fixing her own mistake. Alternative: the companion made it.
2. **Level 5 cards.** Default: result pictures only, so working out the steps is her job. Alternative: show the steps on the card too after two misses on a bowl (the hint already lights the next step, so this is not needed for fairness).
3. **Replay.** Default: plays once after both bowls are served, tap a strip to replay. Alternative: no replay, only `recipe.compare`.

## Source check

The learning claim is the study's school row ("explain the visible effect of mixing"), with its [anchors](../deep-dives/subjects/cooking-recipes.md#anchors-opened-and-evidence-limits); this definition adds no new claim. The probes above ran against `src/games/recipe-workshop/logic.ts` on `origin/main` (2026-12-07) with `node --experimental-strip-types`.
