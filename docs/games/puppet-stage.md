# Puppet Stage

<!-- generated: from src/games/puppet-stage; edit the text below the end mark (npm run game-docs) -->

**ID:** `puppet-stage` · **Land:** Music Mountain · **Ages:** lap–school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** pretend-play, listening, character-voices, acting-a-story

| Band | Levels, easiest first |
| --- | --- |
| lap | 1 |
| toddler | 1–2 |
| preschool | 2–3 |
| pre-K | 3–5 |
| school | 4–7 |

| Level | Plays like |
| --- | --- |
| 1 | Pop up: touch the floor and a puppet rises there, says hello and follows her finger; nothing counted |
| 2 | Make Bunny talk: tap the puppet the pet names (preschool: then the one with the tiny or big voice) |
| 3 | Say it like: tap the sleepy, tiny or big bubble to make the puppet say its line that way |
| 4 | One scene: bring the puppet up, walk it to the place on the card and bob it |
| 5 | Two scenes: act two cards in order |
| 6 | The whole show: act three cards for three friends, who react only to what she showed |
| 7 | Your way: act the whole show, picking the voice a card shows and any toy to pretend with |

<!-- end generated -->

**Starts as:** touch the stage floor and a stick puppet pops up there, says hello in its own voice and follows her finger; tap it and it talks or sings "la" (nothing counted; Bow after three pops or thirty seconds, and at lap the show bows by itself after six)

**Grows into:** levels 1–3: make the named puppet talk (Bunny, Bear, Duck or Cat; toddler by name, preschool two by name then two by voice, tiny or big), then say one line the sleepy, tiny or big way (a free try first, then four asks); levels 4–6 (pre-K 3–5, school 4–6): act a picture story card by bringing the right puppet up on the right mark and bobbing it (one scene, then two, then a three-card show for three friends who react only to what she showed, ending with The end); level 7 (school): the same show with a tray under the stage, where a card with a face asks her to pick the voice that fits (another voice is a miss) and a card with a dotted thing asks for any toy to pretend with. A tap on the other puppet or bubble is a miss, and the second miss on an ask glows the right one (one hint); the glow stays until the right tap, so every round reaches Bow and one sticker. Puppet voices are device-speech pitch and rate presets, never recorded; nothing is kept.

## Design notes

*lap–school (levels 1–6; lap plays 1, toddlers 1–2, preschool 2–3, pre-K 3–5, school 4–6) · after Puppet Pals and Peekaboo Barn's pop-up; [definition](../definitions/puppet-stage.md).* A little stage with a proscenium, side curtains, a floor and a front row of friends who clap. Four code-drawn stick puppets (Bunny, Bear, Duck, Cat) each have their own device-speech voice (pitch and rate presets through `ctx.sayIn`, never a rendered clip and never the pet's voice); the pet's instructions stay in the pet's voice. Music is silenced (`silenced(STYLES.hub)`).

Level 1, *Pop up* (lap and toddler): touch the floor and the nearest parked puppet rises there within a frame and says hello; while her finger stays down it follows, on release it bobs. Up to two stand at once (a third touch sends the longest-standing one down). Tapping a standing puppet bobs it and it talks again, then sings a pentatonic "la" on later taps. After three pops or thirty seconds Bow appears; at lap the show bows by itself after six pops. Nothing is counted at this level.

Level 2, *Make Bunny talk* (toddler and preschool): a seeded pair of puppets and four asks through the pet. Toddlers are asked by name; preschool gets two by name then two by voice ("Who has the tiny voice?"; voice pairs differ by at least 0.5 in base pitch, and each puppet says hello in turn first). A tap on the right puppet makes it talk and the front row claps.

Level 3, *Say it like* (preschool and pre-K): one puppet holds one of four authored lines and three bubbles (sleepy, tiny, big) say it three ways with a matching face and size. The first bubble tap is a free try; then four asks ("Say it the sleepy way"), each way at least once.

