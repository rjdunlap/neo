# Two Tablets, level 4: *Follow the trail*

**Built:** levels 1–4 (PR #2903). Level 5, seeded cases from a proven bank, is [defined on its own page](two-tablets-seeded.md) (2026-12-09, not built).

**Defined 2026-12-07** (docs only; branch `claude/define-two-tablets-4`), from the *More cases* item in [Two Tablets' Open decisions](two-tablets.md#open-decisions). **Built 2026-12-07** (PR #2903). It builds on [levels 1–2](two-tablets.md) and [level 3](two-tablets-3.md), and grown-ups would then play levels 1–4. The scene, controls, accounting and finish do not change. This page adds a fourth case, a change to the hint rule with a small routing fix, seven pictures and their voice lines.

**What it teaches.** In level 3 one group waits on one other group. Here the reading is a **chain**: the first group reads one way from the first tablet. Reading it uses up a sound that rules a picture out of the second group. Reading the second group then uses up a sound that rules a picture out of the third. Every step is the game's one rule, that a sound sits in only one sign. The difference is that the sign carrying the sound was learned from her own reading, not from the first tablet. Neither the second nor the third group can be read from the first tablet alone.

## Case `snow` (authored)

- **Sounds** (`sounds[i]` is sign `i`'s sound in the true key): `snow man ball foot print hand flake bag`. No sound id matches one from an earlier case, so the voice ids `two-tablets.s.<sound>` stay unique.
- **Picture-words** (two sounds each, in sign order), all new: *snowman* = snow+man, *snowball* = snow+ball, *snowflake* = snow+flake, *football* = foot+ball, *footprint* = foot+print, *handprint* = hand+print, *handbag* = hand+bag. `WordId` gains the seven names, none shared with an earlier case. Each has `WORDS` sound indices into this case's `sounds`: `snowman [0, 1]`, `snowball [0, 2]`, `snowflake [0, 6]`, `football [3, 2]`, `footprint [3, 4]`, `handprint [5, 4]`, `handbag [5, 7]`.
- **Crib (first tablet):** *snowman* `[g0 g1]` and *handbag* `[g5 g7]`. Four signs are known (*snow*, *man*, *hand*, *bag*). Four are unknown (`g2`, `g3`, `g4`, `g6`), and their free sounds are *ball*, *foot*, *print* and *flake*.
- **New line, three groups** (shown in this order; the seed shuffles each group's cards):
  - **A** `[g0 g6]`: *snowflake*, *snowman*, *handbag*; the answer is *snowflake*. *snowman* needs `g6 = man`, and *handbag* needs `g0 = hand`, but the first tablet already gives those sounds to `g1` and `g5`. Only *snowflake* is left.
  - **B** `[g0 g2]`: *snowball*, *snowflake*, *snowman*; the answer is *snowball*. On the first tablet alone, *snowball* and *snowflake* both fit (`g2` could be *ball* or *flake*). Once A is read, `g6` carries *flake*, so only *snowball* is left.
  - **C** `[g3 g4]`: *footprint*, *football*, *handprint*; the answer is *footprint*. On the first tablet alone, and still after A, *footprint* and *football* both fit (`g4` could be *print* or *ball*). Once B is read, `g2` carries *ball*, so only *footprint* is left. *handprint* needs `g3 = hand`, which the first tablet gives to `g5`.
- **Every sign is used.** The crib and the three answers between them use all eight signs, as at levels 1–3, so the finish stamps a key she has seen whole.
- **The two groups do not share a sign that links them.** A and B share `g0`, but that is *snow*, which both of B's possible pictures have. B and C share nothing. Each link in the chain is a **sound used up**, not a shared sign. This is the step the hints must show, and it is why the hint rule below changes.

### Facts proved by exhaustive enumeration

All of these were checked while writing this page by filtering all 8! = 40,320 bijections against a copy of today's `logic.ts` with this case added. The build pins every figure in a test.

| Read rightly | Keys left | A reads | B reads | C reads |
| --- | --- | --- | --- | --- |
| nothing (first tablet only) | 24 | *snowflake* | *snowball*, *snowflake* | *footprint*, *football* |
| A | 6 | — | *snowball* | *footprint*, *football* |
| B | 6 | *snowflake* | — | *footprint* |
| C | 2 | *snowflake* | *snowball*, *snowflake* | — |
| A and B | 2 | — | — | *footprint* |
| A and C | 1 | — | *snowball* | — |
| B and C | 1 | *snowflake* | — | — |
| all three | 1 (the true key) | — | — | — |

- `keys(case)` returns the same 24 keys as the brute-force filter.
- **Joint reading:** exactly **1** crib key lets every group read one of its candidates, and it is the true key. Following the chain is the only way to a complete reading.
- **The traps are never compatible with the rest.** In every crib key where B reads *snowflake* (six keys, all with `g2 = flake`), A reads nothing. In both crib keys where C reads *football*, B does not read *snowball*. So choosing a trap is always a miss: the picture fits the first tablet, but it cannot stand with the other groups' readings.
- Reading B first, by a lucky choice, also settles C. Reading C first does not help B. The chain runs one way.

## Rules in `logic.ts`

- **Case and ladder.** Add `LEVEL_4` (`snow`) to `CASES`; `TOP` becomes 4, so `LEVELS` is `grownup: { min: 1, max: 4 }`. `caseFor` and `makeRound` clamp to `1..4`. No level is renumbered, and no save field or pin changes.
- **`describeLevel(4)`:** `"Follow the trail: each reading uses up a sound the next group needed"`.
- **Misses** are unchanged. A miss is a **Read it** press in which a group's pick is not its answer; one press with several wrong groups is one miss; a wrong group goes back to unchosen, and the pet says `two-tablets.again`. The traps (*snowflake* on B, *football* on C) are ordinary misses. Nothing new is spoken on a miss, and no line names the right picture.

### Hints: show each link

Today `readingHint` dims a wrong card first, then glows a known sign of the group together with the answer. Here that would mislead. For C, no sign of the group is known until C itself is read. For B, the only known sign is `g0` (*snow*), which both of B's possible pictures share, so glowing it explains nothing. Level 4 needs the hint to show **the sign that used up the sound**. That is the `used` hint designed in the [superseded level 3 section](two-tablets.md#hints-that-lead-back-to-the-evidence), which this page adopts in a narrower form:

- **New kind `used`:** `{ kind: 'used'; group; candidate; sign; from: 'crib' | number }`. The `candidate` is a wrong card that **fits the first tablet alone but not what she has read**: a trap ruled out by a group already read. `sign` is a known sign, outside this group, that already carries a sound the trap needs. `from` is the group it was learned in, or `'crib'`. The game glows that sign where it sits (in that group's signs, or on the first tablet) and dims the trap. The pet says the new line `two-tablets.hint.used`: "This sign already has that sound." Evidence comes from a read group before the crib. Its sound is always one the trap needs and the answer does not have at that position; a test checks both.
- **New helper `chainFirst(def, group, right)`.** Starting from `group`, it searches breadth-first through "reading that group rightly would leave this one fewer readings". It returns the first unread group found that reads one way now, or -1. For C before anything is read, the search goes C → B → A and returns A. For C after A is read, it returns B.
- **`readingHint(def, group, step, right, dimmed)` in order** (one hint each press):
  1. On the first press for the group (`step` 0), dim a wrong card that fits **no** crib key. Never dim a trap this way: a trap is dimmed only by `used`, which shows why.
  2. If the group still reads more than one way given `right`, return `other` with `first = chainFirst(...)` when that is at least 0. This is today's `hint.other` line and glow ("Read the other group first. It will teach you a sign.").
  3. If an undimmed trap remains, return `used` for it.
  4. Otherwise, today's steps run unchanged: a known sign on the first tablet with the answer, or the answer with `hint.fits` ("This picture fits every sign it could be.").
- **New helper `hintTarget(def, right, lagging, pointed)` decides where a press goes.** It replaces the choice in `game.ts` `show()`. Today a group with two misses takes every press. If that group's hint is `other`, each press repeats "read the other group first", and the pointed-at group never gets a dim or a glow. Repeated Show me then never finishes: level 3's third group has this dead end today. The fix: the scene keeps `pointed` (the `first` of the last `other` hint) and clears it when that group is read or on Restart. `hintTarget` returns `pointed` while it is unread, then the lagging group, then the first unread group.

**The hint walk at level 4,** checked against this rule with routing through `hintTarget`. Each step below is one press, and every walk finishes:

- **No group lagging (8 presses for every card order):** A dims *snowman*, then glows *snowflake* with *snow* in *snowman* on the first tablet. B dims *snowman*, then gives `used`: *snowflake* is ruled out by `g6` in A (*flake*). Then it glows *snowball*. C dims *handprint*, then gives `used`: *football* is ruled out by `g2` in B (*ball*). Then it glows *footprint* (*fits*).
- **C lagging (10 presses):** C dims *handprint*, then points to A (the search runs through B). A is helped until it is read. C then points to B, and B is helped through its `used` glow. C then gives its own `used` glow and the answer.
- **B lagging (9 presses):** B dims *snowman*, points to A, and so on as above.
- **As built:** the "C lagging" and "B lagging" walks cannot arise in real play. Every Read judges all unread groups, so unread groups always have equal miss counts and the lagging group is always the first unread. The unit walks in `logic4.test.ts` cover the `hintTarget` routing anyway.
- Over 100 seeds (shape permutation and card order) at every level 1–4, with each group in turn lagging, following the presses always finishes. No dim or `used` ever touches an answer, and every glowed answer is right.

**What this changes in built levels.** Levels 1 and 2 are unchanged. Every input (each group, step, set of read groups and set of dimmed cards) gives the same hint as today, and a test pins that. Level 3 changes only for its third group (*starlight*). Its first dim is always *sunlight*, never *starfish*, which fits the first tablet. Once *sunlight* is dimmed and group 1 is unread, the next press points to group 1. After group 1 is read, *starfish* is ruled out by the `used` glow on the *fish* sign in group 1. Today it gets the key-strip glow with "This sign on the first tablet gives it away", which is not true there. The build names these as deliberate changes and updates level 3's hint tests to match. The routing fix also ends level 3's dead end.

## Screen, pictures, voice and how-to

- **Layout.** No change. Two crib words and three groups is level 3's shape, which `tabletsLayout` already lays out. The upright and sideways layout tests (`upright.test.ts`) add level 4 to their level loops. That is this level's layout check.
- **Glow for `used`.** The game's glow state gains a group-sign target (`groupSign: [group, index]`) beside today's `crib` and `keySign`. When `from` is `'crib'`, `used` reuses the `crib` glow. The trap card dims as `dim` does.
- **Pictures** (`wordPicture` in `art.ts`): seven Graphics drawings, each easy to tell apart at 100 units, and **each pair that could be confused differs by outline, not colour**:
  - *snowman*: three stacked circles with a hat and a carrot nose.
  - *snowball*: one lumpy round ball with a few blue specks.
  - *snowflake*: a six-armed flake with side branches.
  - *football*: a pointed oval with laces across it. Its outline is unlike the round *snowball*. The pet says "football" when it is tapped, so a grown-up who calls a round ball a football is not misled.
  - *footprint*: a sole with five round toe dots in a curved row, biggest first.
  - *handprint*: an open hand with four long fingers and a thumb held out to the side. Long fingers and a side thumb set it apart from the footprint's round toes.
  - *handbag*: a trapezoid bag with an arched handle.
- **Voice** (`voice.ts`): `two-tablets.w.snowman|snowball|snowflake|football|footprint|handprint|handbag`, `two-tablets.s.snow|man|ball|foot|print|hand|flake|bag` and `two-tablets.hint.used`. Run `node scripts/content-barrels.mjs` afterwards. Two Tablets is **not** one of the games with pre-rendered voice clips (`two-tablets` is not in the `PREFIXES` of `scripts/voice-clips/clips.mjs`), so every new line plays through device speech. The build needs no clip render, and the clips test does not change.
- **How-to step** (`howto.ts`, `from: 4`; narrow the level 3 step to `to: 3`): "Two groups can be read two ways. Read the group you can: each reading uses up a sound the next group needed."
- **Ghost finger.** As at levels 1–3, the bot taps the crib signs and then reads every group at once, never wrongly. The browser suite covers the miss and the hints.
- **Grown-up card.** The note gains nothing. Its history line is unchanged.

## Rule tests to add (`logic.test.ts`)

- An exhaustive test of level 4 over all 40,320 bijections, with every figure in the table above. `keys(CASES[4])` matches the brute-force filter, exactly one joint key equals `TRUE_KEY`, and the trap facts (B's *snowflake* never stands with any reading of A; C's *football* never stands with *snowball* on B) are pinned.
- For every seeded shape permutation and card order, the same counts hold.
- Case checks: eight distinct sounds, none shared with an earlier case; the crib is aligned; the crib and answers cover all eight signs; every group offers three cards, including its answer.
- `chainFirst`: C before anything returns A; C after A returns B; B before A returns A; a group that reads one way returns -1. At level 3, group 3 returns group 1.
- Hints at level 4: the first press never dims a trap. `used` always names a sign outside the group that carries a sound the trap needs at some position, and never the answer's sound there. `other` never points at the group itself or at a read group. The three walks above (no lagging group, B lagging, C lagging) give the listed hint sequences through `hintTarget`. Every seed finishes.
- Levels 1–2: for every group, step, set of read groups and set of dimmed cards, `readingHint` returns what it returns today. These expectations are written out as tests before the change. Level 3: the changed third-group sequence above.
- The ladder: `LEVELS` is `grownup 1–4`, and `describeLevel(4)` differs from level 3.

## Check tier for the build

New level on the existing interaction, with a changed hint rule: run typecheck and the two-tablets tests (rules and upright). Run one filtered `twotablets` browser play at level 4: the *snowflake* trap on B once, Show me with C lagging until it points to A, then the finish. Then `fingerdemo` at level 4, one portrait screenshot of the new pictures, `node scripts/content-barrels.mjs` and `npm run game-docs`. Run `npm run build` only if shared files change; they do not. The build updates the game's page (Grows into, the hint note), adds a verification entry, and adds level 4 to the AR5 row of the [ancient river civilizations study](../deep-dives/subjects/ancient-river-civilizations.md#build-slices-in-order).

## Open decisions

- **Name.** *Follow the trail* points at the footprints at the end of the chain. The build may rename it if a play-through finds a clearer name, keeping level 4.
- **More cases.** Level 4 is the last authored case this page defines. A seeded case bank is [defined as level 5](two-tablets-seeded.md) (2026-12-09): 6,670 three-step chain cases on the built words, each proved with `readings` and a hint walk through `hintTarget`.
