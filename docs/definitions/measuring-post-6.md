# Measuring Post, level 6: Together and left (definition)

**Built:** level 6 (grown-up `grownup` 5–6); the rules are in `src/games/measuring-post/together-logic.ts`, the scene in `together.ts`, and there is no further level to build.

**Defined:** 2026-12-03, grown-up band. Level 6 is the second grown-up rung, after [level 5](measuring-post-5.md) *Mixed units*. The build makes the `grownup` range 5–6.

## Why this rung

Level 5 compares amounts written in different metric units and takes one from another in the little unit. The [measurement study](../deep-dives/subjects/measurement-units.md)'s next step for older players is a finite *delivery* case that needs two conversions. For a grown-up, the everyday form of that is adding and taking away amounts written in two units at once: 1 m 40 cm of ribbon and 85 cm more, or 2 kg 350 g of flour with 900 g used. The trap is regrouping across the unit. People forget the metre that 125 cm holds, or they take 40 from 85 instead of exchanging a metre.

## What you do

Three friends come in turn, in a seeded order: one with ribbons (m and cm), one with parcels (kg and g) and one with jugs (L and mL). Each friend asks two questions, so a round has six answers, as level 5's round does.

1. **Together.** The friend brings two things. "How long are they together?" ("How heavy…", "How much…"). The two things' cards sit in the outer slots, and a joined card in the middle reads "?". She taps one of three pads, and the joined card takes the answer.
2. **Left.** The friend uses a piece of the joined thing: a length cut for a kite tail, a bag taken out for a cake, or a cup poured for tea. The joined card moves to the left slot and the piece's card goes in the right slot. "How much is left?" The middle card reads "?". She taps one of three pads.

The second question builds on the first answer, which is why the task counts as a delivery case with two conversions. The pictures are drawn at one size, as at level 5. The labels carry the information.

## The tasks

`togetherTask(attribute, rng)` returns the task, or `null` for an unfair draw, as `mixedTask` does. It reuses `METRIC`, extended with a singular spoken form (see Words).

- **Written form.** Every amount is written in two parts, the big unit and then the little unit ("1 m 40 cm", "2 kg 350 g"). A part that would be zero is left out, so 85 cm is written "85 cm" and never "0 m 85 cm". Decimals are not used here, because level 5 already practises them.
- **Together.** The first thing has a big part of 1–2 and a little part. The second thing is written in the little unit alone or in both units (seeded). Little parts lie on the attribute's step: 5 cm for length, and 25 g or 25 mL for mass and capacity. Neither little part is zero. **The little parts always add to at least one big unit**, so every Together question needs a carry. The total is below 5 big units.
- **Left.** The piece is smaller than the total. Its little part is **always larger than the total's little part**, so every Left question needs an exchange. Its big part is 0 or 1. What is left is at least one big unit and has a little part that is not zero.
- **Pads.** Each step has three pads: the answer and two wrong amounts, in seeded order. **Every pad is written in the normalized form, with the little part strictly between 0 and one big unit.** An unregrouped amount that is actually correct, such as "1 m 125 cm", therefore never appears as a wrong pad. The pads are three different positive amounts.

The wrong pads are slips, in this order. Then come near misses, one step of the little unit times two (10 cm, 50 g or 50 mL) away, used only to fill a third pad.

- **Together:** the carry is dropped. 1 m 40 cm + 85 cm gives "1 m 25 cm".
- **Together:** the carry is counted twice, one big unit too many (1 m 40 cm + 85 cm gives "3 m 25 cm"). This is the usual over-correction once a carry is noticed.
- **Left:** the smaller little part is taken from the larger one. 2 m 25 cm − 85 cm gives "2 m 60 cm" (85 − 25 = 60, big parts taken away as written).
- **Left:** the metre is exchanged but the big part is not reduced. 2 m 25 cm − 85 cm gives "2 m 40 cm".

A slip is used only if it is positive, normalized and different from the answer and the other pads. Over 1200 seeded tasks per attribute, more than nine in ten steps must offer at least one real slip. That is level 5's target, and it is a test.

## Misses and help

- A wrong pad is one miss with a boing. The spoken reason works in the little unit. For Together: "40 and 85 centimetres make 125 centimetres. That is one more metre." For Left: "25 centimetres is too few to take 85 away. Change one metre into 100 centimetres first."
- Two misses on a step glow the answer, which counts as that step's hint.
- Help first says the working and glows the answer, one hint a step. For Together: "40 and 85 centimetres make 125: one metre and 25 centimetres." For Left: "2 metres 25 is 1 metre 125 centimetres. Take away 85." Pressed again, Help does the step.
- Replay repeats the question. The six steps are counted separately, so a struggling round is about two misses or one hint per friend, the same shape as level 5's accounting.

## Screen

Use level 5's `mixedLayout` unchanged: three card slots, three pads, and Help and Replay in the bottom row, placed up from the bottom edge when upright. The middle slot holds the joined or left card, with a "+" or "−" mark between the slots. Labels are longer than level 5's ("3 kg 250 g" is ten characters), so **the build checks that every label fits a 220-wide card and a 200 × 110 pad** at the font size level 5 uses on a 390 × 844 phone. Where a label does not fit, it wraps to two lines (big part over little part) rather than shrinking. `upright.test.ts` gains level 6 at the same five upright views. The smallest target stays Help or Replay at 100 units.

## Words

New lines use the `mp6.` prefix. `mp6` (like `mp5`) is not among the rendered-clip prefixes in `scripts/voice-clips/clips.mjs`, so these lines use device speech and need no clip render:

- `instruct`
- `ask.join` (with `{how}`: "How long", "How heavy", "How much")
- `ask.left` (with `{piece}` and `{use}`)
- `wrong.join`
- `wrong.left`
- `right.join`
- `right.left`
- `help.join`
- `help.left`
- `done`

`MetricUnit` gains `one` (metre, kilogram, litre, centimetre, gram, millilitre). A spoken amount says "1 metre 40 centimetres", never "1 metres". The how-to card gets a level 6 step ("Add the two, then take the piece away: tap how much.") and a finish line ("The round ends when the third friend's piece is taken."). Run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts` change.

## Wiring

- `LEVELS.grownup` becomes `{ min: 5, max: 6 }`.
- `describeLevel(6)` returns *Together and left*.
- `create` chooses the level 6 scene for `ctx.level === 6`, in a new `together.ts` beside `mixed.ts`. The two scenes share card and pad drawing where it fits, but do not grow `mixed.ts`.
- The rules live in a new `together-logic.ts` (`togetherTask`, `togetherTasks`, `written2`, `joinSlips`, `leftSlips`).
- `autotouch()` covers level 6 and never taps a slip on purpose.

## Departures from the queued line

The queued line named lengths and masses. Capacity is added as the third friend, so the round keeps level 5's three friends and six answers, and every `METRIC` pair is used.

## Checks for the build

Tier: new levels on an existing interaction (tapping pads).

- `together-logic.test.ts`: 1200 seeded tasks per attribute. Every Together carries and every Left exchanges. Answers are correct. Pads are distinct, positive and normalized, with no zero part written. The left amount is at least one big unit. The slip rate exceeds nine in ten.
- `upright.test.ts` at level 6.
- `grownup-thumbs`.
- One browser play, `MEASURING_LEVELS=6 BROWSER_SUITE=measuringpost`, on a 390 × 844 touch phone.
- `fingerdemo` at level 6.
