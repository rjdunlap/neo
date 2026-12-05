# Timeline Trail, level 8: The long line (definition)

Defined 2026-11-30 as [deep time D8](../deep-dives/subjects/deep-time.md#build-slices-in-order), the study's *Deep Time Window* row: one source-checked time interval with a visible overview and an explicit scale. It decides ownership: **Timeline Trail owns it as level 8**, not a new registration ([why](#who-owns-it)). It builds on [Timeline Trail](../games/timeline-trail.md) levels 1–7 ([levels 1–4](timeline-trail.md), [levels 5–7](timeline-trail-5-7.md)). **Built 2026-12-01** ([verification](../verification/2026-12-01-timeline-trail-level-8-the-long-line.md)); the second source for each animal's dates is listed there, and all three ranges were kept.

**ID.** Timeline Trail's levels run 1–7 and no branch adds a level (checked 2026-11-30), so this is level **8**. No saved level or pin moves.

**Fun action and purpose.** The pet's clothesline becomes a long line **drawn to scale**: its left post is 200 million years ago, its right post is now, and big numbered marks stand every 50 million years. Three painted dinosaur cards wait in the tray, each with the dates it lived written under the picture. She hangs each card where its dates fall on the line. Before she starts, the pet asks one question she answers by guess (never wrong): did Tyrannosaurus live closer in time to Stegosaurus, or to today? When the three hang, two ropes measured off the line answer it: Tyrannosaurus is nearer to today. The learning purpose is **reading a time scale honestly**: placing large numbers on a number line by their size ([4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/) compares multi-digit numbers; [2.MD.B.6](https://www.thecorestandards.org/Math/Content/2/MD/) shows whole numbers as lengths from 0 on a number line), and seeing that "long ago" is not one heap: the gaps between ancient things can be longer than the gap from the newest of them to now. This stays inside the study's boundary ([MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe)): the dates are museum figures printed on the cards, not something the game claims she can work out from fossils. No species name has to be remembered; tapping a card says it.

## Who owns it

The study's rule was "use Timeline Trail unless zoom or reframing itself becomes the meaningful action." Here the meaningful action is the one Timeline Trail already has, **hanging a picture at the right place on the line**, now judged by a scale instead of by what the picture shows. The close-up window ([below](#the-window-a-free-close-look)) is a free look, never needed to finish, so reframing is not the action and a new game would only copy the line, drag, pegging, reasons and flipbook. Three of the game's rules change at this level only, on purpose:

| Rule today | At level 8 | Why |
| --- | --- | --- |
| No number, date or time word appears; stages are told by the picture | The line shows **200, 150, 100, 50** and the word *now*; each card prints its dates | The scale is the lesson. Every number is also spoken, so reading is never required to play ([AGENTS](../../AGENTS.md): navigation never requires reading) |
| Everything is the island's own made-up past ([levels 5–7](timeline-trail-5-7.md)) | Three real animals with **museum dates** | The study asks for a source-checked interval. The animals stay painted cards, never living creatures ([below](#cards-not-animals)) |
| A school ladder of 2–7 that adaptation climbs | `school: { min: 2, max: 8 }`; 8 is the top | The study's [decision 4](../deep-dives/subjects/deep-time.md#decisions-for-the-developer): older cases sit at the school top with an "about 10 and up" note and no gate. Two smooth rounds of level 7 may step a younger school player up; the support below keeps level 8 finishable, and two struggling rounds step her back to 7 |

## The interval and where its dates come from

| Card | Dates used | Source (opened 2026-11-30) |
| --- | --- | --- |
| Stegosaurus | 152 to 145 million years ago | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/stegosaurus.html), "Late Jurassic, 152–145 million years ago" |
| Iguanodon | 140 to 110 million years ago | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/iguanodon.html), "Early Cretaceous, 140–110 million years ago" |
| Tyrannosaurus | 68 to 66 million years ago | [NHM Dino Directory](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html), "Late Cretaceous, 68–66 million years ago" |
| A bird on the *now* post | today | [NHM](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds.html): birds "are living dinosaurs" (the source Size Parade 18 already uses) |

