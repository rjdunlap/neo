# Timeline Trail, level 9: A second long line (definition)

**Built:** level 9 (PR #2848, 2026-12-06); no further level is defined here.

Defined 2026-12-05 from [The long line](deep-time-window.md#later)'s later note and [deep time D8](../deep-dives/subjects/deep-time.md#build-slices-in-order). It extends [Timeline Trail](../games/timeline-trail.md) level 8's built scaled-line scene (`LongLine` in `src/games/timeline-trail/long-line.ts`) with a second source-checked interval that anchors recent deep time with a non-dinosaur mammal, **Woolly mammoth**.

**Why this option.** The later note offered either zooming from all of Earth's history (~4.54 billion years) down to level 8's 200 million years, or a second interval with a recent non-dinosaur anchor such as a woolly mammoth. On a 4.54-billion-year line, the last 200 million years occupy only 4.4% of the span (~38 units), so zoom itself would become the primary action (which the study's ownership rule reserves for a separate game; that zoom is now defined as [Time Zoom](time-zoom.md)). Anchoring an 80-million-year line with **Triceratops**, **Basilosaurus**, and **Woolly mammoth** keeps Timeline Trail's existing hanging and free close-look mechanics (`LongLine`) while directly tackling two misconceptions: lumping dinosaurs and mammoths together as "all long ago," and treating **thousands** and **millions** of years as similar magnitudes.

**ID.** Timeline Trail's `LEVELS` run 1–8 on `origin/main` (checked 2026-12-05 in `src/games/timeline-trail/logic.ts`; no open PR adds a level), so this is level **9**. No saved level or pin moves.

**Fun action and purpose.** The long line spans **80 million years ago to now**, with big numbered marks every 20 million years (`80`, `60`, `40`, `20`, and `now`). Three painted animal cards wait in the tray: **Triceratops** (`68–66 million years ago`), **Basilosaurus** (`41–34 million years ago`), and **Woolly mammoth** (`400–4 thousand years ago`). Before hanging, the pet asks one free guess (never wrong): did the woolly mammoth live closer in time to Triceratops, or to today? She drags each card where its dates fall on the line. When all three hang, two measured ropes lift off the line and swing side by side: the Triceratops-to-mammoth rope (~66.8 million years) spans almost the whole screen, while the mammoth-to-today rope (~0.2 million years) is barely wider than its end knots. The learning purpose is **reading a time scale across orders of magnitude** ([4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/) comparing multi-digit numbers; [2.MD.B.6](https://www.thecorestandards.org/Math/Content/2/MD/) representing lengths on a number line; [NGSS MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe) distinguishing an ordered sequence from equal durations and a dated scale).

## The interval and where its dates come from

| Card | Dates used | Source 1 | Source 2 |
| --- | --- | --- | --- |
| Triceratops | 68 to 66 million years ago | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/triceratops.html) (opened 2026-12-05): "When it lived: Late Cretaceous, 68–66 million years ago" | [Britannica](https://www.britannica.com/animal/Triceratops) (68–66 million years ago; also verified by Size Parade 19) |
| Basilosaurus | 41 to 34 million years ago | [Britannica](https://www.britannica.com/animal/basilosaurid) (Late Eocene, ~41 to 33.9 million years ago) | [Smithsonian NMNH](https://www.si.edu/object/basilosaurus-cetoides-owen-1839%3Anmnhpaleobiology_3342386) (Late Eocene, ~39–34 million years ago; falls inside `[51, 24]`) |
| Woolly mammoth | 400 thousand to 4 thousand years ago (`0.4` to `0.004` Ma) | [AMNH](https://www.amnh.org/explore/news-blogs/megafauna-extinction) (~300,000–400,000 to ~4,000 years ago on Wrangel Island) | [Britannica](https://www.britannica.com/animal/woolly-mammoth) (~4,000 years ago on Wrangel Island; ~10,000 mainland) |
| Bird on the *now* post | today | [NHM](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds.html) (opened 2026-12-05): birds are living dinosaurs | — |

At build time, re-open Britannica and Smithsonian directly if needed (search summaries and redirects were checked here where Britannica/AMNH returned HTTP 403 to bare `curl`), and record the exact verified quotes in the verification entry. If a Basilosaurus source shifts outside `[51, 24]`, swap in **Paraceratherium** (`34 to 23 million years ago`, Oligocene) rather than shipping a contradicted date.

**Edge-of-range guarantee.** Triceratops's youngest edge minus Woolly mammoth's oldest edge (`66 − 0.4 = 65.6` million years) exceeds Woolly mammoth's oldest edge (`0.4` million years) by more than 160×. No reading of the published dates reverses the answer.

**What is left out, on purpose.** No extinction narrative or disappearance spectacle, and no extinction date in spoken or printed text (study [decision 3](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)). No people, early humans, or tools appear anywhere (study [decision 6](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)).

## Cards, not living animals

- **Triceratops** reuses `dinoCutout('triceratops', ...)` from `src/art/dinosaurs.ts` (shared art needs no edit).
- **Basilosaurus** and **Woolly mammoth** are drawn in `src/games/timeline-trail/deep-art.ts` using `src/art/palette.ts` colours only, as painted flat cutouts on little stands (matching level 8's convention so they are clearly museum cutouts on cards, never living creatures):
  - *Basilosaurus:* long slender dark-teal/slate whale silhouette with tail fluke, small front flippers, and tiny hind flippers on its stand.
  - *Woolly mammoth:* warm brown/ochre shaggy outline, high domed head, curved ivory/cream tusks, trunk, and small ears on its stand.
- **Card labels.** Triceratops and Basilosaurus print `68–66` and `41–34` above `"million\nyears ago"`. Woolly mammoth prints `400–4` above `"thousand\nyears ago"` so the shift from millions to thousands is visible at a glance and never rounded to `"0–0 million"`.

## Scale, windows, and layout

- **Span and marks.** `span = 80` million years (`80` to `0`), `marks = [80, 60, 40, 20]`, minor ticks every `5` million years (`80, 75, …, 0`), `pad = 10` million years.
- **Hang points and accepted windows.**
  - Triceratops (`68–66` Ma): hangs at `67` Ma, window `[78, 56]` (`22` Ma wide = `220` units upright `768×1024`, `236.5` landscape `1024×768`). Valid marks for miss reasons: `[80, 60, 40, 20]` (straddles none).
  - Basilosaurus (`41–34` Ma): hangs at `37.5` Ma, window `[51, 24]` (`27` Ma wide = `270` / `290.25` units). Valid marks for miss reasons: `[80, 60, 20]` (straddles `40`).
  - Woolly mammoth (`0.4–0.004` Ma): hangs at `0.202` Ma, `windowOf` gives `{ old: 10.4, young: -9.996 }`. Measuring `windowLength` over the on-line clamped span `[Math.min(span, w.old), Math.max(0, w.young)]` gives `10.4` Ma (`104` units upright `768×1024`, `111.8` landscape `1024×768` — both `>= 100` units!). Keeping `young = -9.996` inside `deepDrop` ensures a finger slightly past the `now` post (`-10 <= t < 0`) hangs cleanly instead of falsely triggering an `"older than the 20 mark"` miss, while any drop older than `10.4` Ma truthfully reports `"nearer now than the {mark} mark"`.
- **Single-row hanging and `now`-post clearance.** Triceratops (`67`), Basilosaurus (`37.5`), and Woolly mammoth (`0.202`) sit `29.5` and `37.3` Ma apart (`295+` and `373+` units), so all three hang in the first row/column (`hungDepth = 30`) with no overlap. Because Woolly mammoth hangs right next to the `now` post (`t = 0`), adjust `deepLayout` / `drawLine` so `nowPicture` and `"now"` never collide with `l.hung[2]` or the tray:
  - **Landscape (`wide`):** place tray and chips along `top = 56`, line at `y = 350` (`v.h = 768 >= 350 + 30 + 150 + 16 = 546` for single-row hanging; level 8 keeps its two-row clearance), `nowPicture` (`76×76`) at `(l.b.x, 262)` below the tray, `"now"` label at `(l.b.x, 310)` aligned with the `[80, 60, 40, 20]` marks, and hung cards below the line (`y = 380..530`).
  - **Upright (`768×1024`, `390×844`):** place `nowPicture` (`84×84`) and `"now"` label in the open middle lane to the right of `l.hung` (e.g. `x = 490`, `y = l.b.y - 30` and `l.b.y + 30`), clear of `hung[2]` (`x = 260..410`), the tray (`x >= 602`), and the bottom-left guide corner. Add `now` bounding boxes to the layout overlap test so zero overlap is proven mechanically.
- **Measured ropes at the finish.** `Triceratops`-to-`Woolly mammoth` is `66.798` Ma (`668` units upright from `y = 130..798`, `718` units landscape from `x = 140..858`), and `Woolly mammoth`-to-`now` is `0.202` Ma (~`2` units, shown between its two end rings right beside the long rope). Both fit inside `view` in every layout.
- **Close-up window.** `CLOSE_SPAN = 12` million years at `CLOSE_PER = 30` units/Ma (`360` units long), ticks and labels every `2` million years (`12, 10, 8, 6, 4, 2, now`). Tapping near `now` shows Woolly mammoth as a tiny sliver well under `1` million years wide right beside `now`, making `400 thousand` vs `20 million` visually unmistakable.

## Words (`voice.ts`) and `howto.ts`

New lines use `deeptime2.*` (outside `PREFIXES` in `scripts/voice-clips/clips.mjs`, device speech, matching level 8) and reuse `deeptime.glow`, `deeptime.help`, `deeptime.guessed`, `deeptime.surprise`, `deeptime.birds`, and `deeptime.window`:

- `deeptime2.instruct`: `"Hang each animal where its dates go on the long line."` (pet repeats via `ctx.instruct`).
- `deeptime2.ask`: `"Did the woolly mammoth live closer in time to Triceratops, or to today? What do you think?"`
- `deeptime2.chip`: `"{chip}."` (`"Triceratops"` / `"Today"`).
- `deeptime2.card`: `"{name}, {dates}."` (e.g. `"Woolly mammoth, 400 thousand to 4 thousand years ago."`).
- `deeptime2.nearer`: `"{name} lived {dates}. That is nearer now than the {mark} mark."`
- `deeptime2.older`: `"{name} lived {dates}. That is older than the {mark} mark."`
- `deeptime2.answer`: `"The woolly mammoth lived closer to today than to Triceratops!"`

Update `howto.ts`: level 8 keeps its existing lines (`from: 8, to: 8`), level 9 gains matching step/finish/note entries (`from: 9, to: 9`) mentioning Triceratops, Basilosaurus, Woolly mammoth, the Natural History Museum, Britannica, AMNH, and Smithsonian sources, and the "About 10 and up" note.

## Code shape, bands, and tests

- **`logic.ts` & `long-line.ts`:** Parameterize level 8 and level 9 via a `DeepPlan` (`id`, `span`, `marks`, `tickStep`, `pad`, `closeSpan`, `closePer`, `closeStep`, `cards`, `comparePair`, `twoRows`, `voicePrefix`) so `LongLine` runs both levels without duplicating drag, window, rope, or finish logic. `PLANS` adds `{ level: 9, name: 'A second long line', cards: 3 }`; `LEVELS.school` becomes `{ min: 2, max: 9 }` (`preschool` and `prek` unchanged). `create` in `src/games/timeline-trail/game.ts` picks `LongLine` for `level >= 8`.
- **Rule tests (`deep-time.test.ts`):**
  1. Edge-of-range answer holds for level 9 (`65.6 > 0.4`) and `deepRopes(9)` has `older > today`.
  2. Every level 9 hang point lies inside its own window and `[0, 80]`, in true order (`[67, 37.5, 0.202]`).
  3. On `landscape`, `upright`, and `phone`, every on-line window length is `>= 100` units, hit area `>= 150`, chips `>= 140 × 100`, no hung card overlaps another card, tray, chip, mark, or the `now` picture/label, and both finish ropes fit inside `view`.
  4. Drop rules across `-5..85` Ma: inside window hangs; outside on line misses against the nearest valid mark with a true `nearer`/`older` statement; off band or past `-10`/`90` is free; repeat same side of same mark counts once.
  5. `closeSpan(9, t)` stays `12` Ma inside `[0, 80]` and `closeRect` stays inside `view`.
  6. `rangeFor(LEVELS, 'school')` is `2..9`; preschool and pre-K exclude 9.
  7. Ghost finger (`autotouch()`): hangs all three level 9 cards at their hang points without a miss.
  8. Every `deeptime2.*` key exists in `SCRIPT`.

## Check tier for the build

Content + new card art on level 8's built `LongLine` scene (with `now`-end layout adjustments):
- `npm run typecheck`, `npm run format:check`, `npm run lint`
- Unit tests on `src/games/timeline-trail`, `src/games/registry.test.ts`, and `src/content`
- Extend `timelinetraillong` in `scripts/browser/` to cover level 9 in upright `390×844` phone view (guess, close look near `now`, one wrong drop e.g. Woolly mammoth at `20` and repeat, Show a hint, hang all three, ropes, finish), inspect one waiting/close-up and one finished portrait screenshot, and run `BROWSER_SUITE=fingerdemo FINGER_ONLY=timeline-trail FINGER_LEVELS=9`
- `npm run game-docs` to update `docs/games/timeline-trail.md` and `GAMES.md`/`README.md`. No `npm run build` unless shared files outside `src/games/timeline-trail/` change.
