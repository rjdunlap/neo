# Fossil Dig, level 3: A place, not just a picture (definition)

**Defined:** 2026-12-10, a one-level `school` window. **Built 2026-12-10** (PR #3111; [game page](../games/fossil-dig.md), where the departures are listed). Level 3 is the [deep-time study](../deep-dives/subjects/deep-time.md#first-games-proposed-ladder-fossil-dig-shared-with-earth-materials-e5)'s plan 3, which [Fossil Dig](fossil-dig.md#levels) names as the school follow-up that appends above level 2. It keeps the dusty stone, the brushing, the flags, the record card, Check and the field notebook of levels 1–2, and adds one thing: **two prints in two layers of one cliff**, each recorded with the layer it came from, and then the question which leaf was pressed into the mud first.

## Why this rung

Levels 1–2 asked *what it looks like* (the outline, then the edge) and *where it was found* (the flag of its square), but the Where answer never changed what she decided next. Level 3 makes the place matter. The cliff's two layers are undisturbed, so the lower one was laid down first, and the record that says "lower layer" belongs to the older leaf. In one of the three cases both prints are the **same kind of leaf**: the two record cards look identical except for their Where stamps, so only the place can say which came first. That is the study's point for this plan, *a place, not just a picture*: a find's context carries information that the find alone does not ([NPS, *Significance*](https://www.nps.gov/subjects/fossils/significance.htm), already a level 1 reference).

The rule is stated, not discovered: the cliff carries a sign, "These layers were never moved. Lower was laid first." No depth is turned into an age, no number of years appears, and nothing says "millions" (the study's decision 3 and Fossil Dig's decision 6 still hold).

## Source check (deep-time decision 1)

- [NPS, *Geologic Principles: Superposition and Original Horizontality*](https://home.nps.gov/articles/geologic-principles-superposition-and-original-horizontality.htm): in an undisturbed sequence of sedimentary layers the lowest was deposited first, and the order gives relative, not numerical, age. **Takes:** "lower was laid first" for two disclosed undisturbed layers. **Rejects:** any depth-to-years reading.
- [USGS, *Fossils, Rocks, and Time: Relative Dating* ("laws")](https://pubs.usgs.gov/gip/fossils/laws.html): fossils in lower layers of an undisturbed stack are older than those above them. **Takes:** the older-print answer. **Rejects:** using one look-alike fossil to match layers between places, which is [Lost Layers](lost-layers.md)' marker question and needs its review.
- Both say the rule fails where layers were folded, overturned or cut; the sign's "never moved" is what makes the answer supported, and the how-to card says so.

## Overlap (the Outcrop Detective audit)

- **[Outcrop Detective](outcrop-detective.md)** (school 1–2, grown-up 1–6) orders four or five **rock events** (layers laid, a dark rock pushing in, a layer covering it) on a ribbon of cards, using cut and cover contacts, then asks *for sure?* and offers looks that tell stories apart. Fossil Dig 3 orders nothing but **two finds**, has no cutting rock, no ribbon, no *for sure?* and no extra look; its decision is pairing each record with its layer and then reading the older one **off the records**. A child who has played Outcrop's "lower is older" meets the same rule here applied to evidence she dug up and recorded herself; the two games ask different things.
- **[Lost Layers](lost-layers.md)** (school and grown-up 1–3) aligns strips from **two sites** and accepts more than one fit. Here there is one cliff, one fit, and nothing is aligned.
- **Story Steps / Timeline Trail** order a process or a span; the closing animation here (the cliff rebuilding from the bottom) is a replay, never a strip to order.
- No shipped game asks her to tell two identical-looking records apart by where each was found.

## What you do

1. The three dig squares are replaced by **one cliff wall** (paper cut-out strips with crayon outlines, [ART-STYLE](../ART-STYLE.md)): an **upper layer** of pale sandy paper over a **lower layer** of darker brown paper, with a thin wavy line between. Each layer holds one dusty stone and has its own **layer flag** at its left end (two of the existing three flags: red circle, blue triangle, yellow square, chosen by the seed). A small sign hangs on the wall's top edge: two stacked strips with an up arrow and the words "Lower was laid first". The pet: "Two leaf prints in two layers of this cliff! Brush them both."
2. She brushes either stone first, any amount, exactly as at level 1. Each stone becomes **Shown** on its own (the same 0.7 rule) and glows once; the pet says "A leaf print!" (the short form; the mud-and-stone sentence was said at level 1).
3. When a stone is Shown, a **blank record card** (a rubbing of that print on notebook paper, with an empty Where slot) pops out beside it: "Tap the flag of the layer it was in." The right flag stamps the card ("Found in the {flag} layer"), and the card slides into the **record tray** at the right. If the other stone is Shown before she stamps the first card, its card waits face down beside its stone until the first is stamped.
4. With both cards in the tray (seeded left/right order, so the left card is not always the lower one), the pet: "This cliff was never moved, so the lower layer was laid down first. Which leaf was pressed into the mud first? Tap its card, then tap Check." She taps a card into the notebook's **First** slot (tapping the other swaps it, tapping the slot returns it) and taps **Check**.
5. Right: the wall rebuilds from the bottom in about two seconds (the lower strip slides in with its leaf drifting onto it, then the upper strip with its leaf), the pet says the matching line, both cards slide into the field notebook, finish. Wrong: see accounting.

## Rules (`logic.ts`)

- **Layer cases.** A new `LayerCase` beside `Case`: `{ id, level: 3, lower: LeafId, upper: LeafId }`. Three authored cases:

  | Case | `lower` | `upper` | Why |
  | --- | --- | --- | --- |
  | `L3-ribbon-under` | `ribbon` | `star` | Different leaves; the older one is the narrow one |
  | `L3-star-under` | `star` | `ribbon` | The same pair turned over, so the answer is not always the ribbon |
  | `L3-same` | `star` | `star` | The cards' rubbings are identical: only the Where stamps tell which record is older |

  `saw-star` is not used: teeth need the magnifier, and level 3's new decision is the place, not the edge.
- **Records.** A record's identity is its **layer** (`'lower' | 'upper'`), fixed when the card is made, never its tray slot. `record = { layer, leaf, where: FlagId | null }`. `olderAnswer(round)` is the `'lower'` record: a pure lookup, never computed from tray position or picture.
- **Round** (level 3): `{ level: 3, caseId, flags: [lowerFlag, upperFlag] (two distinct flags), tray: ['lower','upper'] in seeded order, preCleared: [lowerCell, upperCell] }`. One edge cell is pre-cleared on each stone (from `edgeCells`). The authored first round: `L3-ribbon-under`, flags blue (lower) and yellow (upper), tray `['upper','lower']` (so the older card sits on the right), pre-cleared cells `edgeCells('ribbon')[0]` and `edgeCells('star')[0]`. Later rounds pick a case by seed; every case, flag pair and tray order appears over 500 seeds.
- **Dust.** Each stone has its own `cleared` grid and its own `revealed`; the stone keeps its 400×300 logical size and 8×6 cells, drawn at the layout's `scale`, so `leafCells`, `patCells`, `BRUSH_SPOTS` and `nextBrush` are reused unchanged per stone.
- **Steps.** `stepOf` at level 3: `brush` until a stone is Shown; `where` while a Shown stone's card is unstamped (the earlier-Shown card first); back to `brush` if the other stone is still dusty; `first` once both cards are stamped; `done`. `Plan` gains `feature?` (absent at level 3) so `PLANS` can hold `{ id: 3, name: 'A place, not just a picture: two prints in two layers; the lower one was laid first' }`.
- **Accounting.** Never a miss: brushing, a flag tapped while no card waits (wiggle, "brush first"), swapping or returning the First card, Check with an empty slot (the slot wiggles, `fossilplace.empty`), taps during feedback, the sign (tapping it repeats the rule). **A miss:** a flag that is not the waiting card's layer, or a Check whose First card is the upper record. Two misses on one step glow its answer (the waiting card's layer flag, or the lower record and the lower layer together) and count one hint for that step; Show a hint does the same, once per step. Where is counted per card (two Where steps), First once, so a round has at most three hints.
- **Finish.** `ctx.finish({ misses, hints })` after the cards reach the notebook; one ordinary sticker; nothing saved or filed (Fossil Dig's decision 5).

### First round, played

`L3-ribbon-under`, blue triangle on the lower layer, yellow square on the upper. The pet says the instruction. She brushes the upper stone first; six pats and it is Shown: "A leaf print!" A blank card with the star rubbing pops out: "Tap the flag of the layer it was in." She taps blue: boing, the lower layer lights empty, "That's the blue triangle layer. Look where this stone is," one miss. She taps yellow: stamp, "Found in the yellow square layer," the card slides to the tray's left slot. She brushes the lower stone: Shown, the ribbon card pops out, she taps blue: stamp, it slides to the right slot. "This cliff was never moved..." She taps the left card (star, upper) into First and Checks: boing, the card's yellow stamp and the upper layer pulse, "This one was in the upper layer. Upper layers were laid later," a second miss (the first on this step). She taps the right card (ribbon, lower): Check, the wall rebuilds from the bottom, "The ribbon leaf was pressed into the mud first. Then more mud covered it, and the star leaf fell on top." Into the notebook. Finish: two misses, no hints.

In `L3-same` the match line is "Two star leaves that look the same, but this one was lower, so it was there first. The place told us, not the picture."

## Screen and controls

- **Landscape (1024×768):** the wall about 440 wide and 510 tall, left of centre and clear of the pet's corner (x ≥ 220), two layer bands of about 250 each with a 10-unit seam; each stone centred in its band at scale 0.7 (280×210 on screen); each layer flag at its band's left end, a 104-unit target that does not touch the stone. The sign (about 220×60) sits on the wall's top edge, below the shell buttons' row. On the right: the **record tray** with two card slots (record cards 140×180, the whole card the target), and beneath it the notebook page with the **First** slot (110) and **Check** (104). The field notebook stays in its top-right place.
- **Portrait:** the wall at the top, full width less margins, bands about 220 tall; the tray row of two cards under the wall; the First slot and Check in a row above the bottom edge, the pet's corner kept clear. `digLayout(view, 3)` returns `wall`, `bands`, `layerFlags`, `sign`, `tray`, `firstSlot` and `check` (levels 1–2 keep their plan untouched); a test asserts every target ≥ 100, no overlaps between flags, stones, tray, slot, Check, the pet corner and shell buttons, at the four views.
- **Waiting card:** a blank card appears beside its stone on the side away from its flag, so the flag stays tappable; a face-down waiting card is not a target.
- **Sound:** brush, Shown pair, wooden stamp and notebook chime as at levels 1–2; a soft paper slide for each strip of the rebuild.

## Voice and how-to

New lines under the unrendered prefix `fossilplace.*`, each given a voice slot in the build (clips.test flags unslotted lines); clips rendered in a later voice pass:

- `fossilplace.instruct`: "Two leaf prints in two layers of this cliff! Brush them both."
- `fossilplace.found`: "A leaf print!"
- `fossilplace.where`: "Tap the flag of the layer it was in."
- `fossilplace.wrong-flag`: "That's the {flag} layer. Look where this stone is."
- `fossilplace.recorded`: "Found in the {flag} layer."
- `fossilplace.ask-first`: "This cliff was never moved, so the lower layer was laid down first. Which leaf was pressed into the mud first? Tap its card, then tap Check."
- `fossilplace.not-upper`: "This one was in the upper layer. Upper layers were laid later."
- `fossilplace.first-different`: "The {leaf} was pressed into the mud first. Then more mud covered it, and the {other} fell on top."
- `fossilplace.first-same`: "Two star leaves that look the same, but this one was lower, so it was there first. The place told us, not the picture."
- `fossilplace.empty`: "Pick a card first. Which leaf was there first?"
- `fossilplace.hint-first`: "Look at the glowing card. Which layer was it in?"

`brush-first`, `hint-flag`, `recorded` (the notebook line) and `done` are reused. How-to (`howto.ts`): the brush step stays all levels; the existing "Tap the flag of the square" step becomes `{ from: 1, to: 2 }` and a level 3 step reads "Tap the flag of the layer each print was in"; add `{ from: 3, to: 3 }`: "Then tap the card of the leaf that was pressed into the mud first, and tap Check"; notes `{ from: 3, to: 3 }`: "The cliff's layers were never moved, so the lower one was laid first; the game never turns depth into years" and "In one cliff both prints are the same kind of leaf: only the Where stamp tells the cards apart". The made-up-island note stays on every level.

## Ranges and registration

`LEVELS` becomes `{ prek: { min: 1, max: 2 }, school: { min: 3, max: 3 } }` and `bands` gains `'school'`; `describeLevel(3)` is the plan name. Saved progress needs no migration (a new band). Tinker Lab must still fit at the school band: the land test decides; if it does not, the build stops and reports instead of moving the game. Grep `src/games/registry.test.ts` and the lands test for pinned ranges when changing `LEVELS`. The ghost finger at level 3: brush the lower stone by the tested path, stamp its flag, brush the upper, stamp, tap the lower card, Check.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Levels 1–2 cases, rounds and layout are unchanged (scope any test that loops over all `PLANS` to the plans with a `feature`).
- Every `LayerCase` has two leaves from `LEAVES`; `L3-same` has `lower === upper`; both different-leaf cases appear with each leaf below once.
- Records: identity is the layer; shuffling the tray (every permutation) never changes `olderAnswer`, which is always the `'lower'` record; each record belongs to exactly one layer and one flag.
- Rounds over 500 seeds: all three cases, all six ordered flag pairs and both tray orders appear; the two flags differ; each pre-cleared cell is an edge cell of that stone's leaf; the same seed gives the same round; the authored first round matches the walk-through above.
- Reveal: per stone, the bot's brush path reaches Shown from each pre-cleared cell, and brushing one stone never clears the other's dust.
- Steps: a second Shown stone's card waits until the first is stamped; a flag before any Shown counts nothing.
- Accounting: the walk-through above gives misses 2, hints 0; three wrong Checks then the glowing card gives hints 1 for First; Show a hint twice on one step counts 1; an empty Check changes nothing.
- Layout at the four views for level 3, as under *Screen and controls*; `upright.test.ts` runs `[1, 2, 3]`.

## Check tier

Level tier on a built game: typecheck; the Fossil Dig rule and upright tests; registry, lands, how-to, voice/clips and game-docs tests; one filtered browser play of level 3 (one wrong flag, one wrong Check, one hint, both tray orders not required); `fingerdemo` at level 3; a 390×844 phone screenshot of the tray with both stamped cards in `L3-same`; `npm run build` because voice, how-to and registration change.

Device checks stay open: whether a school child reads the two paper strips as layers rather than as two shelves; whether the identical-cards case reads as a puzzle or a trick (the `first-same` line is meant to make it a discovery).

## Open decisions

Each has a default the build uses; none blocks it.

1. **Band window.** Default `school` 3–3 only, as the READY line asks. Alternative: `school` 2–3 so a school child also meets the edge level; a later plan 4 would extend it.
2. **Like step at level 3.** Default: none; the rubbing is the picture and the place is the decision. Alternative: keep a reference comparison on one of the two prints, rejected for now because it doubles the round and dilutes the new idea.
3. **Two-leaf versus same-leaf frequency.** Default: the seed picks evenly among the three cases. Alternative: make every second round `L3-same` so the point lands sooner in a short session.
4. **Plan 4, *What can this tell us?*** stays a separate definition (a reviewed marine-shell case and a "not shown" card), after this build.
