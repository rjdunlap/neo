# Sorting Machine, level 5: No hat needed (definition)

**Defined:** 2026-12-09, school band (and the grown-up warm-up). **Built:** level 5 (PR #3082, 2026-12-09); its voice lines, first written as `smnot.*`, were renamed to `sm.not.*` and rendered as clips (PR #3094, 2026-12-09). One change from this page: `flat.test.ts`'s range test names the new grown-up order, so it was updated rather than passing unchanged. Level 5 is the next rung of the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#first-games-proposed-ladder-sorting-machine)'s draft ladder after [level 4](sorting-machine-4.md) *Either badge*. It keeps the tree machine of levels 1–4 (not the flat four-slot machine of [Festival Signals](festival-signals.md), levels 8–9) and adds one new kind of part: a **one-input** part that sits between a single fixed sensor and the door. The build is one new-level slice (see [Check tier](#check-tier)).

## Why this rung

Levels 1–4 only ever pass a sensor's yes on to the door, alone or joined by AND or OR. Level 5's sign asks for the opposite: friends with **no** hat may come in. The sensor still reads "has a hat?", so a machine that passes its answer straight on lets in exactly the wrong friends. The fix is NOT, a part that flips the reading: the sensor's no becomes the door's yes. The point of the rung is that the sensor is not broken when it reads no; "no" is a reading like any other, and a part after the sensor decides what the door does with it. That is the study's "treating false as a fault is exploration".

NOT has one input. Rung 6 (*Hat, without whiskers*) puts NOT under one arm of an AND, and Festival Signals already uses NOT among its four slots, so level 5 is where she first meets the part on its own.

The learning goal is unchanged from levels 2–4: a machine is right only if every friend gets the door the sign wants, so Check tries all four friends, including friends she never sent.

## What you do

- **The round.** Four friend cards, one for each pair of readings `(P, Q)` in `00, 01, 10, 11`, as at levels 2–4. The machine has **one** fixed sensor, P (a picture, not a target, centred where level 3's two sensors sit), one empty part slot under it, then the door. Q is worn by two of the friends but nothing reads it, so it shows that whiskers (or boots) make no difference: the no-hat friend with whiskers is welcome too. Under each card, as at levels 2–4, a small mark shows the door the sign wants: open arches under `00` and `01`, bars under `10` and `11`.
- **The sign.** Level 2's single-property sign (the property picture, the arrow, the open arch) with the property picture crossed through by one thick diagonal stroke and the word **no** above it. It uses level 2's sign layout and rectangle, so it fits in landscape, portrait and the upright phone views.
- **The editor.** Tap the slot to open the same two-tile picker as levels 3–4, under the slot. The two tiles are one-input parts, each a picture with its spoken word under it:
  - **same** (a straight arrow): passes the sensor's reading on unchanged, which is what the machine did at levels 1–2;
  - **not** (Festival Signals' flip arrow): flips the reading, no to yes and yes to no.

  The tiles are always in this order (same, then not), so the right one is not always first across levels 3–5. Tap a friend, Send, and watch the sensor's reading appear under the sensor (a star for yes or a ring for no, as at levels 3–4), then the part's answer beside the slot, then the door. Slow, Undo, Start again and Check work as at levels 3–4.
- **Why a second tile.** A picker with NOT alone is no choice: the round could never be checked wrong, and the flip would never be seen against the alternative. *Same* is the smallest honest alternative: it is what every earlier machine did, so trying it shows the door answering the sensor directly, and Check shows it is wrong for every friend. *Same* exists only in levels 5–7's tree machine; it is **not** added to Festival Signals' AND/OR/NOT parts (levels 8–9), whose accepted set of 24 machines stays as defined. AND and OR are not offered at level 5: they need two inputs and there is only one sensor.
- **Pass.** All four friends hop through their doors as at levels 2–4, then the two no-P friends hop once more together, last, while the pet says the pass line ("…the sensor said no hat, and not turned that no into yes"). One ordinary sticker through `ctx.finish({ misses, hints })`.

## Rules (`logic.ts`)

- **The new part.** `type UnaryOp = 'NOT' | 'SAME'` and `UNARY_OPS: readonly UnaryOp[] = ['SAME', 'NOT']` (the picker's order). `Node` gains `{ kind: 'unary'; op: UnaryOp | null; a: Node }`: one input, kept as one input in the model (no `b`, never a two-input gate with an ignored arm). `Op` (`AND | OR`) is unchanged, so levels 3–4's picker and Festival Signals' `PartOp` are untouched.
- **Evaluation.** `evaluate` of a unary node: an empty part (`op === null`) is `incomplete`; otherwise its input's value, and if that input is `incomplete` the result is `incomplete`, never `true`. Only then `NOT` gives `!a` and `SAME` gives `a`. At level 5 the input is a fixed sensor, so it is never empty in play; the rule matters because rung 6 will put the same node over a choosable sensor slot, and NOT must never turn an empty socket into a yes.
- **Slots.** `Slot.kind` gains `'unary'`; `slots` lists a unary node's slot and then walks its input; `setSlot` accepts a `UnaryOp` for it; `choicesFor` returns `UNARY_OPS` for a unary slot; `candidateGraphs` and `solutions` need no other change. `Move`'s `pick` widens to `Prop | Op | UnaryOp`.
- **Plan.** Add `{ level: 5, name: 'No hat needed' }` to `PLANS`; `describeLevel(5)` is "No hat needed". The `PLANS` comment's reserved IDs become 6–7.
- **Brief.** `briefFor(5, rng)`: a seeded pair from `PAIRS`, shuffled into `(P, Q)` as at level 3, so P can be any of hat, whiskers or boots; the four tuples in seeded order; a seeded cast of four. The target is `{ kind: 'unary', op: 'NOT', a: sensor P (fixed) }`; the starting graph is the same with `op: null`. Three sensors times the ordered pair gives six briefs.
- **Truth table.** `wanted` gives `P = 0 → true` and `P = 1 → false` whatever Q is: `00 → true`, `01 → true`, `10 → false`, `11 → false`. The two Q-only rows (`01` true, `11` false) are asserted on their own: Q never changes the door.
- **Accepted machines.** `solutions(brief)` is exactly the NOT filling. SAME fails all four rows, and a failed Check is one miss whichever rows fail, as at levels 2–4. The empty slot is `incomplete`, never false; an incomplete Check is free and pulses the slot.
- **The traced row.** A new pure `traceRow(brief, verdict)`: at level 5 it returns the first failing row in screen order whose sensor reads no (`p === 0`); otherwise, and at every other level, it returns `verdict.rows[0]` as today. `game.ts`'s failed Check selects and runs `traceRow(...)` instead of `v.rows[0]`. So the trace after a wrong Check always shows a ring under the sensor and the door shut where the sign wants it open: the no that needs to become a yes.
- **Help.** At level 5, press 1 runs the first no-P friend in screen order (the same preference as `traceRow`; at levels 2–4 `helpFor` is unchanged), with the sensor's reading shown. Press 2 installs NOT and invites Check. Help never ends the round; Check does.
- **Ghost finger.** `nextMove` needs no change: it sends the friend Help picks (a no-P friend), opens the slot, picks NOT (the value in `solutions(brief)[0]`), and Checks.
- **Layout.** `machineLayout(5, view)` is level 3's layout (`gate = level >= 3` keeps the taller box and the slot's place) with **one** sensor picture centred above the slot (`mid - SENSOR / 2`) instead of two. No new rectangles; the picker's two picks are level 3's.
- **Accounting.** Exactly levels 3–4's: Send, picking, Undo, Slow, Start again, an incomplete Check and opening the how-to are free; a complete failing Check is one miss; the second miss (and every second after) glows the slot and counts one hint once; each Help press is one hint.

## Ranges and saved levels

- `LEVELS.school` becomes `{ min: 1, max: 5 }`, no `order`.
- `LEVELS.grownup` becomes `{ min: 3, max: 9, order: [3, 4, 5, 9, 8] }`. The festival's four slots use AND, OR and NOT; level 5 is the one short round where a grown-up meets NOT on its own before them. The explicit `order` still keeps the unbuilt 6–7 out.
- Saved levels and pins are untouched: a school player at 4 can now step up to 5, and a grown-up's level 8 or 9 stays where it is. `planFor(6..7)` will read as level 5 instead of 4 once level 5 exists; no range offers 6–7, so nothing saved reaches them. `isFlat` stays `>= 8`.

## Code touchpoints (`game.ts`, `art.ts`, `festival-art.ts`)

- **`game.ts`.** The `gateLevel` getter stays `level === 3 || level === 4` and must not pick up level 5. A small `notLevel` getter (`level === 5`) chooses: the instruction key, the sign's arguments (the single property with the "no" mark), the check-fail key, `pickFirst`, the picked line, the token line kind in a slow run (`part` instead of `gate` or `value`), both Help lines, and the pass (both no-P friends hop again, as level 4's both-badges friend does). The sensor-token row reads `brief.props[i]` for each sensor rectangle, so one rectangle shows P's reading with no other change. The slot and picker draw a unary tile for a unary slot, a gate tile for a gate slot. The failed Check uses `traceRow`.
- **`art.ts`.** Move `flipPicture` from `festival-art.ts` into `art.ts` and export it (`festival-art.ts` already imports from `art.ts`, so this avoids a circular import); add `samePicture` (a straight arrow, the same stroke as the flip arrow) and `unaryTile(op: UnaryOp, size)` (picture and word, as `gateTile`). `festival-art.ts`'s `partTile` imports `flipPicture` back, so Festival Signals draws exactly as today.
- **`signArt`.** Takes an optional `negate` flag (default `false`, so levels 2–4 are unchanged). For one property with `negate`, it draws the property picture, one thick diagonal stroke across it (a palette color from `src/art/palette.ts`, with an ink outline so it reads on cream), and the word **no** above it, in level 2's positions.

## Voice and how-to

New lines in `voice.ts`, one per sensor property so device speech never fills a template (rendered clips wait for a voice pass; device speech is the fallback until then):

- `sm.not.instruct.hat`: "The sign says friends with no hat may come in. Pick the part that goes after the sensor, then Check every friend." Likewise `.whiskers` ("no whiskers") and `.boots` ("no boots").
- `sm.not.check-fail.<prop>`: "That door doesn't match the sign. This friend has no hat, so the sensor read no, but the sign says friends with no hat may come in. Look at what the part after the sensor did." It names the reading and the requested door, never the part.
- `sm.not.check-pass.<prop>`: "Every friend got the door the sign wants. The sensor said no hat, and not turned that no into yes."
- `sm.not.help.send.<prop>`: "Try this friend with no hat, and watch what the sensor reads and what the door does."
- `sm.not.help.installed`: "I put in the part the sign asks for. Tap Check to try every friend."
- `sm.not.pick-first`: "Pick a part first. Tap the empty slot."
- `sm.not.picked.same`: "The same part is in. It passes the sensor's answer straight to the door. Send a friend to try it, or tap Check."
- `sm.not.picked.not`: "The not part is in. It flips the sensor's answer: no becomes yes, and yes becomes no. Send a friend to try it, or tap Check."
- `sm.not.part-true`: "A star after the part: the door will open." `sm.not.part-false`: "A ring after the part: the door will stay shut." `sm.not.part-incomplete`: "A question mark: the machine has no part after the sensor yet."
- Reused unchanged: `sm.pick-friend`, `sm.value-true`, `sm.value-false` (the sensor's own reading in a slow run).

How-to card (`howto.ts`): "Tap a friend, then Send…" becomes `{ from: 1, to: 5 }`; a new step `{ from: 5, to: 5 }` "Tap the slot to choose the part after the sensor: same keeps its answer, not flips it."; finish "Every friend gets the answer the sign wants." `{ from: 2, to: 5 }`; note "Sending is never counted…" `{ from: 2, to: 5 }`. Run `node scripts/content-barrels.mjs` after the voice and how-to edits, and `npm run game-docs` for the generated block.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Level 5 briefs: four fixtures, one per tuple, distinct species and colors; one fixed sensor reading P; the same seed gives the same brief; seeds cover all three sensor properties.
- The truth table above, row by row, with the two Q-only rows asserted on their own.
- Unary arity: a unary node has exactly one input; `evaluate` of NOT and SAME over a fixed sensor gives `!p` and `p`; NOT over an **empty** sensor slot is `incomplete` for all four fixtures, and `check` of that graph is `incomplete` (pointing at the sensor slot), never `pass` or `fail`.
- `solutions` is exactly the NOT filling; SAME fails all four rows; Check is order-independent and returns `incomplete` before `fail`.
- `traceRow` at level 5 returns a no-P row for the SAME machine in every seeded screen order; at levels 2–4 it returns `rows[0]`.
- Help press 1 selects a no-P fixture from the empty, SAME and NOT states; press 2's graph passes Check.
- `nextMove` from the start reaches a passing Check.
- `machineLayout(5)` has exactly one sensor rectangle, centred over the slot; the upright loop over `[1, 2, 3, 4]` becomes `[1, 2, 3, 4, 5]`.
- Festival Signals' existing tests (`flat.test.ts`, the 24 accepted machines) pass unchanged.
- Registry, lands, how-to, barrels and game-docs tests pass with the new range.

## Check tier

New level on an existing interaction (the same slot picker with two new tiles): `npm run typecheck`, the Sorting Machine rule, flat and upright tests, the registry, lands, barrels, how-to and game-docs tests, one filtered upright browser play of level 5 (one wrong Check with *same*, one Help), `fingerdemo` at level 5, and one upright screenshot. `npm run build` is not needed unless shared files change. This docs slice ran only `node scripts/check-links.mjs` and `git diff --check`.

## Open decisions

Each has a default; none blocks the build.

1. **The second tile.** Default: *same*, a one-input pass-through, so the picker is a real choice between keeping and flipping the reading. The alternative is a one-tile picker with the machine opening wired straight (the slot pre-filled with the pass-through, like level 9's repair start), where she adds NOT; that hides the choice inside a fixed start and leaves Check unable to fail once NOT is in.
2. **Four friends.** Default: all four `(P, Q)` friends, so Q visibly makes no difference. The alternative is two friends (P and no P, as at level 1); it is simpler but loses the lesson that an unread badge does not matter.
3. **Grown-up warm-up.** Default: level 5 joins the grown-up order between 4 and 9, so NOT is met alone before the festival's four slots. The alternative is school only.
