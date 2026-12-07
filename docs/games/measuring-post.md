# Measuring Post

<!-- generated: from src/games/measuring-post; edit the text below the end mark (npm run game-docs) -->

**ID:** `measuring-post` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** measurement, choose-a-tool, unit-size

| Band | Levels, easiest first |
| --- | --- |
| school | 1–4 |
| grown-up | 5–6 |

| Level | Plays like |
| --- | --- |
| 1 | Which tool? Pick the tool for how long, how heavy or how much |
| 2 | Whose unit was smaller? The same thing measured in big and little units |
| 3 | Measure them the same way: remeasure two things in one unit, then compare |
| 4 | How many little ones? One kilogram balances 1000 grams; fill the table |
| 5 | Mixed units: the biggest, and by how much |
| 6 | Together and left |

<!-- end generated -->

**Starts as:** pick the tool a friend's question needs (rope for how long, balance for how heavy, cup for how much), watch it measure in four little units and send the answer

**Grows into:** measure with a big and a little unit and tap who used the smaller; measure two objects in one common unit and compare; fill a kilograms-to-grams table from what the balance showed; grown-ups (level 5, [definition](../definitions/measuring-post-5.md)) tap the biggest of three things labelled in two metric units, then how much bigger it is than the smallest; grown-ups (level 6, [definition](../definitions/measuring-post-6.md)) add two amounts written in two units, then take a piece away, regrouping across the unit

## Design notes

*Levels 1–4 · [definition](../definitions/measuring-post.md) · measurement slices M3–M4.* Three friends at a post ask a question and she taps the tool that answers it: the rope (how long), the balance (how heavy) or the cup (how much). Level 1 "Which tool?": the ribbon is always the first question, then the parcel and the jug; the chosen tool measures in 4 little units while taps are inert, and she sends the answer with a paper plane. Level 2 "Whose unit was smaller?": after picking the tool, a strip shows one big unit equals two little ones, both friends measure (6 and 3 worms, 4 and 2 blocks, 6 and 3 cups), and she taps the friend whose units were smaller; the last task asks who used the bigger. A correct row sends automatically. Level 3 "Measure them the same way": three tasks (ribbon, parcel, jug; seeded order and sides). After the tool, she watches two friends' records in different units (3 big and 5 little worms, 2 big and 5 little blocks, 3 big and 6 little cups), then taps a big or little unit token to remeasure both. Big leaves the ribbon and parcel between marks: explained, no miss, little offered with a non-counting glow; big on the jugs is exact (3:3) and accepted. The raw records stay on the board, dimmed, beside the common-unit counts, both objects at one scale. Then three pads (left friend, two equal bars for "the same", right friend). Level 4 "How many little ones?": two tasks. One 1 kg weight balances four 250 g weights, grouped as 1000 g, then 2 kg against two groups; the table rows 1 kg = 1000 g and 2 kg = 2000 g fill as seen. She fills 3 kg = ? from 1000, 3000 or 4000 (seeded pad order), presses the tick (Check), then Send; the second task is 4 kg = ? from 2000, 4000 or 5000 with 3 kg already filled.

Rules (`src/games/measuring-post/logic.ts`, 23 rule tests): the tool must match the attribute asked; the larger count always belongs to the smaller unit; level 3 records are exact multiples or between marks as designed; level 4 totals are groups of 250 g. School band 1–4 (default 1).

Misses and help: a wrong tool (levels 1–4), a wrong row or a wrong comparison (level 3, hint naming the counts) or a wrong Check (level 4; repeating Check on the same wrong choice is not another miss) is a miss with a boing, a shake and a spoken reason ("The balance tells how heavy. We need how long."); after two misses on a task the useful control glows (counts as that step's hint). Help points and explains first (one hint per step: tool, answer; level 3 tool, little units, comparison; level 4 glows the right pad and names the groups, again chooses it, again points at Check); pressing again does the step. Changing a level-4 choice, or tapping the chosen pad again to take it back, is never a miss. Send is not a counted step. The speaker replays the question or result. Challenge `numbers`, music `STYLES.quiet`; touch demonstration on the how-to card. In Tinker Lab.

Deviations from the definition: a wrong tool does not animate measuring its own attribute.

**The lesson line never holds the next task (U7 fix batch 24, 2026-11-12).** At levels 2–3 a right row's `measure.right.*` or compare pad's `right3.*` starts and the next task follows the 0.8 s settle alone, the lesson playing over it. Its question waits for the line, Replay, the guide or her first tool tap (which says it and is not judged); Help drops it, its hint naming what is asked. The last task's line is heard out.

**What the guide repeats.** Each task's question (`measure.ask.*`, `measure.ask3.*`, `measure.kg.ask.3/4`) is an instruction, so the caption keeps it while she measures; the results and `measure.kg.watch` stay plain speech.

**Upright on a phone (2026-11-18).** Plays held upright at every level 1–4. The layout moved from the scene into a pure `layout.ts` (`postLayout(view, mode)` for the four modes: tool, rows, common, table; `BUTTON` and `TOOL_PAD` are its named sizes), tested over every level and every moment of a round that shows something to touch (`upright.test.ts`: three upright phone views, the captioned one and a short 375 × 601). Held upright (`view.upright`) Help, Replay and Send (level 4's Check sits where Send does) are in the bottom row, 94 units above the bottom edge, with the tool, unit, comparison and grams pads just above them and level 2's two answer rows stacked there, so every touch is within 410 units of the bottom edge (208 px of a 390 × 844 phone). The board sits 20 units above those controls and keeps its shape (no taller than 1.25 times its width, 0.9 at level 1, which shows one object), so a tall phone leaves empty room above the board, not between the board and the thumb. Before this the upright view stretched the 768 × 1024 plan and put the tool shelf about 267 px above the bottom edge. In the stacked board at levels 2 and 3 a line now separates the two friends' halves: each friend stood at the foot of its own half directly above the other friend's count badges, so one read as owning the other's counts. Sideways and an upright tablet keep their positions, pinned by exact-value tests.

**Level 6, Together and left (2026-12-03, grown-up band 5–6).** The scene is `together.ts` and the rules `together-logic.ts` (`together-logic.test.ts`), reusing level 5's `mixedLayout` (the upright test covers levels 5 and 6). Three friends (ribbons, parcels, jugs) each ask a Together (add two amounts across the unit, with a carry) and a Left (take a piece away after an exchange); the pads are normalized amounts and the wrong ones are the regrouping slips. Reading of the definition: the "+" and "−" marks are drawn as round badges in the gaps between cards, arrows into the middle "?" card for Together, and an arrow plus a minus badge for Left (joined thing, ?, used piece). A wrong pad is a miss with its spoken reason, two misses glow the answer, Help says the working then does the step. The `mp6.*` lines use device speech, so no clip render. The how-to card has a level 6 step and finish.
