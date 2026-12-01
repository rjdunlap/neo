# Melt and Freeze, levels 8–10 (definition)

**Built:** levels 8–10 (PR #2556, PR #2592, PR #2595).

**Defined 2026-11-30 in [PR #2551](https://github.com/rjdunlap/neo/pull/2551).** [Matter slice 4](../deep-dives/subjects/matter.md#build-slices-in-order), one school build batch for `melt-freeze`. The three cases use the same table, changing from an ordered water sequence to a prediction tested on a balance and then a selective-heat puzzle.

Keep the published [levels 1–7](../games/melt-freeze.md), every saved ID and pin, and all existing entry behavior. Level 5 remains the lap opening. Extend only `school` from 6–7 to 6–10, in natural order 6, 7, 8, 9, 10 with no explicit `order`. Bubble Beach keeps the same registration, upright play and sticker. Append level plans to `logic.ts` with the names below. Keep `SUBSTANCES`, `State`, and all earlier draws and transitions intact. These cases reuse the built ice and chocolate pictures and use local state types for vapor, the sealed jar, and the two dial trays.

## Level 8 · Water changes form

Warm a puddle, make a little cloud, collect its drops, and freeze the collected puddle. The task strip shows cloud → puddle → ice from the start. Highlight the next picture, and fill it only when the requested result appears. The first puddle is the starting sample, so it does not fill the second picture.

| Current scene | Sun | Snowflake | Collect drops |
| --- | --- | --- | --- |
| Starting puddle | Water evaporates into invisible vapor. Move to vapor | Preview ice, explain, then restore the starting puddle. One miss | Hidden |
| Vapor in the air | Inert | Cooling condenses some vapor into a visible cloud of liquid droplets. Fill cloud | Hidden |
| Cloud of droplets | Preview the droplets evaporating, explain, then restore the cloud. One miss | Inert | Drops run down to the tray. Fill puddle |
| Collected puddle | Preview evaporation, explain, then restore the puddle. One miss | Freeze it into solid ice. Fill ice and finish | Hidden |

Show the puddle shrink during evaporation and mark the air space with a simple outlined bracket labeled *Water vapor* while the pet names it. Keep the interior clear. Draw the cloud as a cluster of tiny liquid drops with an enlarged drop in its picture card. Collection joins drops into a puddle. Treat the tabletop with its air space as an idealized model following a sample of water, with no visible gas, particle lens, or direct gas-to-ice shortcut.

Use `ctx.instruct` at each step. On an out-of-order change show the result briefly so the clue refers to visible evidence, play a gentle boing, and restore the scene before input resumes. Preserve both the filled pictures and the next target. Inert tools are dimmed and never score. Reset the miss streak after each accepted step. After the second miss at a step, glow the next acting tool and count one hint. Further misses keep retries available. Pause-menu **Show a hint** names and glows the next action, counting once per step when the glow first appears. Pause-menu **Start again** restarts the sequence and keeps round totals. An already shown hint does not count again for the same step after a restart. No auto-completion.

## Level 9 · The sealed jar

On one pan is a sealed transparent jar with a cube of ice. On the other is a fixed reference weight that exactly balances the jar and its contents. A seeded mirror flips their positions on later rounds. The initial board and a small *Before* picture show the beam level. Offer three prediction cards for the **jar's** side going down, the beam staying level, or the jar's side going up. Picture the mirrored jar and weight on each card. All three choices are free, and tapping another card changes the prediction freely until the sun is tapped.

After a prediction, the sun opens. Tapping it melts the ice in place with the lid visibly shut. The beam and reference stay fixed, and the prediction stays visible as her guess. Show the *After* reading beside *Before* and say the result regardless of her choice. A **Replay melt** picture returns to the initial phase and plays the same observation with the same reference and guess. **Done** finishes with one sticker after the observation, with zero misses. Show a hint at the prediction stage prompts making any guess and names the sun as the test. It counts once per round only if requested and shown. Start again reopens the guess with the same jar and reference and retains round totals. No choice of a correct prediction is required.

Freeze the model as `jarWeight = containerWeight + contentsWeight`, with authored values 2 and 2 in toy units for both ice and water and a reference of 4. A reading is obtained from the jar/reference totals, never from the guess or the illustrated height of the contents. Keep the contents sealed, the reference unchanging and the glass untouched in both readings.

Reuse Seesaw Balance's plank artwork by extracting its render-only `drawPlank` from `src/games/seesaw-balance/game.ts` into its `common.ts`, whose stroke helper it already uses. Keep the existing Seesaw Balance result and appearance. Use it for a compact fixed-pivot two-pan display in Melt and Freeze, with no drag or live weight edits. The **Weigh It** definition ([Seesaw Balance level 18](seesaw-weigh-it.md), 2026-12-01) is downstream of **built ID 9** and should reuse that visual and measurement convention. The old dependency named research row 8, which is playable ID 9.

## Level 10 · Warm one tray

Use a picture dial to send warmth to selected trays. Melt chocolate and leave the ice in its cold tray. One preview panel outlines the trays where warmth will go, using sun icons in addition to color. Tap the pictured setting to choose or change it freely, then tap **Try** to run it. In the first case, chocolate is left and ice is right. In the second, they swap sides. Complete both cases for one sticker. Replay order can seed the starting side, with the second case always mirrored. Both trays start cold on every attempt.

| Dial setting | Left tray | Right tray |
| --- | --- | --- |
| Off | Stays cold | Stays cold |
| Left | Warms until its sample melts | Stays cold |
| Right | Stays cold | Warms until its sample melts |
| Both | Warms until its sample melts | Warms until its sample melts |

This is a selector for **where** heat goes. Ice and chocolate both melt given sufficient warming. A shared temperature sufficient to melt chocolate cannot be treated as preserving pure ice, so the challenge uses separate trays with independently selected heating.

On **Try**, show the actual changes before checking both goals. Off leaves the chocolate solid, warming the ice tray alone melts only the ice, and Both melts both. Each of these committed outcomes counts one miss. The feedback names each missed goal, and **Try again** restores both samples to their start states. After two misses, glow the setting that serves the chocolate and count one hint per case when that cue is first shown. The menu hint uses the same cue. Retry remains available and choosing again is always free. Start again returns to the first case with totals and the hint markers retained. The correct setting advances to the next case or finishes. Any supported success uses the same outcome check.

## Voice, how-to and journal

Put the following lines in `voice.ts` under `meltfreeze.`. Use the instruction through `ctx.instruct` so the pet can repeat it and captions follow the active step. Feedback and discovery lines play through the usual shell routes.

| Voice suffix | Spoken line |
| --- | --- |
| `states.warm` | “First a cloud. Warm the puddle with the sun.” |
| `states.cool` | “Water vapor is water in the air. You can't see it. Cool it to make a cloud of tiny drops.” |
| `states.collect` | “Those tiny liquid drops make our cloud. Collect them in the tray.” |
| `states.freeze` | “Now there's a puddle. Cool it to make solid ice.” |
| `states.iceEarly` | “That made ice. Let's go back and make the cloud first.” |
| `states.cloudWarm` | “The drops went back into the air. Let's go back and collect the drops.” |
| `states.puddleWarm` | “The puddle went into the air. Let's go back and cool the puddle.” |
| `states.done` | “The same water was a gas, tiny liquid drops, and solid ice.” |
| `jar.predict` | “The jar balances now. When the ice melts, will the jar side go down, stay level, or go up?” |
| `jar.test` | “Tap the sun to see what happens.” |
| `jar.hint` | “Pick any guess, then tap the sun to test it.” |
| `jar.result` | “The ice melted. The jar stayed shut and the balance stayed level. The sealed jar weighs the same.” |
| `dial.instruct` | “Melt the chocolate and keep the ice solid. Pick where warmth goes, then tap Try.” |
| `dial.off` | “Both trays stayed cold. The chocolate is still solid.” |
| `dial.ice` | “The ice melted and the chocolate stayed solid.” |
| `dial.both` | “Both melted. Send warmth only to the chocolate tray.” |
| `dial.hint` | “Find the setting that warms only the tray with chocolate.” |
| `dial.success` | “The chocolate melted. The ice tray stayed cold, so its ice stayed solid.” |

Use school-only how-to cards for ID 8 *Warm the puddle, cool the vapor, collect the drops, then freeze*, ID 9 *Pick a guess and tap the sun to see where the beam ends up*, and ID 10 *Choose the chocolate tray, then tap Try*. Show the actual board pictures in every card. Scope the older voice-word guard to the original levels and keep the new stage-specific and pretend-play wording tested. Keep real-heating directions out of spoken, grown-up and co-play lines. A grown-up can ask which picture came first or what changed inside the jar.

File the corresponding discovery through the shell when a completed round has shown the evidence. Deduplicate by stable journal ID. Use the same sentence for the journal card’s observation and `journal.melt.*` readout:

| Journal ID | Title | Observation |
| --- | --- | --- |
| `melt-freeze:water-states` | Water changes form | “Water vapor cooled into tiny liquid drops. The collected water froze into ice.” |
| `melt-freeze:sealed-jar` | Same weight | “Ice melted in the sealed jar, and the balance stayed level.” |
| `melt-freeze:one-warm-tray` | Warm one tray | “The warmed chocolate melted, and the ice stayed solid in its cold tray.” |

## Implementation and proof

- Use the current Melt and Freeze table and school `onTap` controls. In portrait, place task pictures or evidence above the table and controls below it, with a two-by-two group of dial positions above Try. Keep every active tile at least 100 logical units, clear of the guide, captions and corner controls, including a captioned 390×625 view. In landscape put evidence and controls beside the table if height is short. Use picture and shape cues for every control. Touch-down feedback is immediate, and view rotation redraws the same accepted step or settled outcome without repeating its audio, counts or reward.
- Rule tests enumerate the Level 8 action table and ensure previews cannot advance or file discoveries, the vapor-to-cloud checkpoint is required, and the correct cue always leads forward. Exercise all three jar guesses, both orientations, the two equal readings, and replay. Enumerate all eight dial/side combinations and assert that comparing both material states yields exactly one valid setting per orientation. Prove hint and miss totals survive retries and restarts and that each level finishes once. Cover school-only registration, ID and pin stability, existing pools and layout.
- Ghost finger taps sun → snowflake → Collect → snowflake at 8, picks the level-beam card → sun → Done at 9, and chooses the chocolate side → Try in each orientation at 10. It waits for the underlying scene's ready state and follows live target positions.
- Build tier is new interactions. Run typecheck, units, build for the shared plank and journal/voice updates, one filtered `BROWSER_SUITE=meltfreeze MELT_STATES=1` option to be added to the existing suite, and one captioned portrait screenshot. The scripted play covers an out-of-order restoration and cue at 8, a surprise and replay at 9, and wrong Try outcomes and a cue at 10. Use `BROWSER_SUITE=fingerdemo FINGER_ONLY=melt-freeze FINGER_LEVELS=8,9,10 FINGER_BAND=school` for the three how-to paths.

## Source check

- NASA describes evaporation into invisible water vapor and condensation into droplets. The cloud picture represents droplets, while the clear step represents water vapor. [NASA Science, How Do Clouds Form?](https://science.nasa.gov/kids/earth/how-do-clouds-form/)
- NGSS grade 5 uses before/after evidence of conserved total weight when matter changes form. The sealed jar and unchanged reference bound what is compared. [NGSS 5-PS1-2](https://www.nextgenscience.org/pe/5-ps1-2-matter-and-its-interactions)
- Freshwater ice melts at around 0 °C at ordinary pressure, and chocolate has a composition-dependent melting range. The tray selector models targeted warming without assigning a universal chocolate temperature. [Environment and Climate Change Canada, Sea ice cycle](https://www.canada.ca/en/environment-climate-change/services/ice-forecasts-observations/sea-ice-cycle.html) · [Royal Society of Chemistry, Melting chocolate](https://edu.rsc.org/download?ac=512003)
