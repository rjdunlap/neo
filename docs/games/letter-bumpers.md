# Letter Bumpers

<!-- generated: from src/games/letter-bumpers; edit the text below the end mark (npm run game-docs) -->

**ID:** `letter-bumpers` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling three-letter words, finding words that share an ending, aiming a bank shot for a letter you need, choosing which of two words to finish

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4–5 |

| Level | Plays like |
| --- | --- |
| 1 | Catch the letters of a word, with the whole path shown |
| 2 | Bank shots: the guide shows only the first bump |
| 3 | A word family: catch first letters that make two words |
| 4 | Two signs: finish either one |
| 5 | Two signs, each needing a bank off a bumper |

<!-- end generated -->

**Starts as:** a little pinball table with round letter bumpers on green felt, three wide launch pads along the bottom and a catch tray across the top showing SUN faintly. She taps a pad to move the marble there, tilts the aim with the arrows while a dotted line shows the whole path and the letters it will bump, then taps Shoot. The marble rolls, banks off bumpers and walls with a chime at each bump, and the letters SUN needs drop into the tray; a full tray lights the sign.

**Grows into:** three levels at school, two tables each: a word whose letters stand straight above the pads, with the whole path shown (1); a word whose letters stand behind decoy bumpers, with the dotted line showing only the first bump, so she plans the bank off it (2); and a word family, where the tray shows ?UG or ?AT and she catches first letters that make two different words, with some letters that make no word (3). The grown-up rung puts two signs in the tray, such as FOX or DOG, and spelling either one ends the round: the letters only one sign needs lie on different shots from the other's, so she picks a sign and plans for it (4); at level 5 each sign also has a letter that only a bank off another bumper reaches.

## Design notes

- The fourth of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)), after Word Hop. The question for the phone playtest is whether players plan a shot for a letter they need, and whether the pause before Shoot gives them time to decide.
- Shots are traced exactly in `logic.ts` (`traceShot`): straight runs that reflect off round bumpers, the side walls and the top of the field. The marble bumps at most two bumpers, then rolls straight home, so a shot stays short and readable and the dotted line is exactly what happens. No physics library.
- Words come from the reviewed everyday list (`src/content/everyday-words.ts`); a family accepts any first letter that makes a reviewed word with the ending, and each word once.
- A shot that brings nothing new to the tray is one miss, with a boing and a spoken note of what it bumped and what the word still needs; every second miss lights the next helpful touch (pad, tilt or Shoot) and counts a hint (`progress/coach.ts`). Moving the pad and tilting are free. Show a hint counts one.
- Letters the word still needs are blue bumpers, the others purple; at the family level every bumper is purple, so the reading is hers.
- Tests check that every needed letter can be caught, that no one shot catches a whole word, that at levels 2 and 3 a straight-up shot never catches what the word needs, that the hint leads to the end with no misses, and that the pads and buttons fit and stay clear of Home and the guide on upright phones, an upright iPad and sideways screens.
- Lines use the unrendered `letter-bumpers.*` prefix and stay on device speech; words are passed in lower case and letters as capitals.
- Two signs (levels 4–5): a caught letter drops into every sign that still wants it, so a letter both signs share fills both. No shot catches a letter only one sign needs together with a letter only the other needs, and a straight-up shot catches at most one sign letter. A shot that brings nothing to either sign is the miss, and the spoken note names what each sign still needs. The hint keeps to the sign nearer done (the first on a tie), so following it finishes one sign rather than wandering. If one shot finishes both (the shared letter caught last), both light and both words are spoken. Tests check every one of these on every table, that a player who chose either sign can finish it, and that each level 5 sign has a letter that is only ever the second bump.
- The grown-up rung keeps the school table and controls; the tilt arrows are its smallest target on an upright phone (120 units, 60.9 px).
- Left for later: a picture beside the word.
