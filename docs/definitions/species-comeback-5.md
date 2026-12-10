# Species Comeback, level 5: Two release sites (definition)

**Defined:** 2026-12-10, one new `grownup` rung (`grownup: { min: 1, max: 5 }`), appended above [levels 1–4](species-comeback.md#levels) as that definition's named later case ("two release sites with different notes, the study's deeper G rung"). **Built:** 2026-12-10 ([game page](../games/species-comeback.md)); the ghost finger plays only right moves (guided first play points where it does), so the demonstration misses this definition lists are left to the browser play. The how-to card shows at most four steps a level, so level 5 has its own combined pairing step rather than widening "Tap two turtles…" and "Nor cousins…" to level 5. The site signs are text cards with a flag in the site's colour, not painted scenes; the release step shows the painted site cards.

`describeLevel(5)`: "Two release sites: each already has a turtle, so plan nests whose young have no close family there".

## Why this rung

Levels 1–4 pair turtles so the next hatchlings come from distant relatives, then pick one site for all of them. Real reintroductions release into more than one place, and a place that already holds animals from an earlier release has family there. The [zoo-animals study](../deep-dives/subjects/zoo-animals.md#an-answer-for-every-audience)'s **G, play** row names this rung: "larger trees and two release sites with different constraints". Level 5 keeps the one rule the game already teaches (no close family together) and carries it one step further: the rule also holds between a hatchling and the turtle already living where it is released, because in a few springs they could nest together. The learning is that a breeding plan and a release plan are one plan: a pair that looks fine on the tree can make young who have nowhere to go.

One meaning per level, as before. Level 5 has no keeper's plans and no needs puzzle: both sites have everything on the needs card, and the only difference between them is who already lives there.

## The rule

The pairing rule is level 2's (depth 2: no brothers and sisters, no cousins, no aunt or uncle with a niece or nephew). Level 5 adds one rule, said by the pet and on the how-to card:

6. **Every hatchling needs a site with no close family.** Each site's sign names the one turtle released there last year (its **resident**). A hatchling may go to a site only when it is not close family of that site's resident at depth 2 (`kin(tree, hatchling, resident, 2)` is false). As drawn, that means a hatchling whose parent is the resident's brother or sister may not go there (the resident is its aunt or uncle); a resident who is only a great-aunt is far enough.

A nest whose young would have close family at **both** sites has no home. Making that nest is a miss at the pairing step, explained like a forbidden pair, because Spring could never be followed by a release.

## The model

- **The tree** is level 4's shape (`founders: 4`, `young: [3, 2, 2, 2]`, two earlier nests with two third-generation turtles each, the second sharing a family with the first, so 21 turtles and `MORE_NAMES` as built for level 4). Two of the young who did not nest are the **residents**: one per site, from two different founder families, each with at least one brother or sister still free. Residents are drawn faded like nested turtles, with a small flag in their site's colour on the name tag, and are not touch targets for pairing (tapping one says its name and where it lives, free). That leaves **7 candidates** (3 young, 4 third generation) and a **target of 3** nests.
- **Sites:** the two authored `SITES` that have every need, Reedy Pond and Sunny Bank, in seeded order, each given its resident (more suiting sites are not needed: the residents, not the places, make the puzzle). `quiet` decides nothing, as at level 3.
- **`homes(tree, a, b, residents)`:** for a would-be nest `a`+`b`, which sites its hatchlings may go to (a hatchling with parents `a` and `b` tested against each resident by `kin` at depth 2). Two siblings from one nest always have the same homes, so the release is by brood, not by hatchling.
- **`allowed` at level 5** is level 2's pair rule plus a non-empty `homes`. `plans`, `best`, `extend` and `blocking` take that rule, so the one-step help never suggests a homeless nest.
- **Generation** (`fits` for level 5, redrawn up to the level 4 bound of 2000): the solver's target equals 3; at least two distinct plans reach it; at least one tempting pair the kin rule forbids exists, and one of them is forbidden only at depth 2 (as level 2 requires); at least one opposite-sex pair the kin rule allows has **no home** (so the new rule is tested in every tree); and in **every** plan that reaches the target, at least one nest may go only to the first site and at least one only to the second (so each sign decides something at the release step).

### Probe (2026-12-10, before writing this)

A copy of `logic.ts` on `origin/main` drew level 4's tree with seeds 1–3000, picked the residents as above, enumerated every matching under the level 5 rule, and applied the conditions. 189 seeds (one draw in about 16) met every condition, against level 4's built one in thirty, so the 2000-draw bound leaves wide room. In every accepted seed: 7 candidates, target 3, two or four target plans, and **no** three-nest plan under the kin rule alone contains a homeless pair, so a homeless nest is always also a blocked plan (the miss tells her why before she finds out at Spring). The build's rule test repeats this over its seeds.

## What you do

1. **Pairing.** The tree fills the upper part of the wall as at level 4. Where level 4's note hangs, two **site signs** stand side by side (upright: one over the other), each with the site's painted scene, its name and its resident's card ("Larch lives here"). The instruction: "Three nests. No close family, and each nest's young need a place where none of their close family lives." Tap two turtles to fill a nest, as before. A finished nest shows a small flag under it for each site its young could go to, so the plan's release is visible while she makes it.
2. **A forbidden pair** (kin) is a miss, as at level 2. **A homeless nest** is a miss too: the nest bounces, both residents' cards light with the lines up to the shared grandparents, and the pet says "Pine and Lichen's young would be Larch's niece or nephew at Reedy Pond and Marsh's at Sunny Bank. They would have no home." Both turtles slide back.
3. **Spring** opens when the three nests are full, as before. Six hatchlings appear in three broods under the nests.
4. **Release.** The tree shrinks to its upper third and the two site signs grow into the two site cards (level 3's 280×220 cards, the resident standing at the water's edge). Tap a brood (both hatchlings lift together), then a site: the brood walks there. Sending a brood to a site where the resident is close family is a miss: the resident and the shared relative light, and the pet names them ("Larch lives at Reedy Pond. Pebble is Larch's mother and these hatchlings' grandmother."). The brood slides back.
5. **Finish** when the third brood arrives: the pet says the comeback line, then `ctx.finish`.

### First round, played (probe seed 4)

Founders Pebble and Flint have Reed (nested), Pine and Larch; Fern and Brook have Lichen and Marsh; Thistle and Burr have Dune (nested) and Ash; Alder and Sage have Teasel and Bramble (both nested). Third generation: Yarrow and Moss (of Dune and Bramble), Willow and Sorrel (of Teasel and Reed). **Larch lives at Reedy Pond; Marsh lives at Sunny Bank.** Candidates: Pine ♀, Ash ♀, Moss ♀, Lichen ♂, Yarrow ♂, Willow ♂, Sorrel ♂.

She pairs Pine with Lichen: they are not related, but their young would be Larch's and Marsh's nieces or nephews, so the nest bounces and both residents light (one miss). She pairs Pine with Yarrow (flag: Sunny Bank only), Moss with Lichen (Reedy Pond only) and Ash with Willow (both). Spring. At the release she sends Pine and Yarrow's brood to Reedy Pond: Larch and Pebble light, "Larch lives at Reedy Pond. Pebble is Larch's mother and these hatchlings' grandmother" (a second miss). She sends it to Sunny Bank, Moss and Lichen's to Reedy Pond, and Ash and Willow's to either. The other plan the solver lists (Ash with Sorrel instead of Willow) passes too.

## Accounting and help

- **Never a miss:** everything levels 1–4 list as free, plus tapping a resident or a site sign (name and resident said), lifting and putting down a brood, and tapping a site with nothing lifted (its sign is read).
- **A miss:** a kin pair, a homeless nest, a brood sent to a site where it has close family.
- **The glow after two misses** (`hints++` once per step) and **Show a hint**, per step as before: pairing glows the next pair of `extend` (or the nest `blocking` names); release glows the first unplaced brood and the site(s) it may go to. Two steps, so at most two hints.
- `ctx.finish({ misses, hints })` when the last brood settles: one ordinary sticker. Nothing saved; no journal entry ([decision 7](species-comeback.md#open-decisions) stands).

## Voice, how-to and layout

- **Voice lines** under `comeback.two.*` (first built as the unrendered `comebacktwo.*`; renamed and voiced 2026-12-10, [PR #3128](https://github.com/rjdunlap/neo/pull/3128), with clips for the two slot-free lines, `release` and `hint-home`, and device speech for the rest), each with a name slot where it can take one: `instruct` (`{n}`), `resident` (`{who}`, `{site}`: "{who} lives at {site}."), `homeless` (`{a}`, `{b}`, `{r1}`, `{s1}`, `{r2}`, `{s2}`), `release` ("Now take each brood to a place with no close family."), `site-kin` (`{who}`, `{site}`, then the existing `comeback.kin` wording for the shared relative), `brood-ok` (`{site}`), `hint-home` ("The glowing brood can go to the glowing place.").
- **How-to card:** steps `{ from: 5, to: 5 }`: "Each place already has one turtle: no nest's young may have close family there" and "After Spring, tap a brood, then a place it may go to"; the site-needs step stays `{ from: 3, to: 4 }`, the keeper's step `{ from: 4, to: 4 }`, and "Nor cousins…" widens to `{ from: 2, to: 5 }`. Finish `{ from: 5, to: 5 }`: "Each brood walks to its new home". Note `{ from: 5, to: 5 }`: "A nest whose young would have nowhere to go, or a brood sent to a place with family, counts as a miss with the relative shown".
- **Layout:** the tree is level 4's (21 turtles in three rows), laid out as level 4 is on `origin/main`: upright, 88-unit cards with the tree swiped sideways while the nests and site signs stay in place ([game page](../games/species-comeback.md#design-notes), `UPRIGHT_CARD` in `layout.ts`). The two site signs take level 4's `keeper.note` rect (upright across it, side by side; sideways the 270-wide column, stacked). The release step reuses level 3's site cards with two cards instead of three. Every brood and site card is at least 64 units and the nest row stays clear of the pet's corner; `upright.test.ts` adds level 5 at its views.
- **Ghost finger:** the homeless pair (the new rule explained), the first target plan's pairs, Spring, one brood to the wrong site, then each brood to its first allowed site.
- **Couch:** none, as for levels 1–4.

## Build proof

New level on the existing interaction (the new-levels tier): typecheck; rule tests (the probe's conditions over the test's seeds, `homes` for a nest under a resident's sibling and under a third-generation turtle, `extend` never returning a homeless nest, accounting for the played round: misses 2, hints 0); `upright.test.ts` at level 5; registry and how-to tests with `grownup` raised to 5; one filtered browser play of level 5 with one homeless nest and one wrong brood; `fingerdemo` at 5; a phone screenshot of each step. The turtles and sites stay invented, so no content reviewer is needed ([decision 1](species-comeback.md#open-decisions) covered the needs card and recovery lines; level 5 adds no claim about real animals beyond "a released turtle could later nest with family", which is the same pairing rule).
