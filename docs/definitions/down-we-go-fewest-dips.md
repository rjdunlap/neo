# Down We Go, level 8: Fewest dips (definition)

Defined 2026-12-09 from the parent [definition's What comes next](down-we-go.md#what-comes-next) ("a grown-up Lantern Lake case that plans the fewest measurements"; Next ten line 3589). **Built 2026-12-09** (PR #3060; the [game page](../games/down-we-go.md) records departures). Levels 1–7 are built; level 8 is the next free level ID, so no saved level or pin moves, and nothing waits on the developer (standing rules S1 and S8, [decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)). The parent owns the rope, dials, need card, ledges, sprout, friends, sound and music this level reuses; only what changes is written here.

**Fun action and purpose:** level 2's dive, for a grown-up, on a longer rope and with a count. The rope has **nine knots**. The top dial (just under the boat) is open and full, and the bottom dial (the sea floor) is open and shut, so the deepest ledge where the sprout can grow is one of the eight knots from the top down to the one above the floor. Each dial she opens is **one dip**, and a small tally in the boat strip counts them against the **fewest sure**: the number of dips that always finds the ledge, however the light falls. The learning is **halving what is still unknown**: light never rises with depth, so one dial tells her about every knot above or below it, and dipping the middle of the knots she does not know yet is the only way that is sure to finish in three. Grown-ups know the guess-a-number game; here it is a measurement plan, with the reason (light only fades going down) on screen.

## Identity and overlap

Rechecked 2026-12-09 against the game page and the catalog.

- **Level 2 (*Measure first*)** owns choosing which knots to measure on five knots. Nothing there is counted, and on five knots with the top open a careful child finds the ledge in about two dials whatever she does. Level 8 adds the count, the fewest-sure par and a rope long enough (eight possible ledges) that the order of dips decides the count. This is the parent's identity test answered: the decision is **which knot to measure next**, not "lower the lantern and look".
- **Sea Lift** level 6 (`grownup`) and **Lift Rounds** (Lantern Lake) own the lift shaft: integers and routing. Nothing here is a number line.
- **Bubble Cannon** level 6 (*Fewest shots*) lends the touch shape: a grown-up rung on a Bubble Beach game, a plain-text tally beside the board, under/on/over said in one calm voice, nothing saved. Its par is a reference player's count that a person can sometimes beat; here par is the proven fewest (below), so it can never be beaten, only met.
- **Lantern Lights**, **Picture Logic** and the other Lantern Lake puzzles own deduction on a grid. No other game asks for the fewest measurements that are sure to find a threshold.

## Band and land

- **Bands:** `'grownup'` is added to `bands`, and `LEVELS` gains `grownup: { min: 2, max: 8, order: [2, 8] }`: a grown-up warms up on level 2 (the same action with no count) and steps to 8 after two smooth rounds, or pins it. Pre-K (`[1, 2, 5]`) and school (`[2, 5, 3, 7, 4, 6]`) are unchanged; no child band reaches level 8.
- **Land:** Down We Go stays in **Bubble Beach**, which a grown-up profile already sees. `LEVEL_NAMES[8]`: "Fewest dips: find the deepest ledge the seaweed can grow on a nine-knot rope, opening as few dials as you can".
- **Not chosen: a separate Lantern Lake game.** Every game is in exactly one land, so a Lantern Lake placement would need a new game ID on this scene, as Lift Rounds is on Sea Lift's shaft. Lift Rounds earned that because its action (routing a car with two seats) differs from Sea Lift's; here the action (lower the lantern to a knot, read the dial, plant) is the parent's, so AGENTS' rule is to extend the game. The READY line's "Lantern Lake case" is settled as this grown-up level.

## The model (`logic.ts`, `dips.ts`)

- **The rope:** nine knots, `0..8`. Knot 0 reads 8 and knot 8 reads 0, and both dials are open from the start. `need` is drawn from `{2, 4}` (the parent's need 1 is left out: its dark dials could only ever read 0).
- **What is unknown:** the answer `a`, the deepest knot that can grow, lies in `[lo, hi]`, starting `[0, 7]`. An open lit dial at knot `k` raises `lo` to `k`; an open dark dial at `k` lowers `hi` to `k - 1`. The ledge is **proven** when `lo === hi`.
- **The careful cove** (`answerDip(lo, hi, k, rng)`, pure). The readings are not drawn up front. When she opens a dial at an unknown knot `k` (`lo < k ≤ hi`), the cove answers **lit** if more possible ledges stay that way (`hi - k + 1 > k - lo`), **dark** if fewer, and the seeded `rng` on a tie. So the cove keeps its secret as long as the open dials allow, and never contradicts one. This is what makes par the true fewest: against a cove that answers this way, no plan finds the ledge in fewer than `ceil(log2(hi - lo + 1))` dips, and halving always does it in exactly that many.
- **The reading shown** (`readingFor`, pure): a lit answer shows a value from `{8, 4, 2}` that is at least `need`, no more than the nearest open dial above and no less than the nearest open dial below; a dark answer shows a value from `{2, 1, 0}` below `need`, within the same bounds. Drawn with `ctx.rng` among the values allowed, so the dials vary but the light never rises with depth. The dial's petals are information only through "enough or not": no fading rule links the knots (the parent's levels 1–2 rope, "knots not evenly spaced"), so the halving rule of levels 4 and 6 tells her nothing here, and the definition says so on the how-to card.
- **Par** (`fewestSure(lo, hi)`): `ceil(log2(hi - lo + 1))`, worked out, never typed in. A test pins the values below.
- **Starts** (`startsFor`). A round is **three dives** on the same nine-knot rope, a new `need` each dive (at least one 2 and one 4 per round). The first dive has only the top and floor open. The second and third each open one **logbook dial** before she starts (a small flag on its knot: "measured yesterday"), drawn without repeat from four starts where the middle of the rope is no longer the middle of what is unknown:

| Start | Open before she starts | Possible ledges | Fewest sure | The only first dips that keep par |
| --- | --- | --- | --- | --- |
| Dive 1 | top, floor | knots 0–7 (8) | 3 | knot 4 |
| Logbook A | knot 4 lit | knots 4–7 (4) | 2 | knot 6 |
| Logbook B | knot 4 dark | knots 0–3 (4) | 2 | knot 2 |
| Logbook C | knot 5 lit | knots 5–7 (3) | 2 | knot 6 or 7 |
| Logbook D | knot 3 dark | knots 0–2 (3) | 2 | knot 1 or 2 |

A round draws one start from A or C and one from B or D, in a seeded order, so the round's par is 3 + 2 + 2 = 7. Every row was enumerated: of the fourteen one-dial starts (knots 1–7, lit or dark), these four are all the starts whose fewest sure is 2; the others leave 3 (too close to the first dive) or at most 1.

## Dips, planting and what counts

- **A dip** is a dial opened: the lantern **comes to rest** at an unknown knot (dropped there after a drag, or sent by tapping the knot). At level 8 a drag that **passes** knots opens nothing (levels 1–7 open every knot the lantern passes, `onMove` calling `reach`); only where it settles counts. Re-visiting an open dial is free.
- **Planting on an unknown ledge** sends the lantern there first: one dip, and the cove answers. Dark: the sprout floats back with the parent's "Not enough light there. Now we know." (free). Lit: as the next rule.
- **Planting on a lit ledge:** if the knot below is open and dark (or is the floor), the ledge is proven: the sprout roots, the dive ends. If the knot below is unknown, the lantern checks it: **one dip**; dark proves the ledge and the dive ends, lit leaves the sprout rooted where it is with the parent's "It can grow here. Can it live deeper still?" (free). If the knot below is already open and lit, only that line plays, with no dip.
- **Counted, one miss and a gentle `boing`:** planting on a ledge whose **open** dial already shows too little light (the parent's rule, its line "Only {n} here. It needs {need}."). Nothing else is a miss: going over par never is.
- **Two misses in a dive** glow the halving knot (the middle of the unknown knots, the higher one on a tie); the shell counts **one hint**, once per dive.
- **Show a hint** (pause sheet, 1 hint each): a bracket appears down the rope beside the unknown knots, its middle knot glows, and the pet says the hint line. The hint never moves the lantern, so it costs no dip.
- **Start again** (pause sheet): the same dive from its start, the tally back to 0, keeping misses and hints. Nothing is saved, so a restart improves no record.

## The tally and the endings

- **The tally** is one line of plain text (its place is in [Screen and layout](#screen-and-layout)), grown-ups' reading size: "Dips 2 · fewest sure 3". Nothing a child needs depends on it.
- **A dive ends** when the ledge is proven and the sprout roots: the tally stays with a soft word, **on par** or **over par**, and the pet says the slotted line "3 dips. 3 is the fewest that is always sure." After an over-par dive the pet adds, once per round, "Dip the middle of the knots you don't know yet. Each dip halves them." Under par cannot happen and is never offered. Both endings use the same sound and colour.
- **The round ends** after the third dive: the lantern rides up with the friends waving, then `ctx.finish({ misses, hints })` once, one ordinary sticker whatever the count. No score, best or record is kept (`RoundResult.score` is not set).
- **Adaptation:** a smooth round (at most one miss, no hints) steps nothing above 8; misses here are rare, so the ladder mostly moves a grown-up from 2 to 8 and leaves them there. Par is the level's own measure and is never fed to the ladder.

## Screen and layout

- **Nine knots** need the grown-up 64-unit floor. `downLayout(v, 9, { grownup: true })` keeps the parent's shape with a lower band floor and moves the sea's top. Landscape: the sea starts at 128 (not 150) and the band is `floor((768 - 128 - 24) / 9) = 68`. Upright: the sea starts at 190, making room for the tally line under the boat strip, and the band is `floor((h - 190 - 180) / 9)`: 72 (minimum, 768 × 1,024), 92 (captioned, 768 × 1,206), 110 (small phone), 125 (tall phone) and 143 (phone). It returns null below a 64-unit band.
- **The need card** is drawn at 0.8 scale at level 8 (176 × 90, so at the parent's centre `(v.w - 180, 80)` it ends at y 125), which keeps it clear of ledge 0 (from y 130 in landscape). The parent's full-size card (220 × 112, down to y 136) would overlap ledge 0 at this band.
- **The tally's home:** landscape, in the boat strip between the boat and the need card (at 1,024 wide, x 440–740, y 80); upright, one line under the boat strip at y 160, between the rope's top and the wall. Both places exist at every view the test runs.
- **Targets** at the grown-up size: each knot's tap area is 120 × band; a ledge is 170 × `band - 4` up to 110 (64 in landscape); the lantern drags at `min(110, band)` across. Displays shrink with the band: the dial radius is `min(48, floor(band / 2) - 4)` (30 in landscape), the logbook flag sits left of its dial.
- **Upright** is the phone view the playtest uses and has room to spare; landscape is the tight case, and the minimum view (72) the tight upright one.
- The layout test runs `downLayout(v, 9, { grownup: true })` at the six views the parent's test uses (sideways, minimum, phone, small, tall, captioned) and asserts: every target at least 64 each way, no overlap between targets, the tally and the scaled need card clear of the boat, Home, the pet corner and every ledge and knot, every dial inside its band, everything inside `view`, and null rather than shrink below 64. Levels 1–7 keep the parent's call and its 112 floor.

## Speech (`voice.ts`)

`ctx.instruct` for the instruction; `ctx.say` otherwise. **Voice plan:** the new slot-free lines use the prefix `downdips.`, which `scripts/voice-clips` does not render, so the build passes `clips.test.mjs` on device speech as levels 5–7 did; a later Better voice line may render them. The slotted line takes the `down.` prefix, as slotted lines never get clips.

- `downdips.instruct`: "Find the deepest ledge where this seaweed can grow. Every dial you open is one dip. Use as few as you can."
- `down.dips.end` (slotted): "{dips} dips. {par} is the fewest that is always sure."
- `downdips.halve`: "Dip the middle of the knots you don't know yet. Each dip halves them."
- `downdips.hint`: "These knots are still unknown. Try the middle one."
- `downdips.logbook`: "One dial was measured yesterday. Start from what it tells you." (the first logbook dive of a session)
- Reused: `down.wrong`, `down.unmeasured`, `down.deeper`, `down.rooted`, `down.limits`.

**Source check (S1):** none needed. Level 8 adds no claim about the sea. Its new lines speak only of the game's own dips and dials, and the one fact it leans on (daylight does not grow with depth) is the parent's, already checked. The careful cove is a puzzle rule, said plainly on the how-to card, and no line claims the real sea chooses its light.

## Rule tests (`dips.test.ts`)

1. **Par:** `fewestSure` is 3 for `[0, 7]` and 2 for each logbook start; the table above, pinned.
2. **The careful cove is honest:** over every sequence of dips on every start, each answer agrees with every open dial (lit only at `k ≤` the eventual answer, dark only above it) and `readingFor` never rises with depth, stays in `{8, 4, 2, 1, 0}`, and is `≥ need` exactly when lit.
3. **Par is exact:** for every start, every strategy (all dip orders, enumerated) needs at least `fewestSure` dips to prove the ledge, and the halving strategy needs exactly `fewestSure`.
4. **The middle trap:** at dive 1 every first dip but knot 4 leads to a proof in more than 3 dips; at each logbook start, only the first dips in the table keep par.
5. **Rounds:** three dives, the first with no logbook dial, then one start from A/C and one from B/D, no repeat; needs include 2 and 4; the same seed gives the same round.
6. **Dips and planting:** a passed knot opens nothing; re-opening is free; planting on an unknown ledge costs one dip; planting on a lit ledge with an unknown knot below costs one dip; the dive ends exactly when `lo === hi` and the sprout is on `lo`.
7. **Accounting:** only a plant on an open too-dark dial counts a miss; two misses give exactly one glow hint; over par is never a miss; misses never block the proof.
8. **Hints lead somewhere:** the glowed knot is the middle of `[lo + 1, hi]` (the higher on a tie) and dipping it keeps par.
9. **Unchanged levels:** `rangeFor(LEVELS, 'prek')` and `'school'` as before; `rangeFor(LEVELS, 'grownup')` is `[2, 8]`; levels 1–7 still open passed knots.
10. **Layout:** as above, at the six views.

## Ghost finger, how-to card and registration

- **Ghost finger:** `autotouch()` at level 8 taps the halving knot each time, then the proven ledge, so the demo plays par exactly. `fingerdemo` runs at level 8.
- **How-to card** (`howto.ts`, `{ from: 8, to: 8 }`): step "Tap a knot to open its dial. Light only fades going down, so one dial tells you about every knot above or below it." Step "Plant on the deepest ledge with enough light, once the dial below it is too dark." Finish: "The round ends when the third sprout roots." Note: "Grown-ups. Every dial you open is a dip; passing a knot is free. The cove answers as unhelpfully as the open dials allow, so only halving what is still unknown is sure to reach the fewest. The dials follow no fading rule here; the petals only say enough or not."
- **Co-play:** one person says which knot to dip and why, the other taps; swap each dive. **Off-screen:** guess my number from 1 to 8 with only "is it this or more?" questions; three questions always do it.
- **Grown-ups' page:** listed under the grown-up band as "Fewest dips: plan which measurements find the deepest ledge in as few tries as possible". No claim of brain training or any benefit.
- **Unchanged:** ID, land, region, `challenge`, skills, music, hub icon and sticker. **Journal:** nothing filed. **Saves:** nothing new; a level-8 pin is a new pin, and no existing level moves.

## Check tier

New interaction on an existing game (the dip rule, the tally and the nine-knot grown-up layout): typecheck; Down We Go's rule, layout and logic tests with tests 1–10; registry, lands, barrels, how-to and game-docs tests; one filtered browser play of level 8 upright at 390 × 844 (one over-par dive with a dip that skips the middle, one miss on an open dark dial, a hint, a Start again, the other two dives at par by the bot); `fingerdemo` at level 8; one upright screenshot; `npm run build`, because voice and how-to files change. No clip render.

What a phone playtest could answer later, without holding the build: whether "fewest sure" reads as a fair target or as a trick, and whether nine knots in landscape are comfortable to tap.

## Open decisions

Each has a default the build uses.

1. **The careful cove.** Default: the cove answers each dip as unhelpfully as the open dials allow, so par is the proven fewest and a lucky guess never beats it. Alternative: a seeded rope drawn up front, where a lucky first dip sometimes finishes under par; not chosen, because then the count rewards luck and "under par" teaches nothing about planning.
2. **Nine knots.** Default: nine (eight possible ledges, a power of two, so the first dive has exactly one right first dip). Alternative: a longer rope that scrolls (seventeen knots, par 4); not chosen, because the rope would no longer fit one screen in landscape and scrolling is a new interaction.
3. **One sprout a dive.** Default: one need per dive. Alternative: two sprouts sharing one rope (needs 2 and 4, so one dial can answer for both); enumerated for nine knots, the fewest sure is 5 against 6 for two separate searches, but plain halving for one sprout and then the other also reaches 5, so the second sprout adds work without a new decision. Not chosen.
4. **Logbook starts.** Default: the second and third dives each open one dial first, so she halves what is unknown rather than the rope. Alternative: three plain dives; not chosen, because after the first dive every plain dive has the same single right first dip.
5. **Device speech first.** Default: the `downdips.` prefix and a later Better voice line. Alternative: render clips in the build; not chosen, because scheduled builds may not run the local voice model.
