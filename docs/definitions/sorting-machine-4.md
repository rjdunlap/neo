# Sorting Machine, level 4: Either badge (definition)

**Built:** level 4 (PR #3062, 2026-12-09); the voice lines are unrendered and wait for a voice pass.

**Defined:** 2026-12-09, school band (and the grown-up warm-up), docs only. Level 4 is the next rung of the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#first-games-proposed-ladder-sorting-machine)'s draft ladder after [level 3](sorting-machine.md) *Both badges*. It uses level 3's machine and editor unchanged: two fixed sensors, one gate slot, AND or OR. Only the sign changes. Nothing here is built yet; the build is one new-level slice (see [Check tier](#check-tier)).

## Why this rung

At level 3 the sign always asks for **both** badges, so AND is right and OR wrongly lets a one-badge friend in. Level 4 turns the request round: the sign admits a friend with **either** badge, **or both**. Now OR is right, and AND wrongly leaves a one-badge friend waiting at a shut door. The point of the rung is that "or" here is the inclusive one: the friend wearing both accessories is welcome too. That matters later. The grown-up [Festival Signals](festival-signals.md) case (levels 8–9) asks for a lantern that lights for **exactly one** badge, and the both-badges friend is the row that tells that machine apart from this one. So level 4 must show the both-badges friend accepted, not leave it as an unremarked fourth card.

The learning goal is unchanged from levels 2–3: a machine is right only if every friend gets the door the sign wants, so Check tries all four, including friends she never sent.

## What you do

- **The round.** Four friend cards, one for each pair of readings `(P, Q)` in `00, 01, 10, 11`, the two fixed sensors (P and Q, in seeded order) above one empty gate slot, the door, and the sign. Under each card, as at levels 2–3, a small mark shows the door the sign wants for that friend. At level 4 that is three open arches (`01`, `10`, `11`) and one bar (`00`). The open arch under the both-badges friend is the always-visible picture of "or both".
- **The sign.** Level 3's sign shape with the word **or** between the two property pictures instead of **and**, then the arrow and the open arch. It is the same size and layout as level 3's sign, so it fits the same sign rectangle in every view (landscape, portrait and the upright phone views). No third row is added; the per-card target marks carry "both".
- **The editor.** Unchanged from level 3. Tap the slot to open a two-tile picker (AND, OR, each a gate picture with its spoken word), tap a friend, Send, watch each sensor's reading, then the gate's answer, then the door. Slow, Undo, Start again and Check work as at level 3.
- **Pass.** All four friends hop through their doors as at levels 2–3, and the both-badges friend's card hops once more, last, while the pet says the pass line naming that friend's two accessories ("…came in too: or means one or both"). One ordinary sticker through `ctx.finish({ misses, hints })`.

## Rules (`logic.ts`)

- **Plan.** Add `{ level: 4, name: 'Either badge' }` to `PLANS`. `describeLevel(4)` is "Either badge".
- **Brief.** `briefFor(4, rng)` has level 3's shape: a seeded pair from `PAIRS`, the two properties in seeded order as fixed sensors, the four tuples in seeded order, a seeded cast of four. The target is `gate('OR')` over the two fixed sensors; the starting graph is `gate(null)`. Three briefs (one per pair), as at level 3. The simplest build makes the level-3 branch take a target operator (`AND` at 3, `OR` at 4) rather than copying it.
- **Truth table.** `wanted` gives `00 → false`, `01 → true`, `10 → true`, `11 → true`. The `11 → true` row is the inclusive-OR row and is asserted on its own in the tests.
- **Accepted machines.** `solutions(brief)` is exactly the OR filling. AND fails exactly rows `01` and `10` (the two one-badge friends), and a failed Check is one miss whichever rows fail, as at level 3. The empty gate is `incomplete`, never false; an incomplete Check is free and pulses the slot.
- **Help.** `helpFor` needs no change. Press 1 runs a one-badge friend (the first failing row in screen order when AND is installed; otherwise the first friend a wrong gate would get wrong, which is also a one-badge friend), with both sensor readings shown. Press 2 installs OR and invites Check. Help never ends the round; Check does.
- **Ghost finger.** `nextMove` needs no change: a one-badge friend, Send, open the slot, OR, Check.
- **Layout.** `machineLayout(4, view)` is level 3's layout (`gate = level >= 3`); no new rectangles.
- **Accounting.** Exactly level 3's: Send, picking, Undo, Slow, Start again, an incomplete Check and opening the how-to are free; a complete failing Check is one miss; the second miss (and every second after) glows the gate slot and counts one hint once; each Help press is one hint.

## Ranges and saved levels

- `LEVELS.school` becomes `{ min: 1, max: 4 }`, no `order`.
- `LEVELS.grownup` becomes `{ min: 3, max: 9, order: [3, 4, 9, 8] }`. Grown-ups already start at level 3; level 4 is the short contrast before the festival's exactly-one-badge lantern, where the both-badges friend must stay dark. Without the `order` list levels 5–7 would appear, so the list stays explicit.
- Saved levels and pins are untouched: a school player at 3 can now step up to 4, and a grown-up's level 8 or 9 stays where it is. `planFor(5..7)` will read as level 4 instead of 3 once level 4 exists; no range offers 5–7, so nothing saved reaches them.

## Code touchpoints (`game.ts`, `art.ts`)

Every `this.level === 3` test in `game.ts` becomes a gate-level test that covers 3 and 4 (a small `gateLevel` getter, `this.level === 3 || this.level === 4`, so levels 8–9, which run in `festival.ts`, are never involved): the instruction key, the sign's arguments, the check-fail key, `pickFirst`, the gate-or-value token line in a slow run, and both Help lines. The instruction, check-fail and pass keys read `either` instead of `both` at level 4. `signArt` takes the joining word (`'and' | 'or'`) as a parameter, `'and'` by default, so level 3's sign is unchanged.

## Voice and how-to

New lines in `voice.ts`, one per pair so device speech never fills a template (rendered clips wait for a voice pass; device speech is the fallback until then):

- `sm.instruct.either.hat-whiskers`: "The sign says friends with a hat or whiskers may come in, and friends with both may come in too. Pick the gate the machine needs, then Check every friend." Likewise `.hat-boots` and `.whiskers-boots`.
- `sm.check-fail.either.<pair>`: "That door doesn't match the sign. The sign says friends with a hat or whiskers, or both, may come in. Look at what each sensor read." It names the requested door, never the answer.
- `sm.check-pass.either.<pair>`: "Every friend got the door the sign wants. The friend with a hat and whiskers came in too: or means one or both."
- Reused unchanged: `sm.help.send.both`, `sm.help.installed.gate`, `sm.pick-gate-first`, `sm.picked.and`, `sm.picked.or`, `sm.gate-*`.

How-to card (`howto.ts`), ranges only: "Tap a friend, then Send…" `{ from: 1, to: 4 }`; "Tap the slot to choose the gate that joins the two sensors." `{ from: 3, to: 4 }`; finish "Every friend gets the answer the sign wants." `{ from: 2, to: 4 }`; note "Sending is never counted…" `{ from: 2, to: 4 }`. Run `node scripts/content-barrels.mjs` after the voice and how-to edits, and `npm run game-docs` for the generated block.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Level 4 briefs: four fixtures, one per tuple, distinct species and colors; the same seed gives the same brief; seeds cover all three pairs.
- The truth table above, row by row, with `11 → true` as its own assertion.
- `solutions` is exactly the OR filling; AND fails exactly the two one-badge rows; Check is order-independent and returns `incomplete` before `fail`.
- Help press 1 selects a one-badge fixture from the empty, AND and OR states; press 2's graph passes Check.
- `nextMove` from the start reaches a passing Check.
- `machineLayout` and the upright checks include level 4 (the existing loops over `[1, 2, 3]` become `[1, 2, 3, 4]`, with the two-sensor assertion at `level >= 3`).
- Registry, lands, how-to, barrels and game-docs tests pass with the new range.

## Check tier

New level on an existing interaction: `npm run typecheck`, the Sorting Machine rule and upright tests, the registry, lands, barrels, how-to and game-docs tests, one filtered upright browser play of level 4 (one wrong Check with AND, one Help), `fingerdemo` at level 4, and one upright screenshot. `npm run build` is not needed unless shared files change. This docs slice ran only `node scripts/check-links.mjs` and `git diff --check`.

## Open decisions

Each has a default; none blocks the build.

1. **Always OR.** Default: level 4's sign always asks for either badge, as level 3's always asks for both, so the free Sends and the per-card target marks are how she finds the gate. The alternative is a later mixed rung where the sign may ask for either, which would stop a child reading the gate from the level number; it is not proposed here.
2. **Grown-up warm-up.** Default: level 4 joins the grown-up order between 3 and 9, as the contrast for the exactly-one festival lantern. The alternative is school only.
