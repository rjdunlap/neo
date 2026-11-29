# Splish Splash

<!-- generated: from src/games/splish-splash; edit the text below the end mark (npm run game-docs) -->

**ID:** `splish-splash` · **Land:** Cozy Village · **Ages:** lap–pre-K · **Challenge:** hands · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** fine-motor, body-parts

| Band | Levels, easiest first |
| --- | --- |
| lap | 9, 1, 2 |
| toddler | 1, 2, 10, 3, 4 |
| preschool | 3–7 |
| pre-K | 5, 6, 11, 7, 8, 12 |

| Level | Plays like |
| --- | --- |
| 1 | Scrub all the mess off |
| 2 | Scrub all the mess off |
| 3 | Wash one body part at a time: tummy, ears, head |
| 4 | Wash one body part at a time: tummy, ears, head, cheeks |
| 5 | Wash 4 body parts in a different order each round |
| 6 | Wash 5 body parts in a different order each round |
| 7 | Two body parts at once: "wash my ears and my nose" |
| 8 | Two-step directions in order: "first your nose, then your ears" |
| 9 | Pat anywhere: each touch washes a bit of the mess off, nothing to aim |
| 10 | Wash one body part at a time, shown with a sparkle as it is named: tummy, ears, head |
| 11 | Find the body part by what it does: "wash what we hear with" |
| 12 | Three-step directions in order, with a picture card: "first your ears, then your nose, then your tummy" |

<!-- end generated -->

**Starts as:** scrub mud off the pet

**Grows into:** pat anywhere and the nearest mud patch comes off (lap starts here), then scrub, named body parts in a shuffled order, parts asked by what they do ("wash what we hear with"), two at once, "first … then …", then three steps in order from a picture card

## Design notes

Scrub mud off the pet; eleven levels. Level 9, *Pat the bubbles*, is the lap entry and is placed first (`order` [9, 1, 2], `entryLevels` [9]): any touch anywhere is a splash that takes a third off the nearest of four mud patches (tummy, head, two cheeks; at most 12 pats), with no misses or hints, and a patch sparkles after six idle seconds (an invitation, not a hint). Level 10, *This one!* (2026-11-23), is the toddler bridge between levels 2 and 3 (toddler `order` [1, 2, 10, 3, 4], `entryLevels` [9, 10], so a carried level 10 never reads as the top of a band without it): level 3's questions (tummy, ears, head, or what the bather has of them), each asked part sparkling once (a 1.4 s rise and fade) as it is named and again when the duck repeats the request. The sparkle shows the answer, so a wrong part giggles and repeats the request but counts no miss and no hint (`countsMisses`); the seven-second free glow still applies; her own pet always bathes (no friends, since it plays before level 3). The rest grow into named body parts in a shuffled order, two at once, then "first … then …". Washing the wrong part just makes the pet giggle and repeats the request; a finger that is still within reach of a patch it scrubbed in the same touch is not told off for brushing a neighbor on the way (the ears reach into the head's patch), but sliding on to another part still is. Levels 1–2 scrub with a palm-sized brush (1.6 times the usual reach, also used by the bot). Free levels 1–2 and the pat level name each part at its first touch ("My cheeks!", once per round, at least 2.5 s apart, never over the opening instruction) and as it goes clean ("Clean tummy!", except the last part, which has the finale's "Squeaky clean!"); parts levels 3–8 say "Clean ears!" before the next question. Wrong touches on a pair say "Those are my cheeks!". On levels 1–2, after 8 s with no touch the next muddy splotch sparkles and the pet wiggles (never a hint). On the parts levels (3–8) the glow on the asked-for splotches after seven seconds with no progress is free and counts nothing, so a toddler who pauses is not stepped down; the second miss on one question lights the glow and counts that question's one hint (at most one per question; misses are at most one every four seconds). Lines take whole phrases from a word-and-plural table, so a pair reads "Wash my ears and my nose!". Foam and toys (visual only, no rule change): a white foam puff stays where the brush has been (at least 0.7 brush reaches apart, at most 24 per splotch; pats lather too); the shower pops the foam top to bottom and the pet shakes dry for 0.8 s with droplets. A second rim toy (boat, fish or whale by seed, 112 units across, on the left rim) squeaks and bobs on tap and says its name at most every 2.5 s; its tap circle never overlaps the duck or any splotch's scrub reach, and the duck remains the instruction replay. Rooms and messes (visual and opening words only): each round draws a bathroom (mud), garden (dark mud with grass specks, a paddling pool, fence, sun, hose), beach (damp sand, sea edge, bucket and shell), art room (paint from the six rainbow shades, an easel) or kitchen (berry jam with chocolate crumbs, checked tiles, a cake) from the seed, and the opening lines say what the mess is ("muddy", "sandy", "covered in paint", "sticky with jam"). Paint shades are filtered per pet colour so a paint never matches the pet it lands on (redmean distance at least 130 against each swatch's fill and light; every pet colour keeps at least three paints).

