# Puppet Workshop

<!-- generated: from src/games/puppet-workshop; edit the text below the end mark (npm run game-docs) -->

**ID:** `puppet-workshop` · **Land:** Painted Canyon · **Ages:** pre-K–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** cause-and-effect, simple-machines, cams, timing

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1 |
| school | 1–5 |

| Level | Plays like |
| --- | --- |
| 1 | Make it move: turn the crank, flip the cam whenever she likes and watch the bird and flower, then take a bow |
| 2 | Bow or stretch: three asks to make the bird bow or stretch up when the flower looks at it, by fitting the cam the right way round, then a free show |
| 3 | Two riders: three asks to make two birds take turns or move together by flipping either cam, then a free show |
| 4 | This bird, that bird: three asks that set what each of two birds does at the look, by fitting each cam the right way round, then a free show |
| 5 | A second cam shape: three asks to make the bird bob once or twice a turn and bow or stretch when the flower looks, then a free show |

<!-- end generated -->

**Starts as:** a little wooden show box: tap the crank and one chain turns the cam inside the box and a flower on the lid together, while a songbird on a rod rises and dips as the cam's bump passes under its flat foot; tap the cam to fit it the other way round and watch the bird bow or stretch when the flower looks at it

**Grows into:** level 1 *Make it move*, a free show ending with Take a bow after two full turns; level 2 *Bow or stretch*, three asks from a friend to make the bird bow or stretch up when the flower looks, with a role swap, then a free show; level 3 *Two riders*, a second songbird on a second cam joined by a short chain, three asks to make the two birds take turns or move together by flipping either cam, then a free show; level 4 *This bird, that bird*, the same box with each bird's pose pinned at the look, so exactly one way of fitting the two cams is right and some asks need both flipped, with the request card's two pictures (one per bird) toggling each bird's pose, then a free show; no misses, one hint per ask, nothing kept, in Painted Canyon

## Design notes

*Slice 4 of the [machines-and-tools study](../deep-dives/subjects/machines-tools.md#build-slices-in-order); [definition](../definitions/puppet-workshop.md).* A cam turns round-and-round motion into up-and-down motion, and where the bump sits on the shaft decides when the rider is up. Every frame of motion is computed from the mechanism (`logic.ts`): the shaft angle is a whole number of quarter turns, the flat-footed follower rests on an eccentric disc and rises exactly `e(1 − cos(θ − φ))`, and an ideal chain over three equal sprockets turns the crank, the cam shaft and the flower by the same angle the same way. Bump down, the bird stretches up when the flower's heart petal looks at it (every second half turn); bump up, it bows. The start pose shows the opposite of the look, so she has to turn and watch.

Input is two taps: the big handwheel (one quarter turn, one more may queue) and the cam's fixed swept circle (refit: the cam slides off, flips and slides back while everything glides to the start pose). Level 2's request card shows both pictures with the friend's pick in front; before the first turn of a case a tap on the other picture changes the ask and the cam flips so the case still starts unmet. Misses are always 0. At level 2, Show a hint, the cam's glow after two unmet looks and the cam refitting itself after two more share one hint per ask; level 1 and the free show count nothing, and Take a bow appears only after eight quarter turns of a show, so an untouched round never finishes. Upright on a phone the card crosses the top, the box fills the middle and Take a bow sits at the bottom with the flower and handwheel on the right; sideways a column away from the flower holds the card and Take a bow, and level 2 seeds a mirrored scene. The ghost finger follows the rules' help. Code-drawn art, device speech (no rendered clips yet), no real-world words (decision 3).

**Chain route (a deviation, 2026-12-01).** The definition asks that no chain segment cross the rod's travel. With every sprocket equal and the cam shaft's sprocket behind the cam, the rising run must leave that sprocket within the foot's width, so inside the box it passes behind the cam and foot; the tests check the route above the lid (no run within the foot's half-width up to the rod's top), the one chain slot at least 60 from the collar, and the crank-to-flower run clear of the cam's swept circle.

**Level 3, two riders (2026-12-01).** The second rider stands on the side away from the flower over a second cam shaft at (−240, 0), joined to the cam shaft by a second short chain of equal sprockets drawn behind both cams; the box and the scene's extent widen at level 3 only, so levels 1–2 keep their exact layout (checked by comparing every view's scale and origin before and after). An ask is judged at the flower's look, where *together* is both birds stretched or both bowed and *take turns* one of each; both fit pairs that give the asked relation are accepted, so flipping either cam is right. Show a hint, the supported finish and the ghost finger flip cam 2 (the new part); the glow lights both cams. Each bird chirps its own note at the look, the second a moment after the first. The friend stands at the lid's far end. `workshopLayout` returns null unless cam 2's swept circle stays 40 clear of every other target and the Home and guide corners.

**Level 4, this bird, that bird (2026-12-04).** No geometry changes: level 4 reuses level 3's box, riders, chains and layout exactly (a rule test compares the two layouts at every land view and an upright phone). An ask is a pair of poses, near bird first (`Poses`), met only by the one fit pair `fitFor` gives; `wrongCams` lists the cams whose bird does the other thing, and a case's distance is how many there are at the start. The first case is authored (stretch by the flower, bow far away, from both bumps down: only the far cam is wrong), and at least one of the two seeded cases starts with both cams wrong. Help is near bird first, so Show a hint, the supported finish and the ghost finger agree, and only the wrong cams glow; at distance 2 the glow-then-refit cycle runs twice inside the case's one counted hint. The request card shows one bird per picture in its colour and asked pose, neither dimmed; side by side (upright) they follow the birds' order on screen (`pictureRiders`), and a tap before the first turn toggles that bird's pose and flips its cam, so the case keeps its distance. An unmet look says which bird did the other thing (or both), never naming a colour; a met look goes straight to the friend's cheer. The `workshop` lines stay on device speech, so no clip was rendered.
