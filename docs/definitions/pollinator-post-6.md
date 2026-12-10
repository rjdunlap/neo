# Pollinator Post level 6, *Three kinds at once* (definition)

**Status:** built 2026-12-09 ([PR #3092](https://github.com/rjdunlap/neo/pull/3092), [verification](../verification/2026-12-09-pollinator-post-level-6-three-kinds-at-once.md)); the voice pass of 2026-12-09 renamed its six lines to `pollen.three.*` and rendered the four slot-free ones ([PR #3100](https://github.com/rjdunlap/neo/pull/3100)). A new level on [Pollinator Post](pollinator-post.md)'s built interaction ([game page](../games/pollinator-post.md)), the last named later rung in that packet's bands paragraph ("three kinds of pollen at once"). It extends [level 4, *None here*](pollinator-post.md#level-4-none-here-school-defined-2026-12-08): the same three patches, four-kind key, leaf arrow and paper leaves.

**Fun action and purpose:** the bee flies in over the hedge dusted with dots of **three** kinds at once: it has been visiting star, bell and cup flowers next door, say. Below it is a patch of three flowers. Now more than one flower can be helped: she taps every flower whose shape matches one of the bee's dots, watches each one get its ring, and taps the leaf arrow when nothing left fits. Sometimes all three fit; sometimes one is a kind the bee never visited, and the honest move is to leave it and fly on. The learning goal is level 4's rule seen from the other side: **one bee can carry several kinds of pollen at once, and each kind helps only flowers of its own kind**, so one trip can help several flowers, but never every flower. It is the "real bees carry mixed loads" qualifier on claim `c2`, played instead of only noted.

## Overlap

- **Level 4, *None here*:** same board, patches, key, leaf arrow, leaves and accounting shape. Level 4 has one right answer per patch (the partner, or fly on); level 6 has a **set** of right taps per patch and asks her to decide when she is done. The meaningful action is the same (match dots to flower shapes, then help or fly on), so it is a level of this game, not a new one (AGENTS: extend when the action is the same).
- **Level 2, *Which flower can it help?*:** one kind of pollen, one partner. Level 6 is the many-kinds, many-partners case.
- **Seed Travelers** and the delivery games: unchanged from the levels 1–3 [overlap](pollinator-post.md#overlap). A set of answers chosen by a carried load is still this game's own decision.

## Bands and levels

`LEVELS.school` becomes `{ min: 2, max: 6 }`; preschool (`1–1`) and pre-K (`1–2`) are unchanged, and no `order` is needed. Level 6's name is *Three kinds at once*. Levels 1–5 keep their deals exactly.

**Why 6 is the top rung.** Each round asks for the most judgements in the game: every flower in three patches is checked against three carried kinds (seven or eight flowers to help, one or two to leave), plus three "am I done?" decisions. Level 5 adds a prediction to level 3's watch-and-count; it is a different board but not a harder reading task. A school player who steps down from 6 lands on 5, then 4, which is acceptable: the shell's step-down is a rest, not a review of the same board.

## The deal (`logic.ts`)

- **Kinds:** all four (`ALL_KINDS`: star, bell, cup, heart). The bee carries three of them; the fourth, the **left-out kind** `M`, changes between patches (4 × 3 × 3 = 36 sequences of `M` over a round).
- **Ids.** As at level 4, the bee's pollen comes from flowers next door that are in `flowers` but never drawn or tappable: here **ids 0–2** are the three sources (the three carried kinds), and **ids 3–5** are the patch. The trip starts as `visit` of 0, 1 and 2 in order from `EMPTY_TRIP` (three distinct kinds, so nothing is helped).
- **Patch types.** An *all-fit patch*: exactly the three carried kinds. A *one-left-out patch*: `M` plus two of the three carried kinds. Flower order in the patch is seeded. Every patch therefore holds three flowers of three different kinds, so a wrong stop (the `M` flower) adds pollen that matches nothing else there, and the set of flowers that can be helped never changes however she explores (the level 2 and 4 argument).
- **A round** is three patches with **one or two** all-fit patches in seeded order (six type orders). So every round has at least one patch where "tap everything" is wrong, and at least one where every flower fits.
- **The `visit` rule is unchanged.** A patch's *fitting* flowers are those whose kind is not `M`; the patch is *done* when every fitting flower is helped.
- **Checked by enumeration** (a scratch Python mirror of `visit`, not committed): over all 4 left-out kinds, every all-fit and one-left-out patch in every flower order (96 patch layouts: 24 all-fit, 72 one-left-out) and every order of every subset of patch taps (1,536 sequences), no wrong stop ever helps a flower, and the helped flowers plus the flowers still helpable are exactly the fitting set afterwards. The build's rule tests re-prove this on the real `logic.ts`.
- **Code shape (for the build).** Level 4's `dealPatches` and its seeded results stay unchanged; level 6 gets its own deal function in a new constructor branch, so levels 1–5 consume the RNG exactly as today. `levelFor` gains 6 (today an unknown level silently deals level 1) and `LEVEL_NAMES` gains *Three kinds at once*. `beeKind` stays level 4's; level 6 reads a `beeKinds` list. `flyOn`, `nextPatch`, `reset`, `patchEnded` and the patch bookkeeping generalize from "level 4" to "a patch level" (4 or 6), with level 6's patch ending on the done condition above. `wrongKey` (`patch × 10 + id`) already covers ids up to 5.

## Accounting, help and finishing

- **Free:** the key; tapping the bee on its perch (speaks its three kinds, `pollen.three.bee`); tapping an already-helped flower (another sip); a repeat tap on the wrong flower already tried in this patch; a second early leaf-arrow tap in the same patch; Start again (the same three patches from the first, counts and counted taps kept, as level 4).
- **A miss, wrong flower:** the first tap of the `M` flower in a patch. The bee still flies there and sips, its dots join the bee (they fit nothing else here), the boing plays and Pip says `pollen.three.miss-kind`. It never ends the patch.
- **A partial answer (the leaf arrow too early):** tapping the leaf arrow while a fitting flower is still unhelped counts **one miss per patch**; the bee stays, every ring already made stays, and Pip says `pollen.three.miss-flyon`. Later early taps in that patch are free. A partial answer is never accepted: the patch ends only when every fitting flower is helped **and** she taps the leaf arrow (`pollen.three.flyon`). The flowers she already helped always count toward that; nothing is undone.
- **At most two misses per patch** (the `M` flower once, an early leaf arrow once); an all-fit patch can only miss by the early leaf arrow.
- **Glow after two misses** (the shell's `missEvery`, counted with `hinted`): the key rows for the bee's three kinds, then the next unhelped fitting flower in patch order, or the leaf arrow once every fitting flower is helped.
- **Show a hint** (the pause sheet): the same target as the glow: the bee's three key rows and the next unhelped fitting flower, or, with every fitting flower helped, the leaf arrow (spoken with `pollen.none.key`, as level 4). Each request counts **one hint**, and each one lights a tap that makes progress (a new ring, or the end of the patch), so **at most four requests** end any patch (three fitting flowers and the leaf arrow in an all-fit patch; three in a one-left-out patch). Supported completion is always available.
- **Finish:** after the third patch. The later picture shows the **third patch as it stands**: its helped flowers turn into seed pods and a left-out flower simply keeps blooming (as in the levels 1–3 picture). Then `pollen.three.done`, and `ctx.finish({ misses, hints })` once; one sticker, also with help.
- **Adaptation:** the shell's rule. A round has three patches, so a struggling round (at least four misses) is reachable only with misses in at least two patches.

## Screen

Level 4's board: `patchLayout(view, 6)` returns level 4's layout (flowers, perch, key, leaf arrow at the hive spot, leaves, the `lifted` short-upright placement), with the patch's three positions used by ids 3–5 and nothing drawn for ids 0–2.

- **No *came from* tag.** Three source pictures do not fit level 4's 110-unit tag, and a wider tag would crowd the perch on the short upright view. Instead the bee carries the information: on its perch it draws its three kinds' dots **large** (the `large` flag of `pollen()` in `art.ts`), one of each, and the build makes the perched bee tappable (about 120 units, `onTap`; no handler exists today) so a tap speaks them. The key is unchanged from level 4 (four entries); nothing marks the bee's kinds on it except a hint's glow, so reading the dots stays her job.
- **Hint glow on the key:** three rows at once, so the game's single `keyHint` kind becomes a list (level 4 passes one kind).
- **Patch leaves** fill as each patch is done, as level 4.
- The build adds level 6 to `upright.test.ts` and the layout test: every flower, the key, the leaf arrow and the perched bee on screen at their sizes, at least 100 units, clear of Home, `?`, Start again, the pet's corner and the caption bubble on short upright views.

## Rule tests to add (`logic.test.ts`)

1. For seeds 0–199 a level 6 round has three patches of three flowers of three different kinds, one or two all-fit patches, three carried kinds per patch, and the left-out kind changes between patches; no patch holds two flowers of one kind.
2. In every patch, after any order of taps, the helped flowers plus the flowers still helpable are exactly the fitting set; the `M` flower is never helped.
3. The leaf arrow ends a patch only when every fitting flower is helped; tapping it earlier never ends the patch and keeps every ring.
4. Misses: once per patch for the `M` flower and once per patch for an early leaf arrow; repeats, helped-flower sips, the key and the bee tap are free; Start again keeps counts and counted taps.
5. From any reachable state, at most four hint requests leave one glowing tap that ends the patch, each request counting one hint; the round finishes once, after the third patch.
6. Levels 1–5 deal exactly as before for seeds 0–199 (level 4's patches unchanged; levels 1–3 and 5 with no `heart`).
7. Every new line exists in `voice.ts`.

## How-to, voice, ghost finger

- **How-to:** level 5's three steps and its finish line gain `to: 5`, so they never show at level 6. Level 6 (`from: 6`) steps: "Look at the bee's dots. Tap every flower with the same shape as one of them." and "When no flower left fits, tap the leaf arrow to fly on." Finish: "Help every flower that fits at all three patches." If the card passes `MAX_CARD_CHARS` in `src/content/howto.test.ts`, the build shortens these lines rather than dropping one.
- **Ghost finger:** at level 6, in each patch taps the fitting flowers in patch order, then the leaf arrow.
- **Voice:** level 6's lines are `pollen.three.*`. Because `pollen` is a rendered prefix, the build first ships them on device speech as `pollenthree.*` (as level 4 did with `pollennone.*` and level 5 with `pollenguess.*`); the voice pass of 2026-12-09 renamed them and rendered the slot-free four (`ask`, `miss-flyon`, `flyon`, `done`); `bee` and `miss-kind` keep their slots on device speech. Level 6 also reuses `pollen.helped`, `pollen.sip`, `pollen.later` and `pollen.none.key` unchanged; no existing ID changes.

| ID | Line |
| --- | --- |
| `pollen.three.ask` | This bee has three kinds of pollen. Help every flower it can, then tap the leaf arrow. |
| `pollen.three.bee` | This bee has {a}, {b} and {c} pollen. |
| `pollen.three.miss-kind` | A sip of nectar! But this bee brought no {kind} pollen. |
| `pollen.three.miss-flyon` | Look again. The bee still has pollen that fits a flower here. |
| `pollen.three.flyon` | Every flower that fits got pollen. The bee flies on. |
| `pollen.three.done` | One bee can carry many kinds of pollen at once. Each kind helps only flowers of its own kind. |

**Claims.** No new rule of biology: level 6 rests on `c3` ("can help", kept exactly) and `c4` (a different kind does not help), and the build re-cites the [levels 1–3 source check](../verification/2026-11-30-pollinator-post-levels-1-3.md). `pollen.three.done` says aloud what `c2`'s qualifier only noted (real bees carry mixed loads), so the build opens one museum, botanic-garden, university or government source that bees can carry pollen of several plant kinds on one trip and records it in its verification entry. If no source supports it, the line becomes "This bee carried three kinds of pollen. Each kind helped only flowers of its own kind." (about this bee only).

## Check tier

New level on an existing interaction: typecheck, this game's `logic.test.ts` and `upright.test.ts`, the how-to, voice and game-docs tests; the `pollinator` browser case extended with a level 6 run (in one patch an early leaf arrow, then the `M` flower, then the fitting flowers and the leaf arrow; one requested hint) and one phone screenshot of a one-left-out patch with two rings; `fingerdemo` at level 6.

### Expected files

`src/games/pollinator-post/{logic.ts, logic.test.ts, game.ts, layout.ts, art.ts, upright.test.ts, voice.ts, howto.ts}`, the barrels (`node scripts/content-barrels.mjs`), the `pollinator` browser suite; at closeout `docs/games/pollinator-post.md` and `npm run game-docs`, this packet's status line, the Next ten line, a verification entry and its coverage row.

## Open decisions

Each has a default, and the build proceeds on it.

1. **Ending a patch.** Default: the leaf arrow, tapped by her once nothing left fits, so deciding she is done is part of the level (and the partial-answer rule above applies). Alternative: the patch ends by itself when the last fitting flower is helped; then a partial answer cannot happen and the only miss is the `M` flower. Chosen if a playtest shows the extra tap feels like a chore once every flower fits.
2. **Early leaf arrow is a miss.** Default: yes, once per patch, as level 4's leaf arrow beside a partner. Alternative: free with the reminder only; chosen if playtests show she taps it to ask "am I done?" rather than to answer.
3. **The later picture.** Default: the third patch as it stands. Alternative: every flower helped this round in a row, as level 4; rejected for now because seven or eight flowers need a new layout the phone may not fit.
4. **Where level 6 sits.** Default: the school top, after *Guess first*. Alternative: `order: [2, 3, 4, 6, 5]` so it follows level 4's board directly; chosen if playtests show *Guess first* is the harder level.
