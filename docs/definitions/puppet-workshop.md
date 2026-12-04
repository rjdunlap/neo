# Puppet Workshop: levels 1–2, first scene, level 3, two riders, and level 4, this bird, that bird (definition)

Defined 2026-11-30 as slice 4 of the [machines-and-tools study](../deep-dives/subjects/machines-tools.md#build-slices-in-order), from its [candidate row](../deep-dives/subjects/machines-tools.md#candidates-and-fit) and the [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#machines-and-tools-recommendations). Docs only: no game, ID registration, voice line, save field or band exists yet.

**Status: built 2026-12-01 ([PR #2588](https://github.com/rjdunlap/neo/pull/2588); [game page](../games/puppet-workshop.md)).** The chain's rising run passes behind the cam and foot inside the box, so the rod-travel rule below is tested above the lid only ([why](../games/puppet-workshop.md#design-notes)); the mechanism facts were derived from the geometry rather than read in a source, which stands while decision 3 keeps real-world lines out. Defined, buildable at the new-game tier. **Level 3 *Two riders* defined 2026-12-01 ([below](#level-3-two-riders)) and built 2026-12-01 ([PR #2600](https://github.com/rjdunlap/neo/pull/2600)).** The defaults below stand unless the developer changes them ([open decisions](#open-decisions)); under the 2026-10-23 delegation the building session does the mechanism source check named in [The model](#the-model-logicts) instead of a named reviewer.

**Fun action and purpose:** a little wooden show box sits on the workbench with its front cut away. On the lid a round songbird rides a rod and a flower stands on a post; at the box's corner is a big crank handwheel. She taps it and the whole scene moves: one chain turns the crank, the cam inside the box and the flower together, and the bird rises and dips as the cam's bump passes under its rod. Then a friend asks for a little show: "make the bird **bow** when the flower looks at it", or "make it **stretch up**". She taps the cam to fit it the other way round on its shaft, cranks again and watches whether the bird does what was asked. The learning purpose is the study's: **a cam turns round-and-round motion into up-and-down motion**, and **where the bump sits on the shaft decides when the rider is up**, so changing one part's position changes the timing of the whole scene (phase). It answers the study's K row as a creative entry and its S row as a design case ([audiences](../deep-dives/subjects/machines-tools.md#an-answer-for-every-audience)); the older M and G cases come later ([what comes next](#what-comes-next)).

## Identity and overlap

The programming study and Cue Studio's definition set the test: if this reduces to picking a canned animation, consolidate instead of registering. It passes because **what she changes is a part of the mechanism, on screen, and every frame of motion is computed from that part**: the bird's height is the cam's lift at the shaft's current angle, never a chosen clip. Against each neighbor:

| Neighbor | What it owns | Why Puppet Workshop is different |
| --- | --- | --- |
| **Story Theater** (Story Steps 12–13) | Pick cast, weather and prop from picture cards, watch a narrated show, revise one choice | No story choice and no narration of a plot: she refits a cam inside a cutaway and turns the crank herself, a quarter turn per tap, and the scene stops when she stops. What changes is *when* the rider is up, read from the mechanism |
| **Puppet Stage** | The puppet in her hand: drag it up, walk it, bob it, act cards | She never touches the rider. Its motion comes only from the crank, chain and cam |
| **Song Maker** | Composing music | Nothing here is musical composition; the island tune keeps playing |
| **Bug Builder** | Assembling a creature from parts | Nothing is assembled; one part is refitted, and the point is the motion it produces |
| **Gear Garden** | Rotation passed through touching gears; spinning flowers | No gears to connect and no direction puzzle: the chain makes everything turn together 1:1. Cams and followers belong here; Gear Garden's level 8 (*Your moving garden*) stays gears and spinning only |
| **Attic Finds** | Inspecting a finished, authored crank linkage | Here she changes the mechanism. Its bobbing bird must be a different drawing: this rider is a round blue songbird with a fanned paper tail on a striped rod, never Attic Finds' wooden bird |
| **Cue Studio** | Ordered symbolic commands the pet executes | No program or sequence; one physical part and its position |
| **Quick Tricks** (proposed crank microgame) | A circular crank gesture | No circular gesture at any level: a tap is the whole input, as in Gear Garden |

Extending Gear Garden instead was considered: its meaningful action is connecting gears so a far one turns, and its ladder already grows into direction and ratio. Shaping a rider's up-and-down timing with a cam is a different action with a different rule, so it earns its own ID.

## The model (`logic.ts`)

Everything is drawn face-on, shafts pointing into the screen, so the cam's shape and its bump are visible from the front.

- **Shaft angle:** one integer `k`, quarter turns of the crank since the start pose; shaft angle `θ = k · π/2` clockwise. Rules use `k` only; animation samples `θ` between steps.
- **The chain:** one closed chain over three sprockets with **the same tooth count** and so the same pitch diameter `d` (about 60 at full size): the crank axle's sprocket at the box's lower corner on the flower's side, the cam shaft's sprocket at the box's centre, drawn **behind** the cam, and the flower's sprocket on its post above the lid. The tap target on the crank axle is a separate **handwheel**, a spoked disc with a knob, mounted in front of its sprocket; it is not a sprocket and its size is free. An ideal non-slipping chain moves the same number of teeth past every sprocket, so all three turn **the same way by the same angle**: the cam shaft and the flower are both at `θ`.
- **The chain's route:** both other sprockets stand on the flower's side of the cam shaft, so the chain wraps the cam shaft's sprocket on its lower and outer side only and both of its runs leave toward the flower. The rising run passes up through a **chain slot** in the lid on the flower's side, at least 60 units from the rod's **collar**; the lid has just these two openings. No chain segment crosses the rod's travel (the band of the foot's width from the foot's lowest point to the rod's top).
- **The cam:** a round disc of radius `R` mounted off-centre on its shaft by `e` (an eccentric). **The follower** is a vertical rod held in a guide collar in the lid, so it can only slide up and down, ending at the bottom in a **flat foot** resting on the cam. For a flat-footed follower on an eccentric round cam the lift above its lowest position is exactly **`lift(θ) = e · (1 − cos(θ − φ))`**, where `φ` is the shaft angle at which the cam's bump points straight down (the fit). The foot's contact point sits `e · sin(θ − φ)` to the side of the rod's line, so **the foot is at least `2e + 16` wide** (8 units spare each side) and never slips off.
- **The fit:** two positions on the shaft, a half turn apart. Fit **"bump down"** (`φ = 0`): the bird is lowest at the start pose. Fit **"bump up"** (`φ = π`): highest at the start pose. Refitting changes `φ` by `π` and returns the crank to the start pose (`k = 0`), so the start pose is always the reference.
- **The flower:** turns with the shaft. One petal is a heart. At `k = 0` the heart points **away** from the bird; at `k ≡ 2 (mod 4)` it points straight at the bird: the flower **looks at** the bird every second half turn.
- **Exact quarter-turn lifts** (in units of `e`): bump down `0, 1, 2, 1`; bump up `2, 1, 0, 1` for `k mod 4 = 0, 1, 2, 3`. So when the flower looks (`k ≡ 2`), **bump down makes the bird stretch up** (lift `2e`) and **bump up makes it bow** (lift `0`). The start pose shows the opposite of what happens when the flower looks, which is why she has to turn and watch, not just match pictures.
- **Request met:** a case asks for `bow` or `stretch`. `met(fit, request)` is `bow ↔ bump up`, `stretch ↔ bump down`. A case completes the first time the crank reaches `k ≡ 2 (mod 4)` with the fit that meets it.
- **Hint:** `helpFor(state)` returns "refit the cam" when the current fit does not meet the request, else "turn the crank". There is no state from which completion is unreachable.
- **Variety:** seeded from `ctx.rng`: the flower kind and colour (tulip, daisy, sunflower; palette colours), the bird's colour, the side the flower stands on (mirror; the heart's facing direction mirrors with it), the requests' order after the authored first case, and which friend (`CRITTERS`) asks and claps. The rule never changes with the art.
- **Source check for the building session:** read that a flat-faced follower on an eccentric disc rises `e(1 − cos θ)` and that an ideal chain turns equal sprockets equally and the same way (an engineering mechanics text or the Exploratorium automata guide the study opened), and that the drawn foot, collar and chain match the model. No line in the game says what real machines do (decision 3).

## Screen and controls

- **The box:** a wooden box with a cut-away front panel showing the cam and its shaft; the crank's handwheel (a big spoked disc with a knob, its small sprocket behind it) at the lower corner on the flower's side; the chain visible running from the crank's sprocket under the cam shaft's sprocket and up through its slot to the flower's sprocket on its post. Above the lid: the rod rising through its collar with the songbird on top, and the flower beside it.
- **Turning:** a **tap on the handwheel** is one quarter turn clockwise. Touch-down presses the knob in at once; the turn takes about 0.4 s with a soft chain-rattle tick, the rod sliding and the flower turning together. Taps during a turn queue at most one more. When the heart looks at the bird, the bird chirps a pentatonic note (`src/audio/notes.ts`; high when stretched, low when bowing) and the pet names what happened ("The bird bowed to the flower!"). There is no turn-back control: one crank, one way, as on a real toy whose cam may not run backwards; reversal adds nothing to the phase idea at this scope.
- **Refitting:** a **tap on the cam** (anywhere in the fixed circle the cam sweeps as it turns, so the target never moves) in the cutaway slides it forward off the shaft, flips it a half turn and slides it back on (about 0.6 s), while the crank, flower and bird glide back to the start pose. A small dot on the cam's face marks its bump. Refitting is free and possible any time no turn is running.
- **Targets:** handwheel at least 150 across; the cam's tap target, its swept circle `2(R + e)`, at least 130 across, with the cam itself drawn at least 100 across (`2R`); each request picture at least 120 × 120; the Take a bow button at least 110 × 110. The foot, collar, chain, sprockets and their teeth are decoration, never targets. The handwheel and the cam's swept circle are at least 40 units apart so a press meant for one is never read as the other.
- **Layout:** `workshopLayout(view, level)` places the box, the scene above it and (level 2) the request card. Sideways the request card stands on the side away from the flower and Take a bow below it, clear of the handwheel. **Held upright on a phone** the request card sits across the top under the Home and help column, the box and its scene fill the middle, and the handwheel and Take a bow sit along the bottom, clear of the guide's lower-left corner (the flower and handwheel take the right side there, unmirrored). It scales the box by one factor `k` from the room left; if the handwheel would fall below 150 or the cam's swept circle below 130 it returns **null** rather than shrink, and the test fails.
- **Pause sheet:** Start again (the same seeded round from its first case, keeping hints) and Show a hint (`Scene.pauseActions`).
- **Music:** Painted Canyon's island style keeps playing (she is not making music); ticks and chirps are synthesized.

## Levels

| Level | Name | Bands (default) | What she does | Round |
| --- | --- | --- | --- | --- |
| 1 | **Make it move** | pre-K, school | Turns the crank, refits the cam whenever she likes and watches the bird and flower; takes a bow when she is happy with her show | One free show |
| 2 | **Bow or stretch** | school | Three asks from a friend: refit the cam if needed and turn until the flower looks at the bird doing what was asked; then one free show of her own and a bow | Three cases and a free show |

Ranges (a `BandLevels` table): prek `{1,1}`, school `{1,2}`. No lap, toddler or preschool range (they see it behind the signpost). No `grownup` range and no `GROWNUP_GAMES` entry until the older design cases exist ([decision 2](#open-decisions)).

### First rounds

- **Level 1 (authored):** fit bump down, a pink tulip on the right, a friend watching. She taps the crank: the rod rises a little. Tap: the tulip's heart turns to the bird, the bird stretches up and chirps high; "The bird stretched up to the flower!" Two more taps: back to the start. She taps the cam: it slides off, flips and slides back on, and the bird now starts high. Two taps: the heart looks, the bird bows and chirps low; "The bird bowed to the flower!" The **Take a bow** button appears once she has turned two full turns (eight taps) in all, with or without refitting; tapping it ends the show, the friend claps and the round finishes.
- **Level 2 (authored first case):** the request card shows the friend's ask, a bird bowing to a flower; the fit starts bump down. She turns twice: the bird stretches when the flower looks, the friend tilts its head: "That was a stretch. Can you make it bow?" She taps the cam to refit it, turns twice: it bows, the friend claps, the case is met. The next two asks are seeded, at least one `stretch` among the three, each starting from the fit that does **not** meet it. Then the card says "Your show!": the fourth part is level 1's free show, ending with Take a bow.

### Role swap and solo play

- **Role swap (level 2):** the request card shows **both** pictures, bow and stretch, with the friend's pick ringed. Until the crank first turns in a case, a tap on the other picture moves the ring to it (free) and the cam visibly flips to the fit that does **not** meet the new ask, so every case still starts unmet and needs a refit; a second player can choose the ask and pass the phone to the builder, and the next case they swap. The how-to card names this: "Take turns: one picks bow or stretch, the other fits the cam."
- **Solo play:** the friend's seeded pick simply stands; nothing waits for a second player.

## Accounting, help and finishing

- **No misses, ever.** Turning with the fit that does not meet the ask, refitting, changing the ask before turning and turning on past the look are experiments: `misses` is always 0. **Adaptation rests on hints alone**, as in Gear Garden: two rounds with at least two hints each step down; two rounds with none step up (`src/progress/difficulty.ts`). A smooth round shows she completed the scene, not that she predicted it.
- **What counts as a hint** (at most **one per case**, shared between all three):
  1. **Show a hint** in the pause sheet: if the fit does not meet the ask, the cam glows and refits itself; if it does, the crank glows and turns once by itself.
  2. **The glow:** after **two looks** with an unchanged fit that does not meet the ask (a look is the crank reaching `k ≡ 2`), the cam glows and wiggles.
  3. **Supported finish:** after the glow, two more such looks refit the cam by itself, so every case can finish.
- **Level 1 counts nothing** (free creation: no ask, no hints, misses 0) and **cannot finish untouched**: Take a bow appears only after two full turns, so a zero-touch finish never reports a smooth round. The level-2 free show also counts nothing.
- **Finish:** Take a bow → the friend claps, the box's curtain flap drops, `ctx.finish({ misses: 0, hints })`; one ordinary sticker from the shell, with or without help. **Nothing is kept**: the scene is transient (the study's decision), nothing is filed in the journal or saved.

## Speech (`voice.ts`)

Lines under `workshop.*`: `intro`, `instruct.turn` ("Tap the crank to make your show move!"), `instruct.ask.bow` ("Make the bird bow when the flower looks at it!"), `instruct.ask.stretch` ("Make the bird stretch up when the flower looks at it!"), `instruct.show` ("Your show! Fit the cam the way you like, then take a bow."), `refit` ("Flip! The bump is on the other side now."), `bowed` ("The bird bowed to the flower!"), `stretched` ("The bird stretched up to the flower!"), `not.bow` ("That was a stretch. Can you make it bow?"), `not.stretch` ("That was a bow. Can you make it stretch?"), `met`, `hint` ("Try the cam the other way round."), `bow` ("Take a bow!"). Every line is about **this box**: "the bump pushes the bird up" describes the toy on screen. No line about real machines or clocks (decision 3).

## Rule tests (`logic.test.ts`)

- **Lift:** for both fits and every `k` in `0..15`, `lift` equals the exact table above in units of `e`, and is periodic in 4.
- **Contact and foot:** at 360 sampled shaft angles the contact offset `|e · sin(θ − φ)|` stays at least 8 inside half the foot's width, and the foot never rises above the collar's lower edge nor the cam's lowest point passes below the box floor.
- **Chain:** all three sprockets have equal teeth and the propagated angles are equal and same-signed; the chain's straight runs clear the cam's swept circle (`R + e`), no chain segment crosses the rod's travel, and the chain slot is at least 60 from the collar, mirrored and unmirrored.
- **Fit:** refitting changes `φ` by exactly `π` and returns `k` to 0; two refits restore the original fit.
- **Requests:** `met` holds for exactly one fit per request; every seeded level-2 round (500 seeds) has three cases, at least one of each request, each starting unmet; changing the ask before the first turn re-sets the fit so the case is still unmet.
- **Help:** `helpFor` in every reachable state leads to a met case within one refit and at most two quarter turns; a scripted case (turn to a look, turn to a second look, Show a hint, Show a hint again) counts exactly one hint, and the glow and supported finish together count one.
- **Free show:** Take a bow is unavailable before eight quarter turns, available after, whatever the refits; level 1 and the level-2 show report misses 0 and hints 0.
- **Authored first rounds** match the stories above.
- **Layout:** `workshopLayout` at the four views `lands.test.ts` uses (landscape, portrait, phone, notch) and every `UPRIGHT_VIEWS` entry through `uprightProblems` (`src/games/upright-check.ts`): handwheel, the cam's swept circle, both request pictures and Take a bow at their minimums; nothing over the Home button or the guide's corner; everything inside `view`; null rather than a smaller handwheel or cam.
- **Registry, lands and how-to tests** pass with the new game.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `touchDemo: true`; `autotouch()` follows `helpFor`. Level 1: two handwheel taps, a cam tap, six handwheel taps, Take a bow. Level 2: handwheel taps to the look, a cam tap if unmet, handwheel taps to the look; then the free show. No circular gesture.
- **How-to card** (`src/content/howto.ts`). Goal: "Make a little show move with a crank and a cam."
  - Steps: "Tap the crank: the chain turns the cam and the flower, and the bump lifts the bird" (all levels); "Tap the cam to fit it the other way round" (all levels); "Make the bird bow or stretch when the flower looks at it" `{ from: 2, to: 2 }`; "Take a bow when the show is ready" (all levels).
  - Finish: "She took a bow."
  - Notes: "Nothing here is ever wrong: a show that does the other thing tells her which way to fit the cam" (all levels); "Show a hint, the glowing cam and the cam fitting itself each count as a hint, once per ask" `{ from: 2, to: 2 }`; "Take turns: one picks bow or stretch, the other fits the cam" `{ from: 2, to: 2 }`.
- **Registration:** ID `puppet-workshop`, name "Puppet Workshop", spoken title `game.puppet-workshop` ("Puppet workshop"). Region (subject) `tinker-lab`. Challenge `space`, as Gear Garden and Gadget Bench. Skills `['cause-and-effect', 'simple-machines', 'cams', 'timing']` (`cams` and `timing` new free strings). Child `GAMES` only. Hub icon: a little box with a handwheel and a bird on a rod. Sticker: the songbird bowing to a seeded flower.
- **Art:** code-drawn in `src/games/puppet-workshop/art.ts` with `src/art/palette.ts`: the box, cutaway, handwheel, sprockets, chain, cam with its bump dot, rod, collar, foot, songbird, flowers. Friends from `CRITTERS`. No imported art or audio.
- **Co-play:** the role swap above. **Off-screen** (spoken tip): "Look for something at home that goes up and down when something else goes round." (noticing only; no build or tool instructions, per the 2026-10-23 decision.)
- **Couch:** none. **Rework couplings:** none required and nothing saved.

## Home land and capacity

Default **Painted Canyon** (land id `treehouse`), beside Gear Garden and Gadget Bench, the land the study's Tinker Lab default fell back to for Gear Garden. Tinker Lab already pages at pre-K and up (24 to 32 games). Measured 2026-11-30 with a throwaway `visibleIn`/`landPages` probe at `6e56d8330` (not committed), Puppet Workshop's lowest band pre-K:

| Band | Painted Canyon today (hers / signpost) | With Puppet Workshop | Pages |
| --- | --- | --- | --- |
| lap | 5 / 6 | 5 / 7 | 1 |
| toddler | 8 / 3 | 8 / 4 | 1 |
| preschool | 11 / 0 | 11 / 1 | 1 |
| pre-K | 11 / 0 | 12 / 0 | 1 |
| school | 11 / 0 | 12 / 0 | 1 |
| grown-up | 11 / 0 | 12 / 0 | 1 |

It fills the land's last one-page spot at pre-K and up (host plus 12 games = 13); a later game there pages, which is allowed. `lands.test.ts` decides at build time; re-measure if the lowest band changes.

## Check tier

New-game tier: typecheck and unit tests (above, plus registry, lands, how-to and upright); one scripted play through a filtered browser case at level 1 (a refit, Take a bow) and level 2 (a case turned with the unmet fit, Show a hint, finish), one upright phone screenshot of level 2, `fingerdemo` at levels 1 and 2, and `npm run build` because the registry, lands, voice and how-to files change.

## Level 3 *Two riders*

Defined 2026-12-01 from the [READY line](../READY.md) and the study's U row ("set two outputs to turn together or in opposition", [audiences](../deep-dives/subjects/machines-tools.md#an-answer-for-every-audience)). Built 2026-12-01 ([PR #2600](https://github.com/rjdunlap/neo/pull/2600); [game page](../games/puppet-workshop.md#design-notes)). Everything in levels 1–2 above stays as it is; this section adds to it.

**Fun action and purpose:** the show box grows a second bird. A second songbird of another colour rides a second rod on the side away from the flower, its foot on a second cam, and the one crank turns both cams together. The friend now asks for a two-bird show: "make them **take turns**" (one up while the other is down) or "make them **move together**". She taps either cam to flip it, cranks to the flower's look and watches. The learning purpose is the study's phase case: **two riders on cams turned together keep the same timing to each other all the way round**; flipping one cam a half turn changes *together* into *taking turns*, and it does not matter which one she flips.

### What changes in the model

- **A second shaft, not the same shaft.** The READY line says "a second cam on the same shaft". Drawn face-on with shafts pointing into the screen, a second cam on the cam shaft would hide behind the first, so the second cam goes on a **second cam shaft** at `SHAFT2 = (−240, 0)` (mirrored with everything else), on the side away from the flower. A **second short chain** joins them: a second sprocket on the cam shaft, drawn behind the first chain's, looped to an equal sprocket on `SHAFT2`, both with `TEETH` teeth and radius `SPROCKET_R`. An ideal chain over equal teeth turns the two shafts the same way by the same angle (the same source fact level 1 checks), so the second cam is at `θ` exactly as if it shared the shaft. Do **not** route the first chain over a fourth sprocket: `SHAFT` lies inside the triangle of `SHAFT2`, `CRANK` and `FLOWER`, so an outside loop would miss it and a serpentine one would turn it backwards. `chainRuns` stays the three-sprocket loop; the second chain's two runs are the horizontal lines `y = ±SPROCKET_R` from `SHAFT2.x` to 0, drawn behind both cams.
- **Second rider:** the same rod, collar, flat foot (`FOOT_W` 76), `ROD` and `BIRD_R` as rider 1, on `SHAFT2`'s vertical line. Its lift is `lift(fit2, θ)`, the same formula with its own fit. The lid gets a **second collar** at `x = SHAFT2.x`, so at level 3 the lid has three openings (two collars and the chain slot); the chain slot stays at least 60 from both collars (it is on the flower's side of collar 1, so farther still from collar 2).
- **The box widens at level 3 only:** `BOX.x0` becomes `SHAFT2.x − 130 = −370` (the second cam's swept circle reaches −334), and the layout extent's `x0` becomes −390. Levels 1–2 keep today's box, extent and layout exactly.
- **Bird colours:** rider 1 keeps the seeded `birdColor`; rider 2 takes a different seeded colour from `BIRD_COLORS`. No line names a colour.
- **The fit pair:** `(fit1, fit2)`, each `down` or `up`. Refitting **either** cam flips that cam only and returns the crank, flower and **both** riders to the start pose (`k = 0`), as at level 2.
- **The asks:** `Pair = 'together' | 'turns'`. `metPair(fit1, fit2, ask)` is `fit1 === fit2` for `together` and `fit1 !== fit2` for `turns`. **Two of the four fit pairs meet each ask**, and both are accepted: `(down, down)` and `(up, up)` move together, `(down, up)` and `(up, down)` take turns. Flipping either cam always toggles which ask the pair meets.
- **Why the look is still the judge:** at odd quarter turns both riders are at lift `1·e` under every fit pair, so *together* and *take turns* can only be told apart at even `k`. A level-3 case completes **the first time the crank reaches a look** (`k ≡ 2 (mod 4)`) with a pair that meets the ask. At the look a together pair is both stretched or both bowed, a turns pair one of each.
- **The start pose already shows it, and that is the lesson:** at `k = 0` a together pair is both low or both high and a turns pair one of each, and that relation holds at every angle (for a turns pair the two lifts always add to `2e`, since `cos(θ) + cos(θ − π) = 0`). Spotting it before turning is the reasoning the level is for; she still turns to the look to finish, so she sees it move.
- **Help:** `help()` at level 3 returns "refit cam 2" when the pair does not meet the ask, else "turn". Cam 2 is the deterministic choice for Show a hint, the supported finish and the ghost finger, because it is the new part; flipping cam 1 is equally right and equally accepted.

### Rounds, accounting and role swap

- **Level 3 round:** three asks, then a free show. The **authored first case** asks `turns` from `(down, down)`: she turns twice, both birds stretch at the look, and the friend says "They moved together. Can you make them take turns?" She flips either cam, turns twice: one bird stretches and the other bows, the friend claps. The next two asks are seeded with **at least one `together`**, each starting from a seeded pair that does **not** meet it (for `together`, `(down, up)` or `(up, down)`; for `turns`, `(down, down)` or `(up, up)`). Then "Your show!": both cams flip freely, Take a bow after `BOW_AFTER` (eight) quarter turns, as at level 1.
- **Accounting** exactly as level 2: misses always 0; at most one hint per case, shared by Show a hint (refits cam 2 if unmet, else turns once), the glow (after `GLOW_AFTER` looks with an unchanged unmet pair, **both cams glow and wiggle**, since either flip fixes it) and the supported finish (`REFIT_AFTER` more such looks, then **cam 2** refits itself). Flipping either cam resets the unmet looks and the glow. The free show counts nothing.
- **Role swap:** the request card's two pictures are *together* (two birds both stretched beside a looking flower) and *take turns* (one stretched, one bowed), the friend's pick ringed. Until the crank first turns in a case, a tap on the other picture moves the ring and **cam 2 flips**, so the case still starts unmet. The how-to note names it.
- **Sound at the look:** each bird chirps its own pentatonic note (high stretched, low bowed, `src/audio/notes.ts`): a together pair chirps one note twice, a turns pair a high and a low one.

### Layout, targets and bands

- **Targets:** cam 2's tap target is its own swept circle, at least 130 across, and at least **40** from cam 1's swept circle, the handwheel, the pictures, Take a bow, the Home column and the guide's corner. Every level-1–2 minimum stands (handwheel 150, cams 130 and drawn 100, pictures 120, Take a bow 110). `WorkshopLayout` gains `cam2: Rect | null` (null below level 3).
- **Measured 2026-12-01** with a throwaway probe at `97614243f` (today's `workshopLayout` with only the extent's `x0` moved to −390, not committed): scale 1.04 on every upright view (phone, small, tall, captioned; full-width area 768), 0.949 sideways at 1024 × 768, 1.319 on the sideways phone and notch views, 1.40 on the 1024 × 1365 portrait view, against a minimum of 0.789. The tightest gaps were cam 2 to cam 1 49 (sideways), cam 2 to the pictures 83 and to Take a bow 93 (both sideways), mirrored or not. These are **provisional** until the box and second chain are drawn; the rule tests decide.
- **Bands:** school `{1, 3}`; pre-K stays `{1, 1}`; no grown-up range (decision 2 stands). `LEVEL_NAMES[3] = 'Two riders'`; `describeLevel(3)`: "Two riders: three asks to make two birds take turns or move together by flipping either cam, then a free show".

### Speech, how-to card and ghost finger

- **Voice** (`workshop.*`, all new): `instruct.ask.turns` ("Make the two birds take turns when the flower looks!"), `instruct.ask.together` ("Make the two birds move together when the flower looks!"), `turns` ("They took turns!"), `together` ("They moved together!"), `not.turns` ("They moved together. Can you make them take turns?"), `not.together` ("They took turns. Can you make them move together?"), `hint.two` ("Try one cam the other way round."). Every line is about this box (decision 3). The `workshop` prefix is not in `scripts/voice-clips/clips.mjs` `PREFIXES`, so these stay on device speech and **no clip needs rendering**; run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts` change.
- **How-to card:** the level-2 step stays `{ from: 2, to: 2 }`; add a step `{ from: 3 }`: "Flip either cam so the two birds take turns or move together." The step "Tap the cam to fit it the other way round." stays for all levels. A level-3 note `{ from: 3 }`, kept short for the 840-character card limit: "Nothing here is ever wrong, and flipping either cam is right. Show a hint, the glowing cams and a cam fitting itself count as one hint per ask. Take turns: one picks the ask, the other fits the cams."
- **Ghost finger:** `autotouch()` follows `help()`: handwheel taps to the look, a cam-2 tap if unmet, handwheel taps to the look; then the free show (two handwheel taps, a cam-1 tap, six handwheel taps, Take a bow).

### Rule tests (`logic.test.ts`, `upright.test.ts`)

- **Two lifts:** for all four fit pairs and every `k` in `0..15`, each rider's lift equals `liftSteps` for its own fit; at 360 sampled angles a together pair's lifts are equal and a turns pair's add to exactly `2E`; at odd `k` both riders are at `1·E` under every pair.
- **Asks:** `metPair` holds for exactly two pairs per ask; flipping either cam toggles it.
- **Second chain:** both cam shafts' sprockets have `TEETH` teeth and turn by equal, same-signed angles; the second chain's runs lie below both feet's lowest point (`E − R` = −42, runs at −24 and +24) and inside the widened box, mirrored and unmirrored; the chain slot is at least 60 from both collars; the first chain's runs are unchanged.
- **Rounds:** 500 seeds of level 3: three asks, the first `turns` from `(down, down)`, at least one `together`, each starting unmet; `pickAsk` flips cam 2 and the case stays unmet; Start again restores the plan.
- **Help:** from every reachable state `help()` reaches a met case within one refit and at most two quarter turns; met with a cam-1 flip as well as a cam-2 flip; the scripted case (look, look, Show a hint, Show a hint) counts one hint; the glow and supported finish together count one.
- **Free show:** Take a bow only after eight quarter turns, whatever the flips; misses 0 and hints 0.
- **Layout:** level 3 at the four `lands.test.ts` views and every `UPRIGHT_VIEWS` entry through `uprightProblems`, mirrored and not: cam 2 at least 130 and 40 clear of every other target; nothing over the Home column or guide corner; null rather than shrink. Levels 1–2 return the same scale and origin as before (the box widens only at 3).

### Level 3 check tier

New levels on an existing interaction (taps on a crank and a cam): typecheck, the rule and upright tests above plus registry, lands, how-to and barrels tests, one filtered scripted play of level 3 (a case turned with an unmet pair, a cam-1 flip that meets it, Show a hint on the next case, finish), one upright phone screenshot of level 3, and `fingerdemo` at level 3. `npm run build` only if shared files change.

## Level 4 *This bird, that bird*

Defined 2026-12-04 from the [READY line](../READY.md) (its working title *One rider anchored*) and this page's [What comes next](#what-comes-next). Built 2026-12-04 ([game page](../games/puppet-workshop.md)). Everything in levels 1–3 stays as it is; this section adds to it.

**Fun action and purpose:** the same two-bird box as level 3. The friend's ask now names **what each bird does** at the look: "make the bird by the flower stretch up and the far bird bow", or both stretch, or both bow. At level 3 either flip was right, because *together* and *take turns* only care how the two cams sit against each other. Here each bird's pose is pinned, so **exactly one of the four fit pairs** meets the ask, and some starts need **both** cams flipped. The learning purpose is the study's U row taken one step on: she still reads the phase between two riders, and now also has to set each cam's own phase against the shared crank, which means working out **which** cam to flip, not just that one should flip.

### What changes in the model

- **The asks:** a new request kind `Poses = [Ask, Ask]` (rider 1's pose at the look, rider 2's), so `Request = Ask | Pair | Poses`, with `isPoses(r)` beside `isPair`. All four poses are possible asks: `[stretch, stretch]`, `[stretch, bow]`, `[bow, stretch]`, `[bow, bow]`.
- **Meeting it:** `metPoses(fit1, fit2, [a1, a2])` is `meets(fit1, a1) && meets(fit2, a2)`, reusing level 2's `meets`. Exactly one fit pair meets each ask (`fitFor(a)` is `unmetFit`'s opposite: stretch needs bump down, bow bump up). As at level 3, a case completes **the first time the crank reaches a look** (`k ≡ 2 (mod 4)`) with fits that meet the ask. At odd quarter turns both birds sit at `1·E` under every pair, so the look is still the judge.
- **Wrong cams:** `wrongCams(fit1, fit2, ask)` lists the cams whose fit does not meet their bird's pose: none, `[1]`, `[2]` or `[1, 2]`. A case's **distance** is its length at the start.
- **Box, riders, chains, colours and layout:** exactly level 3's (`boxFor`, `collarsFor`, `extentFor` and `workshopLayout` already take `level >= 3`), so **no geometry changes** and no new layout probe is needed; the rule tests re-run level 3's layout checks at level 4.

### Rounds

- **Level 4 round:** three asks, then a free show, as at levels 2–3.
- **Authored first case:** ask `[stretch, bow]` from `(down, down)`. She turns twice: both birds stretch. The friend says "The far bird stretched. Can you make it bow?" Flipping cam 2 meets it. Flipping cam 1 instead is an experiment like any other: both birds now do the wrong thing at the look and the line says so. Distance 1, but the first case where only **one** of the two flips is right.
- **Cases 2–3, seeded:** two asks drawn from the four poses, not both the same, and not the authored ask again as case 2. **At least one of the two starts at distance 2** (both cams wrong); the other starts at distance 1 or 2, drawn evenly. A distance-1 start flips the cam of a seeded bird (near or far), so over 500 seeds both cams are the wrong one in some first-flip cases. No case ever starts met.
- **Free show:** "Your show!", both cams flip freely, Take a bow after `BOW_AFTER` (eight) quarter turns, as at levels 1 and 3.

### Accounting and help

- **Accounting** exactly as levels 2–3: misses always 0; at most **one hint per case**, shared by Show a hint, the glow and the supported finish. The free show counts nothing.
- **Help order:** `help()` at level 4 returns `refit` (cam 1) when cam 1 is wrong, else `refit2` when cam 2 is wrong, else `turn`. Deterministic near-bird-first, so Show a hint, the supported finish and the ghost finger agree.
- **Show a hint:** refits the first wrong cam (or turns once if the fits already meet the ask). At distance 2 a second Show a hint refits the other cam and is **not** a second hint (the case has already counted one).
- **The glow:** after `GLOW_AFTER` looks with unchanged unmet fits, **only the wrong cams** glow and wiggle (level 3 glowed both, since either flip worked; here a glow on a right cam would mislead). A flip of a wrong cam that leaves the other still wrong resets the looks and the glow as any refit does, and the next glow shows only the one left.
- **Supported finish:** `REFIT_AFTER` more looks after the glow refit the first wrong cam. At distance 2 the same cycle (glow, then refit) then fixes the second, still inside the case's one counted hint, so every case can finish untouched: at most two refits and, after each, two looks plus `REFIT_AFTER`. If she flips a **right** cam, that cam is now wrong, and help fixes it in the same order.

### Role swap and the request card

- **Two pictures, one per bird.** Level 3's two-picture card (`l.pictures`, same rects) shows **rider 1's bird** in its colour in its asked pose beside a looking flower, and **rider 2's bird** likewise. Where the two pictures sit side by side, their order follows the birds' order on screen (mirrored with the box), so the left picture is the left bird. Both pictures are always fully shown (no ring and no dimming: neither is "the pick"; both together are the ask).
- **Swapping roles:** until the crank first turns in a case, a tap on a picture **toggles that bird's asked pose** (stretch ↔ bow) and **flips that bird's cam**, so the case keeps its distance and still starts unmet. `pickAsk` gains this form at level 4 (`pickPose(rider)`); a tap after the first turn does nothing, as at levels 2–3. One player sets each bird's pose, the other fits the cams.
- **Sound at the look:** each bird chirps its own note, as at level 3.

### Speech, how-to card and ghost finger

- **Voice** (`workshop.*`, all new, every line about this box, never a colour, decision 3): the four instructions `instruct.poses.ss` ("Make both birds stretch up when the flower looks!"), `instruct.poses.sb` ("Make the bird by the flower stretch up and the far bird bow!"), `instruct.poses.bs` ("Make the bird by the flower bow and the far bird stretch up!"), `instruct.poses.bb` ("Make both birds bow when the flower looks!"); the not-yet lines `not.near.bow` ("The bird by the flower stretched. Can you make it bow?"), `not.near.stretch` ("The bird by the flower bowed. Can you make it stretch up?"), `not.far.bow` ("The far bird stretched. Can you make it bow?"), `not.far.stretch` ("The far bird bowed. Can you make it stretch up?") and `not.both` ("Both birds did the other thing. Can you fix them both?"); and `hint.which` ("Which bird did the other thing? Try its cam."). A met look reuses `workshop.met`. "By the flower" and "far" are relative to the flower, so they hold mirrored and upright. The `workshop` prefix is on device speech only, so **no clip needs rendering**; run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts` change.
- **How-to card:** the level-3 step becomes `{ from: 3, to: 3 }`; add `{ from: 4, text: 'Fit each cam so each bird does what the friend asked.' }`. The level-3 note becomes `{ from: 3, to: 3 }`, and a level-4 note `{ from: 4 }`: "Each bird's pose is pinned, so only one way of fitting the cams is right, and some asks need both cams flipped. Show a hint, the glowing cams and a cam fitting itself count as one hint per ask. Take turns: one taps the pictures to set each bird, the other fits the cams." Keep the card under its 840-character limit, and no line names another level.
- **Ghost finger:** `autotouch()` follows `help()`, as at level 3: handwheel taps to the look, then a tap on each wrong cam in help's order, then handwheel taps to the look; then the free show.
- **Names:** `LEVEL_NAMES[4] = 'This bird, that bird'`; `describeLevel(4)`: "This bird, that bird: three asks that set what each of two birds does at the look, by fitting each cam the right way round, then a free show".

### Bands

School `{1, 4}`; pre-K stays `{1, 1}`; still no grown-up range (decision 2 stands: a grown-up variant waits on the design cases).

### Rule tests (`logic.test.ts`, `upright.test.ts`)

- **Asks:** for every one of the 16 (ask, fit pair) combinations, `metPoses` holds for exactly one fit pair per ask, and `wrongCams` lists exactly the cams whose bird's pose at the look differs from the ask.
- **Rounds:** 500 seeds of level 4: three asks, the first `[stretch, bow]` from `(down, down)`; cases 2–3 not the same ask, case 2 not the authored ask; at least one of cases 2–3 at distance 2; every case starts unmet; over the seeds, distance-1 starts make cam 1 and cam 2 each the wrong one at least once. Start again restores the plan.
- **Role swap:** `pickPose(r)` before the first turn toggles rider `r`'s asked pose and flips cam `r`, keeping the distance; it does nothing after the first turn, in the free show or once done.
- **Help:** from every reachable state `help()` reaches a met case within two refits and, after the last, two quarter turns; it never refits a right cam; the scripted case (look, look, Show a hint, Show a hint at distance 2) counts one hint; glow plus supported finish at distance 2 counts one and finishes; the glow lists only wrong cams.
- **Free show and levels 1–3:** Take a bow only after eight quarter turns; misses 0 and hints 0 in the show; level 1–3 rounds and asks unchanged for the same seeds.
- **Layout:** level 4 at the four `lands.test.ts` views and every `UPRIGHT_VIEWS` entry, mirrored and not, through the same checks as level 3 (cam 2 at least 130 and 40 clear; nothing over the Home column or guide corner), and the two pictures in bird order where they sit side by side.

### Level 4 check tier

New level on an existing interaction (taps on a crank, two cams and two pictures): typecheck, the rule and upright tests above plus registry, lands, how-to and barrels tests, one filtered scripted play of level 4 (`BROWSER_SUITE` for this game at level 4 on a 390 × 844 touch phone: a distance-2 case with one right flip, one look, the second flip; Show a hint on the next case; finish), one 390 × 844 screenshot at deviceScaleFactor 2 in `docs/screenshots/puppet-workshop-4/`, and `fingerdemo` at level 4. `npm run build` only if shared files change.

## What comes next

- **Level 3, two riders:** [defined above](#level-3-two-riders) and built 2026-12-01.
- **Level 4, one rider anchored:** [defined above](#level-4-this-bird-that-bird) as *This bird, that bird* (2026-12-04) and built the same day.
- **A second cam shape** (a two-bump cam, so the rider bobs twice a turn): [defined 2026-12-04](puppet-workshop-5.md) as level 5 (*A second cam shape*; `R0 = 64, A2 = 15`, convexity `r₀ + s + s″ >= 34 > 0` verified across 3,600 angles, build queued in [READY](../READY.md)).
- **Grown-up design cases** (M and G rows): repair a mis-timed scene for someone else and show a second working fit, if the developer adds a grown-up range (decision 2).
- **Kept scenes** wait on the rework's creature-home collection rules (the study's 2026-10-23 decision).

## Open decisions

1. **Home land.** Default Painted Canyon as measured; alternative Music Mountain beside Puppet Stage (9 games with it, one page at every band).
2. **Grown-up range.** Default none at levels 1–2; a grown-up variant waits on the design cases above.
3. **Real-world words.** Default none: every line describes this box. A line connecting it to real automata joins after the building session's source check.
4. **Glow as a hint.** Default counted, as Gear Garden counts answer-revealing help.
5. **Name.** Default "Puppet Workshop", the study's name; it sits in a different land from Puppet Stage and its icon is a crank box, not a stage.
