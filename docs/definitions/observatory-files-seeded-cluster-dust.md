# Observatory Files, levels 8–9: seeded cluster and two-view files (definition)

Defined 2026-12-07 from [Observatory Files' Later note](observatory-files.md#later) (Next ten `2709`). **Built 2026-12-07** ([PR #2940](https://github.com/rjdunlap/neo/pull/2940)); the counts below are pinned by the rule tests, and level 9's prompt after Can't tell is the general `observatory.instruct.ask`, since its helpful look is not always the infrared look at the heart. Builds on [levels 4–5](observatory-files.md#level-4-the-cluster-file-grownup) and [level 6](observatory-files.md#level-6-the-new-file-grownup-seeded-cases), and assumes [level 7](observatory-files.md#level-7-the-new-worked-case-grownup-seeded-with-a-face-down-drawing) lands first so these take the next free IDs **8** (*The new cluster file*) and **9** (*The new two-view file*), extending `LEVELS.grownup` to `{ min: 1, max: 9, order: [1, 7, 2, 3, 4, 5, 6, 8, 9] }` while `LEVELS.school` stays `{ min: 1, max: 1 }`. Nothing new is drawn, nothing is saved, and a replay is a new seed.

## Why level 6's rules gave zero for Cluster and Cloud, and the state-unique rule

Level 6's [sky-chart table](observatory-files.md#level-6-the-new-file-grownup-seeded-cases) noted why Cluster and Dust cloud could not share its exact filter. Enumerating both models directly against `src/games/observatory-files/logic.ts` (2026-12-07) gives the exact counts and explains the two changes needed:

| Kind | Level 6 rules verbatim | Relaxing to model-unique state & level-native question pools | Bank size |
| --- | --- | --- | --- |
| Sky chart (levels 1–3) | **374** (level 6 bank) | Same: every setting in `ALL_SETTINGS` has a unique signature | **374** (1,004 question sets) |
| Cluster (level 4 model) | **0** (rule 4 fails: two snapshots settle 2 of 3 masses, leaving 1 unsettled mass) | All 3 masses offered as Look closer (as level 4); answer leaves **1 observable `(big, middle, small)` state** among all 8 ages | **72** (over 25 triples, all 8 truths) |
| Dust cloud (level 5 model) | **0** (notch pairs `0/1`, `2/3`, `4/5`, `6/7` are indistinguishable; rule 4 fails whenever visible stars are settled) | Non-trivial opening photos; no repeated `(light, star)` question; answer leaves **1 observable `(notch-pair, inside)` state** (2 of 16 settings); mixed visible + infrared unhelpful pair | **1,011** (5,938 question sets, 271 triples) |

**The state-unique answer rule.** Both models have indistinguishable twin notches: in Cluster, ages `0` and `1` both draw `(steady, steady, steady)` and ages `4` and `5` both draw `(finished, swollen, steady)`; in Dust cloud, notches `(0, 1)`, `(2, 3)`, `(4, 5)` and `(6, 7)` draw the exact same visible and infrared pictures. No `StarFact` or `CloudFact` can separate a twin pair. Requiring the helpful question's answer (together with both opening records) to leave **one observable model state** — 1 of the 6 cluster look-triples for Cluster, or 1 of the 8 `(notch-pair, inside)` classes for Dust cloud — is the strongest uniqueness condition each model supports. In both banks, the three candidates `T`, `D` and `X` never share an observable state (0 files have twin candidates).

## Level 8, *The new cluster file* (`grownup`)

Uses level 4's cluster window, age dial (`0..7`, non-wrapping), fixed mass legend and Look-closer interaction unchanged.

### What a seeded cluster file is

Three distinct ages `T` (truth), `D` (decoy) and `X` (outlier) from `0..7`, two opening single-mass snapshots (`d1`, `d2` from the 7 `StarFact`s that hold at least once: `big` steady/swollen/finished, `middle` steady/swollen/finished, `small` steady/swollen), and the three Look-closer mass buttons (`MASSES`).

A file enters the bank only when all of these hold:

1. **The opening narrows.** `T`, `D` and `X` fit `d1` and `after1.length < 8`; `T` and `D` fit `d2` while `X` fails `d2`, and `after2.length < after1.length`.
2. **A true ambiguity.** `T` and `D` both fit `d1` and `d2`, and `after2` spans at least two observable `(big, middle, small)` states (`2` ages in 6 files where `small` decides between `6` and `7`; `4` ages across `3` observable states in 66 files).
3. **A state-unique answer.** Exactly one mass (`helpful`) differs between `T` and `D`. Filtering `after2` by `lookOf(helpful, T.h)` leaves **one observable `(big, middle, small)` state** among all 8 ages: 1 age alone when `T ∈ {2, 3, 6, 7}` (45 files), or the twin pair `{0, 1}` / `{4, 5}` when `T ∈ {0, 1, 4, 5}` (27 files).
4. **Look-closer cards match level 4.** All three masses are offered (`big`, `middle`, `small`), each carrying `look: lookOf(mass, T.h)` so `helps(q, [T, D])` and `CaseRound.ask()` work for every `Look` (remembering `logic.ts`'s rule: a cluster question's `look` must match `T` so `factHolds` separates `T` from `D` whenever their looks differ). The two unhelpful masses are the two already fixed by `d1` and `d2`, matching authored level 4 (`CLUSTER`), and answer `"Finished in both. Both still fit."`, `"Steady in both. Both still fit."`, or `"Swollen in both. Both still fit."` (the existing `observatory.same.*` lines, already in `voice.ts`).
5. **Never an authored file.** `{T, D, X}` differs as a set from level 4's `{2, 3, 4}`.

**Pool counts** (pinned by rule tests): **72** files over **25** distinct candidate sets. Every age `0..7` appears as truth (`0`: 6, `1`: 6, `2`: 8, `3`: 19, `4`: 7, `5`: 8, `6`: 15, `7`: 3). The helpful mass is `big` in **28** files, `middle` in **38** and `small` in **6**. Every one of the 72 passes the `CaseRound` proof below.

### The seed (level 8)

`seededClusterCase(rng)` in `logic.ts`:

1. Pick one of the 72 files uniformly (bank built in `t`, `d`, `x` age order `0..7`, then `d1`, `d2` in `MASSES × ['steady', 'swollen', 'finished']` order).
2. Shuffle `[big, middle, small]` into the three Look-closer slots, each with `ask: { mass, look: lookOf(mass, f.truth.h) }`.
3. Shuffle `T, D, X` across letters **`['S', 'T', 'U']`** (no authored or level 6 file uses them; level 7 also uses U, which is harmless because a round shows only its own letters); `answer` is wherever `T` lands. Returns `{ level: 8, kind: 'cluster', openAtStart: 2, … }`.

## Level 9, *The new two-view file* (`grownup`)

Uses level 5's dust-cloud window, non-wrapping dust dial (`0..7`), eye/infrared buttons, always-on wavelength colour legend and Look-again interaction unchanged.

### What a seeded two-view file is

Three distinct cloud settings `T` (truth), `D` (decoy) and `X` (outlier) from `ALL_CLOUD_SETTINGS` (`h = 0..7`, `inside ∈ {true, false}`), two opening photos (`d1`, `d2`) drawn from the **10** non-trivial `CloudFact`s (`8` visible facts + `infrared:inside:true` + `infrared:inside:false`; excluding `infrared:bright/middle/faint`, which hold identically for all 16 settings), and three Look-again questions from the 8 `{ light, star, show: true }` cards (`visible` or `infrared` × `{bright, middle, faint, inside}`).

A file enters the bank only when all of these hold:

1. **The opening narrows.** `T`, `D` and `X` fit `d1` and `after1.length < 16`; `T` and `D` fit `d2` while `X` fails `d2`, and `after2.length < after1.length`.
2. **A true ambiguity.** `after2` spans at least two observable `(notch-pair, inside)` classes (`4, 6, 8, 10` settings: `558, 381, 48, 24` files; `2, 3, 4, 5` states).
3. **A state-unique answer.** Among Look-again cards whose `(light, star)` differs from both `d1` and `d2`, **exactly one** card separates `T` and `D` (`factHolds(q, T) !== factHolds(q, D)`), and its answer from `T` (`{ light, star, show: cloudShows(light, star, T) }`) together with `d1` and `d2` leaves **one observable `(notch-pair, inside)` state** (always **2** of the 16 settings: one notch pair `{2k, 2k+1}` with fixed `inside`).
4. **No light shortcut (Rule 5 analogue).** Beside the helpful question, the remaining Look-again cards not repeating `(d1.light, d1.star)` or `(d2.light, d2.star)` must include **at least one `visible` unhelpful question and at least one `infrared` unhelpful question**. Because `seededCloudCase` deals `1 helpful + 1 visible unhelpful + 1 infrared unhelpful`, every round shows both lights among its three cards — so when `infrared:inside` is helpful (406 files), a second infrared card is always present, and when a visible star is helpful (605 files), an infrared decoy is always present. (With visible-only opening photos, `infrared:inside` is helpful in 406 of 470 files, 86%; admitting `infrared:inside` as an opening photo drops that share to 406 of 1,011, 40%.)
5. **Never an authored file.** `{T, D, X}` differs as a set (`sameSetting(..., 'cloud')`) from level 5's `{4/in, 4/out, 2/in}`.

**Pool counts** (pinned by rule tests): **1,011** files and **5,938** mixed question sets (`visUn.length × irUn.length`) over **271** distinct candidate triples and **14** truth settings (**7** of 8 observable states: `0/out` 152, `1/in` 158, `1/out` 112, `2/in` 110, `2/out` 111, `3/in` 192, `3/out` 176; `0/in` never qualifies because `visible:inside:true` uniquely isolates `0/in` in one photo and `infrared:inside:true` + `visible:bright:true` leaves two helpful visible stars). `truth.inside` is `true` in **460** files and `false` in **551**. Helpful question breakdown: `infrared:inside` **406**, `visible:bright` **256**, `visible:faint` **184**, `visible:middle` **165**. Opening pairs: `visible + visible` **470**, `visible + infrared` **373**, `infrared + visible` **168**. Every one of the 1,011 passes the `CaseRound` proof below.

### The seed (level 9)

`seededCloudCase(rng)` in `logic.ts`:

1. Pick one of the 1,011 files uniformly (bank built in `ALL_CLOUD_SETTINGS` order for `T, D, X`, then `d1, d2`).
2. Pick one `visible` unhelpful question uniformly and one `infrared` unhelpful question uniformly, then shuffle `[helpful, visUn, irUn]` into the three question slots.
3. Shuffle `T, D, X` across letters **`['X', 'Y', 'Z']`** (never used by levels 1–8); `answer` is wherever `T` lands. Returns `{ level: 9, kind: 'cloud', openAtStart: 2, … }`.

## Logic, words, how-to and checks for levels 8–9

- **Logic (`logic.ts`):**
  - `LEVELS.grownup`: `{ min: 1, max: 9, order: [1, 7, 2, 3, 4, 5, 6, 8, 9] }`; `school` stays `{ min: 1, max: 1 }`.
  - `caseFor(level, rng)` routes `6 -> seededCase(rng)`, `7 -> seededWorkedCase(rng)`, `8 -> seededClusterCase(rng)`, `9 -> seededCloudCase(rng)`.
  - `describeLevel(level)` clamps `1..9` with fixed text (never builds a seeded case):
    - `8`: `"The new cluster file: a fresh invented cluster each round; say you can’t tell while two ages fit, then look closer at the star that tells them apart"`
    - `9`: `"The new two-view file: a fresh invented dust cloud each round; say you can’t tell while two settings fit, then choose the look that tells them apart"`
  - `game.ts`: only `INSTRUCT` needs `8: 'observatory.instruct.8'` and `9: 'observatory.instruct.9'`; every `kind === 'cluster'` / `kind === 'cloud'` branch already works on `this.round.c.kind`.
- **Voice (`voice.ts`, prefix `observatory.`, outside `PREFIXES`, device speech):**
  - `observatory.instruct.8`: `"A new cluster file. Bigger stars change sooner. Set the age until the model matches the snapshots, or say you can’t tell yet."`
  - `observatory.instruct.9`: `"A new two-view file. Set how much dust is in the way until the model matches the photos, or say you can’t tell yet."`
  - All feedback, legend and question lines reuse the existing level 4 and level 5 keys unchanged.
- **How-to (`howto.ts`):**
  - Expand `from: 4, to: 4` entries (arrows, finish, note) with matching `from: 8, to: 8` entries, and add step `{ from: 8, to: 8, text: 'A new cluster file each round: can’t tell while two ages fit, then look closer at the star that tells them apart.' }`.
  - Expand `from: 5, to: 5` entries (arrows/views, finish, note) with matching `from: 9, to: 9` entries, and add step `{ from: 9, to: 9, text: 'A new file each round: can’t tell while two settings fit, then pick the one look that tells them apart.' }`.
- **Ghost finger:** `autotouch()` is unchanged (jumps to each candidate once, switches to infrared once when `this.cloud`, and follows `hintAction()`).
- **Rule tests (`logic.test.ts`):**
  - Level 8 bank has **72** files, **25** distinct triples, all **8** truths, helpful counts `big` **28**, `middle` **38**, `small` **6**; every file passes rules 1–5 and the `CaseRound` proof (claiming `X` first is 1 miss against drawing 2; claiming `T` or `D` is free; `hintAction()` finishes with 0 misses and 0 hints; both unhelpful Look-closer cards return `useless` with the shared `look`). Over seeds `0..999`, `S, T, U` each win at least 250 times.
  - Level 9 bank has **1,011** files, **5,938** mixed question sets, **271** triples, **7** truth states (`14` truth settings), helpful counts `infrared:inside` **406**, `visible:bright` **256**, `visible:faint` **184**, `visible:middle` **165**; every file passes rules 1–5, leaves 2 of 16 settings after the helpful answer, and passes the `CaseRound` proof (`X` is 1 miss against drawing 2, `T`/`D` free, `hintAction()` finishes 0/0, both unhelpful questions return `useless`). Over seeds `0..999`, `X, Y, Z` each win at least 250 times, the helpful card lands in every slot at least 250 times, and every dealt round offers both `visible` and `infrared` cards.
  - `LEVELS.grownup` is `1..9` with order `[1, 7, 2, 3, 4, 5, 6, 8, 9]`, `school` stays `1..1`, and tests for levels 1–7 stay unchanged.
- **Build check tier:** new levels on existing interactions: `npm run typecheck`, `observatory-files` rule and upright tests with `barrels.test.ts`, `howto.test.ts`, and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at levels 8 and 9 (wrong claim on `X`, one unhelpful question, one hint, finish), `fingerdemo` at 8 and 9, and one upright phone screenshot of each.