Misses and hints: at levels 2 and 3 a tap on the other puppet or bubble is a miss and the puppet says what was tapped ("I'm Bear!"); the second miss in a row on one ask glows the right one and counts one hint (at most one per ask). The glow stays until the right tap, so every round reaches Bow and one ordinary sticker, with help or without. Level 1 counts nothing. Nothing is kept.

Levels 4–6 (TP2, [definition](../definitions/puppet-stage-4-6.md); pre-K 3–5, school 4–6; skill `acting-a-story`): three authored picture story cards (a Knock knock, b The lost hat, c Surprise!), each with two places and two marks per place. Level 4, *One scene*: the pet reads one card; she brings the named puppet up on the right mark and bobs it, and it speaks its line while the front row claps. Level 5, *Two scenes*: two cards in order, a marquee card between. Level 6, *The whole show*: a live three-card premiere for three creature friends who react only to what she showed, ended by tapping The end (left of Bow, so both show after an early end; it stays until the cheer). Free bobs and early bobs speak the puppet's `ps.again.*` line. Misses: a wrong puppet or mark is free (the puppet just speaks, and three free tries on a scene bring the hint); a later card acted first (level 5) or The end tapped with scenes unticked (level 6) is a miss and the show goes on (corrected 2026-11-20 against `src/games/puppet-stage/index.ts`). Curtains close on The end only by setting state, so a tassel tap cannot leave them shut. The stand sits 80 from each curtain (the definition said 30, but a puppet on an outer mark was half hidden). Co-play: the how-to card's narrator-and-swap note; off-screen prek/school line. Browser suite `puppetstory`.

Level 7, *Your way* (TP2's voice and prop, [definition](../definitions/puppet-stage-7.md); school 4–7; built 2026-12-08): the level 6 show with one tray of three boxes that the open card fills: the three way bubbles (showing the voice card's puppet) for a card with a face, a wooden spoon, cardboard box and striped sock for a card with a dotted horse, hat or pillow, and nothing for a plain card. Each card has one voice, one prop and one plain scene (`ASKS7`); the pet reads the asking cards with `psway.card.*`. A bubble lights the choice and the open scene's puppet tries it ("Like this?"); a toy hops into its paw and it pretends ("This is my horse! Giddy-up!"). A voice scene bobbed in another voice is the one counted miss (she hears it, then the pet names the card's face), and the second glows the card's bubble; bobbing with no voice or no toy is uncounted and says what is needed; any toy ticks the prop scene. Every uncounted bob counts toward the third-try glow, and the early-end glow is the scene's one hint. Upright, the tray sits under the front row; sideways, on Bow's line left of The end (the definition's `h − 20 − 65` was a slip for Bow's centre; its stated figures match Bow's centre). The bubbles' and toys' art is drawn once per round and shown or hidden by the open card. Scripted play and `fingerdemo` at 7 in `puppetstory`. The pet's `psway.*` lines play as Kokoro clips since 2026-12-08 ([PR #3007](https://github.com/rjdunlap/neo/pull/3007)); the puppets' stay device speech in their own voices.

**A tap never waits for a puppet (U7 fix batch 5, 2026-11-12).** A free tap on a puppet or way speaks with input open; another tap cuts it and the puppet talks again, and a puppet's mouth stays open when its own next line cuts its last. Level 3's free first try leaves input open, and each bubble in it is another free try. A right answer's reply starts, the clap and a 0.3 s beat pass, and the next ask cuts it; the last ask's reply is heard out before the bow. The scene lines at levels 4–6 stay held.

**Plays upright on a phone (upright batch 11 onward, 2026-11-18).** Held upright the stage runs edge to edge (left 20, not 180), the curtains start at y=222 below the Home and help column, and the puppets are drawn at 0.72 (layout field `k`; a 140-unit puppet is 101 units, still a whole touch target). The layout owns the spacing `stand.apart` (160 × k), which `standAt`, `freeMark`, the places and the marks all read; before this the story levels 4–6 had two places' four marks 28 units apart on the 768-wide area (snap zones 14), and now marks are at least a puppet width apart with snap zones of at least 50. Sideways and an upright tablet keep their layout (k = 1, apart 160). `upright.test.ts` checks all six levels on five upright views.
