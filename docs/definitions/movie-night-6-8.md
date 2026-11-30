# Movie Night 6–8 (MM5)

**Built:** levels 1–5 ([PR #2144](https://github.com/rjdunlap/neo/pull/2144)); levels 6–7 ([PR #2519](https://github.com/rjdunlap/neo/pull/2519)); level 8 ([PR #2526](https://github.com/rjdunlap/neo/pull/2526)).

Defined 2026-11-29 from the [making-media study](../deep-dives/subjects/making-media.md#a-first-games-ladder-movie-night), [recommendations](../deep-dives/subjects/RECOMMENDATIONS.md#making-media-recommendations), and [October 23 decisions](../archive/DECISIONS-2026-10-23.md#decisions), continuing [Movie Night 1–5](movie-night.md). Branch `agy/docs-define-movie-night-6-8`. **Definition only; nothing playable, registered, or saved by this packet.** Builds run in two bounded batches: `movie-night 3` (levels 6–7, the viewfinder) and `movie-night 4` (level 8, two-audience remix).

**Fun action:** point a two-size camera frame over a busy scene so a friend sees where you are, spots a tiny detail up close, or never sees a hiding friend until the last shot; then cut two different shows for two friends from one set of rainy-picnic shots.
**Learning purpose:** framing decides what an audience learns (wide shows where, close shows a detail, the frame edge keeps a secret out), and one set of shots can be cut into two distinct shows for two different factual briefs (ISTE 1.6.b/d). No emotion, mood, music taste, or reading is judged.

## Scope, bands, and Photo Safari overlap

- Same ID `movie-night` (`src/games/movie-night/`), land Painted Canyon (`region: 'treehouse'`), `challenge: 'music'`, `music: silenced(STYLES.quiet)`, `upright: true`, `touchDemo: true`.
- **Bands:** `preschool` `{ min: 1, max: 1 }` and `prek` `{ min: 1, max: 3 }` stay unchanged; `school` expands from `{ min: 2, max: 5 }` to `{ min: 2, max: 8 }` (builds `2..7` in batch 3, then `2..8` in batch 4), keeping `2` as the default entry level. Level 9 and 13+ Director's cases (`grownup`) remain in MM6 after the registration decision and opening Media Arts grade 8.
- **No new save fields, storage, unlocks, camera, microphone, or recorded audio.** All footage is drawn with Pixi `Graphics` in the existing cast style (`Bunny`, `Duck`, `Bear`, `Frog`).
- **Photo Safari overlap test (explicit):** [Photo Safari](../games/photo-safari.md) asks the player to tap a named/described animal in a meadow, select action/place words for one animal, or snap a single close-up to distinguish two hypotheses (*Field notes*). Movie Night 6–8 differs structurally in three rule-tested ways:
  1. **Framing chooses what stays in and out across a multi-shot strip**, never "tap the named animal": every level 6–7 slot carries a `(size, x, y)` frame on a `6 × 4` grid, where `wide` reveals setting facts (`where:*`) and suppresses `detail:*` facts, while `close` reveals `detail:*` facts and suppresses `where:*`, and level 7 explicitly forbids `who:duck` from slots `0..1`.
  2. **Sequential audience knowledge:** strips are evaluated shot by shot (`S0`, `S1`, `S2`) for inclusion, detail, exclusion before the reveal, and temporal order.
  3. **Multi-audience remix (level 8):** two separate strips are composed from one shared footage pool to satisfy two disjoint factual briefs (`acceptedA ∩ acceptedB = ∅`), which Photo Safari has no analog of.

## Levels 6–7: The viewfinder (`frame.ts` + `frame-art.ts`)

### The coarse grid, sizes, and fact rules

A scene spans a **`6 × 4` coarse grid** (`cols 0..5`, `rows 0..3`; integer cell coordinates `[ox, oy]`). Each frame is `{ size: 'wide' | 'close', x: number, y: number }`:

| Size | Grid footprint | Valid top-left `(x, y)` | Valid positions | What facts a frame emits |
| --- | --- | --- | --- | --- |
| `wide` | `4 × 3` cells | `0 ≤ x ≤ 2`, `0 ≤ y ≤ 1` | `3 × 2 = 6` | Every contained object's `wideOnlyFacts` + `facts` (never `detailFacts`) |
| `close` | `2 × 2` cells | `0 ≤ x ≤ 4`, `0 ≤ y ≤ 2` | `5 × 3 = 15` | Every contained object's `facts` + `detailFacts` (never `wideOnlyFacts`) |

- Total finite frames per scene: **`6 + 15 = 21`** (canonical order: `wide` before `close`, row-major `y` then `x`).
- **Containment:** object at `[ox, oy]` is inside frame `(size, fx, fy)` iff `fx ≤ ox < fx + fw` and `fy ≤ oy < fy + fh` (`(fw, fh)` is `(4, 3)` for `wide` and `(2, 2)` for `close`). Facts are never computed from pixels.
- **Scenery:** background props outside brief facts (trees, flowers, stepping stones) give spatial landmarks without adding brief-relevant facts.

### Authored scenes (levels 6–7)

| Level / title | Slots | Cast / objects `[ox, oy]` | `wideOnlyFacts` | `facts` | `detailFacts` |
| --- | --- | --- | --- | --- | --- |
| **6 Point the camera** (*Shed Garden*) | 2 (`S0, S1`) | Shed doorway `[1, 1]` | `where:shed` | `—` | `—` |
| | | Brass hook & tiny key `[4, 2]` | `—` | `thing:hook` | `detail:key` |
| | | Watering can `[0, 3]`, flower bush `[5, 0]` | `—` | `—` | `—` |
| **7 What they don't see** (*Hide and Seek*) | 3 (`S0, S1, S2`) | Bunny looking around `[0, 1]` | `—` | `who:bunny`, `event:seeks` | `—` |
| | | Hollow log `[2, 2]` | `—` | `where:log`, `event:checks-log` | `—` |
| | | Duck behind berry bush `[5, 2]` | `—` | `who:duck`, `where:bush`, `event:hides` | `—` |

Notice the key structural properties verified by enumeration:
- **Level 6:** `4` wide frames cover `[1, 1]` (`fx ∈ {0,1}, fy ∈ {0,1}`); `4` close frames cover `[4, 2]` (`fx ∈ {3,4}, fy ∈ {1,2}`). Because `wide` never emits `detailFacts` and `close` never emits `wideOnlyFacts`, no single shot gives both `where:shed` and `detail:key` (even wide `(1, 0)` covers both cells but omits `detail:key`). Both slot orders (`wide` then `close`, `close` then `wide`) pass.
- **Level 7:** `4` frames show Bunny (`wide` `(0,0),(0,1)`; `close` `(0,0),(0,1)`). `4` frames show Duck (`wide` `(2,0),(2,1)`; `close` `(4,1),(4,2)`). Because `wide` has width `4`, no frame can show both `[0, 1]` and `[5, 2]`. Wide frames `(2, 0)` and `(2, 1)` cover `[2, 2]` *and* `[5, 2]`, so a careless wide shot on the log leaks Duck into `S0` or `S1` and triggers the early-hider warning!

### Briefs, exact acceptance, and enumerated counts (6–7)

A strip starts empty (`Array(slots).fill(null)`). **Watch** plays any nonempty strip for free; **Premiere** unlocks only when every slot is filled. Requirements run in listed order and stop at the first unmet one:

| Level | Friend | Requirements, in order | First-unmet reaction (`point` target) | Accepted full strips |
| --- | --- | --- | --- | --- |
| **6 Point the camera** | Frog | **R1:** `where:shed` known by end; **R2:** `detail:key` known by end | **R1:** “Show us the whole shed so we know where we are.” (`shed` + `wide`); **R2:** “Zoom in close on the tiny key on the hook.” (`key` + `close`) | **`32` of `441`** (`16` `[wide(shed), close(key)]` + `16` `[close(key), wide(shed)]`) |
| **7 What they don't see** | Bear | **R1:** `event:seeks` shown in `S0` or `S1`; **R2:** no `who:duck` in `S0` or `S1`; **R3:** `event:hides` shown in `S2` | **R1:** “Show Bunny looking for Duck first.” (`bunny` + early empty/non-bunny slot); **R2:** “Keep Duck out of the picture until the last shot!” (first offending slot in `S0..S1`); **R3:** “Show where Duck is hiding at the end!” (`duck` + `S2`) | **`480` of `9,261`** (`(17² − 13²) × 4 = 120 × 4`) |

- Why **R1** checks `S0..S1` in level 7: because `S2` must hold Duck (and Bunny + Duck cannot share a frame), checking `seeks` in `S0..S1` keeps repair strictly monotonic (fixing R1 never collides with R3).
- **Success lines:** Level 6: `“Now we see where and what! Thank you, {friend}.”` (`mn.success6`); Level 7: `“What a great reveal, {friend}!”` (`mn.success7`).
- **Help (“Show me”) and repair rule:** same `nextRepair` distance rule as MM4. Find the accepted full strip with minimal slot distance (`distance(strip, target)` = number of slots whose `(size, x, y)` differs; ties to first in canonical frame order), copy its first differing slot into the strip (preserving all other matching slots), move the live viewfinder there, audition that slot in the preview/screen, and count `+1` hint. Distance strictly drops by `1` each time (`≤ 2` repairs at level 6, `≤ 3` at level 7).
- **Accounting:** identical to MM2/MM4 — Watch, framing, slot changes, Return, Undo never miss; first unmet Premiere = `0` misses / `0` hints; second = `+1` miss / `+1` automatic hint glowing the pointed-at slot (and Wide/Close control if size differs); further unmet Premieres = `+1` miss / `0` extra hint. Bow alone calls `ctx.finish({ misses, hints })`, once.

### Viewfinder interaction, layout (`frameLayout`), and voice/bot (6–7)

- **Interaction:**
  - The `6 × 4` scene viewport displays the live viewfinder rectangle (bright corner brackets + dimmed outside mask).
  - Drag the viewfinder frame (with `drag.ts`, snapped to integer grid `(x, y)` on drop and clamped to valid bounds for the active `size`) **or** tap any grid cell (`onTap`) to center/snap the viewfinder there.
  - Tap the **Wide / Close** toggle (`≥ 160 × 100`) to switch footprint (`4 × 3` vs `2 × 2`, clamping `(x, y)` inside valid bounds).
  - Tap **Take shot** (`≥ 160 × 100`) — or tap an empty/selected slot (`≥ 150 × 100`) — to stamp the current `(size, x, y)` frame into the active slot, advancing selection to the next empty slot. Tapping a filled slot selects it (and previews its framed crop) so she can re-shoot it or tap **Return** to clear it. **Undo** restores the last strip edit.
  - **Watch / Premiere / Bow / Stop** playback hides the editing grid and plays each slot's framed crop full in `screen` (2.0 s per shot, soft tick at shot change, event glyph pulse at 0.8 s). Resize/Stop cancels playback without judgement.
- **Proposed `frameLayout` geometry (design requirement for `upright.test.ts` at build time; not tested here):**
  - **Upright phone (`v.w = 768`, down to `captioned` `768 × 1206` and `375 × 601`):** request banner at `y = 235` (`y: 200..270`), 2 or 3 slots (`150 × 100`, `16` gap) centered at `y = 340`, `600 × 400` scene viewport (`100 × 100` per grid cell!) centered at `x = 384, y = 620`, `Wide/Close` (`160 × 100`) and `Take shot` (`160 × 100`) at `y = 910` (`x = 274, 494`), and the four bottom buttons (`120 × 100`) at `y = v.h - 95`, clear of the bottom-left guide (`x: 0..170`).
  - **Landscape (`1024 × 768`) / upright tablet (`768 × 1024`):** keep `600 × 400` scene (`100 × 100` cells) clear of the top `y0..140`, bottom-left guide, and bottom buttons, with the 2–3 slots + `Wide/Close` + `Take shot` beside/below it. All targets `≥ 100 × 100` with `≥ 16` gap.
- **Draft `voice.ts` lines (6–7):** `mn.instruction6`: `“Frame the whole shed wide, then zoom in close on the tiny key.”`; `mn.instruction7`: `“Keep {hider} out of frame until the very last shot.”`; `mn.wide`, `mn.close`, `mn.takeShot`, `mn.shedWideRequest`, `mn.keyCloseRequest`, `mn.seekRequest`, `mn.hideEarlyRequest`, `mn.hideEndRequest`, `mn.success6`, `mn.success7`.
- **Ghost finger (`autotouch()`):** Level 6: set Wide, tap `[1, 1]` → Take shot (slot 1) → tap Close → tap `[4, 2]` → Take shot (slot 2) → Premiere → Bow. Level 7: set Wide, tap `[0, 1]` → Take shot (slot 1) → tap Close → tap `[2, 2]` → Take shot (slot 2) → tap `[5, 2]` → Take shot (slot 3) → Premiere → Bow.

## Level 8: Same footage, two movies (`movie-night 4`)

Level 8 uses the scarce-card strip interaction from levels 4–5 (`cut.ts` + `cut-art.ts`), extended to **two 3-slot strips** (`Movie A` for **Frog**, `Movie B` for **Bear**) cut from **one shared 5-card footage set** (`PICNIC`, `N0..N4`). Each card may be used at most once *within* Movie A and at most once *within* Movie B, and **both movies draw freely from the same 5 cards** (remix, ISTE 1.6.b).

### Shared footage set (`PICNIC`, `N0..N4`)

| Card | Visible action | Facts |
| --- | --- | --- |
| `N0` | Bunny spreads a picnic blanket in the meadow sun | `who:bunny`, `where:meadow`, `weather:sun`, `event:picnic-starts` |
| `N1` | Dark storm clouds roll over the meadow | `where:meadow`, `weather:storm`, `event:storm-comes` |
| `N2` | Bunny packs up and goes inside Bear's cottage | `who:bunny`, `where:cottage`, `event:goes-inside` |
| `N3` | Rain taps the cottage window while Bunny watches inside | `who:bunny`, `where:cottage`, `weather:rain`, `event:watches-rain` |
| `N4` | The sun shines again over the empty meadow | `where:meadow`, `weather:sun`, `event:sun-returns` |

### Two different factual audience briefs & exact acceptance

| Audience / Movie | Slots | Requirements, in order | First-unmet reaction | Accepted strips (`60` total each) |
| --- | --- | --- | --- | --- |
| **Movie A — Frog** (*Storm inside*) | 3 | **A.R1:** `event:storm-comes` (`N1`) known; **A.R2:** `event:goes-inside` (`N2`) known; **A.R3:** `N1` strictly before `N2`; **A.R4:** `event:watches-rain` (`N3`) known | **A.R1:** “Show the storm clouds rolling in for {friend}.” (`N1`); **A.R2:** “Show {hero} going inside.” (`N2`); **A.R3:** “Show the storm before {hero} goes inside.” (`N2` slot); **A.R4:** “Show {hero} watching the rain inside.” (`N3`) | **`3` of `60`:** `N1 N2 N3` · `N1 N3 N2` · `N3 N1 N2` |
| **Movie B — Bear** (*Sunny ending*) | 3 | **B.R1:** `event:picnic-starts` (`N0`) known; **B.R2:** `weather:storm` or `weather:rain` (`N1` or `N3`) known; **B.R3:** `event:sun-returns` (`N4`) in the **last slot** (`slot 2`) | **B.R1:** “Show the picnic starting in the sun for {friend}.” (`N0`); **B.R2:** “Show the storm or rain before the sun returns.” (`N1`); **B.R3:** “Put the sunny return at the very end.” (`N4` / slot 3) | **`4` of `60`:** `N0 N1 N4` · `N0 N3 N4` · `N1 N0 N4` · `N3 N0 N4` |

- **Disjoint briefs (`acceptedA ∩ acceptedB = ∅`):** Frog's 3-card indoor rain cut uses `{N1, N2, N3}` while Bear's 3-card sunny return cut uses `{N0, N1|N3, N4}` — proving no single strip satisfies both audiences, while both cut from the same 5-card pool!
- **No judged emotion:** every requirement checks factual events, weather, or slot order (per decision 7).
- **UI & upright phone fit:** Add a two-tab **Audience Switcher** at the top (`Frog's Show` and `Bear's Show`, each `≥ 160 × 100` with friend portrait and 3 filled-dot indicators) above `cutLayout`'s single 3-slot strip and 5-card tray (`N0..N4`). **Watch** previews the active movie freely; **Premiere** unlocks once **all 6 slots (3 in Movie A + 3 in Movie B)** are filled, playing Movie A to Frog then Movie B to Bear (evaluating A then B, stopping on the first unmet requirement and switching to that friend's tab).
- **Help (“Show me”) & accounting:** Help checks Movie A first (`nextRepair` on A) then Movie B (`nextRepair` on B), switching to that tab, installing one card for `+1` hint, and strictly reducing `distanceA + distanceB` by `1` (`≤ 6` repairs). Round-wide Premiere accounting (`0/1/2` misses, `0/1/1` automatic hint) is unchanged; Bow finishes once both movies satisfy their audiences (`mn.success8`: `“Two shows from the same pictures—everyone got what they asked!”`).
- **Draft `voice.ts` & `autotouch()` (8):** `mn.instruction8`: `“Use the same pictures to make two different shows: one for Frog, and one for Bear.”`; `mn.tabFrog`, `mn.tabBear`, plus the reaction lines above. Ghost finger: on Frog's tab drag `N1, N2, N3` into slots 1–3 → switch to Bear's tab → drag `N0, N1, N4` into slots 1–3 → Premiere → Bow.

## Verification & build batches

- **Batch 1 (`movie-night 3`, levels 6–7, viewfinder):** new interaction tier — typecheck, unit tests (enumerate 21 frames, 32/441 at level 6, 480/9,261 at level 7, `wide` vs `close` fact filtering, Photo Safari overlap assertions, monotonic R1–R3 repair distance, 0/1/2 and 0/1/1 accounting, `upright.test.ts` on all phone/tablet/landscape views), one filtered `BROWSER_SUITE=movienight` play of levels 6–7 (wrong Premiere twice, Help to finish, clean `fingerdemo`), one portrait phone screenshot at level 7, `npm run build`, and `npm run game-docs`.
- **Batch 2 (`movie-night 4`, level 8, two movies; queued after `movie-night 3`):** new interaction / multi-strip extension — typecheck, unit tests (enumerate 60/3 and 60/4, disjoint `acceptedA ∩ acceptedB = ∅`, Photo Safari / Story Steps overlap assertions, 2-movie `nextRepair` distance, accounting), one filtered `BROWSER_SUITE=movienight` play of level 8 + `fingerdemo`, one portrait screenshot at level 8, `npm run build`, and `npm run game-docs`.
- **Open gates retained:** real device speech / touch comfort and child/co-player observation remain parked; no general film-comprehension claim is made.
