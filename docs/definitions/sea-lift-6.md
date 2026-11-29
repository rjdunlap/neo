# Sea Lift, level 6: The ride log (definition)

**Built:** 2026-11-29, grown-up band. Sea Lift now lists `school` (levels 1–5, unchanged) and `grownup` (level 6). The rules are in `src/games/sea-lift/logic.ts` (`level6`, `fairLog`, `legStops`, `crossings`, `answerOf`, and `legs` and `back` on a ride); the scene is the same shaft.

## Why this rung

Levels 1–5 read one move at a time: up or down from the water, one ride through it, order, distance, opposites. A grown-up keeps a running signed total: up five, down eight, up six, down four. The last two friends turn it round. They stand where the log ended and ask where they got on, so the legs have to be undone in reverse.

## What you do

A friend's card shows the question ("Where do I end up?" or "Where did I get on?"), the friend, and the log as a column of legs: an orange up arrow or a blue down arrow with its number of stops. The friend says the log aloud. Tap a landing.

- Friends 1–3: the lift waits at the start; tap where the friend ends up. The first two logs have three legs, the third has four.
- Friends 4–5: the lift waits where the log ended; tap where the friend got on. Both logs have four legs.

## The logs

`level6` draws a start of 1–5 stops above or below the water, then legs of 1–8 stops that alternate up and down. A log is kept only when `fairLog` passes:

- every stop on the way stays between five above and five below;
- the lift never stops at the water before the end;
- the log crosses the water at least twice;
- the end is not the start, and not the start plus the legs with their directions dropped.

No two friends in a row share an answer. A sea friend shows below the water and a land friend above, where the friend is first seen. The first round is authored for the how-to card.

## Misses and help

- A wrong stop is one miss. The lift rides there, the friend repeats the log, and the lift goes back to the friend.
- Two misses glow the right stop (one hint). A third sends the lift there by itself, counting aloud, as at levels 1–3 and 5.
- The stop the lift is at is free. Tapping the card replays the ask.

## Screen

The upright shaft. Landings are 110 units high (55.9 CSS pixels on a 390 × 844 phone, [thumb table](phone-portrait.md)), and the card is 300 × 220.

## Words

New lines use the `sealift6.` prefix (device speech until clips are rendered): `instruct`, `ask.end`, `ask.back`, `miss.end`, `miss.back`, `got-on`. The how-to card has a level 6 step and note.

## Checks

`logic.test.ts` ("level 6, the ride log"), `grownup-thumbs`, `SEALIFT_LEVELS=6 BROWSER_SUITE=sealift` on a 390 × 844 touch phone, and `fingerdemo` at level 6.
