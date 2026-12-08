# Pollinator Post, levels 1–3 (definition)

**Built:** levels 1–3 in Rainbow Meadow ([PR #2540](https://github.com/rjdunlap/neo/pull/2540), [game page](../games/pollinator-post.md), [source check](../verification/2026-11-30-pollinator-post-levels-1-3.md)). [Level 4, *Any flower to help?*](#level-4-any-flower-to-help-school-defined-2026-12-07), a patch where the honest answer can be *none here*, is defined and waits for its build; level 3's free prediction is settled in [open decision 3](#open-decisions). Other later rungs need their own packet.

Defined 2026-11-30 as slice **F4** of the [ecosystems study](../deep-dives/subjects/ecosystems.md#build-slices-in-order), from its [bounded follow-up](../deep-dives/subjects/ecosystems.md#bounded-follow-ups), [candidate row](../deep-dives/subjects/ecosystems.md#candidates-and-priority) and [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#ecosystems-recommendations).

**Fun action and purpose:** a fuzzy bee hovers over a little patch of big flowers. Tap a flower and the bee flies to it, dips in and **sips nectar** (a clear drop in the flower's middle shrinks with a slurp), and **pollen dots stick to its fuzz** (small coloured dots shaped like that flower appear on the bee). Fly to another flower of the same kind and some dots **rub off onto its middle**: a ring of dots and a soft sparkle mark it as helped. At level 2 the bee already carries pollen and she chooses, with a picture key, the flower it can help; at level 3 she watches two bees fly two different plans and says which one helped more flowers. The learning goal is **plants and animals can help each other**: the bee comes for food, and while it eats it carries pollen between flowers of the same kind, which later lets them make seeds (NGSS 2-LS2-2's pollination model through a toy; the [life-science anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits), including Kew's KS3 plant-reproduction session for the flower, pollination, seed sequence). It is a model of this patch, never a claim about every plant or every bee.

## References

No new source was opened for this definition. The ecosystems study's similar-games table applies, and the zoo-animals study's note on Wild Kratts Creature Power (one concept per short game, mastered quickly) is why the ladder grows by decisions, not by more flowers. From them the build takes: nectar and pollen are shown as two different things, a small authored rule decides every result, and the seed outcome is a later picture, not a reward. It rejects a pollen meter, a hive to fill, a timer, chasing or swatting, and any outdoor instruction about real bees.

## Overlap

Checked against `origin/main` at `139d58c6` (GAMES entries, `src/content/lands.ts`, the games' `logic.ts` and `index.ts`).

| Game | What it already owns | Why Pollinator Post is different |
| --- | --- | --- |
| **Seed Travelers** (Rainbow Meadow, toddler–school, levels 1–4) | A carrier moves one seed to a tray. Its whole model is `travels(unit, carrier)`: one fixed pairing table, one item, one destination, and nothing changes at the far end | Here **every visit is a state change with two effects**: the bee sips (its reward, always) and picks up and leaves pollen (incidental). The decisive rule is *what the bee carries × the flower's kind → whether that flower is helped*, so the order and kinds of visits matter. There is no tray, the carrier is the same bee throughout, and the outcome belongs to the flower, not the traveller. A seed never appears except in the later picture, which is the step after Seed Travelers' story, not the same one. If a build ever reduces this to steering the bee along a route with no load or flower-state decision, it is consolidated into Seed Travelers instead (the study's rule) |
| Garden Grow (Rainbow Meadow) | Flowers bloom from rain and sun; Under the Soil cutaways | Growth from conditions. Here the flowers are already open and the subject is the visitor. Its `Bloom` art (kinds `daisy`, `bell`, `tulip`) may be reused; nothing of its rules or save |
| Food Web Workshop (Rainbow Meadow, school) | A directed model of who was seen eating what | A feeding record says nothing about what the eater carries. Here the bee's food (nectar) is a side effect and the transfer is the point; no arrows or cards |
| Habitat Helpers (Tinker Lab) | A visitor comes when the garden meets its needs | Needs of one visitor. Here nothing is supplied or invited; the visitor's trip changes the flowers |
| Bumper Garden, Gear Garden, Block Garden, Garden Rows | Flowers bloom as a reward (pinball hits, gear turns, placements, a Latin square) | Flowers as decoration or as a grid symbol. None has a carrier, a load or a flower kind that matters to another flower |
| Mail Carrier, Treasure Map, delivery and route games | Taking a thing to a named place | One item to one fixed address. Here what she delivers is decided by where the bee has already been, and a "wrong" stop still feeds the bee |

**Identity default: a new game.** Choosing a destination by what the bee carries (level 2) and comparing two visit plans by what they do to the flowers (level 3) are decisions no existing game makes, which is the study's condition for a new identity.

## The claims (source check at build)

These are the only biology the game states. The building session opens a museum, botanic-garden or university pollination source for each, records it in the build's verification entry, and changes only the line if a claim does not hold.

| ID | Claim the game makes | Where it is said or shown | Qualifier kept |
| --- | --- | --- | --- |
| `c1` | Bees visit flowers to drink nectar, their food | Every visit's sip | — |
| `c2` | While a bee visits, pollen sticks to its fuzzy body | The dots on the bee | Real bees carry mixed loads and also pack pollen to eat; the dots are a simplification (how-to note) |
| `c3` | Pollen carried to another flower of the same kind can help that flower make seeds | Level 1–2 success, the later picture | "can help", "can start to make seeds"; never "will" |
| `c4` | Pollen from a different kind of flower does not help | Level 2's wrong choice | Said as "fits star flowers", never as harm to the flower |
| `c5` | Seeds come later, not straight away | The later picture | Shown after a sun-and-moon passage, not judged, and helped flowers are not promised fruit |
| `c6` | Not every plant needs bees: some use wind or other animals, and some can use their own pollen | How-to note and grown-up description only | Tapping the flower the pollen came from is neutral and free; the game never says own pollen "can't work" |
| `c7` | This bee helped more flowers because more of its visits carried compatible pollen | Level 3's finish line | About *this bee in this patch*; no "bees always" claim (flower constancy is real but not universal) |

## The model (`logic.ts`)

- **Kinds:** `star` (yellow, five pointed petals), `bell` (pink, a hanging bell) and `cup` (blue, a round cup). Generic shapes, no species. Each kind's pollen dot is drawn as a tiny version of its flower's shape in a darker tone of its colour, so the key works without colour.
- **A patch** is a list of flowers `{ id, kind }` in seeded positions. **The bee's load** is the list of flower IDs it has visited in this trip (a set; order kept for the animation).
- **The one rule.** `visit(state, f)`:
  1. The bee sips: `sipped(f) = true` (cosmetic; nectar never runs out and is never counted).
  2. `f` is **helped** if the load holds some other flower `g ≠ f` with `kind(g) = kind(f)`. Once helped, it stays helped for the round.
  3. `f` joins the load.

  Consequences the tests prove: own pollen never helps (`g ≠ f`), a different kind never helps, and on a trip through distinct flowers the number helped is *stops − distinct kinds visited*. Revisiting adds no second load entry. A previously unhelped flower can gain a ring when the bee returns with compatible pollen from another flower.
- **No randomness after the round is dealt.** The seeded RNG picks kinds, positions and (level 3) the two plans; every visit's result is then fixed by the rule.

## Levels

| Level | Name | First round | Ends |
| --- | --- | --- | --- |
| 1 | *Visit two flowers* | Two flowers of one seeded kind and the bee by its leaf at the bottom. Tap either flower, then the other | The hive button shows once one flower is helped; tapping it plays the later picture and finishes |
| 2 | *Which flower can it help?* | Four flowers: the start flower `S` (kind A), its partner `P` (kind A) and two others of kinds B and C, one each. The round opens with the bee already sipping at `S` and dusted with A dots. A key card shows each kind's dot beside its flower. "Which flower can this pollen help?" | Tapping `P`: it is helped, then the later picture and finish |
| 3 | *Two bees, two plans* | Six flowers (three of A, two of B, one of C) and two plan cards, each with its own bee and four stops shown as flower pictures in order. One plan visits two kinds, the other three | After both plans have run, tapping the bee that helped more flowers |

**Level 2's partner is unique by construction.** B and C have one flower each, so any pollen she adds by a wrong stop can never help another flower in the patch: the answer stays `P` however she explores.

**Level 3's plans** are dealt so their counts differ by one: the steady plan visits two kinds (4 stops − 2 = **2** helped, e.g. A, A, B, A or A, B, B, A), the hopping plan three (4 − 3 = **1**, e.g. A, B, C, A). Every stop is a distinct flower. Which card is steady, which flowers stand for A, B and C, and the stop orders are seeded. A tie is impossible.

**Bands:** preschool `{ min: 1, max: 1 }` (the study's preschool trial: free play only), pre-K `{ min: 1, max: 2 }`, school `{ min: 2, max: 3 }`. No toddler or grownup window. Later rungs (a free prediction before level 3's runs, three kinds of pollen at once, a patch where no flower can be helped and the honest answer is *none here*) need their own packet; existing IDs are never renumbered.

## Screen and controls

The design area is 1024×768 and the view expands the spare dimension. The phone is the current focus, so the build lays out from `view` in `resize()` and ships an `upright.test.ts` over `UPRIGHT_VIEWS` and a short view, as Seed Travelers does.

- **Flowers:** a stem and a head; the head's tap circle has radius 90 (180 units across). Level 1: two at (`w/2 ± 220`, `0.55h`). Level 2: four in a row at `w/2 + {−345, −115, 115, 345}`, `0.58h` in landscape; a 2×2 grid at `w/2 ± 150`, `0.45h` and `0.68h` upright. Level 3: two rows of three in the left part of the view; upright, the same rows across the top half. Level 3's exact coordinates are set by the build under test 8 (at 1024×768 the patch and the card column must share the width, so the flower radius or spacing there is what the layout test settles, never below the 100-unit floor). Flower centres stay at least 200 apart, right of x = 150 and above the pet's corner.
- **The bee:** about 120 units, reusing and enlarging the meadow backdrop's `bee` drawing in `src/app/scenes/meadow.ts` (exported to a shared art file rather than copied). It flies on a scene-owned tween (`ctx.tw`) in a soft arc, about 0.7 s a hop. Taps on flowers while it flies queue at most one next stop; more are ignored. **Pollen dots** sit on its fuzz, at most six drawn, newest kinds in front.
- **Nectar and pollen look different:** nectar is a clear, pale-blue drop in the flower's middle that shrinks when sipped and slowly fills again; pollen is the kind-shaped dots, which go from the flower's middle onto the bee, and from the bee onto a helped flower's middle as a ring.
- **Key card (level 2):** 480×116 near the top center, clear of Home, help and Start again. Each of its three entries pairs a pollen shape with a flower. Tap the card to hear the key.
- **Plan cards (level 3):** two cards about 320×170, stacked in a right-hand column in landscape; upright, below the patch, with the cards side by side on short screens to clear the caption bubble (see [phone-portrait framing](phone-portrait.md)). Each card shows its bee and its four stop pictures with a dotted line between them. **Tapping the card runs its plan**: the field resets to fresh flowers, the card's bee flies the stops, helped flowers get their ring, and the card keeps one pollen mark per helped flower under its stops. Free and repeatable. Once both have run, a 120×120 **choose** button with the card's bee appears beside the stops on each card, and the question is spoken.
- **Hive button (level 1):** 142 units across, in the lower right, shown once a flower is helped. **Free taps:** a flower when the bee is already there sips again; tapping the bee at its waiting spot makes it buzz.

**Input:** `onTap` everywhere (touch-down feedback: a flower's head bobs, a card dips). No drags and no custom pointer handling. All motion is scene-owned tweens, guarded against the destroyed scene; there are no game-owned timers or render textures.

## Accounting, help and finishing

- **Free:** every visit at level 1, sips, the key, repeated plan runs, Start again, and tapping `S` at level 2 ("That's where this pollen came from. Let's find another star flower.", which makes no claim about own pollen).
- **A miss (level 2):** the first tap of each different-kind flower. The bee still flies there and sips (the nectar is real food); the boing plays and one line is spoken: "A sip of nectar! But star pollen fits star flowers." (with the kinds filled in). Its dots join the bee. A second tap of the same wrong flower is free.
- **A miss (level 3):** choosing the bee that helped fewer flowers: "Count the pollen marks on each card." Running a plan is never a miss.
- **Glow after two misses:** level 2 glows `P` and its key row; level 3 glows the right choose button.
- **Show a hint** (`askForHint`, the pause sheet): level 1 glows a flower the bee has not visited (or, with one flower helped, the hive button); level 2 first glows the key row for the bee's kind and then `P`; level 3 runs a plan that has not run yet, or, with both run, replays both and counts their marks aloud, then glows the right choose button. Each request counts **one hint**. Repeated hints always reach the end, so supported completion is always available.
- **The later picture:** after the round's success, a short compressed-time scene: a sun arcs over and a moon follows, every helped flower's petals fall away to show a small green seed pod, and the other flowers simply keep blooming. "Later, a flower that got pollen from its own kind can start to make seeds." It is not judged, a tap skips it, and nothing wilts or is lost. Then `ctx.finish({ misses, hints })` once; one sticker, also with help. No score, no saved patch, no journal entry.
- **Level 3's finish line:** "This bee made more visits with pollen that fit. It helped more flowers." (`c7`).
- **Adaptation:** the shell's rule. Preschool's window is level 1 alone, so it never changes there; level 1 can never count a miss.
- **Restart (`restart`):** the circular arrow shows a fresh patch of the same plan and keeps counts already made.

## Rule tests (`logic.test.ts`)

1. `visit`: own pollen never helps, a different kind never helps, a same-kind flower visited earlier always helps; sipping never changes help.
2. On any trip through distinct flowers, helped = stops − distinct kinds; enumerated over every order of every patch the levels can deal.
3. Level 1: from any start, two taps on the two flowers help exactly one; no sequence of taps can count a miss.
4. Level 2: for seeds 0–199 the patch has exactly one partner `P`, after any sequence of wrong stops `P` is still the only flower that can be helped, a miss counts once per distinct wrong flower, and tapping `S` is free.
5. Level 3: for seeds 0–199 both plans have four distinct stops, the counts are 2 and 1, and replaying a plan gives the same count.
6. Accounting: no action but a level 2 wrong flower or a level 3 wrong choice counts a miss; each hint request counts one; from any reachable state, at most four hint requests leave one glowing tap that finishes the round; the round cannot finish twice.
7. Determinism: the same seed gives the same patch, plans and positions.
8. Layout and upright: every flower, card, button and the key stay on screen at their sizes, at least 100 units, clear of home, `?` and the pet's corner, with flower centres 200 apart, in landscape and on the phone views.
9. Every spoken line exists in `voice-script.ts`.

These prove the model is consistent and fair; the claims table is what makes it true.

## Art, ghost finger, how-to card, voice and registration

- **Art (Pixi `Graphics`, `src/art/palette.ts`):** the three flower kinds (reuse Garden Grow's `Bloom` drawing where its `daisy`/`bell`/`tulip` heads match, else new heads), the nectar drop, the three dot shapes, the enlarged meadow bee, the hive button, the plan cards and the seed pod. No imported art.
- **Ghost finger (`autotouch`, `touchDemo`):** level 1 taps one flower, the other, then the hive. Level 2 taps `P`. Level 3 taps each card, then the steady bee's choose button.
- **How-to card (`src/content/howto.ts`):** goal: "Help the bee carry pollen to flowers of the same kind." Steps: every level, "Tap a flower and the bee flies there for a sip."; level 1, "Then tap the other flower."; level 2, "Look at the key: the dots fit flowers of the same shape."; level 3, "Tap each card to watch its bee, then choose the bee that helped more." Note for grown-ups: "The bee comes for nectar, its food; pollen sticks to it by the way. Real bees carry many kinds of pollen at once, and not every plant needs bees: some use the wind. Only a wrong flower at level 2 or a wrong choice at level 3 counts a miss."
- **Co-play:** one person is the bee and says what it carries; the other picks the next flower. **Off-screen:** draw two flowers of one shape and one of another, then dot a fingertip of "pollen" from one to its twin. No catching, holding or feeding real bees (the study's boundary; no practical wildlife card is authorized).
- **Registration:** ID `pollinator-post`, name "Pollinator Post", spoken title `game.pollinator-post`, region `tinker-lab` (the science subject, as Seed Travelers and Food Web Workshop), `challenge: 'noticing'`, skills `['science', 'living things', 'cause and effect', 'observation']`, bands `['preschool', 'prek', 'school']` with the table above and `describeLevel` from the level table. Ordinary island music. Hub icon: a bee between two star flowers with a dotted trail. Sticker art: the reward seed picks a flower motif with a ring of pollen dots and the bee.
- **Land:** **Rainbow Meadow**, beside Seed Travelers and Food Web Workshop, if `lands.test.ts` passes at every band and view (it holds 16 games today, so the page count grows rather than any target shrinking). If its layout returns null, the build picks the next science land that passes and records it in this status line.

### Voice

Lines in `src/content/voice-script.ts` under `pollen.*`, with `{kind}` filled from `star`/`bell`/`cup` ("star", "bell", "cup").

| ID | Line |
| --- | --- |
| `game.pollinator-post` | Pollinator Post |
| `pollen.ask.visit` | Tap a flower. The bee will fly there for a sip. |
| `pollen.ask.other` | Pollen sticks to the bee’s fuzz. Now tap the other flower. |
| `pollen.ask.choose` | This bee has {kind} pollen. Which flower can it help? |
| `pollen.ask.plans` | Two bees, two plans. Tap each card to watch. |
| `pollen.ask.second` | Now tap the other card to watch that bee. |
| `pollen.ask.which` | Which bee helped more flowers? |
| `pollen.sip` | A sip of nectar. Yum! |
| `pollen.helped` | The pollen rubbed off on a {kind} flower! |
| `pollen.miss.kind` | A sip of nectar! But {kind} pollen fits {kind} flowers. |
| `pollen.own` | That's where this pollen came from. Let's find another {kind} flower. |
| `pollen.miss.count` | Count the pollen marks on each card. |
| `pollen.count.one` | This bee helped one flower. |
| `pollen.count.two` | This bee helped two flowers. |
| `pollen.key` | Star dots fit star flowers, bell dots fit bell flowers, cup dots fit cup flowers. |
| `pollen.later` | Later, a flower that got pollen from its own kind can start to make seeds. |
| `pollen.done.steady` | This bee made more visits with pollen that fit. It helped more flowers. |
| `pollen.hive` | Tap the hive when you're done. |

## Check tier

The build is **new game / new interaction**: typecheck, unit tests (this game's rules and upright test plus the registry, lands, how-to and voice tests), and `npm run build`, because the registry and lands are shared. Then one filtered scripted play (`BROWSER_SUITE=pollinator`, a new case with a README row): level 1 straight through, level 2 with one wrong flower then `P`, level 3 with one requested hint and then the right choice; one portrait screenshot of level 2's key after the wrong flower; `BROWSER_SUITE=fingerdemo FINGER_ONLY=pollinator-post` at the first and last level. The source check of the claims table is part of the build's verification entry. No `world`, couch or offline suite.

### Expected files

`src/games/pollinator-post/{index.ts, logic.ts, logic.test.ts, upright.test.ts, art.ts, voice.ts, howto.ts}`, the shared bee drawing (moved out of `src/app/scenes/meadow.ts`), `src/content/lands.ts`, the barrels (`node scripts/content-barrels.mjs`), `scripts/browser-check.mjs` or its suite file; at closeout `docs/games/pollinator-post.md` and `npm run game-docs`, this packet's status line, the ecosystems study, READY, VERIFICATION.

## Level 4, *Any flower to help?* (school; defined 2026-12-07)

From the later rung in [Levels](#levels) and open decision 3: the bee carries pollen into a patch where **the honest answer can be *none here***. Level 2 always had a partner; here she must look at every flower against the key before deciding, and saying *no flower here fits* is a real, scored answer. The lesson is level 2's (`c3`, `c4`) taken one step further: pollen helps only a flower of its own kind, so when no other flower of that kind is in the patch, it helps none of them, and that is true, not a failure. It is still a toy patch: no claim about how far real bees fly or what real patches hold.

**Who owns what (rechecked 2026-12-07):** `grep -rliE 'none here|no match|nothing fits|none of these'` over `docs/definitions` and `docs/GAMES.md` finds one other absence answer, Not Always's "None of these…" about a set of cards, and otherwise only uses of the words in passing; none is about which flower a carried load can help. The decision still rests on Pollinator Post's one rule and load, so the round stays here.

### The case

- **Three flowers, two seeded cases, half each.** *Partner*: the start flower `S` (kind A), its partner `P` (kind A) and one flower of kind B or C. *None*: `S` (kind A), one of kind B and one of kind C. Kinds, slots and the case come from the seeded RNG; both cases have three flowers, so the count gives nothing away.
- **The answer cannot change by exploring.** In *partner* the other kind has one flower, so after any visits `P` is the only flower that can be helped (as level 2). In *none* every kind appears once, so `visit` can never help any flower, whatever she taps. A four-flower *none* patch was rejected: with three kinds one would repeat, and a wrong visit there could ring the repeated flower and blur the question.
- **The round opens** as level 2: the bee already sipping at `S`, dusted with A dots, the key card at the top, and the **hive button showing from the start** at its level 1 place, the answer for *none here*. "This bee has star pollen. Which flower can it help? If none, tap the hive." (`pollen.ask.none`).

### Accounting, help and finishing

- **Free:** tapping `S` ("That's where this pollen came from. Is another star flower here?", `pollen.own.ask`, honest in both cases, so level 2's `pollen.own` is not used here), the key, a second tap of the same wrong flower, the bee, Start again.
- **A miss:** the first tap of each different-kind flower (the bee still flies and sips, the boing and `pollen.miss.kind`, its dots join the bee, as level 2); in *partner*, the first hive tap ("Look again. One flower here fits star pollen.", `pollen.miss.hive`; the bee stays, a second hive tap repeats the line for free). A *none* round can count at most two misses, a *partner* round at most two.
- **Glow after two misses:** *partner* glows `P` and the bee's key row; *none* glows the hive and the bee's key row.
- **Show a hint** (one hint each): the first glows the key row for the bee's kind and speaks `pollen.key`; the second glows `P` (*partner*) or the hive (*none*). Two hint requests always reach one glowing tap that finishes.
- **Success.** *Partner*: as level 2, the ring on `P`, `pollen.helped`, the later picture, then `ctx.finish({ misses, hints })`. *None*: the bee flies to the hive with its dots, "No other star flower is here, so none here is the true answer." (`pollen.done.none`), and the round finishes **without** the later picture (no flower was helped, so there are no pods to show, and nothing wilts). One sticker either way, also with help.

### Screen

Level 2's screen with three flowers and the hive. `patchLayout(view, 4)`: landscape, a row at `center + {−230, 0, 230}`, `top + 45` (level 2's spacing); upright, two at `center ± 150`, `top` and one at `center`, `top + 220` (level 2's grid with its lower-right slot empty). Radius 90, the key, perch (`0.77h`), hive and Start again where level 2 and level 1 put them. Checked 2026-12-07 with a scratch run of `uprightProblems` over `UPRIGHT_VIEWS`, the short captioned view and both landscape views: no problems, flower centres at least 230 apart, the hive (142) clear of every flower and the perch.

### Voice and how-to

New lines in `src/games/pollinator-post/voice.ts` (device speech until a voice session renders them):

| ID | Line |
| --- | --- |
| `pollen.ask.none` | This bee has {kind} pollen. Which flower can it help? If none, tap the hive. |
| `pollen.own.ask` | That's where this pollen came from. Is another {kind} flower here? |
| `pollen.miss.hive` | Look again. One flower here fits {kind} pollen. |
| `pollen.done.none` | No other {kind} flower is here, so none here is the true answer. |

How-to: level 3's two steps and its finish get `to: 3`; level 4 adds the steps "Look at the key. The dots fit flowers of the same shape." and "If no flower here matches the pollen, tap the hive.", and the finish "Tap the matching flower, or the hive when none matches." The note adds: "At level 4 the answer can be none here. A wrong flower, or the hive when a flower matches, counts a miss."

### Placement and ladder

`LEVELS.school` becomes `{ min: 2, max: 4 }` (no `order`); pre-K and preschool are unchanged. `describeLevel(4)`: "Any flower to help?". Same land, music and sticker. Ghost finger: *partner* taps `P`, *none* taps the hive. Co-play: one person sets out three paper flowers, sometimes with no twin; the other says which one the pollen fits, or *none here*.

### Rule tests (added to `logic.test.ts`, `upright.test.ts`)

1. Determinism and the deal: for seeds 0–199 a level 4 round has three flowers, the case is *partner* or *none*, both cases occur, `S` is kind A, and in *partner* exactly one other flower is kind A.
2. In *none*, every sequence of up to six taps over the three flowers helps nothing; in *partner*, after any sequence of wrong taps `P` is still the only flower that can be helped.
3. Accounting: a miss counts once per distinct wrong flower and, in *partner*, once for the hive; `S`, the key and repeats never count; the hive finishes *none* and never *partner*; the round cannot finish twice.
4. Hints: from any reachable state, at most two hint requests leave one glowing tap that finishes, the key first and then `P` or the hive.
5. The ghost finger (`autotouch()`) finishes level 4 in both cases (checked by the `fingerdemo` run; the rule test proves the hint path it follows).
6. Layout: `upright.test.ts` adds level 4 (three flowers, the key, the hive and Start again) on every view, with flower centres at least 200 apart.
7. Voice and ladder: the four lines exist, the level 4 how-to steps sit inside the school window, level 3's steps stop at 3, and `describeLevel(4)` is set.

### Check tier

New levels on an existing interaction (flowers, the key and the hive button all exist): typecheck, the game's rule and upright tests (with barrels, how-to and game-docs), one filtered browser play of level 4 (`BROWSER_SUITE=pollinator`: in a *none* seed one wrong flower then the hive; in a *partner* seed the hive once, then `P`), and `BROWSER_SUITE=fingerdemo FINGER_ONLY=pollinator-post` at level 4. No build (no shared files or assets change), no world, couch or offline suite.

**Expected files:** `src/games/pollinator-post/{logic.ts, logic.test.ts, layout.ts, upright.test.ts, game.ts, voice.ts, howto.ts}`, the content barrels, `scripts/browser/suites/pollinator-post-play.mjs`; at closeout `docs/games/pollinator-post.md` (with `npm run game-docs`), this packet's Built line, the verification entry and coverage row.

## Open decisions

Each has a default, and the build proceeds on the defaults.

1. **Identity.** Default: a new game, per [overlap](#overlap). The alternative, a Seed Travelers level, is rejected because its one pairing table has no load or flower state; it becomes the fallback only if the build drops those decisions.
2. **Wrong flower at level 2 is a miss.** Default: yes, once per distinct wrong flower, with the sip still shown so the bee is never refused food. Alternative: free, with the hint only; chosen if a playtest shows a pre-K player treats the key as a puzzle she cannot read.
3. **Level 3's question.** Default: "which helped more", answered after watching both. **Settled 2026-12-07:** a free prediction before the runs, if one is ever built, is a tap on a card's bee before either plan has run ("I think this bee"), never a miss, never a hint and never a gate: the runs and the scored choice stay exactly as they are, and after both runs the pet only says which bee she picked and which helped more, with no right or wrong sound. It is not part of level 4 and gets a READY line only if a playtest note asks for it.
4. **The later picture.** Default: every round, skippable. Alternative: only on the first round of a session, if it slows repeated play.
5. **Land.** Default Rainbow Meadow, per [registration](#art-ghost-finger-how-to-card-voice-and-registration).
