# Project and game review (2026-11-28)

*Findings and bounded work items verified against `origin/main` (`58fd0fab4`). Nothing in this review changes runtime code.*

Baseline on `58fd0fab4`: **206 games** (204 upright-ready), **7,196 rendered Kokoro `.m4a` voice clips** (`147 MB` in `src/audio/clips/`), a single routes/catalog JS bundle that crossed **10 MiB** (`vite.config.ts` precache cap raised to `12 MiB`), **~6.7 MB of uncompressed PNGs** still shipped for starter creatures, wearables and portraits, and **26 lint suppressions** in `eslint-suppressions.json`.

This review builds on [CODEBASE-REVIEW-2026-11-07.md](CODEBASE-REVIEW-2026-11-07.md), [UX-REVIEW-2026-11-09.md](UX-REVIEW-2026-11-09.md) and [FIRST-PLAY-AUDIT-2026-11-28.md](FIRST-PLAY-AUDIT-2026-11-28.md). Each item below is scoped for one bounded session so any contributor or scheduled agent can pick it up from [READY.md](../READY.md).

## Already resolved on `origin/main` (do not duplicate)

Several phone and navigation rough edges from earlier November builds are already built on `58fd0fab4` and are intentionally left out of this queue:

- `HowToPanel` already applies `textBoost` (`src/ui/howto-card.ts`).
- `ChooserScene` already separates Family play into its own tile rather than putting a Couch play button on every player card.
- Navigation speech waits were replaced by `WayOut` / `LEAVE_BEAT = 0.2 s` (`src/app/leave.ts`, U7a–U7c), and compact celebrations are built as `briefResults` (D4a, `GameScene.ts`).
- 204 of 206 games are already `upright: true`, the `classic/` cutover is complete, and stale `"Holding the ?"` copy is already removed.

## Items, in priority order

### G1. Phone playtest & voice clip reliability

**Built 2026-11-28:** `src/audio/voice.ts` now waits briefly (`RESUME_WAIT_MS = 250` ms) for a suspended `AudioContext.resume()` before falling back to device speech; `src/ui/playtest-sheet.ts` auto-saves notes on debounced `input` (`300` ms) and flushes on `visibilitychange`/`pagehide` via `bindNoteAutoSave`; and `DailyScene` / `GameScene` carry the launched `day`, `upright` and `onPhone` snapshot in the daily `Origin` (`dailyOriginContext` in `src/app/origin.ts`).

**Why:** Three small reliability bugs affect daily phone play right now:

1. **Async `AudioContext.resume()` race drops Kokoro clips for device speech.** `src/audio/engine.ts` (`unlock()` / `sleep(false)`) calls `void this.ctx.resume()` asynchronously, while `src/audio/voice.ts` (`speak()`, around line 108) checks `ctx && ctx.state === 'running'` synchronously. Right after a first tap or waking from background, `ctx.state` can still be `'suspended'`, silently falling back to robotic `speechSynthesis` even though a rendered `.m4a` clip exists.
2. **Playtest notes only save on blur/Close/Copy.** `src/ui/playtest-sheet.ts` (line 85) attaches only a `change` listener to each `<textarea>`. If iOS Safari or Android Chrome suspends or discards the tab while the keyboard is up, unsaved text is lost.
3. **Daily round result recomputes live day/orientation.** `src/app/scenes/GameScene.ts` (`showDailyNext()`, lines 1383–1422) calls `dayKey(new Date())` and `todaysSix(day, this.app.uprightPhone(), this.app.onPhone)` when the round ends. Finishing past midnight (or rotating a non-phone viewport) can make `picks.some(p => p.mod.id === this.mod.id)` false—hiding the grown-up playtest Notes pencil and advancing *Next of six* against a different lineup.

**Bounded scope:**

