# Photo Safari level 18: Night Safari (definition)

**Status:** defined 2026-12-02; **built 2026-12-02** (level 18 in `logic.ts` and `night.ts`; tests in `night.test.ts`). The app has no reduced-motion setting, so the bright star's twinkle always runs (the line below that promises none when motion is reduced is not built). Nothing further is queued from this definition.

*Game `photo-safari` · lap, toddler, preschool and pre-K (the study's L–K column) · defined as the first content mode of the [astronomy study's slice 7](../deep-dives/subjects/astronomy.md#build-slices-in-order) ("Night Safari (Photo Safari)"), from its [candidates table](../deep-dives/subjects/astronomy.md#candidates-and-recommended-order) and its [overlap row](../deep-dives/subjects/astronomy.md#on-the-island-today) ("a pretend night-sky scene is a content mode here, find the Moon, find the brightest light, not a telescope game").*

**Fun action and purpose.** The meadow goes dark and the sky comes out. Three big sky things hang over the sleeping hills: the **Moon**, a **cloud** and a twinkly **star**. The pet asks for one ("Take a picture of the Moon!"), she taps it, the camera clicks and the polaroid flies to the album, exactly as level 2 does with animals. The last photo asks for **the brightest light** between two stars. The purpose is naming things in the night sky and noticing which light looks brighter; the study makes **no learning claim about stars** for the youngest ([L/T finding](../deep-dives/subjects/astronomy.md#what-people-can-do-and-what-remains-uncertain)), so this is a naming and looking game.

## Overlap and identity

Checked against `origin/main` at `83d1e87f6` (the game page, `logic.ts`, GAMES.md and the astronomy, space and zoo-animals studies).

- **Photo Safari level 2** is the same action (photograph the thing named among three). Night Safari reuses it with new content, so it is a level on the existing interaction, not a new game, as the study says.
- **Far Lights** (Tinker Lab, lap 1 to school) owns brightness and distance: "looks brighter, not bigger" and "could it be farther?". Night Safari only asks *which looks brightest* between two drawn stars and never says why; nothing about distance.
- **Moon Window** owns the Moon's shape changing. Night Safari draws the Moon in one of three shapes (full, half, crescent) only so that every shape is still called "the Moon"; it never asks about the shape.
- **The zoo-animals study's Night Garden proof** (Z5: owl, bat and fireflies in Photo Safari) is a later, separate cast swap; this level has no animals in the sky and keeps the meadow friends asleep on the hills as scenery.

## Bands and level ID

The next free ID is **18** (levels 1–17 are built). It is appended at the end of four band orders and is not an entry level, so no saved level or pin is renumbered:

| Band | Order after this level |
| --- | --- |
| lap | `[13, 1, 2, 18]` |
| toddler | `[1, 2, 12, 18]` |
| preschool | `[2, 3, 4, 18]` (was `min 2, max 4`) |
| pre-K | `[3, 4, 5, 18]` (was `min 3, max 5`) |
| school | unchanged (18 is not listed) |

## The model (`logic.ts`)

- `NIGHT_LEVEL = 18`, a plan `{ mode: 'night', photos: 4, animals: 3, name: 'Night Safari: photograph the Moon, the cloud, the star, then the brightest light' }`.
- `type SkyThing = 'moon' | 'cloud' | 'star' | 'dim-star'`; words: `the Moon`, `the cloud`, `the star`, and for the last round `the brightest light`.
- `nightRounds(rng)` returns four rounds, each three sky things in seeded positions and the target index:
  1. **The Moon** with a cloud and a star.
  2. and 3. **The cloud** and **the star**, in a seeded order, each with the other two kinds.
  4. **The brightest light:** a star, a dim star and a cloud. **The Moon is never on screen in this round**, because in a real night sky the Moon is the brightest light, so asking for the brightest light beside it would make a star the wrong answer.
- `moonShape: 'full' | 'half' | 'crescent'`, seeded once per level. Half and crescent are lit on the **right**, the evening Moon as seen from the Northern Hemisphere (the convention Moon Window uses).
- The tappable things sit in a band of the upper screen (see *Screen*), at least one thing-width apart, and never overlap; the cloud never covers the Moon or a star.

### Rule tests

- Every level has four rounds; round 1 is the Moon; rounds 2–3 are the cloud and the star once each; round 4 is the brightest light.
- Each round has exactly one thing that fits the request; the three kinds in rounds 1–3 are all different.
- Round 4 has no Moon, exactly one `star` and one `dim-star`, and the target is the `star`.
- Positions never overlap, keep the minimum gap and stay out of the pet's bottom-left 160 × 170 corner, upright (390 × 844) and sideways (844 × 390).
- `LEVELS` orders match the table above, and `planFor(18)` is the night plan; levels 1–17 plan as before (same seeds, same scenes).

## A round, step by step

1. The scene fades to night: a deep blue paper sky, faint specks of stars (scenery, not tappable), dark hills with the sleeping meadow friends.
2. The pet asks: `safari.ask` with `{what}` = the word ("Take a picture of the Moon!"). Caption the same.
3. She taps the right thing: `safari.click`, the shutter flash, the polaroid of that sky thing flies to the album, and the next round follows at once (as level 2's U7 rule: a photo never holds the next scene).
4. After four photos: `safari.done` and the album, as other levels finish.

Taps on the sky or the specks do nothing (no miss, no sound beyond the existing soft tap).

## Misses and hints

- A wrong sky thing is a miss, the same as level 2: the thing wobbles and the pet says `safari.thatis` with `{desc}` = its word ("That is the cloud!"), then repeats the request. In round 4 the dim star says "That is a little light!" through the same line (`{desc}` = "a little light"), so the word *star* is never marked wrong.
- After two misses in a round the right thing glows, the game's existing hint.
- Lap and toddler use the game's existing supported-play rules for those bands; nothing new.

## Screen and controls

- Sky things are paper cut-outs with the crayon outline ([art style](../ART-STYLE.md)), each at least 120 px across (the star's tap target at least 120 px even where its points are narrower).
- **Upright (the phone):** things in a band from 14% to 62% of the height, spread across the width with seeded jitter; the album strip stays where it is.
- **Sideways:** the band is 12% to 58% of the height across the middle 80% of the width.
- The dim star is drawn the same shape at about two-thirds the size with a fainter glow ring; the bright star has a wide soft glow and twinkles (a slow scale pulse, none when motion is reduced: the app has no such setting yet, so it always runs).

## Art

Reuse `drawMoon` and the sky colours from `src/games/moon-window/art.ts` (`SKY`, `SKY_EDGE`, `STAR`) so the Moon looks the same across the island. The cloud is a grey-blue paper cloud with a darker outline; the specks are tiny dots without outlines. The hills are the meadow's ground, darkened; the friends are the existing animal art in their sleeping pose, small and not tappable.

## Ghost finger, how-to card and voice

- **Ghost finger:** taps the target thing (the existing `animalToTap` path returns the target index for the night mode).
- **How-to card:** one level-scoped step, short because `howto.test.ts` caps a card's total characters (if Photo Safari's card is over with it, shorten this step rather than another level's): `{ from: 18, to: 18, text: 'Night sky: listen for the Moon, the cloud or the star, and tap it. Last, find the brightest light.' }`.
- **Voice:** no new line ids. The level uses `safari.ask`, `safari.thatis`, `safari.click` and `safari.done`, which are slotted, so no clips are rendered. The level's name in the parent pages comes from the plan's `name`.

## Content review

Session source check (October 23 standing rule): the Moon is the brightest object in the night sky, and the Moon's lit side as seen from the Northern Hemisphere is on the right in the evening while it grows ([NASA, Moon phases](https://science.nasa.gov/moon/moon-phases/)). No star, planet or constellation is named; no telescope, Sun or sky-watching advice; no claim that the child learns anything about stars. A star drawn with points is the ordinary picture-book convention and is not described as what a star is.

## Left for later

- A lap touch-anywhere night scene (the study's "other lap entry") if lap players want more than this.
- The Night Garden cast swap (owl, bat, fireflies) from the zoo-animals study: defined in [night-garden.md](night-garden.md) (2026-12-05) as level 21.
- An off-screen companion line for looking out of a window at night needs the study's named reviewer (practical sky content), so none is written.

## Build checks

New level on the existing interaction: typecheck, the rule tests above (plus the existing Photo Safari tests unchanged), one filtered browser play of 18 upright on a touch phone, `fingerdemo` at 18, and a 390 × 844 phone screenshot of rounds 1 and 4.