Level 11, *What do we hear with?* (2026-11-24), is the pre-K clue level, placed between 6 and 7 (pre-K `order` [5, 6, 11, 7, 8], max 11; by judgment, since the dive calls it easier than 8). Plan field `clues`: shuffled parts (tummy, ears, head, cheeks, nose) each asked by what it is for, never by its word (`CLUES` in `logic.ts`: ears "what we hear with", nose "what we smell with", tummy "where our dinner goes", head "where a hat sits", cheeks "what goes pink when we giggle"). A wrong part is one miss and the voice says what that part is for (`bath.clueno`, "We smell with it.") and repeats the clue; the second miss on a question glows the right part and counts its one hint, as on the naming levels. Lines `bath.clue`, `bath.clueno`, `bath.cluenos`; the bot is the existing `nextToScrub`. Friends bathe here as on levels 3–8.

Level 12, *The picture card* (2026-11-28), is the pre-K three-step level, placed last (pre-K `order` [5, 6, 11, 7, 8, 12], max 12). Plan fields `ordered` and `card`: the five parts are shuffled and the round keeps the first three (`dealCard`, `CARD_STEPS`; two on the river and glider, which are asked only for tummy and head), so only those are muddy. A card along the top shows one numbered picture per step: a still copy of whoever is in the tub with a red ring riding that part, so each ring sits on its part on every species and friend. The step to wash now sits on a yellow backing card (not a yellow outline, which the paper art pass would redraw in the card's own grey), and each picture ticks as its part goes clean. The pet says all three in one breath (`bath.three`, "First wash my ears, then my nose, then my tummy!"); a tap on a picture or the duck repeats it. Reaching a part further along the card first is one miss and says the step to wash now and the one after it (`bath.first`, through `tooSoon`, which level 8 now shares); any other part names only the current step. Each step is its own question for the free seven-second glow and the two-miss hint, so a round can count up to three hints. Pictures are 120 units across, 162 on a screen taller than wide, kept clear of the home and help buttons. The bot is the existing `nextToScrub`.

Friends in the tub: on naming levels 3–8, about a quarter of rounds (`FRIEND_SHARE` 0.25), one of seven friends (pig, duck, dog, cow, bear, bunny, cat) bathes in place of her pet; never on levels 1–2, the pat level 9 or *This one!* (level 10). `FriendBather` (`friend.ts`) wraps the friend's own drawing with splotches read from its drawn parts (`FRIEND` in `logic.ts`; ears only where they show outside the body) and its own words where a part word would be false: the duck's wings and bill for ears and nose, the cat's and bunny's whiskers for cheeks, the pig's snout. The cow has a muzzle and no belly, so it is asked only for head, ears and nose. Each makes its sound (oink, quack, woof, moo, growl, hop, meow) and says "Look who is in the tub! The pig is muddy!" (its own name and mess); the greeting counts as part of the first question. Mud and damp sand do not read on the brown dog and bear, so they bathe only in the garden, art room and kitchen (`roomsFor`); pets keep every room. The how-to card does not mention friends.

Per species (RW05 slice 2b): the mud rides each part of the companion rig. The sprout is asked for tummy, head, cheeks and ears with smaller splotches (its nose is never asked: it lies inside a cheek's and an ear's reach); the side-on river and glider are asked for tummy and head only, so their levels 3-8 hold two parts and level 7 is one paired ask with no wrong part to touch.
