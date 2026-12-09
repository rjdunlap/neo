# Photo Safari level 21: Night Garden (definition)

**Built:** level 21; nothing further to build from this definition (read “Left for later” for the parts not built).

**Status:** defined 2026-12-05; **built 2026-12-05** (level 21 in `logic.ts` and `night.ts`; tests in `garden.test.ts`). What is left is under “Left for later”.

*Game `photo-safari` · toddler, preschool and pre-K · the cast swap left for later by [Night Safari](night-safari.md#left-for-later) (level 18), from the [zoo-animals study's Night Garden kit](../deep-dives/subjects/zoo-animals.md#habitat-kits-order-lands-and-cast-swaps) and its slice [Z5](../deep-dives/subjects/zoo-animals.md#build-slices-in-order) ("swap the cast in Photo Safari … owl, bat, fireflies"). Only Photo Safari's half of Z5 is defined here; dressing Rainbow Meadow and Peekaboo Barn's swap stay with the study.*

**Fun action and purpose.** The meadow is dark again, as in level 18, but this time the night has its own friends: an **owl** on a stump, a **bat** with its wings out, and a little **cloud of fireflies** glowing. The pet asks for one ("Take a picture of the owl!"), she taps it, the camera clicks and the polaroid flies to the album, exactly as levels 2 and 18 do. The last photo asks for **the friend who is asleep**: one of the meadow friends has curled up in the grass among the night friends, eyes shut. The purpose is naming three new friends, and reading a picture for *awake* and *asleep* (level 12's "Who is sleeping?" in the dark). Nothing is said about why these friends are up at night: the pictures show it, and no fact about a kind of animal is spoken.

## Overlap and identity

Checked against `origin/main` at `eb912622b` (`logic.ts`, `night.ts`, `LEVELS`, `docs/games/photo-safari.md`, [Night Safari](night-safari.md), the zoo-animals study and `src/art/animals.ts`).

- **Level 18, Night Safari,** is the same scene and the same ask-and-snap with sky things. Level 21 reuses its night backdrop, specks, album and flash; only the cast and round 4 change. It is a level on the existing interaction, not a new game.
- **Level 2** names a meadow animal among three in daylight; **level 12** asks "Who is sleeping?" among meadow friends doing different things. Level 21's round 4 is level 12's idea with one sleeper among two wakeful night friends, so a toddler who has played 12 already knows the picture to look for (eyes shut, curled).
- **Owl Walk** owns the owl's walking puzzle and **Who Am I?** owns the bat's traits (level 4's surprise rounds). Level 21 draws the same friends (`owlArt`, `batArt` from `src/art/animals.ts`) and asks only for their names; it repeats no trait claim from Who Am I?.
- **Frog Hop** and **Lantern Lake** draw fireflies as scenery; here a small cluster of them is one tappable thing.

## Bands and level ID

The next free ID is **21** (levels 1–20 are built). It is appended after level 18 in three band orders, so no saved level or pin is renumbered:

| Band | Order after this level |
| --- | --- |
| lap | unchanged `[13, 1, 2, 18]` |
| toddler | `[1, 2, 12, 18, 21]` (`max` 18 → 21) |
| preschool | `[2, 3, 4, 18, 21]` (`max` 18 → 21) |
| pre-K | `[3, 4, 5, 18, 21]` (`max` 18 → 21) |
| school | unchanged (21 is not listed) |

Lap stays out: round 4's *asleep* question is a checked answer, and the lap band's supported play has no use for it. A lap night-garden scene with any tap counting is the kind of thing Night Safari left for later and needs its own line.

## The model (`logic.ts`)

- `GARDEN_LEVEL = 21`, a plan `{ mode: 'garden', photos: 4, animals: 3, name: 'Night Garden: photograph the owl, the bat and the fireflies, then the friend who is asleep' }`.
- `type GardenThing = 'owl' | 'bat' | 'fireflies' | 'sleeper'`.
- Words for the ask (`{what}` of `safari.ask`): `the owl`, `the bat`, `the fireflies`, and in round 4 `the friend who is asleep`.
- Words for a miss (`{desc}` of `safari.thatis`): `the owl`, `the bat`, `a glow of fireflies` (so the line reads "That is a glow of fireflies!"), and in round 4 `the owl, wide awake` / `the bat, wide awake`.
- `gardenRounds(rng)` returns four rounds, each three things left to right, the target index and a seed for its places:
  1. to 3. **The owl, the bat and the fireflies,** once each in a seeded order; every round shows all three.
  4. **The friend who is asleep:** the owl, the bat and one sleeper, in a seeded order; the target is the sleeper. The sleeper is a seeded meadow friend (`cat`, `bunny` or `bear`, the three level 18 already draws asleep on the hills).
- Places reuse level 18's `skyPositions` with its radius, minimum gap and album box, so the same bands, spacing and pet corner hold. The sleeper sits in the same band (curled on a paper tuft of grass, so it does not read as floating).

### Rule tests

- Every level has four rounds; rounds 1–3 ask for the owl, the bat and the fireflies once each; round 4 asks for the friend who is asleep.
- Each round has exactly one thing that fits the ask, and three different things.
- Round 4 has the owl, the bat and exactly one sleeper, and the target is the sleeper; rounds 1–3 have no sleeper.
- The sleeper is one of `cat`, `bunny`, `bear`, seeded per level.
- Positions keep level 18's checks (no overlap, minimum gap, out of the pet's bottom-left 160 × 170 corner), upright (390 × 844) and sideways (844 × 390).
- `LEVELS` orders match the table above, `planFor(21)` is the garden plan, and levels 1–20 plan as before (same seeds, same scenes).

## A round, step by step

1. The night meadow from level 18 (deep blue paper sky, faint specks, dark hills). No Moon, cloud or star is tappable; the Moon may hang small in a corner as scenery only, never in the tap band.
2. The pet asks: `safari.ask` with `{what}` ("Take a picture of the bat!"). Caption the same.
3. She taps the right thing: `safari.click`, the shutter flash, the polaroid of that friend flies to the album, and the next round follows at once.
4. After four photos: `safari.done` and the album.

Taps on the sky, the specks or the hills do nothing.

## Misses and hints

- A wrong thing is a miss, as in level 18: it wobbles and the pet says `safari.thatis` with that thing's miss word, then repeats the ask.
- After two misses in a round the right thing glows, the game's existing hint.
- In round 4 the owl and the bat are drawn with eyes wide open and the sleeper with closed eyes (`setMood('sleepy')`, as level 18's hill sleepers), so the difference is in the picture, not in knowing the animal.

## Screen and controls

- Each thing is at least 120 px across and its touch circle a little wider (level 18's `SKY_R` and `SKY_TOUCH_R`).
- The owl stands on a short paper stump inside its circle; the bat is drawn wings out; the fireflies are five to seven glowing dots (level 18's star glow colour, a soft ring each) drifting slowly within the circle, tapped anywhere in it.
- Upright and sideways bands are level 18's.

## Art

Paper cut-out with the crayon outline ([art style](../ART-STYLE.md)). The owl is `owlArt` (Owl Walk's colour), the bat is `batArt`, the sleeper is the meadow friend's own `Critter` curled with `setMood('sleepy')`, all at the scale that fills the 120 px circle. Fireflies follow `firefly` in `src/art/place-scenes/lantern-lake.ts` (a faint ring and a bright centre). The polaroid in the album draws the same friend small. No new species art is needed.

## Ghost finger, how-to card and voice

- **Scene and ghost finger:** `create` in `game.ts` sends `mode === 'garden'` to the night scene (`NightSafari` in `night.ts`, generalised with a small cast adapter rather than copied); its `autotouch()` taps the round's target, as level 18's does.
- **How-to card:** one level-scoped step, short because `howto.test.ts` caps a card's characters (shorten this step rather than another level's if the card is over): `{ from: 21, to: 21, text: 'Night friends: tap the owl, the bat or the fireflies. Last, find the friend who is asleep.' }`.
- **Voice:** no new line ids. The level uses `safari.ask`, `safari.thatis`, `safari.click` and `safari.done`, which are slotted, so no clips are rendered and a cloud session can build it.

## Content review

No fact about owls, bats or fireflies is spoken or printed: the game names the friends and asks which drawn friend is asleep. The bat is Who Am I?'s drawing, whose traits that game's definition covers; this level adds none. Nothing about the night sky is said (Night Safari's off-screen sky line still waits on the study's named reviewer). The study's [decision 4](../deep-dives/subjects/zoo-animals.md#decisions-for-the-developer) (whether a kit is a seeded scenery variant, a time of day or a permanent backdrop change) is not touched: this is one level's cast, not a dressed land.

## Build checks

New level on the existing interaction: typecheck, the rule tests above (plus the existing Photo Safari tests unchanged, `night.test.ts` included), one filtered browser play of 21 upright on a touch phone, `fingerdemo` at 21, and a 390 × 844 phone screenshot of rounds 1 and 4.

## Left for later

- Rainbow Meadow dressed as a Night Garden and Peekaboo Barn's night scene (the rest of Z5).
- A lap night-garden scene where any tap counts.
- A hedgehog (the kit's later friend; new spike art).