- In `src/audio/voice.ts`, when a rendered clip URL exists and `ctx.state === 'suspended'`, briefly await `ctx.resume()` (bounded by a short timeout, e.g. 250 ms, guarding the turn counter so an interrupting `stop()`/`speak()` cancels cleanly) before falling back to device speech. Add unit tests covering the suspended-then-running clip path and timeout fallback.
- In `src/ui/playtest-sheet.ts`, persist notes on debounced `input` (e.g. 300 ms) and on `visibilitychange` / `pagehide` while the sheet is open (cleaning up listeners on `close()`). Add a unit test.
- Carry the launched `day` (and `upright`/`onPhone` snapshot or lineup) in the daily `Origin` (`{ daily: true, day?: string, ... }`) from `DailyScene` into `GameScene` so `showDailyNext()` uses the launched day and lineup instead of recomputing from `new Date()` / live orientation. Add a unit test covering midnight rollover and orientation change.

**Expected files:** `src/audio/voice.ts` (+ test), `src/ui/playtest-sheet.ts` (+ test), `src/app/App.ts`, `src/app/scenes/DailyScene.ts`, `src/app/scenes/GameScene.ts`, `src/app/origin.test.ts` (or a daily-origin test).

**Check tier:** Shell and audio (typecheck, unit tests, build, one filtered daily/phone browser check).

---

### G2. Grown-up Crossword mobile QWERTY keyboard & clue stepping

**Why:** Grown-up Crossword (`src/games/crossword/grownup.ts`) is one of the primary adult phone games and currently has two mobile ergonomics issues:

1. **Alphabetical 7×4 keyboard (`const KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '⌫', '?']`, line 36)** instead of a standard **QWERTY** layout, fighting phone thumb muscle memory.
2. **Wasted 150-unit left margin on upright phones.** `phoneCrosswordLayout` (lines 42–60) starts all four keyboard rows at `x = 150` (~20% of a 768-wide upright phone), originally reserved for the bottom-left pet guide—even though the corner pet guide was removed from game scenes on 2026-11-27 ([FIRST-PLAY-AUDIT-2026-11-28.md](FIRST-PLAY-AUDIT-2026-11-28.md)). Meanwhile, switching to the next/previous clue requires hunting for a square on the grid rather than tapping `<` / `>` beside the active clue.

**Bounded scope:**

- Replace the on-screen touch keyboard in `src/games/crossword/grownup.ts` with a standard three-row QWERTY layout (`QWERTYUIOP`, `ASDFGHJKL`, `ZXCVBNM` + `⌫` + `?`) centered across the full upright phone width (keeping every key at or above the 64-unit grown-up minimum, and keeping landscape layout clean and clear of top-left controls).
- Add `<` and `>` previous/next clue buttons on the clue bar (cycling across/down clues in order, respecting `onTap`, at least 64 units) with pure helper logic in `src/games/crossword/grown.ts` and unit tests in `src/games/crossword/logic.test.ts`.
- Update the upright layout test (`src/games/crossword/upright.test.ts`) to assert full-width QWERTY geometry, clearance, and ≥ 64-unit targets, and verify one portrait screenshot and regression play.

**Expected files:** `src/games/crossword/grown.ts`, `src/games/crossword/grownup.ts`, `src/games/crossword/logic.test.ts`, `src/games/crossword/upright.test.ts`.

