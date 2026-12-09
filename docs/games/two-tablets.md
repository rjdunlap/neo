# Two Tablets

<!-- generated: from src/games/two-tablets; edit the text below the end mark (npm run game-docs) -->

**ID:** `two-tablets` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** deduction, pattern recognition

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1, 2, 3, 6, 4, 5 |

| Level | Plays like |
| --- | --- |
| 1 | Find the missing sound: match signs to sounds from the first tablet and read one group |
| 2 | Two unknown signs: read one group to learn a sign, then use it on the next |
| 3 | A new tablet: new signs and words, four unknown; one reading unlocks another |
| 4 | Follow the trail: each reading uses up a sound the next group needed |
| 5 | A fresh tablet: a new message each round from words you have met; it reads only as a chain |
| 6 | Another fresh tablet: a new message each round; one first reading unlocks the rest |

<!-- end generated -->

**Starts as:** A scribe left two tablets: a line of picture-words with the island signs written under each, and a new line of signs nobody has read. She taps the first tablet's signs to drop their sounds into the key strip, finds the one sound the first tablet has not used, and reads one group of new signs by choosing the picture it spells. The learning is cross-referencing and elimination: a sign carries one sound and a sound sits in one sign.

**Grows into:** Level 2 leaves two signs unknown on both lines; reading the first group teaches a sign the second group needs. Level 3 (*A new tablet*) brings new sounds and words, four unknown signs and three groups; one group reads two ways from the first tablet alone and one way once another group is read ([definition](../definitions/two-tablets-3.md)). Level 4 (*Follow the trail*) is a third case (*snowman*, *handbag* on the first tablet) whose three groups read only as a chain: each reading uses up a sound the next group needs, so the sign that gives it away was learned from her own reading ([definition](../definitions/two-tablets-4.md)). Level 5 (*A fresh tablet*) deals a seeded case each round from a bank of 6,670 three-step chain cases on the words already met (18 skeletons, one picked uniformly, then a case, then the group order); no new pictures, voice lines or hint change, and `logic5.test.ts` checks the rules on every case ([definition](../definitions/two-tablets-seeded.md)). Level 6 (*Another fresh tablet*) sits between levels 3 and 4 on the ladder (`order: [1, 2, 3, 6, 4, 5]`, so saved levels keep their meaning): a seeded case each round from 10,848 two-step cases on 23 skeletons, where one or two groups read from the first tablet and unlock the rest, with at least two traps. Show me now waits on another group only when that group holds a first-tablet sign, which ends a loop where two such groups pointed at each other; levels 1–5 give exactly the hints they gave before ([definition](../definitions/two-tablets-seeded-two-step.md)).

## Design notes

- Definition: [two-tablets](../definitions/two-tablets.md). A separate Lantern Lake puzzle for grown-ups, not River Tablets level 9. The sign shapes are invented, never real cuneiform or hieroglyphs. The rules (crib, solver `keys`, `consistent`, `readings`, `judge`, `readingHint`) are in `logic.ts` and are proved by an exhaustive count over all 40,320 sign-to-sound assignments: level 1's crib leaves one, level 2's leaves two, and every group has exactly one readable picture.
- A miss is a Read it press where a group's chosen picture is not the one its signs spell; one press with two wrong groups is one miss, and a wrong group goes back to unchosen. Looking up signs and pictures, choosing, Undo and Restart are free. Two misses on a group glow Show me. Show me counts one hint each press: first it dims a picture that cannot be it, then it glows the first-tablet sign that gives the answer away (or, for a group with no known sign yet, the other group to read first). Level 4 adds a `used` hint: it dims a trap a reading has ruled out, then glows the sign (in a group already read) that already carries the sound. Show me routing (`hintTarget`) keeps helping the group an "other" hint pointed to until it is read, which also ends level 3's repeated "read the other group first" dead end; levels 1–2 hints are pinned unchanged by `hints-1-2.fixture.ts`, and level 3's third group changes deliberately.
- Layout is `tabletsLayout` (pure, upright-ready, checked at the phone views). The key strip is display only; its cells are smaller than a target.
- The ghost finger never reads wrongly: the wrong reading and the hint are exercised by the `twotablets` browser suite instead.
- No couch play, no save field and no kept creation; one sticker as for every game.
- Level 4 as built: a lagging group other than the first unread cannot arise in real play (every Read judges all unread groups, so unread groups share one miss count); `logic4.test.ts` still walks the lagging cases through `hintTarget`.
