# Silly Scene

<!-- generated: from src/games/silly-scene; edit the text below the end mark (npm run game-docs) -->

**ID:** `silly-scene` · **Land:** Puzzle Peaks · **Ages:** preschool–school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Finding an impossible part of a familiar scene, Telling an unusual idea from an impossible one

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1 |
| pre-K | 1–2 |
| school | 2–4 |

| Level | Plays like |
| --- | --- |
| 1 | Spot the silly thing |
| 2 | Two silly things |
| 3 | Could it happen? |
| 4 | Fix it: drag each silly thing to where it belongs |

<!-- end generated -->

**Starts as:** Tap the fish in the tree to hear why it belongs in the pond and watch it splash back into the water.

**Grows into:** Find two impossible things in a scene, then spot them even when something silly could really happen, like a dog wearing a hat.

## Design notes

- Each level opens with an authored scene. The pond opens level 1, the farm opens level 2, and the beach opens level 3. Later rounds use the same three backdrops and a seeded mix of props. The two finds in levels 2–3 always break different rules about place, parts or direction.
- Slots are 120 × 120 logical units in both orientations. A star stays at each find while its repair plays and the pet says what makes it impossible. Level 2 and 3 show how many stars remain. The companion repeats the instruction when tapped. One sticker follows the last repair and spoken reason.
- Tapping ordinary scenery, the companion or a found thing is free. An ordinary prop or the silly-but-possible prop counts once until the next find. Two distinct misses or Show me highlight the leftmost unfound thing, with one hint counted per find.
- The walking-fish reason compares the pictured feet with fins, since some fish use their fins to move along a surface.

- Level 4 (*Fix it*, school top) has two wrong-place things, a possible decoy and five fine things across four backdrops: the pond, farm and beach plus a new kitchen used only at level 4. She taps a thing and then a spot, or drags it, to one of three home spots. Dropping off the spots is free. A miss counts once per fine or possible thing and once per (thing, spot) pair. Two misses or Show me glow the thing and its spot. Its twenty `sillyfix.*` lines play as Kokoro clips since 2026-12-08 ([PR #3019](https://github.com/rjdunlap/neo/pull/3019)).
- Departure from the definition: the three home zones are paper picture tiles in one row along the bottom of the play area (y = h-95), not painted into the backdrop, so they stay clear on all 7 views.

## Sources for spoken reasons

- Fish fins, swimming and water. [Florida Museum of Natural History](https://www.floridamuseum.ufl.edu/discover-fish/fish/how-fish-swim/), [fish FAQ](https://www.floridamuseum.ufl.edu/discover-fish/fish/faq/).
- Turtle limbs, chicken anatomy and farm pigs. [San Diego Zoo Wildlife Alliance](https://animals.sandiegozoo.org/animals/turtle-and-tortoise), [Smithsonian's National Zoo](https://nationalzoo.si.edu/animals/chicken), [Penn State Extension](https://extension.psu.edu/so-you-want-to-raise-hogs).
- Rain from clouds, gravity and an apple falling. [NASA](https://www.nasa.gov/learning-resources/for-kids-and-students/what-are-clouds-grades-5-8/), [NOAA National Geodetic Survey](https://geodesy.noaa.gov/PUBS_LIB/basgeo.pdf).
- Ducks on ponds, owls perching and crabs on the shore. [Cornell Lab of Ornithology on mallards](https://www.allaboutbirds.org/guide/Mallard/lifehistory), [Cornell Lab of Ornithology on Great Gray Owls](https://www.allaboutbirds.org/guide/great_gray_owl/lifehistory), [Monterey Bay Aquarium](https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/hermit-crab).
- Pond and lily habitat. [Texas A&M AgriLife Extension](https://aquaplant.tamu.edu/plant-identification/alphabetical-index/water-lily/), [Penn State Extension](https://extension.psu.edu/water-for-wildlife-bird-baths-and-backyard-ponds).
- Everyday behaviors behind the possible props, including a dog wearing an accessory, a rabbit climbing into a small space and a cat climbing to a perch. [American Kennel Club](https://www.akc.org/expert-advice/advice/costumes-for-dogs-dressed-up/), [Rabbit Welfare Association & Fund](https://rabbitwelfare.co.uk/welfare-need/hiding/), [Cornell Feline Health Center](https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/feline-behavior-problems-destructive-behavior).
- Level 4 placements. Milk is kept cold. [USDA FSIS on refrigeration](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/refrigeration). Kites fly in moving air. [NASA Glenn on kites](https://www.grc.nasa.gov/www/k-12/airplane/kitefly.html). Sheep graze pasture. [UW–Madison Extension](https://fyi.extension.wisc.edu/forage/pasture-species-selection-for-sheep). Bread on the table and a sponge at the sink are everyday placement with no health claim.
