# Puppet Workshop

<!-- generated: from src/games/puppet-workshop; edit the text below the end mark (npm run game-docs) -->

**ID:** `puppet-workshop` · **Land:** Painted Canyon · **Ages:** pre-K–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** cause-and-effect, simple-machines, cams, timing

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1 |
| school | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | Make it move: turn the crank, flip the cam whenever she likes and watch the bird and flower, then take a bow |
| 2 | Bow or stretch: three asks to make the bird bow or stretch up when the flower looks at it, by fitting the cam the right way round, then a free show |

<!-- end generated -->

**Starts as:** a little wooden show box: tap the crank and one chain turns the cam inside the box and a flower on the lid together, while a songbird on a rod rises and dips as the cam's bump passes under its flat foot; tap the cam to fit it the other way round and watch the bird bow or stretch when the flower looks at it

**Grows into:** level 1 *Make it move*, a free show ending with Take a bow after two full turns; level 2 *Bow or stretch*, three asks from a friend to make the bird bow or stretch up when the flower looks, with a role swap, then a free show; no misses, one hint per ask, nothing kept, in Painted Canyon

## Design notes

*Slice 4 of the [machines-and-tools study](../deep-dives/subjects/machines-tools.md#build-slices-in-order); [definition](../definitions/puppet-workshop.md).* A cam turns round-and-round motion into up-and-down motion, and where the bump sits on the shaft decides when the rider is up. Every frame of motion is computed from the mechanism (`logic.ts`): the shaft angle is a whole number of quarter turns, the flat-footed follower rests on an eccentric disc and rises exactly `e(1 − cos(θ − φ))`, and an ideal chain over three equal sprockets turns the crank, the cam shaft and the flower by the same angle the same way. Bump down, the bird stretches up when the flower's heart petal looks at it (every second half turn); bump up, it bows. The start pose shows the opposite of the look, so she has to turn and watch.

Input is two taps: the big handwheel (one quarter turn, one more may queue) and the cam's fixed swept circle (refit: the cam slides off, flips and slides back while everything glides to the start pose). Level 2's request card shows both pictures with the friend's pick in front; before the first turn of a case a tap on the other picture changes the ask and the cam flips so the case still starts unmet. Misses are always 0. At level 2, Show a hint, the cam's glow after two unmet looks and the cam refitting itself after two more share one hint per ask; level 1 and the free show count nothing, and Take a bow appears only after eight quarter turns of a show, so an untouched round never finishes. Upright on a phone the card crosses the top, the box fills the middle and Take a bow sits at the bottom with the flower and handwheel on the right; sideways a column away from the flower holds the card and Take a bow, and level 2 seeds a mirrored scene. The ghost finger follows the rules' help. Code-drawn art, device speech (no rendered clips yet), no real-world words (decision 3).

**Chain route (a deviation, 2026-12-01).** The definition asks that no chain segment cross the rod's travel. With every sprocket equal and the cam shaft's sprocket behind the cam, the rising run must leave that sprocket within the foot's width, so inside the box it passes behind the cam and foot; the tests check the route above the lid (no run within the foot's half-width up to the rod's top), the one chain slot at least 60 from the collar, and the crank-to-flower run clear of the cam's swept circle.
