# Puppet Workshop, level 5: A second cam shape (definition)

**Defined 2026-12-04 and built 2026-12-04** ([game page](../games/puppet-workshop.md), [verification](../verification/2026-12-04-puppet-workshop-level-5-a-second-cam-shape.md)). School level 5, *A second cam shape*, from [Puppet Workshop](puppet-workshop.md#what-comes-next)'s *What comes next* ("a two-bump cam so the rider bobs twice a turn; test its profile and the flat-follower convexity condition (`r₀ + s + s″ > 0`) before it is drawn"). Level 5 is the next free level ID; the [game page](../games/puppet-workshop.md) records what levels 1–4 ship.

**Fun action and purpose:** the show box returns to **one bird** on the rod above `SHAFT`, with the widened box from levels 3–4 holding a **wooden peg** on the back wall at `SHAFT2` for a **spare cam**. One cam is the familiar round eccentric (**one bump**, orange, 1 dot); the other is a **two-bump cam** (teal, 2 dots, symmetric across the shaft). Tapping the active cam on `SHAFT` turns/flips it on the shaft; tapping the spare cam on the peg `SHAFT2` **swaps** the two cams between the shaft and the peg. The friend's ask now names **both** how many times the bird bobs in one full turn (`1` or `2`) **and** what the bird does when the flower looks (`bow` or `stretch`): *"Make the bird bob twice, and bow when the flower looks!"* Turning one full turn (4 quarter turns) tests both at once. The learning purpose is the second half of the cam idea: **the cam's shape decides how many times a turn the rider bobs, while its fit on the shaft decides when it is up or down.**

## What changes from levels 1–4

- **One rider, two cams:** level 5 uses the widened box (`boxFor(5)` has `x0 = SHAFT2.x - 130 = -370`, `extentFor(5)` has `x0 = -390`), **one collar** (`collarsFor(5) = [SHAFT.x]`), **no second rod** and **no second chain** (`secondChainRuns` is not drawn; `SHAFT2` is a static wooden peg on the back wall, not a sprocket). Levels 1–4 stay untouched.
- **Swap vs. turn:**
  - Tapping **`cam`** (swept circle at `SHAFT`) fits the active cam the other way round on the shaft and returns `k = 0`: a half turn (`down ↔ up`, $\Delta\phi = \pi$) when the 1-bump cam is mounted, or a **quarter turn** (`across ↔ updown`, $\Delta\phi = \pi/2$) when the 2-bump cam is mounted.
  - Tapping **`cam2`** (swept circle at `SHAFT2`) swaps the active cam on `SHAFT` with the spare cam on the peg `SHAFT2` (`shape: 'one' ↔ 'two'`), each keeping its own fit, and returns `k = 0`.

## The two-bump cam model and convexity check (`logic.ts`)

Everything is in the model's units (`y` down, origin at `SHAFT`, shaft turns clockwise by `θ = k · π/2`).

### Profile and flat-follower convexity (`r₀ + s + s″ > 0`)

Let $\alpha = \theta - \phi$ be the cam's body rotation relative to its fit $\phi$. For a symmetric two-bump harmonic cam driving a flat horizontal follower:

- **Constants:** base radius **`R0 = 64`**, half-stroke **`A2 = 15`** (total vertical stroke `2 * A2 = 30`).
- **Lift above lowest position:**
  $$s(\alpha) = A_2 \cdot (1 - \cos(2\alpha))$$
  Support distance from shaft to the flat foot's lower face: $p(\alpha) = R_0 + s(\alpha)$, so `footBottom2(fit, θ) = -(R0 + lift2(fit, θ))`.
- **Envelope contour in body frame** (for drawing in `art.ts` and checking geometry in `logic.test.ts`):
  With $p'(\alpha) = s'(\alpha) = 2 A_2 \sin(2\alpha)$:
  $$u(\beta) = -p'(\beta)\cos\beta - p(\beta)\sin\beta, \qquad v(\beta) = p'(\beta)\sin\beta - p(\beta)\cos\beta \qquad (\beta \in [0, 2\pi))$$
  At $\beta = 0$, $(u, v) = (0, -64)$ (top waist); at $\beta = \pi/2$, $(u, v) = (-94, 0)$ (left bump); at $\beta = \pi$, $(u, v) = (0, +64)$ (bottom waist); at $\beta = 3\pi/2$, $(u, v) = (+94, 0)$ (right bump).
- **Why keeping `R - E = 42` and stroke `2E = 52` would fail:** if $r_0 = 42$ and $2A_2 = 52$, then at the bump tips $r_0 + s + s'' = r_0 - 2A_2 = 42 - 52 = -10 < 0$ (cusps/concavity, which a flat foot bridges over).
- **Convexity proof for `R0 = 64, A2 = 15`:**
  $$r_0 + s(\alpha) + s''(\alpha) = R_0 + A_2(1 - \cos 2\alpha) + 4A_2\cos 2\alpha = R_0 + A_2 + 3A_2\cos 2\alpha \ge R_0 - 2A_2 = 64 - 30 = 34 > 0.$$
  Verified numerically across 3,600 angles (2026-12-04):
  - Minimum curvature radius $r_0 + s + s''$: **`34 > 0`** (strictly convex everywhere; no flat foot can lose single-point contact).
  - Maximum radius $\sqrt{u^2 + v^2}$: **`94 === R + E`** (fills the exact same swept circle as the round cam; no change to `MIN_SCALE`, `EXTENT` or `workshopLayout`).
  - Maximum contact offset $|x_{\text{contact}}| = |-s'(\alpha)| = |2 A_2 \sin(2\alpha)|$: **`30 <= FOOT_W / 2 - 8 = 30`** (8 units inside the 76-wide foot at all angles).
  - Highest foot top `-R0 - 2*A2 - FOOT_H`: **`-106 > LID_BOTTOM = -122`** (16 units clear below the lid).
  - Lowest cam point `+94`: **`< FLOOR = 118`** (24 units clear above the box floor).
  - Minimum screen width `2 * R0 * MIN_SCALE`: **`101.05 >= 100`** (even the narrow waist stays at least 100 logical units across).
  - Rotated envelope check across 72 angles (`cam.rotation = α`): $\min (u\sin\alpha + v\cos\alpha)$ matches $-p(\alpha)$ and its contact $x$ matches $-s'(\alpha)$ to `< 1e-13`.

### Two fits, quarter-turn lifts, and full-turn judgement

- **Cam shape & fits:**
  - `CamShape = 'one' | 'two'`.
  - `'one'` keeps `Fit = 'down' | 'up'` ($\phi = 0, \pi$; quarter-turn lifts `[0, 1, 2, 1]` and `[2, 1, 0, 1]` in units of `E`; `stretch` at look for `'down'`, `bow` for `'up'`; 1 peak per full turn).
  - `'two'` uses `Fit2 = 'across' | 'updown'` ($\phi = 0, \pi/2$):
    - **`'across'` (`φ = 0`):** bumps point horizontally at `k = 0`; lifts in units of `A2` are **`[0, 2, 0, 2]`**. At `k = 0` low; `k = 1` **high** (peak 1); `k = 2` (look) **low (`bow`)**; `k = 3` **high** (peak 2); `k = 4` low. Notice start and look are the same height, unlike the 1-bump cam.
    - **`'updown'` (`φ = π/2`):** bumps point vertically at `k = 0`; lifts in units of `A2` are **`[2, 0, 2, 0]`**. At `k = 0` high; `k = 1` low; `k = 2` (look) **high (`stretch`)**; `k = 3` low; `k = 4` **high** (peak 2, with `k = 0` / `k = 4` = 2 peaks per cycle).
- **Asks:** `BobAsk = { bobs: 1 | 2; pose: Ask }`. Four asks: `{ 1, 'stretch' }`, `{ 1, 'bow' }`, `{ 2, 'stretch' }`, `{ 2, 'bow' }`.
- **When a turn is judged:**
  - At `k ≡ 2 (mod 4)` (halfway through a full turn, when the flower looks at the bird): the bird chirps its pose (`14` for stretch, `7` for bow), and **no spoken sentence interrupts** if the player keeps cranking toward the end of the turn.
  - At peaks when `shape === 'two'` (`lift2Steps === 2`, i.e. `k ≡ 1, 3` for `'across'` and `k ≡ 2, 4` for `'updown'`): the bird gives a soft high chirp (`sfx.chirp(14)`) at each peak so the player hears two distinct bobs per turn (for `'one'`, the single peak at `k = 2` or `k = 4` chirps once).
  - At **`k ≡ 0 (mod 4)` and `k > 0`** (one completed full turn of the crank & flower): the round judges both `bobs` (the active `shape`) and `pose` (what the bird did at `k - 2` when the flower looked).
  - `metBob(shape, fitOne, fitTwo, ask)` holds iff `(shape === (ask.bobs === 1 ? 'one' : 'two'))` AND the active cam's pose at the look equals `ask.pose`.

## Rounds, help, role swap, and accounting

- **Authored Case 1:** ask `{ bobs: 2, pose: 'bow' }` from `shape = 'one'`, `fitOne = 'down'`, `fitTwo = 'across'` (distance 1: tapping `cam2` once swaps the 2-bump cam onto the shaft with `'across'` ready to bow). If she cranks a full turn first, at `k = 2` the bird stretches (`14` chirp), and at `k = 4` the friend explains: *"It bobbed once and stretched. Try the two-bump cam on the peg!"* She taps `cam2` to swap, cranks 4 times (high at 1, bow at 2 when flower looks, high at 3, low at 4), and the friend cheers!
- **Cases 2–3, seeded:** two different `BobAsk`s drawn from the 4 asks, case 2 not `{ bobs: 2, pose: 'bow' }`.
  - Both `bobs: 1` and `bobs: 2`, and both `'bow'` and `'stretch'`, are tested across 500 seeds (since case 1 has `bobs: 2, pose: 'bow'`, cases 2–3 include at least one `bobs: 1` or seed both `bobs` evenly, ensuring `bobs: 1` appears in every round!). Specifically: require at least one of cases 2–3 to ask `bobs: 1`, and at least one to start at **distance 2** (wrong `shape` on `SHAFT` AND wrong `fit` on the target cam sitting on the peg `SHAFT2`), while the other starts at **distance 1** (evenly either wrong `shape` with right fit on the peg, or right `shape` with wrong `fit` on `SHAFT`). Every case starts unmet.
- **Free show:** `"Your show!"` after the 3 asks. Both `cam` (flip/turn) and `cam2` (swap) work freely; `Take a bow` appears after `BOW_AFTER = 8` quarter turns, counts nothing.
- **Help (`help()`):**
  - If `shape !== targetShape`: returns `'swap'` (tap `cam2` on the peg).
  - Else if `activeFit !== targetFit`: returns `'refit'` (tap `cam` on `SHAFT`).
  - Else: returns `'turn'` (crank until `k ≡ 0 (mod 4)`).
- **Glow (`glowCams`) & supported finish:**
  - Unmet full turns (`k ≡ 0 (mod 4), k > 0`) increment `unmetLooks` (reusing the field for unmet attempts).
  - After `GLOW_AFTER = 2` unmet full turns: **only the cam `help()` needs next glows** (`[2]` if `shape !== targetShape`, else `[1]`), and the hint line plays (1 counted hint per case). Never glows a cam that wouldn't help.
  - After `REFIT_AFTER = 2` more unmet full turns: `autoRefit` triggers `help()` (`swap` or `refit` by itself, still inside the case's 1 counted hint). If at distance 2 (wrong shape + wrong fit on peg), the auto-swap resets `k = 0`, and if still left untouched for 2+2 more full turns, `cam` glows and auto-turns itself inside the same 1 counted hint.
- **Misses:** always `0`. **Hints:** at most `1` per case (`Show a hint`, glow, and supported finish share it).
- **Role swap (`pickBob` / `pickPose`):**
  - Before the first turn of a case (`!turnedInCase`), tapping **Picture 0** toggles `ask.bobs` (`1 ↔ 2`), swaps `shape` (`'one' ↔ 'two'`), and adjusts the new target cam's fit if needed so its match/mismatch with `ask.pose` stays identical (preserving exact distance and keeping the case unmet).
  - Tapping **Picture 1** toggles `ask.pose` (`'bow' ↔ 'stretch'`) and flips **both** `fitOne` (`'down' ↔ 'up'`) and `fitTwo` (`'across' ↔ 'updown'`), keeping `shape` unchanged — preserving exact distance (1 or 2) and keeping the case unmet!
  - Both pictures are always shown at full alpha/scale (no ring, no dimming), like level 4.

## Screen, art, speech, how-to, and ghost finger

- **Art (`art.ts`):**
  - `twoBumpCamArt()`: draws the sampled convex contour `(u(β), v(β))` (72 points) in `swatch.teal.fill` with `swatch.teal.line` stroke (width 5), inner ring at 0.8 scale in `swatch.teal.light`, **two dark dots** (`ink`, radius 8) at `(±(R0 + 2*A2 - 18), 0) = (±76, 0)`, and central steel hub (`11`).
  - Peg at `SHAFT2`: a wooden peg boss (`circle(SHAFT2.x, SHAFT2.y, 13)` in `WOOD.fill` with `WOOD.line` stroke) drawn behind the spare cam.
  - `poseRider` for `shape === 'two'`: `lift = A2 * (1 - Math.cos(2 * alpha))`, `follower.y = -(R0 + lift)`, `low = 1 - lift / (2 * A2)`.
  - `bobRequestArt(bobs, size)`: clean card (`cream`, rounded `WOOD.line` border) showing **1 wave crest** with 1 mini bird silhouette at the peak (and a `1` badge) or **2 wave crests** with 2 mini bird silhouettes at the peaks (and a `2` badge), paired in Picture 1 with `requestArt(ask.pose, plan.birdColor, size)`.
  - Swap animation (`glide()`): when `shape` changes, the two cam containers smoothly swap positions between `SHAFT` and `SHAFT2` over `REFIT_TIME = 0.6s` with a gentle `1.14×` swell, while crank, flower, and bird glide to `k = 0`.
- **Layout:** `workshopLayout(v, 5, mirror)` reuses level 3–4's exact `boxFor`, `extentFor`, `handwheel`, `cam`, `cam2`, `pictures`, and `bow` rects, so all existing view/upright clearances hold unchanged.
- **Voice (`voice.ts`, all `workshop.*` device speech, no real-world claims per decision 3):**
  - `workshop.instruct.bobs.1s`: `"Make the bird bob once, and stretch up when the flower looks!"`
  - `workshop.instruct.bobs.1b`: `"Make the bird bob once, and bow when the flower looks!"`
  - `workshop.instruct.bobs.2s`: `"Make the bird bob twice, and stretch up when the flower looks!"`
  - `workshop.instruct.bobs.2b`: `"Make the bird bob twice, and bow when the flower looks!"`
  - `workshop.instruct.show.cams`: `"Your show! Swap the cams or turn one the way you like, then take a bow."`
  - `workshop.swap.two`: `"Swapped! Now the two-bump cam is on the shaft."`
  - `workshop.swap.one`: `"Swapped! Now the one-bump cam is on the shaft."`
  - `workshop.turnCam`: `"Turn! Now the two bumps sit the other way round."`
  - `workshop.not.bobs.2`: `"It bobbed once. Try the two-bump cam on the peg!"`
  - `workshop.not.bobs.1`: `"It bobbed twice. Try the round cam on the peg!"`
  - `workshop.not.fit.bow`: `"It stretched when the flower looked. Turn the cam on the shaft to make it bow!"`
  - `workshop.not.fit.stretch`: `"It bowed when the flower looked. Turn the cam on the shaft to make it stretch up!"`
  - `workshop.not.bobsAndFit.2`: `"Wrong cam and wrong way round! Swap to the two-bump cam first."`
  - `workshop.not.bobsAndFit.1`: `"Wrong cam and wrong way round! Swap to the round cam first."`
  - `workshop.hint.swap`: `"Try swapping in the cam on the peg."`
  - `workshop.hint.turnCam`: `"Try turning the cam on the shaft."`
  - `workshop.hint.crank`: `"Keep turning the crank to finish the turn!"`
  - Run `node scripts/content-barrels.mjs` after editing `voice.ts` and `howto.ts`.
- **How-to card (`howto.ts`):**
  - `LEVEL_NAMES[5] = 'A second cam shape'`.
  - `describeLevel(5)`: `"A second cam shape: three asks to make the bird bob once or twice a turn and bow or stretch when the flower looks, then a free show"`.
  - Level 4's step becomes `{ from: 4, to: 4, text: ... }`; add `{ from: 5, text: 'Tap the spare cam on the peg to swap between the one-bump and two-bump shapes.' }` (keeping `steps.length === 4`).
  - Level 4's note becomes `{ from: 4, to: 4, ... }`; add `{ from: 5, text: 'One bump bobs once a turn; two bumps bob twice. Show a hint, the glowing cam and a cam fixing itself count as one hint per ask. Take turns: one taps the pictures to set bobs and pose, the other swaps and turns the cam.' }` (651 chars total, under the 840-character cap, and no banned words).
- **Ghost finger (`autotouch()`):** follows `help()`: cranks 4 times to judge the full turn; if unmet, taps `cam2` (`'swap'`) or `cam` (`'refit'`), and if at distance 2 taps the second cam straight after (`turnedInCase && k === 0`), then cranks 4 times; in the free show swaps once after 2 turns and finishes with `Take a bow` after 8 turns.
- **Bands:** `school: { min: 1, max: 5 }`; `prek: { min: 1, max: 1 }`.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- **Two-bump cam convexity and envelope:** across 3,600 angles, `r0 + s + s'' >= 34 > 0`, `Math.hypot(u, v) <= R + E`, `Math.abs(contactOffset2) <= FOOT_W / 2 - 8`, `footBottom2 - FOOT_H > LID_BOTTOM`, `max(v) < FLOOR`, and `2 * R0 * MIN_SCALE >= 100`.
- **Two-bump lift table:** for `'across'` and `'updown'` across `k = 0..15`, `lift2Steps` matches `[0, 2, 0, 2]` and `[2, 0, 2, 0]`, periodic in 2 (`mod 2`), matching `lift2(fit, angleOf(k))` in units of `A2`.
- **Asks & help:** for every `(shape, fitOne, fitTwo, ask)` combination, `metBob` holds iff shape and active fit match; `help()` reaches a met case in at most 1 swap, 1 refit, and 4 quarter turns; `glowCams` names only `[2]` when shape is wrong and `[1]` when shape is right and fit is wrong.
- **Rounds (500 seeds):** 3 asks, case 1 `{ 2, 'bow' }` from `('one', 'down', 'across')`; cases 2–3 different asks, case 2 not `{ 2, 'bow' }`; at least one `bobs: 1` per round and at least one distance-2 start; every case starts unmet; `pickBob` and `pickPose` before first turn preserve distance and keep unmet; `restart()` restores the plan.
- **Accounting & free show:** misses always `0`; scripted full-turn hint flow (two unmet full turns $\to$ glow, two more $\to$ auto-fix, even at distance 2) counts at most 1 hint per case; `canBow` only after 8 turns; levels 1–4 unchanged for the same seeds.
- **Layout:** `workshopLayout` at level 5 across `lands.test.ts` views and `UPRIGHT_VIEWS` (mirrored and unmirrored) passes `uprightProblems` and matches level 3–4 scale/origins.

## Check tier

**New interaction tier** (new two-bump cam drawing, peg swap, and full-turn rule): `npm run typecheck`, unit tests (`src/games/puppet-workshop/*.test.ts`, registry, lands, how-to, barrels), one filtered scripted play at level 5 (authored case 1 full turn + swap + finish, a distance-2 case with swap + turn, `Show a hint` on case 3, free show + `Take a bow`), one 390 × 844 upright phone screenshot in `docs/screenshots/puppet-workshop-5/`, `fingerdemo` at level 5, and `npm run build` only if shared files change.
