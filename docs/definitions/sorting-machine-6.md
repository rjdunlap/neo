# Sorting Machine, level 6: Hat, without whiskers (definition)

**Defined:** 2026-12-09, school band (and the grown-up warm-up). **Built 2026-12-10** ([PR #3102](https://github.com/rjdunlap/neo/pull/3102)); where the build differs, the [game page](../games/sorting-machine.md#design-notes) is current: the sign's "no" sits under "and" between the two pictures (a narrow board has no room above Q), the gate's answer sits on the door's lintel, the check-pass line names "the hat sensor" and "the whiskers sensor", and Slow says the gate's line after the next Send so it never cuts off the part's. Level 6 is the next rung of the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#first-games-proposed-ladder-sorting-machine)'s draft ladder after [level 5](sorting-machine-5.md) *No hat needed*. It keeps the tree machine of levels 1–5 (not the flat four-slot machine of [Festival Signals](festival-signals.md), levels 8–9) and, for the first time in the tree, gives her **two** slots to fill: the gate that joins two readings (levels 3–4) and the one-input part that flips or keeps a reading (level 5). The build is one new-level slice (see [Check tier](#check-tier)).

## Why this rung

Levels 3–4 joined two readings with AND or OR; level 5 flipped one reading with NOT. Level 6's sign asks for both at once: friends with a hat may come in, **but not** if they also have whiskers. Neither part alone can do it. AND with both readings passed straight on lets in only the hat-and-whiskers friend, the one the sign turns away; NOT on the whisker reading with OR lets in the friend with neither badge and the friend with both. The machine is right only when the whisker reading is flipped **and** the two readings are joined by AND: `P AND NOT Q`.

The point of the rung is composition: two small parts, each already met alone, make a rule neither makes by itself, and when the machine is wrong, one part can be right while the other is not. So help points at **one** slot and keeps the other, rather than replacing the whole machine. That is the study's "show the first mismatching row; highlight a slot whose replacement can reach a solution".

The learning goal is unchanged from levels 2–5: a machine is right only if every friend gets the door the sign wants, so Check tries all four friends, including friends she never sent.

## What you do

- **The round.** Four friend cards, one for each pair of readings `(P, Q)` in `00, 01, 10, 11`, as at levels 2–5. Under each card the small door mark shows what the sign wants: an open arch under `10` only, bars under the other three.
- **The machine.** Two fixed sensors side by side at the top (pictures, not targets), P on the left and Q on the right, as at levels 3–4 but placed over the two slots below them. Under P sits the **gate slot**; under Q sits the **part slot**. Q's wire runs down into the part slot; the part's output wire runs left into the gate slot's right side; P's wire runs straight down into the gate slot's top; the gate's output runs down to the door. The two slots are on one row, so the box keeps level 3's height.
- **The sign.** Level 3's two-property sign (both pictures, the join word, the arrow, the open arch), with the **second** picture crossed through by level 5's thick diagonal stroke and the word **no** above it. It reads "hat and no whiskers". The join word is *and*. P and Q are drawn in brief order (P first), not `pairKey` order, so the plain picture is always the one the gate reads straight.
- **The editor.** Tap either slot to open its picker under it: the gate slot offers levels 3–4's *and* and *or* tiles; the part slot offers level 5's *same* and *not* tiles, in those orders. One picker is open at a time; tapping the other slot closes the open picker and opens that slot's. Tap a friend, Send, and watch, in order: both sensors' readings (a star for yes, a ring for no, under each sensor), then the part's answer, then the gate's answer, then the door. Slow, Undo, Start again and Check work as at levels 3–5; Undo steps back one pick in either slot.
- **Pass.** All four friends hop through their doors as at levels 2–5, then the one welcome friend (P yes, Q no) hops once more, last, while the pet says the pass line ("…a hat said yes, whiskers said no, not turned that no into yes, and the and gate let in only the friend with two yeses"). One ordinary sticker through `ctx.finish({ misses, hints })`.

## Rules (`logic.ts`)

- **Model.** No new node kind: level 6 uses level 5's `unary` node and levels 3–4's `gate` node. The target is `gate(AND, a: sensor P (fixed), b: unary(NOT, a: sensor Q (fixed)))`; the starting graph is the same with both `op: null`. `slots(graph)` lists, in reading order, **slot 0 = the gate** and **slot 1 = the part**; `choicesFor` already returns `OPS` and `UNARY_OPS` for them.
- **Plan.** Add `{ level: 6, name: 'Hat, without whiskers' }` to `PLANS`; `describeLevel(6)` is "Hat, without whiskers". The `PLANS` comment's reserved IDs become 7 only.
- **Brief.** `briefFor(6, rng)`: a seeded pair from `PAIRS`, shuffled into `(P, Q)` as at levels 3 and 5, so P can be any of hat, whiskers or boots and Q either other one; the four tuples in seeded order; a seeded cast of four. Six briefs in all (three pairs, two orders).
- **Truth table.** `wanted`: `00 → false`, `01 → false`, `10 → true`, `11 → false`. Rows `10` and `11` differ only in Q, which is the point: Q's yes turns P's friend away.
- **Accepted machines.** `candidateGraphs` gives four complete fillings; `solutions(brief)` is exactly **AND with NOT**. The other three fail, each on a different set of rows:

  | Gate · part | Machine | Fails rows |
  | --- | --- | --- |
  | AND · same | `P AND Q` | `10`, `11` |
  | OR · not | `P OR NOT Q` | `00`, `11` |
  | OR · same | `P OR Q` | `01`, `11` |

  A failed Check is one miss whichever rows fail, as at levels 2–5. An empty slot anywhere is `incomplete`, never false; an incomplete Check is free and pulses the first empty slot (`verdict.slot`), as now.
- **The traced row.** `traceRow` at level 6 returns `verdict.rows[0]`, the first failing friend in screen order (the study's "show the first mismatching row"); level 5's no-P preference stays level 5's only.
- **The repair slot.** A new pure `repairSlot(graph, brief): number | null`, used at level 6 (and defined over any tree brief with one solution):
  1. `null` when `check(graph)` passes;
  2. otherwise the first **empty** slot in reading order, if any;
  3. otherwise the first slot in reading order whose value differs from `solutions(brief)[0]`.

  Over the three complete wrong machines: AND · same → the part slot (the replacement passes); OR · not → the gate slot (passes); OR · same → the gate slot (both slots are wrong, and AND · same fails two rows, as OR · same does, so the change never makes the machine worse; press 3 or her own pick finishes it). So when one replacement is enough, the highlighted slot is that one, and the other slot keeps what she put there. A fewer-failing-rows tie-break was considered and dropped: at this rung both single changes from OR · same fail two rows, so it would pick the same slot as reading order.
- **Help.** At level 6, `helpFor` uses her current machine, never `brief.graph` (the generic path's `candidateGraphs(brief)` ignores her work and, while a slot is empty, would always pick friend 0):
  - **Press 1** runs one friend and glows `repairSlot(graph)` with the same glow as the two-miss glow. The friend is the first failing row (`traceRow`) when the machine is complete and wrong; otherwise (a slot empty, or the machine already right) it is the one welcome friend, `10`, so the run shows the only friend the sign lets in.
  - **Press 2** installs `setSlot(graph, r, solution value)` for `r = repairSlot(graph)`: one slot changes and the other keeps what she put there. When that slot was the only wrong one, the machine is now accepted.
  - **Press 3 and after** install the whole accepted machine.
  - Help never ends the round; Check does. Each press is one hint. Help on an accepted machine runs the welcome friend and installs nothing.
- **Ghost finger.** `Move`'s pick gains a slot: `{ pick: Choice; slot: number }` (levels 2–5 always give `slot: 0`). `nextMove` at level 6 sends the friend Help press 1 would pick, then fills the first empty slot in reading order with the solution's value (gate AND, then part NOT), then Checks. The game's ghost opens `m.slot`'s picker before tapping `m.pick`.
- **Layout.** `machineLayout(6, view)` is level 3's box (480 tall) with:
  - the two slots on level 3's slot row (`machine.y + 164`), centred at `mid − 72` (gate) and `mid + 72` (part), so they stand 28 units apart and inside the 278-unit landscape box at 1024 × 768;
  - the two sensors centred over them (`mid ± 72 − SENSOR / 2`, at `machine.y + 20`);
  - `MachineLayout.slot` stays the first slot (the gate), and a new `part: Rect | null` holds the part slot (`null` at every other level);
  - picks per slot: `picks` stays the gate slot's picks and a new `partPicks: Rect[]` holds the part slot's (empty at other levels). Each picker row is centred under its slot and then **shifted horizontally to lie inside the machine box** (a 252-unit row inside a box at least 278 wide). Levels 3–5's slot is centred, so the shift is zero for them and their layout is unchanged.
  - The door stays centred at `mid`; the gate's output wire bends from the gate slot to the door's centre.
- **Answer tokens.** The sensors' readings sit under each sensor as at levels 3–4. The part's answer token (level 5's size) is drawn over the 28-unit gap between the two slots at their mid-height, above both slots in draw order and not a target; the gate's answer token sits where levels 3–4 draw it, between the gate slot and the door.
- **Accounting.** Exactly levels 3–5's: Send, picking, opening and closing a picker, Undo, Slow, Start again, an incomplete Check and opening the how-to are free; a complete failing Check is one miss; the second miss (and every second after) glows `repairSlot` (instead of "the slot") and counts one hint once; each Help press is one hint.

## Ranges and saved levels

- `LEVELS.school` becomes `{ min: 1, max: 6 }`, no `order`.
- `LEVELS.grownup` becomes `{ min: 3, max: 9, order: [3, 4, 5, 6, 9, 8] }`: level 6 is the one round where a grown-up fills two kinds of part together before the festival's four slots. The explicit `order` keeps the unbuilt 7 out.
- Saved levels and pins are untouched: a school player at 5 can now step up to 6, and a grown-up's 8 or 9 stays where it is. `planFor(7)` will read as level 6 once level 6 exists; no range offers 7, so nothing saved reaches it. `isFlat` stays `>= 8`.

## Code touchpoints (`game.ts`, `art.ts`)

- **`game.ts`.** `gateLevel` stays `level === 3 || level === 4` and `notLevel` stays `level === 5`; a new `withoutLevel` getter (`level === 6`) chooses the instruction, sign, check-fail, check-pass, pick-first, Help and pass lines. Every place that assumes one slot takes the slot's index instead:
  - `slots(this.graph)[0]` (the slot node's picture and the picker's choices) reads `slots(this.graph)[i]` for each slot rectangle (`l.slot` for 0, `l.part` for 1);
  - one `slotNode` becomes one per slot, and a new `openSlot: number | null` records whose picker is open; `pickerLayer` draws that slot's tiles at `l.picks` or `l.partPicks`; `pick(choice)` writes `setSlot(graph, openSlot, choice)`;
  - the two-miss glow and Help press 1's glow go to `repairSlot`'s node; an incomplete Check pulses `verdict.slot`'s node;
  - a slow run steps the sensor tokens, then the part token (level 5's part lines), then the gate token (`sm.gate-*`), then the door;
  - the sign passes `brief.props` (brief order) and the new negate-second flag;
  - the ghost's pick move opens `m.slot` first.
- **`art.ts`.** `signArt`'s `negate` widens from `boolean` to `boolean | 'second'`: `true` keeps level 5's single crossed picture; `'second'` with a pair draws P plain and Q crossed with "no", in level 3's pair positions; `false` (the default) leaves levels 2–4 unchanged. The slot draws a gate tile or a unary tile by its slot kind, as now.

## Voice and how-to

New lines in `voice.ts` under `sm.<line>.without`, one per **ordered** pair `P-Q` (`hat-whiskers`, `whiskers-hat`, `hat-boots`, `boots-hat`, `whiskers-boots`, `boots-whiskers`) so device speech never fills a template; all have rendered clips:

- `sm.instruct.without.<P-Q>`: "The sign says friends with a hat may come in, but not if they have whiskers. Fill both slots, then Check every friend."
- `sm.check-fail.without.<P-Q>`: "That door doesn't match the sign. The sign says friends with a hat and no whiskers may come in. Watch what each sensor read, what the part did, and what the gate did." It names the sign, never a part.
- `sm.check-pass.without.<P-Q>`: "Every friend got the door the sign wants. A hat said yes, whiskers said no, not turned that no into yes, and the and gate let in only the friend with two yeses."
- `sm.help.send.without.<P-Q>`: "Try the friend with a hat and no whiskers: the only friend the sign lets in." (Help press 1 when it runs the welcome friend; when it runs a failing friend it says the existing `sm.help.send.both`.)
- `sm.pick-first.without`: "Fill both slots first. Tap a slot with a question mark."
- `sm.help.installed.without.one`: "I changed one part for you. Send a friend to see what it does, or tap Check."
- `sm.help.installed.without.two`: "I put in both parts the sign asks for. Tap Check to try every friend."
- Reused unchanged: `sm.pick-friend`, `sm.value-true`, `sm.value-false`, `sm.gate-true`, `sm.gate-false`, `sm.gate-incomplete`, `sm.picked.and`, `sm.picked.or`, `sm.help.send.both`, and level 5's `sm.not.picked.same` and `sm.not.picked.not`. Slow's part token has its own lines, `sm.part-true.without`, `sm.part-false.without` and `sm.part-incomplete.without` ("A star after the part: it goes into the gate."), since level 5's promise a door.

How-to card (`howto.ts`): "Tap a friend, then Send…" becomes `{ from: 1, to: 6 }`; a new step `{ from: 6, to: 6 }` "Fill both slots: the gate joins the two sensors, the part after the second sensor keeps or flips its answer."; finish "Every friend gets the answer the sign wants." `{ from: 2, to: 6 }`; note "Sending is never counted…" `{ from: 2, to: 6 }`. Run `node scripts/content-barrels.mjs` after the voice and how-to edits, and `npm run game-docs` for the generated block.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Level 6 briefs: four fixtures, one per tuple, distinct species and colors; fixed sensors reading P and Q; the same seed gives the same brief; seeds cover all six ordered pairs.
- The truth table above, row by row, with rows `10` and `11` asserted as the Q-only difference.
- `slots` of the starting graph is `[gate, unary]` in that order; `choicesFor` gives `OPS` and `UNARY_OPS`.
- `solutions` is exactly AND · NOT; each of the three wrong fillings fails exactly the rows in the table; Check is order-independent and returns `incomplete` (pointing at the first empty slot) before `fail`.
- **Repair, exhaustively over all nine states** (each slot empty, or either of its two values): `repairSlot` is `null` only for AND · NOT; it is an empty slot whenever one exists; replacing the repair slot alone with the solution's value never increases the failing rows of a complete machine (OR · same → AND · same stays at two) and passes whenever one slot was wrong; Help press 2's graph keeps every slot that already held the solution's value; press 3's graph passes Check.
- Help press 1 runs the first failing row for a complete wrong machine and the `10` friend otherwise, in every seeded screen order.
- `nextMove` from the start reaches a passing Check, filling the gate before the part.
- `machineLayout(6)`: two sensors centred over two slots; the slots are full size, inside the box and clear of each other; every pick of both pickers lies inside the machine box and inside the view in landscape (1024 × 768, 844 × 390) and in every upright view; levels 3–5's layouts (slot, picks, machine) are unchanged. The upright loop over `[1, 2, 3, 4, 5]` becomes `[1, 2, 3, 4, 5, 6]` and checks the part slot and its picks too.
- Festival Signals' existing tests (`flat.test.ts`, the 24 accepted machines) and levels 1–5's tests pass unchanged, apart from the range test naming the new orders.
- Registry, lands, how-to, barrels and game-docs tests pass with the new ranges.

## Check tier

New level on an existing interaction (the same slot pickers, now two in one machine): `npm run typecheck`, the Sorting Machine rule, flat and upright tests, the registry, lands, barrels, how-to and game-docs tests, one filtered upright browser play of level 6 (one wrong Check with OR · same, one Help press 1 showing the gate slot glow, one press 2), `fingerdemo` at level 6, and one upright screenshot. `npm run build` is not needed unless shared files change. This docs slice ran only `node scripts/check-links.mjs` and `git diff --check`.

## Open decisions

Each has a default; none blocks the build.

1. **Where the part goes.** Default: a fixed part slot on Q's arm, so the two slots are one gate and one part. The alternative is a part slot on each arm (three slots, eight fillings); it adds a second right answer's look-alike (`NOT P AND NOT Q`) that belongs to rung 7's equivalence round, not here.
2. **Which slot help points at when both are wrong.** Default: reading order (the gate first, for OR · same). Both single changes from OR · same leave two friends wrong, so no rule that scores single changes does better here; a later rung with more slots may want the fewest-failing-rows rule instead.
3. **Grown-up warm-up.** Default: level 6 joins the grown-up order between 5 and 9, so a grown-up fills two kinds of part together before the festival's four. The alternative is school only.
