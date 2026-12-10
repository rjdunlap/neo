# Workshop Detective

<!-- generated: from src/games/workshop-detective; edit the text below the end mark (npm run game-docs) -->

**ID:** `workshop-detective` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** deciding what two records can show, choosing a test that tells two explanations apart, claiming only what the records support, whether a finding from one lamp holds in every lamp on the bench, telling whether one lever or both together set the light

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–5 |

| Level | Plays like |
| --- | --- |
| 1 | Two notes, one bench lamp: find the test that tells them apart |
| 2 | Three notes, three levers: one test rules a note out, a second tells the last two apart |
| 3 | Two levers joined: decide when no test can tell the notes apart |
| 4 | Three lamps on the bench: does one lamp's finding hold in every lamp? |
| 5 | Two levers together: test whether one lever sets the light, or both work together |

<!-- end generated -->

**Starts as:** mark two notes about a made-up bench lamp against two records, then try the lever setting that tells them apart.

**Grows into:** level 2 (grown-up), the three-note case: three levers, where one test can rule out one note and leave two, so a second test tells those apart ([definition](../definitions/workshop-detective-2.md)); level 3 (grown-up), *We cannot tell*: on some lamps a wooden peg joins two neighbouring levers so they move together, and when only the joined pair still fits, only pressing **We cannot tell** closes the case ([definition](../definitions/workshop-detective-3.md)); level 4 (grown-up), *Every lamp?* ([definition](../definitions/workshop-detective-4.md), built 2026-12-09): three lamps on the bench, lamp 1's finding, and *Every lamp* or *Not every lamp* judged on which lamps have a deciding record; and level 5 (grown-up), *Two levers together* ([definition](../definitions/workshop-detective-5.md), built 2026-12-09): two freely moving levers with four candidate notes (*[P] lever*, *[Q] lever*, *Both up*, *Either up*), where one mixed test rules out two notes and leaves two, so both mixed tests are required to decide. See [the definition](../definitions/workshop-detective.md).

## Design notes

Built from [the definition](../definitions/workshop-detective.md); rules are in `src/games/workshop-detective/logic.ts`, the scene in `index.ts`.

- **The lamp is invented and labelled so** ("A made-up lamp. It follows its own rule."). Two lever pairs (shell/feather, star/moon) and four shades are drawn from the seed; the look fixes which note is true, so a lamp that looks the same always follows the same rule, and each note is true in eight of the sixteen looks.
- **The opening Check comes first.** The levers stay latched until a Check passes with both notes marked fits (the records cannot decide). A tap on a latched lever wiggles it and says "Check the notes first.", free.
- **Misses.** One per distinct wrong mark set within a record state (undecided or decided). The same marks again replay the explanation, free; the first separating try changes the state, so the same marks can count once more. An incomplete Check, lever flips, tries, repeats and card taps are free.
- **Hints.** The second counted miss gives an assisted hint; Help asks at any time, each new hint counts once and a repeat is free. The walk is at most three hints: light the opening records with both predictions, then the fixed separating setup (first lever up, second down), then the first separating record and the note it rules out. The hint names the true note only with a record that shows it. The assisted hint is owed once per round, so it is given even when a touch cuts the explanation short.
- **The caption is fuller than the speech.** Speech plays the lines in sequence; the caption carries the whole working with the record number in it, as the definition asks.
- **Completion.** The right Check once a separating record exists closes the case, finishes through the shell with the round's misses and hints, and gives one sticker, with help or without.
- **Upright phone.** A layout test keeps every target at least 64 units (the levers and Try it keep 100), and the strip, bench, notes and buttons fit above the caption at 390 x 625 with the guide showing. The browser suite `workshopdetective` runs in a touch context.
- **Model wording** (tag, instruction, closing line, grown-ups' wording) was checked against reputable sources: see [Q6 in the inquiry study](../deep-dives/subjects/inquiry.md#build-slices-in-order).
