# Two Tablets, level 3: a new tablet

**Built:** level 3 (grown-up), on top of [levels 1–2](two-tablets.md). Grown-ups now run 1–3. The case is `LEVEL_3` in `src/games/two-tablets/logic.ts`; the scene, controls and accounting are the same as levels 1–2.

## What changes

A new case with **new sounds and words**: *sun, set, cup, cake, star, fish, light, pan*, and the picture-words *sunset, cupcake, pancake, starfish, sunfish, starlight, sunlight*. Each case now carries its own eight sounds (`CaseDef.sounds`); levels 1–2 keep theirs.

- **Crib:** *sunset* and *cupcake*, so four signs are known and **four are unknown** (24 keys agree with the crib).
- **Group 1** has two unknown signs and still reads one way: *starfish* (*sunfish* needs the sun sign, *cupcake* the cup sign, both already used).
- **Group 2** reads one way from the crib: *pancake*.
- **Group 3** reads two ways from the crib alone (*starlight* and *starfish*) and one way, *starlight*, once group 1 has fixed the fish sign. It is the level's new idea: a reading that is possible on the first tablet can still be wrong for the whole message.

Reading all three groups leaves exactly the true key. The tests check every figure above against a brute-force filter of all 8! = 40,320 keys.

## Hints

Unchanged in kind. A group with no known sign that shares a sign with a group that reads one way points there ("Read the other group first"): group 3 points to group 1. A group with no known sign that reads one way by itself has its unreadable cards dimmed and then its picture glowed ("This picture fits every sign it could be"). Consistency checks can now take the groups already read (`keys`, `consistent`, `readings` accept them).

## Layout

Upright, the two crib words share one row and the three groups stand a little closer (pitch 114), with the key strip midway between the last group and the buttons; sideways, the three groups only just fit side by side, so they stand closer and the new tablet widens. Every target stays 100 units. The new word and sound lines use device speech until the Kokoro clips are rendered.
