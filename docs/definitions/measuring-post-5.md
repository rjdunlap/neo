# Measuring Post, level 5: Mixed units (definition)

**Built:** 2026-11-29, grown-up band. Measuring Post now lists `school` (levels 1–4, unchanged) and `grownup` (level 5). The rules are in `src/games/measuring-post/mixed-logic.ts` (`mixedTask`, `mixedTasks`, `slips`, `misread`), the scene in `mixed.ts` (`MixedUnits`, chosen in `create` at level 5) and the layout in `layout.ts` (`mixedLayout`).

## Why this rung

Levels 1–4 build the ideas the [measurement study](../deep-dives/subjects/measurement-units.md) lists through upper school: the tool, unit size, one common unit before comparing, and a kilograms-to-grams table. The study's next step is comparing measurements given in different units by converting one. For a grown-up that is everyday arithmetic with traps: 0.85 kg against 1475 g, a recipe in litres against a jug in millilitres. The [Weights Case](weights-case.md) remains the separate grown-up weighing puzzle; this level does not use a balance.

## What you do

Three friends come in turn, one with ribbons (m and cm), one with parcels (kg and g) and one with jugs (L and mL), in a seeded order. Each brings three things labelled on cards.

1. **The biggest.** "Which is the longest one?" Tap a card.
2. **By how much.** The chosen card keeps a green ring and three pads appear: "How much longer than the shortest?" Tap the amount, written in the little unit.

The pictures are drawn the same size: the labels are the information.

## The tasks

`mixedTask` draws three amounts on the attribute's step (5 cm; 25 g; 25 mL) within its range (40–320 cm; 150–2600 g or mL), at least 15 % apart, and writes one or two of them in the big unit with at most two decimal places and never under a tenth of the big unit. It keeps a task only when the largest numeral as written is not the biggest amount, so reading numbers without units always goes wrong.

The wrong pads are slips, in this order, then near misses (a tenth or a half of the big unit away):

- a decimal misread as little units (1.2 kg as 1 kg 2 g);
- the numerals taken away as written, when that is a whole number;
- the biggest less the middle thing instead of the smallest.

Over 1200 seeded tasks more than nine in ten offer a real slip.

## Misses and help

- A wrong card or pad is one miss with a boing. A wrong card says what it is in the little unit ("1.15 metres is 115 centimetres. Is that the most?"); a wrong pad says both amounts in the little unit.
- Two misses on a step glow the answer (that step's hint). Help says all the amounts in one unit, or the subtraction to do, and glows the answer (one hint a step); pressed again it does the step.
- Replay repeats the question.

## Screen

Upright, everything is placed up from the bottom edge: Help and Replay in the bottom row, the difference pads (200 × 110) above them and the cards (220 × 250) above the pads, with the question over the cards. The smallest target is Help or Replay at 100 units, 50.8 CSS pixels on a 390 × 844 phone ([thumb table](phone-portrait.md)), as at levels 1–4.

## Words

New lines use the `mp5.` prefix (device speech until clips are rendered): `instruct`, `ask.pick`, `ask.diff`, `wrong.pick`, `right.pick`, `wrong.diff`, `right.diff`, `help.pick`, `help.diff`, `done`. The how-to card has a level 5 step and finish.

## Checks

`mixed-logic.test.ts` (400 seeded rounds), `upright.test.ts` (level 5 at five upright views), `grownup-thumbs`, `MEASURING_LEVELS=5 BROWSER_SUITE=measuringpost` on a 390 × 844 touch phone, and `fingerdemo` at level 5.
