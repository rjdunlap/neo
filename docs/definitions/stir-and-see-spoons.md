# Stir and See level 6, *How many spoons?* (definition)

**Built:** 2026-12-08 ([PR #2954](https://github.com/rjdunlap/neo/pull/2954)), as written except that the guess and number cards replace the spoons in their row (rather than the second spoon dimming beside them), the row sits below the cups sideways as well as upright, and the co-play line and the jars beside the cups are left out (see [the game's page](../games/stir-see.md#design-notes)); this packet defines level ID 6, reserved by [the levels 1–5 definition](stir-and-see.md#levels).

Defined 2026-12-07 from [Stir and See's decision 2](stir-and-see.md#open-decisions) and slice 6 of the [matter study](../deep-dives/subjects/matter.md#build-slices-in-order). Decision 2 held the level until a science reviewer was named or the solubility sources were opened and cited. Under standing rule S1 ([2026-10-23](../archive/DECISIONS-2026-10-23.md#standing-rules)) the session checks the numbers itself, so this packet opens the sources, does the arithmetic below and records the check in its [verification entry](../verification/2026-12-07-define-stir-and-see-level-6-how-many-spoons.md).

**Fun action and purpose.** Two cups of the same plain water. She keeps stirring salt into one, a spoon at a time, and watches each spoon vanish until one spoon leaves some salt on the bottom that will not go away. Then she stirs sugar into the other, ten spoons, and every one vanishes. The learning purpose is **water can hold only so much of a powder, and how much depends on the powder: the same water holds far more sugar than salt**. Its anchor is NGSS [5-PS1-3](https://www.nextgenscience.org/pe/5-ps1-3-matter-and-its-interactions), "measurements of a variety of properties can be used to identify materials", whose clarification lists **solubility** among its example properties. The boundary there (mass and weight are not distinguished, no unseen particles) holds here too: the game counts spoons, never grams, and draws no particles. The count is also a plain counting and ten-frame exercise at the top of `school`.

## Sources opened, and the arithmetic

All figures are at room temperature (about 25 °C), for level spoons.

| Fact | Value used | Source (opened 2026-12-07) |
| --- | --- | --- |
| Salt (sodium chloride) in water | 36.0 g per 100 g of water at 25 °C | [PubChem, sodium chloride, Solubility](https://pubchem.ncbi.nlm.nih.gov/compound/5234#section=Solubility) |
| Sugar (sucrose) in water | 200 g per 100 mL at 25 °C (the same page also lists 2.12×10⁶ mg/L, 2100 mg/mL and "1 g dissolves in 0.5 mL"; 200 is the lowest, so it is used) | [PubChem, sucrose, Solubility](https://pubchem.ncbi.nlm.nih.gov/compound/5988#section=Solubility) |
| One level teaspoon of table salt | 6.0 g | [USDA FoodData Central, Salt, table (SR Legacy 173468), portions](https://fdc.nal.usda.gov/food-details/173468/nutrients) |
| One level teaspoon of granulated sugar | 4.2 g | [USDA FoodData Central, Sugars, granulated (SR Legacy 169655), portions](https://fdc.nal.usda.gov/food-details/169655/nutrients) |

Water at room temperature is taken as 1 g per mL. The game measures water in **scoops** of 20 mL, and a cup holds 2 or 3 scoops.

| Cup | Salt it can hold | Salt spoons that vanish | The next salt spoon | Sugar it can hold | Ten sugar spoons |
| --- | --- | --- | --- | --- | --- |
| 2 scoops (40 mL) | 14.4 g | **2** (12 g, 83% of the limit) | 3rd: 18 g, 125%, so some stays | at least 80 g (about 19 spoons) | 42 g, 53%: all vanish |
| 3 scoops (60 mL) | 21.6 g | **3** (18 g, 83%) | 4th: 24 g, 111%, so some stays | at least 120 g (about 28 spoons) | 42 g, 35%: all vanish |

So **one scoop of water holds about one spoon of salt**, and the same water holds roughly eight times as many level spoons of sugar (about 47 teaspoons of sugar per 100 mL against about 6 of salt). Both cup sizes keep a clear margin on each side of the salt count, which is why they were chosen: a 50 mL or 100 mL cup puts a whole spoon count exactly on the limit (18 g in 50 mL, 36 g in 100 mL). Sugar's limit is never reached in the game; the claim is only "still vanishing at ten", which holds with room to spare. The spoon that "stays" does partly dissolve in real water (in the 3-scoop cup about 3.6 g of the fourth spoon's 6 g); the game draws only the part that stays, as a small heap, and says "some stays", never "it all stays".

**What the game does not claim.** Real salt near its limit needs minutes of stirring; the game's stir is the same pretend second as levels 1–5, and the definition says so here rather than on screen. Table salt with an anti-caking agent can look faintly cloudy; the cup is drawn clear. **Warm water** holds much more sugar (and a little more salt), but heat belongs to [Melt and Freeze](melt-and-freeze.md), so the water is always room temperature and nothing says the leftover salt "can never vanish". No number of grams, no "saturated", no particles.

## The model (`logic.ts` additions)

- **Cup size:** `Cup` gains `scoops: 2 | 3` for level 6 only; levels 1–5 cups are unchanged (they carry no `scoops`, and `stir` behaves exactly as before; a rule test checks every level 1–5 round against the current results).
- **Holding:** `holds(material, scoops)` gives the spoons that vanish: `salt` returns `scoops` (one per scoop). `sugar` returns `null`, meaning *more than the game ever stirs*; `SPOON_CAP = 10` is the most sugar any round stirs. Only `salt` and `sugar` are used at level 6.
- **Dissolved spoons:** the level-6 cup gains `dissolved: Partial<Record<Material, number>>`, the spoons of each material that vanished (the existing `shimmer` list records only which materials vanished). `holds`, the shimmer's brightness and the bright beads all read it.
- **Stir:** `stirInto(cup, material)` adds one level spoon. While the spoons of that material are at most `holds`, it adds one to `dissolved` and joins the shimmer, as at levels 1–5 (the shimmer brightens one step a spoon, never to white). Past `holds`, the extra spoon goes to the cup's existing settled `heap`, as **that** material (a salt heap, not sand), and every later spoon grows the heap. The shimmer stays: the salt that vanished is still in there.
- **Rounds:** one pair of cups a round, both of the same size: a salt cup and a sugar cup. The authored first round is a 3-scoop pair with salt first; seeded rounds draw the size (2 or 3 scoops) and which powder comes first. Both cups always show their scoop marks on the side.
- **The count question:** `answer = holds('salt', scoops)` (2 or 3). The three number cards are the answer and its two neighbours, clamped to 1..4 (2 → 1, 2, 3; 3 → 2, 3, 4), in seeded order.

## The level

| Level | Name | Bands (default) | What she decides | Round |
| --- | --- | --- | --- | --- |
| 6 | **How many spoons?** | school | A guess (unscored), then how many salt spoons vanished | One pair of cups: salt until some stays, then ten sugar |

**Bands.** `school` becomes 4–6 (`TOP_LEVEL = 6`), so a smooth level 5 steps up into it. No other band changes, and no saved level or pin is renumbered (ID 6 was reserved).

**A round, salt first (the authored order).**

1. **Salt.** She taps the salt spoon. Each tap stirs one level spoon into the salt cup and drops one bead into a ten-frame under it. Spoons up to the cup's `holds` vanish ("It dissolves. It mixes into the water, and it is still in there."). The next spoon leaves a small salt heap on the bottom: "Some salt stays on the bottom. This water holds all the salt it can." The salt spoon dims but still works: more taps grow the heap and drop beads, free and uncounted, and the ten-frame never passes ten.
2. **Guess.** Three picture cards ask "Will the same water hold less sugar, the same, or more?" (*fewer spoons*, *the same*, *more spoons*, drawn as a short, equal and tall bead stack). **Nothing is scored**, as at level 4: "Just like you thought!" or "Surprise! Now we know." comes after the second powder. The second spoon stays dim until she has guessed.
3. **Sugar.** She taps the sugar spoon up to ten times; every spoon vanishes and the ten-frame fills. At ten: "Ten spoons, and the sugar still dissolves!" The spoon then rests; taps do nothing. Once **both** cups are done, whatever the order, the guess is answered ("Just like you thought!" or "Surprise! Now we know.") and then: "This water holds lots more sugar than salt."
4. **Count.** "How many spoons of salt vanished?" She taps one of the three number cards. The salt cup's beads stay visible, with the beads for spoons that vanished drawn bright and every bead for a spoon that stayed (the first one and any extra taps) drawn with a small heap mark, so the count is on screen.

With sugar first, steps 1 and 3 swap and the guess asks "Will the same water hold less salt, the same, or more?" (the right picture then is *fewer spoons*); the count question is always about salt.

## Screen and controls

- **Two cups** side by side, each at least 150 units wide, the salt cup and sugar cup each with its jar of powder beside it and its scoop marks drawn on the side. Upright, the cups sit side by side above the spoons; sideways, the spoons sit beside them.
- **Two spoons** (a salt spoon and a sugar spoon, each drawn with its powder) at least 120 units; the one that is not in use is dim. **Guess cards** and **number cards** at least 120 units, one row, replacing the spoons when they are asked. Touch-down brightens at once.
- **Ten-frames:** two rows of five beads under each cup, drawn, not tapped; the beads are not targets.
- **Timing:** the first spoon of each powder plays the full levels 1–5 stir; from the second spoon of a powder the stir is shortened to about 0.5 s so ten sugar spoons stay brisk. All timing through `ctx.tw`, cut on destroy.
- **Layout:** `cupLayout(view, 'spoons')` audited at the four lands-test views with the pet corner and corner buttons clear; nothing shrinks below its minimum.

## Accounting, help and finishing

- **Never a miss:** every spoon tap (including past the salt limit and on a resting spoon), the guess, a tap on a cup.
- **The count question:** a wrong card is one miss, counted once per card. After one miss: "Count the bright beads. The beads with a heap stayed on the bottom." After two, the bright beads light one by one as the voice counts them, the right card glows and `hints++` once; Show a hint does the same, once a round. A third wrong tap is a supported finish: the pet taps the right card. This is level 3's pattern, and assisted completion is not mastery evidence.
- **Finish:** after the count, `ctx.finish({ misses, hints })`; one ordinary sticker.
- **Discovery:** one new journal entry, `stir-see:only-so-much` ("Water holds only so much salt. Then some stays on the bottom."), filed only when she saw a salt heap appear. Its line lives in `src/content/journal.ts` with the existing table test.

## Speech (`voice.ts`)

New lines under `stirsee.spoons.*`: `instruct.salt` ("Tap the spoon. Stir in salt, one spoon at a time."), `instruct.sugar`, `dissolve` ("It dissolves. It mixes into the water, and it is still in there."), `stays` ("Some salt stays on the bottom. This water holds all the salt it can."), `guess.sugar`, `guess.salt`, `ten` ("Ten spoons, and the sugar still dissolves!"), `compare` ("This water holds lots more sugar than salt.", spoken only once both cups are done), `count` ("How many spoons of salt vanished?"), `hint` ("Count the bright beads. The beads with a heap stayed on the bottom."), `counting` (the numbers one to three, spoken as the beads light). The existing forbidden-words test keeps its list for the levels 1–5 lines; **level 6 may say "dissolves"**, and its own test forbids taste, eat, drink, sweet, melt, react, reaction, chemical, fizz, saturated, gram and forever. Run `node scripts/content-barrels.mjs` after the lines change.

## Rule tests (`logic.test.ts`)

- **Sources in the table:** `holds('salt', 2) === 2` and `holds('salt', 3) === 3`; a test recomputes both from the constants in the arithmetic above (36.0 g per 100 g, 6.0 g a spoon, 20 mL a scoop) and checks each vanishing count stays at or under 90% of the limit and the next spoon at or over 105%. Sugar: `SPOON_CAP` spoons at 4.2 g stay at or under 60% of 200 g per 100 mL in the smallest cup.
- **Stir:** salt spoons up to `holds` add no heap; the next adds a salt heap of one spoon; later spoons only grow it; the shimmer stays through all of it; ten sugar spoons in either cup size add no heap; `dissolved` never passes `holds`. Levels 1–5 `stir` results are unchanged.
- **Order:** in both orders, the guess is asked after the first powder and before the second, and the `compare` line and the guess's answer never come before both cups are done.
- **Rounds:** the authored first round is a 3-scoop pair, salt first; seeded rounds use both sizes and both orders across a run of seeds; number cards hold the answer once and stay within 1..4.
- **Accounting:** a scripted count question (right card: no miss; wrong card: one miss; the same wrong card again: no more; Show a hint twice: one hint; a third wrong tap: supported finish) counts what is stated; the spoons and the guess count 0 and 0 for any tap sequence.
- **Voice, journal, how-to, registry and lands** tests pass (the home land still fits one screen at `school`).

## Ghost finger, how-to card and grown-ups' page

- **Ghost finger:** `autotouch()` at level 6 taps the salt spoon until some stays, the *more spoons* card, the sugar spoon ten times, then the right number card.
- **How-to card** (`src/content/howto.ts`): step "Stir salt in until some stays, then sugar, then count the salt spoons" `{ from: 6, to: 6 }`; finish "The salt spoons are counted" (6); note "The guess is never wrong; a wrong number gets a counting hint".
- **`describeLevel(6)`:** "How many spoons?: stir in salt until some stays, then sugar, and count".
- **Co-play** (an extra line in the game's school co-play): "Ask {name} why the salt cup has some on the bottom and the sugar cup does not." **Off-screen:** none new. A kitchen salt-and-sugar activity is a food card, which [standing rule S1](../archive/DECISIONS-2026-10-23.md#standing-rules) defers; the existing off-screen lines are unchanged.

## Check tier

New interaction on a built game: typecheck, the game's rule tests plus the journal, how-to, registry and lands tests, one filtered scripted play at level 6 with one wrong number card and one hint, one portrait screenshot of the two cups with the salt heap, `fingerdemo` at level 6, and `npm run build` (voice, journal and how-to files change).

## Open decisions

**Settled here:** water in 20 mL scoops, cups of 2 or 3 scoops (both keep the salt count clear of the limit); sugar capped at ten spoons and never taken to its limit; room temperature only; one pair of cups a round; the guess unscored; the count scored as at level 3; "dissolves" spoken from level 6.

1. **Is one pair a round enough?** Lean yes (about 16 taps, under a minute). If a phone playtest finds it thin, a later packet adds a second pair of the other size, never a third powder without its own sourced row.
2. **Later:** a *more water, more salt* rung (the 2- and 3-scoop cups side by side, predicting the count) is a candidate, not defined here.