**Check tier:** Existing-game bug fix / UX update (typecheck, crossword rule & upright tests, one filtered crossword regression play and upright screenshot; `fingerdemo` if the bot's demonstrated action changes).

---

### G3a. Move game voice clips to Workbox runtime caching & defer non-essential boot art

**Why:** Two urgent mobile PWA / startup bottlenecks have grown substantially on `origin/main`:

1. **147 MB of voice clips eagerly precached.** All **7,196 `.m4a` files (`147 MB`)** in `src/audio/clips/` are now eagerly precached by `globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff,woff2,m4a}']` in `vite.config.ts` (line 54). Every fresh PWA install or update forces mobile browsers to fetch and cache thousands of audio files before installation settles, risking Safari/Chrome storage pressure or service-worker eviction.
2. **Cold boot blocks on unused textures.** `src/rework.ts` (line 57) awaits `Promise.all([loadCollectionArt(), loadHomeBackdrop(), loadCastArt(), loadLocationArt()])` before `app.go.start()` even shows "Who's playing?". On a phone (where `DailyScene` opens immediately) or on first paint of `ChooserScene`, the 36 second-wave cast sprites + mipmaps (`src/art/creatures/cast.ts`), 9 wearables, and 1536×1024 location backdrops (`src/art/locations/index.ts`) are not needed yet.

**Bounded scope:**

- Exclude game-specific `.m4a` voice clips from Workbox eager `globPatterns` in `vite.config.ts` (keep shared shell/UI clips precached if desired, or serve `.m4a` clips via Workbox `runtimeCaching` with `CacheFirst` and a bounded `ExpirationPlugin` / cache name), relying on `voice.ts`'s existing device-speech fallback when offline for an uncached game.
- Verify offline behavior (`npm run test:offline`) still passes cleanly for core shell, saves, and played rounds.
- Decouple `loadCastArt()`, `loadLocationArt()`, and wearables from blocking `app.go.start()` in `src/rework.ts`: load them on demand in the scenes that use them (`LocationScene`, `ExploreScene`, `DressScene`, `PlayScene`, `FriendsScene`) or kick off a non-blocking background prefetch after `ChooserScene` mounts, keeping safe fallbacks if a scene enters before textures finish loading.

**Expected files:** `vite.config.ts`, `src/rework.ts`, `src/art/creatures/cast.ts`, `src/art/locations/index.ts`, `src/creatures/companion.ts`, affected scene entry points, offline check if assertions change.

**Check tier:** Shell, assets and offline (typecheck, unit tests, build, `world` or `home` smoke check, `npm run test:offline`).

---

### G3b. Convert remaining production creature, wearable & portrait PNGs to WebP

**Why:** Second-wave cast sprites (`src/art/creatures/cast/*.webp`) already use ~22 KB WebPs, but three production asset folders still ship uncompressed PNGs totaling **~6.7 MB**:

- `src/art/creatures/illustrated/` — 19 PNGs (~4.5 MB)
- `src/art/creatures/wearables/` — 9 PNGs (~1.0 MB)
- `src/creatures/art/` — 7 PNGs (~1.16 MB, imported via `*.png` glob in `src/creatures/companion.ts` line 53)

Converting these to WebP using the repository's existing `scripts/creature-art/to-webp.mjs` workflow (keeping source PNGs out of the production build, matching `cast.ts`) cuts ~6 MB off first load and PWA precache.

**Bounded scope:**

- Generate `.webp` production copies for `src/art/creatures/illustrated/`, `src/art/creatures/wearables/`, and `src/creatures/art/` via `scripts/creature-art/to-webp.mjs` (or extend it cleanly if needed).
- Update `src/art/creatures/illustrated.ts`, `src/art/creatures/wearables.ts`, and `src/creatures/companion.ts` to import `.webp` for production builds (leaving source `.png` files for pixel/source tests, just as `cast.ts` does).
- Verify creature rendering, dressing, portraits, and eggs in unit tests and one filtered home/hatch/dress browser pass plus `npm run test:offline`.

**Expected files:** `scripts/creature-art/to-webp.mjs` (if extended), `src/art/creatures/illustrated.ts`, `src/art/creatures/wearables.ts`, `src/creatures/companion.ts`, generated `.webp` assets in those three folders.

**Check tier:** Shell, assets and offline (typecheck, unit tests, build, one filtered home/dress visual check, `npm run test:offline`).

---

### G3c. Split game metadata from lazy gameplay chunks & lazy-load `CouchScene`

**Why:** The single routes/catalog JS bundle passed **10 MiB** (`vite.config.ts` line 51–53, `maximumFileSizeToCacheInBytes: 12 * 1024 * 1024`) because `src/games/registry.ts` eagerly imports all 206 game modules (`import.meta.glob('./*/index.ts', { eager: true })`) and `src/app/routes.ts` statically imports `CouchScene` (1,807 lines) and its course/catalog code. Every launch parses >10 MiB of JS on the main thread before showing the first screen.

**Bounded scope (pilot first, then sweep—keep each PR clean and mergeable while no broad game PR is in flight):**

1. **Slice 1 (pilot + `CouchScene`):** Lazy-load `CouchScene` via dynamic `import()` in `src/app/routes.ts` (removing couch play from the main boot chunk), and design/pilot the lightweight game metadata + lazy `create()` seam (e.g. `meta.ts` or lazy module loader in `GameScene.ts` / `registry.ts`) on 2–3 representative games with full typecheck, unit, build, and offline proof.
2. **Slice 2 (sweep):** Migrate the remaining game modules to the proven lazy-loader seam via a codemod script and tighten `maximumFileSizeToCacheInBytes` in `vite.config.ts` once the main chunk drops below 2–3 MiB.

**Expected files:** `src/app/routes.ts`, `src/games/registry.ts`, `src/games/types.ts`, `src/app/scenes/GameScene.ts`, `vite.config.ts`, and migrated `src/games/*/` modules.

**Check tier:** Shell, build and offline (typecheck, unit tests, build—record before/after main chunk sizes, one filtered touch + couch browser flow, `npm run test:offline`).

---

### G4. Docs, `Starts as` & lint suppression cleanup

**Why:** A handful of small hygiene items have drifted across recent merges:

1. **Four broken `Starts as` entries** in `README.md` (showing only band names instead of gameplay summaries): `docs/games/seed-travelers.md`, `docs/games/rain-garden.md`, `docs/games/circuit-garden.md`, and `docs/games/measuring-post.md`.
2. **26 remaining lint suppressions** in `eslint-suppressions.json` (mostly pre-existing `@typescript-eslint/no-floating-promises`).
3. **Stale pre-cutover wording** after RW08 slice 3 retired `classic/` on 2026-11-28: `docs/READY.md` (`## Blocked work`) still lists RW08 slice 3 as blocked, and `docs/ROADMAP.md` (`## Where we are`, lines 24–30) still describes `classic/` as live and the cutover as pending.

**Bounded scope:**

- Fill in real one-line **Starts as** summaries in `docs/games/{seed-travelers,rain-garden,circuit-garden,measuring-post}.md` and run `npm run game-docs`.
- Resolve the 26 remaining entries in `eslint-suppressions.json` and run `npm run lint:prune` + `npm run lint`.
- Clean up the stale `classic/` and RW08 slice 3 lines in `docs/ROADMAP.md` and `docs/READY.md` (and remove empty headings/blank runs in `docs/READY.md`).

**Expected files:** `docs/games/{seed-travelers,rain-garden,circuit-garden,measuring-post}.md`, `README.md`, `docs/GAMES.md`, `docs/ROADMAP.md`, `docs/READY.md`, `eslint-suppressions.json`, and the source files listed in `eslint-suppressions.json`.

**Check tier:** Typecheck, `npm run lint`, `npm run format:check`, `npm test` (or affected unit tests + `game-docs.test.ts` + `ready.test.mjs`), `node scripts/check-links.mjs`, `git diff --check`.

---

### G5. Tap-to-skip or brief celebrations on Today's Six

**Why:** `src/content/brief-result.ts` (D4a) currently limits short celebrations to two pilot games (`BRIEF_RESULT_GAMES = ['bubble-pop', 'jar-sort']`) and explicitly excludes Today's Six (`!c.daily`). As a result, every Today's Six round on a phone still plays the full ~4 s non-skippable celebration before the result buttons, *Next of six* tile, and playtest Notes pencil appear (`src/app/scenes/GameScene.ts`).

**Bounded scope:**

- Add a gentle tap-to-skip on the full celebration veil in `src/app/scenes/GameScene.ts` (after the sticker appears or on first tap on the veil, fast-forwarding straight to the settled sticker and result buttons without skipping round saving, sticker award, or discovery pills), **and/or** widen `briefResult()` in `src/content/brief-result.ts` so grown-up / Today's Six rounds with `settings.briefResults` on can use the compact celebration while preserving first-round / creation / discovery full results.
- Add unit tests in `src/content/brief-result.test.ts` (and a small state test if a pure skip helper is extracted) plus one filtered daily browser check verifying the sticker, *Next of six* tile, and Notes pencil all appear cleanly.

**Expected files:** `src/content/brief-result.ts`, `src/content/brief-result.test.ts`, `src/app/scenes/GameScene.ts`.

**Check tier:** Shell and navigation (typecheck, unit tests, build, one filtered daily/result browser check).

---

### G6. Finish the last two non-upright touch games (`quick-tricks`, `sink-float`)

**Built 2026-11-29.** Both games now lay out upright at every level. [Verification](../verification/2026-11-29-quick-tricks-and-sink-or-float-upright.md).

**Why:** 204 of 206 games are already `upright: true`, leaving only **`quick-tricks`** and **`sink-float`**. Converting those last two finishes 100% upright phone coverage across the touch catalog so the turn-the-phone badge and prompt no longer interrupt phone sittings.

**Bounded scope:**

- Lay out `src/games/quick-tricks/` and `src/games/sink-float/` cleanly on the 768 × 1024 upright area (every target ≥ 100 units, inside the view, clear of corners), set `upright: true` in each game's `meta.ts` / `index.ts`, and add `upright.test.ts` for each game covering first and top levels at `UPRIGHT_VIEWS`.
- Verify one upright phone screenshot (390 × 844) and filtered play for each game.

**Expected files:** `src/games/quick-tricks/` (`index.ts`, `meta.ts`, `upright.test.ts`), `src/games/sink-float/` (`index.ts`, `meta.ts`, `upright.test.ts`), `src/games/registry.test.ts` (if upright lists are asserted).

**Check tier:** Existing-game layout batch (typecheck, rule and upright unit tests, one filtered upright play and portrait screenshot per game).

---

### G7. Split `GameScene.ts` into focused modules

**Why:** `src/app/scenes/GameScene.ts` has grown to **1,992 lines**, mixing round hosting, intro/how-to presentation, celebration/result rendering, Today's Six next-of-six + notes chrome, discovery offers, Little Surprises mix orchestration, and guided first play. Splitting its self-contained subsystems into helper modules (advancing item 9 of [CODEBASE-REVIEW-2026-11-07.md](CODEBASE-REVIEW-2026-11-07.md#9-split-the-largest-files)) makes shell work much cheaper and less conflict-prone.

**Bounded scope:**

- Extract one or two cohesive, well-bounded collaborators out of `src/app/scenes/GameScene.ts` (for example, result/celebration + daily-next layout/UI into `src/app/scenes/game-result.ts`, and/or Little Surprises mix orchestration into `src/app/scenes/game-mix.ts`) with no behavior change.
- Keep `GameScene`'s public/testkit properties (`after`, `dailyNext`, `dailyNote`, `mixRound`, `resultWayOut()`, etc.) intact so existing tests and browser harnesses work unchanged.

**Expected files:** `src/app/scenes/GameScene.ts`, new collaborator module(s) under `src/app/scenes/`.

**Check tier:** Shell (typecheck, unit tests, build, one filtered touch + daily + discovery/mix browser smoke check).

---

### G8. Refine grown-up Today's Six filler pool

**Why:** Grown-ups now have **48 grown-up games** (`GROWNUP_FIRST = 4` in `src/content/daily.ts`), plus two early-school filler slots drawn from `m.bands.includes('school')`. Because `dailyPool('grownup')` includes every game that lists `school`, `lap`-origin toys that happen to span `lap–school` (such as `bubble-pop`, `size-parade`, `stamp-studio`) still appear in a grown-up's daily six.

**Bounded scope:**

- In `src/content/daily.ts`, exclude `lap`-band games from the grown-up daily filler pool (or raise `GROWNUP_FIRST` to 5 or 6 now that 48 grown-up games span the challenge kinds), keeping every band's eligibility, kind spread, and weekly rotation guarantees intact.
- Update and add assertions in `src/content/daily.test.ts` confirming grown-up sixes stay free of `lap`-origin toys and still maintain distinct kinds and lands across a 30-day sweep.

**Expected files:** `src/content/daily.ts`, `src/content/daily.test.ts`, `docs/definitions/todays-six.md` (update the grown-up blend note if `GROWNUP_FIRST` changes).

**Check tier:** Pure rules (typecheck, `src/content/daily.test.ts` and `src/games/registry.test.ts`).