**The interval** is the last 200 million years, so the oldest card sits well inside it and the marks fall on round fifties.

**What the check found.** All three date ranges come from one reputable source, the Natural History Museum's Dino Directory, the same source Size Parade's [length pack](size-parade-dinosaur-lengths.md) used (and like that session, the Smithsonian and AMNH sites were not opened). Diplodocus and Triceratops were also checked and left out: Diplodocus shares Stegosaurus's dates and Triceratops Tyrannosaurus's, so they add a card without adding a place on the line. Per the study's [decision 1](../deep-dives/subjects/deep-time.md#decisions-for-the-developer), the building session opens one more reputable source for each animal's dates (a museum, university or government science page), lists it in this table and its verification entry, and keeps a range only if the second source's dates fall inside the card's accepted window ([placing](#placing)).

**The answer holds at every edge of the ranges.** The shortest possible gap from Stegosaurus to Tyrannosaurus is 145 − 68 = 77 million years; the longest possible gap from Tyrannosaurus to today is 68. A rule test checks this, so no reading of the ranges flips the answer. Iguanodon gets no question of its own: whether it is nearer Stegosaurus or Tyrannosaurus depends on where in its long range you look (at its young end the gaps are 35 and 42), too thin to teach.

**What is left out, on purpose.** No line gives an extinction date or says the dinosaurs died out (the study's [decision 3](../deep-dives/subjects/deep-time.md#decisions-for-the-developer); the NHM extinction page returned 404 this session and nothing here needs it). No person, early human or human tool appears: human origins are deferred by [decision 6](../deep-dives/subjects/deep-time.md#decisions-for-the-developer), and dinosaurs and people must never share a period. The *now* post is the island today, with a small bird on it.

## Cards, not animals

The study keeps a reconstruction on an illustrated card so it is never mistaken for a living animal. Each card is a 150 card (the game's `CARD`) with a painted side view of the animal as a flat cutout on a little stand, the convention Size Parade 18 sets, and its dates printed under the picture in large numerals ("152–145 million years ago"). Code-drawn `Graphics` in the game's `art.ts`, palette colours only. If Size Parade 18 has landed first, its Stegosaurus and Tyrannosaurus drawings move to one shared module rather than being drawn twice ([reuse map](../DESIGN.md#reuse-map)); Iguanodon is new. The *now* post's picture is the island shore's last stage (the game's own art) with a small bird on the post.

## The round

1. **The question** (free, never wrong). The line is drawn, empty, with the three cards waiting. The pet asks, and two big chips appear (at least 140 × 100): a Stegosaurus card face and the *now* post's picture. She taps one; the chip stays lit through the round. Experimental predictions are never wrong answers (AGENTS), so nothing is counted either way, and a player who taps neither can start hanging cards (the question then waits for the finish).
2. **Hanging.** She drags each card from the tray to the line, in any order.
3. **The answer.** When all three hang, two ropes lift off the line: one from Stegosaurus's card to Tyrannosaurus's, one from Tyrannosaurus's to *now*, each drawn the length of its gap on the scale. They swing down side by side in one row, the longer one is plainly longer, and the pet says the answer, with "You guessed it!" if her chip was *now* and "A surprise, isn't it?" otherwise (never "wrong").
4. **Birds.** The bird on the *now* post hops; the pet says birds are dinosaurs living today. Then the shell's celebration and one sticker.

### Layout

Lay out from `view` in `resize()`. Long ago is at the left in landscape and at the **top** in upright (reading order, matching the game's left post); now is at the right or bottom.

- **Landscape (1024 × 768):** the line runs across at y ≈ 310, 860 units from the long-ago post (x = 82) to the now post (x = 942): 4.3 units per million years. Marks every 50 million years carry their numbers in 40-unit numerals just above the line. The tray holds the three cards in a row at the top (y ≈ 90–240), above the numbers; the question chips sit there before the cards come in. Hung cards hang below the line.
- **Upright (768 × 1024):** the line runs down at x ≈ 230, 800 units from the top post (y = 130) to the bottom post (y = 930): 4 units per million years, numbers to the left of the marks. The tray is a column of three cards on the right (centred at x ≈ 675); hung cards hang right of the line.
- On any other view the line runs along the longer axis with the tray beside or under it; a rule test checks that every window stays at least 100 units along the line at both layouts.

### Placing

Each card has an **accepted window**: its date range widened by **12 million years** at each end (Stegosaurus 164–133, Iguanodon 152–98, Tyrannosaurus 80–54). At the sizes above the narrowest, Tyrannosaurus's 26 million years, is 104 to 112 units along the line, and the card's 150 hit area makes the drop itself easy; the window, not the card, is the target that must reach 100 units. A drop counts where the card's centre crosses the line's band (the line plus 120 units either side).

- **Inside its window:** the card hangs on a peg at its range's **middle** (148.5, 125 and 67) by a string, on the side of the line away from the numbers (below it in landscape, right of it upright), a coloured bracket on the line shows its full range, the pet reads its dates, and a pentatonic note rises with each card hung (the game's flipbook marimba).
- **On the line but outside its window:** the card slides back with a boing and a reason built from the nearest numbered mark and the card's dates: "Tyrannosaurus lived 68 to 66 million years ago. That is nearer now than the 100 mark." (or "older than the 50 mark", and so on). That is a miss. The mark the reason names glows briefly.
- **Free:** a drop away from the line's band (the card floats home, nothing said), the same card dropped again on the same side of the same nearest mark (repeats the reason, counts nothing more), a tap on a waiting card (says its name and dates, at most once every three seconds), the question and its chips, and the window.
- **Help:** after two misses on one card its window glows on the line and `hints` goes up (at most once per card). The pause sheet's Show a hint glows the window of the card in hand, or the first waiting card in tray order, the same single hint per card.

Two cards' windows overlap (Stegosaurus and Iguanodon share 133–152); each card is judged only against its own window, and each hangs at its own middle, so the finished line is always in the true order. Stegosaurus and Iguanodon hang only 23.5 million years apart (94 units upright, 101 landscape), less than a card, so **Iguanodon always hangs on a long string**, one card depth plus 20 units further from the line than the others; the tray sits beyond that second row (landscape: hung rows at y ≈ 340–490 and 510–660 below the line, the tray above it; upright: hung columns at x ≈ 250–400 and 420–570, the tray column at x ≈ 600–750). Tyrannosaurus is 58 million years from Iguanodon and never close to either.

### The window: a free close look

Tapping the line anywhere (not on a card) opens a **window**: the 360 frame level 7 uses for its proof question, over the tray, showing the 30 million years around that spot at about three times the line's scale (12 units per million years), with a mark every 5 million years and their numbers, any hung card's range bracket and the cards themselves. On the line, a bracket marks the part the window shows, so the overview never leaves the screen (the line dims but stays visible, as at level 7). Tapping the window or the line again closes it; tapping another spot moves it. Near the *now* end the window shows the bird post and the last few marks. Looking is never needed and never counted (the study's [decision 5](../deep-dives/subjects/deep-time.md#decisions-for-the-developer)); dragging a card closes the window first.

**Accounting** through `ctx.finish({ misses, hints })`, as at levels 2–7. Decision 5's "only an explicit Check counts" was written for the study's own evidence games; existing-game content keeps its host game's drop accounting, as Size Parade 18 keeps Size Parade's, so a drop outside a card's window is a miss here as a wrong gap is at levels 2–7, while the guess and the window stay free as decision 5 asks. Two smooth rounds at the top stay at 8; two struggling rounds step down to 7.

## Words (`voice.ts`)

- `deeptime.instruct`: "Hang each dinosaur where its dates go on the long line." The pet repeats it.
- `deeptime.ask`: "Did Tyrannosaurus live closer in time to Stegosaurus, or to today? What do you think?" and `deeptime.askChips`: "Stegosaurus" / "Today".
- `deeptime.card.*`: each name with its dates ("Iguanodon, 140 to 110 million years ago").
- `deeptime.nearer` / `deeptime.older`: "{name} lived {from} to {to} million years ago. That is nearer now than the {mark} mark." / "... older than the {mark} mark."
- `deeptime.answer`: "Tyrannosaurus lived closer to today than to Stegosaurus!" with `deeptime.guessed` ("You guessed it!") or `deeptime.surprise` ("A surprise, isn't it?").
- `deeptime.birds`: "Birds are dinosaurs too, the ones living today."
- `deeptime.window`: "A closer look." (once per round, on the first window).

No line says the dinosaurs died out. Device speech until the lines are rendered (a later Better voice item); "million" and the three names need a device listen before a phonics claim, but no reading skill is claimed here.

## Bands and levels

`PLANS` gains `{ level: 8, name: 'The long line', … }`. `LEVELS.school` becomes `{ min: 2, max: 8 }`; preschool and pre-K are unchanged, nothing is renumbered and no `order` is needed. `describeLevel(8)` returns the plan name; the how-to card's grown-up line adds "About 10 and up. Dates from the Natural History Museum." The land (Barnyard) is unchanged: the level is inside the existing game.

## Rule tests (`logic.test.ts`)

1. The answer holds at every edge: Stegosaurus's youngest date minus Tyrannosaurus's oldest exceeds Tyrannosaurus's oldest date.
2. Every card's hang point (its range middle) lies inside its own window and inside the interval; the three hang in true order.
3. At the landscape and upright layouts, every window is at least 100 units along the line, every card hit area at least 150, the question chips at least 140 × 100, and hung cards never overlap each other, the tray or the mark numbers.
4. The drop rule: inside the window hangs; on the line outside is a miss whose reason names the nearest numbered mark and the right side of it; off the band is free; the same side of the same mark again counts nothing.
5. Two misses on a card glow its window once; `hints` never exceeds the number of cards.
6. The window's 30-million-year span is clamped inside the interval and its bracket matches it.
7. `rangeFor(LEVELS, 'school')` includes 8; no other band does.
8. The ghost finger hangs all three cards without a miss.

## Ghost finger, how-to card, registration

`autotouch()` drags each waiting card to its hang point read from the plan, then leaves the question unanswered (the finish still plays). The how-to card at level 8 shows a card gliding to its place by the 150 mark. `npm run game-docs` regenerates the page's tables; its design notes gain a level 8 paragraph.

## Check tier

New interaction (a scaled line, windows, the close-up window and the ropes are new; the drag and peg are not): typecheck, the game's rule tests, one filtered scripted play of level 8 in portrait with one wrong drop and one hint, one portrait screenshot, and `fingerdemo` at 8. `npm run build` only if shared files change (the shared dinosaur drawings, if Size Parade 18 has landed). Record the second source per animal in the verification entry.

## Later

**Claimed 2026-12-05 (`agy/docs-timeline-trail-second-long-line`, docs only):** defining `timeline-trail` *A second long line* (`docs/definitions/timeline-trail-second-long-line.md`, updating `docs/definitions/deep-time-window.md`, `docs/deep-dives/subjects/deep-time.md`, `docs/README.md`, `docs/READY.md`, `docs/ready/next/`, and `docs/verification/`).

A second interval (a zoom from the whole of Earth's history down to this one, or one with a non-dinosaur recent anchor such as a woolly mammoth) needs its own definition and source check, and is where reframing could become the action and earn a separate game. Anything with people waits for the study's deferred human-history research.
