# Keep moving: an optional, finite handoff inside one mix (definition D6)

*Defined 2026-11-29 · **built 2026-11-29** (PR #2468; Pause's spoken line is `handoff.stay`, on device speech, and Pause is hidden on the last stop's result) · chunk 19, [discovery action D6](../ROADMAP.md#discovery-actions) · decided 2026-10-23 ([record](../archive/DECISIONS-2026-10-23.md#decisions), [alternatives](../DISCOVERY.md#truly-automatic-handoff)).* This packet says what a D6 build session does. The direction is settled: **a grown-up opt-in "Keep moving" pilot, default off, only after deliberate Next works; the line-up is visible, it ends with the mix, and it stops for new support, a pending Keep, an input change or an interruption.** Deliberate Next works (D1b, D2b, D3 are built). This packet fixes the details. It reuses the introduction memory of [D4b](brief-intro.md) and leaves the round result of [D4a](brief-result.md) as it is.

## Why

In a Little surprises mix every stop's result waits for a press on its Next stop tile, and every stop then opens on its card and waits for Play. For a grown-up playing a short lap or toddler mix with a baby on their knee, that is two presses per stop, often with one hand. The option lets the mix go on to the next stop by itself after each result, but only into a game this child was already shown this visit, and never past the end of the mix.

**Be plain about what it does in practice.** In a first mix of a visit the stops are usually not yet introduced (a key is written only by Play on a full card, below), so most handoffs go to the next stop's card and wait there for Play: one press saved per stop, not two. The full benefit shows in Again mix, in a lineup with a repeated stop, and in games already played this visit at the same level.

## What the option is

A per-profile **Keep moving in a mix** switch on the grown-ups' page, under the mix and how-to card settings. It is a `SaveData.settings` boolean (`keepMoving`), **default off**, bounded and repaired on load like `briefIntros` (a non-boolean repairs to `false`), with `save.test.ts` cases for the default, repair, backup/restore and profile isolation. It is a grown-up setting: nothing in play turns it on, and it is never inferred from play. Its wording says what it does ("after each result in a mix, go on to the next game by itself; it stops for anything new and at the end of the mix"). With **How-to cards off** it does nothing: without a card there is no waiting preview for a new mode, so every stop waits on its result as now.

## Scope of the pilot

- **Little surprises and My mix only:** a session of `MixHost` on a home spot (D2b, D5a, D5b), at `lap` and `toddler` (`MIX_BANDS`), at most `MIX_MAX` (5) stops, so at most four handoffs in one mix.
- **Not Today's six Play all** (a session with `live.stops`, through `dailyStop`, at other bands), not stories, not couch play, and not the controller route. Play all is an open lean below.
- **Touch only:** the input in use is touch (`inputInUse.kind === 'touch'`, which covers a mouse), as for every mix control today.

## The handoff, in order

1. A round at stop *p* finishes and its result shows exactly as now: the **full** result (D4a excludes mix stops), the sticker awarded and the stop settled (`mixMemory.finish`) before anything else, Heart, Keep when offered, Again, Home, and the Next stop tile with its picture and the mix's progress.
2. **The trigger is the end of the result's own speech queue,** not a timer: the sticker line, then "again?" (or the Keep offer), then the `mix.next` line that `sayMix` queues ("Next, Bubble Pop!"). Silenced speech already keeps a line's pacing in `voice.ts`, so a muted device or one with no speech gets the same sequence. **The build adds no delay constant, countdown, progress ring or expiring choice.**
3. At that moment the scene asks the pure rule below. If it says **wait**, nothing happens: the result stays as it is now, waiting for a press. Otherwise the scene does exactly what a press on the Next stop tile does (`chooseMixNext` → `launchMixStop` → `navigateResult` → `openStop`): latched once, the stop checked again at the handoff, `mix.changed` and a waiting result if it cannot come today.
4. The next stop's scene opens with a `lead: 'keep'` on its `MixRound`. If the next stop is **introduced** (below), it **goes straight into the round**: no card, the round built at its resolved level with the same accounting, and the scene speaks the stop card's own opening line (`mix.next` with the title) and then the game's instruction, as a round started from the card would. If it is not, it **opens the stop's full card and waits** for Play, with its stop row, demonstration and Skip as now. That card is the waiting preview.
5. A round started straight from a handoff is never an introduction: it writes no `introMemory` key (only Play on a full card does, as now).

## What counts as introduced

D4b's `introMemory`, unchanged: the key `id|band|level|input` for the next stop's game at the band the round plays at, the **level it would build at** (after its pin and `store.levelFor`) and the input in use. Play on a mix stop's full card already writes the key (`playFromIntro` does not exclude mix rounds). A different level (an adaptive step after two smooth rounds, a new pin), band or input has no key, so it gets the card. The memory lasts for the visit, is token-checked by owner and epoch, and is cleared by a profile change; it is never read by difficulty, history or stickers.

## The rule

A pure `keepMoving(c)` in `src/content/keep-moving.ts` returns `'go'` (straight into the round), `'card'` (to the next stop's waiting card) or `'wait'` (stay on the result), with a table test for each row:

| Case | Answer |
| --- | --- |
| `settings.keepMoving` off, or `settings.howToCards` off | wait |
| Not a home-spot mix (no `mixRound`), or a Today's six Play all session | wait |
| Keep moving paused for this mix (Pause, below) | wait |
| This result had a press of its own (any of its controls), or the speech queue was cut | wait |
| A pending Keep: `after.keep` is shown and not yet pressed | wait (leaving would lose the creation) |
| Not discoverable now: any condition of `canDiscover()` fails (result not live or ready, navigating, input not touch, a touch coming back after the pad, the app paused, the grown-ups' panel open) | wait |
| The page is hidden (`document.hidden`) | wait |
| The last stop: `nextUp` is null (All done) | wait; never presses All done or Again mix |
| The next stop is not introduced | card |
| The next stop is introduced | go |

The rule reuses `canDiscover()` rather than a second list of conditions, so the Next tile and the handoff can never disagree. Every "wait" leaves the ordinary result, whose Next stop tile still works by a press. An unavailable next stop is caught by `launchMixStop` at the handoff and also leaves a waiting result.

## Fresh input

- **No carried press.** If any pointer is down when the trigger arrives, the handoff waits for it to lift (the scene's existing `touchUp`), then asks the rule again. The new scene ignores a pointer that was already down when it opened until it lifts: no target, Play included, answers to a press that began in the old scene. The keys' "sampled from the start" guard (`keyed`) is the same idea for the pad.
- **Buttons want a fresh press.** The waiting card's Play and every result button act only on a press that began on them, as `onTap` already requires.

## Pause and Explore

- **Pause.** While Keep moving is on in a mix, the result shows a **Pause** button (two bars, 100 units, in the result's button row, spoken "Stay here"). One press stops Keep moving **for the rest of this mix**: an in-memory flag on the live mix session, never saved in the D5b record, cleared by a new session (Again mix or a new start from the mix spot). The result then waits as an ordinary result. The round's pause sheet has the same Pause entry.
- **Any other press on the result** (Heart, Keep, Again, Next level, Home, the house) stops only **this** result's handoff; the press does what it does now.
- **Explore** is unchanged: Back on a stop card ends the mix and leaves her on the home spot; the result's Home goes to the next stop's card or the ending, as now.
- **The end.** After the last stop the result waits with All done; the ending sheet on the home spot waits for Again mix or Home. Keep moving never starts another mix.

## What it does not do

- It adds no timer, countdown, endless feed, streak, praise or reward, and never auto-presses Again, Next level, Skip, All done, Again mix or Keep.
- It changes no accounting: one sticker per completed round, the stop settled once, difficulty, hints, history and D5b's saved mix as now. It does not change D4a's result, D4b's short reminder, `again` or `shouldExplain`.
- It never treats an automatically started round as an introduction, mastery or familiarity.

## What the build changes

- `src/progress/save.ts`: `settings.keepMoving`; `src/parent/panel.ts`: one labelled checkbox.
- `src/content/keep-moving.ts`: the pure rule and its table test.
- `src/app/discovery.ts`: `MixRound['lead']` gains `'keep'`; the live session gains its in-memory `paused` flag, with a test that hydrate, Again mix and a new start clear it.
- `GameScene`: ask the rule after the result's queue (`sayMix`); the Pause button and pause-sheet entry; a press on the result marks it handled; wait for lifted pointers; on `lead: 'keep'`, skip the card only when the rule's `introduced` holds for this scene's resolved level and input.
- No new voice line beyond "Stay here" (run `node scripts/content-barrels.mjs`).

## Tests and checks (the D6 build tier)

Shell and navigation tier.

- **Unit:** the rule table; the paused flag's lifetime; save default, repair and profile isolation; a lead of `'keep'` on a stop whose level stepped up opens the card.
- **One filtered browser play** (`BROWSER_SUITE=discovery`, or the mix suite), with both switches on: play a three-stop mix once (each handoff opens the next card and waits), then Again mix (introduced stops go straight into their rounds); a made creation's pending Keep holds the result; Pause holds the rest of the mix; the last stop waits on All done. A portrait phone screenshot of the result with Pause.
- `npm run build`, and `world` because navigation changes; offline is not needed (no persistence beyond the one setting).
- **Not claimed:** how it feels to a child; that is [parked](../DEVICE-CHECKS.md).

## Open leans

- **Today's six Play all** is a natural later scope (a one-tap lineup at every band); it needs its own look at the next-of-six tile and the playtest pencil before it joins.
- **A per-mix opt-in** (a mark on the mix table or the first card) instead of, or as well as, the grown-up switch: the switch alone is the pilot; the line-up stays visible on each stop card's row and on the result's Next stop tile.
- Whether an introduced next stop should show D4b's short reminder instead of going straight in: no in this pilot (D4b keeps mix stop cards full).
