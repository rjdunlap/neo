# Puppet Stage, level 7: Your way (definition)

Defined 2026-12-08 from decision 3 of the [levels 4–6 definition](puppet-stage-4-6.md#open-decisions), which held back two parts of the [theatre-and-puppetry study](../deep-dives/subjects/theatre-puppetry.md)'s TP2 row: choosing the voice for the sneaky scene, and a prop that stands for something else ("this is the horse", any choice accepted). Both needed a fourth row of controls on a full portrait stage. This definition places that row, defines how a scene with a voice or a prop is judged, and takes level 7 for it. The study's later levels move up one (the Director's chair, TP3, becomes level 8; Yes, and, TP4, becomes level 9); neither is defined or built, so no saved level or pin is renumbered. **Built 2026-12-08** ([game page](../games/puppet-stage.md)); its eighteen slot-free `psway.*` lines (the names the build gave the `ps.*` lines below) got Kokoro clips 2026-12-08 ([PR #3007](https://github.com/rjdunlap/neo/pull/3007)), and the puppets' lines among them still play as device speech through `sayIn`; the sideways tray sits on Bow's centre line, as the figures below say (the `h − 20 − 65` formula was a slip).

**Fun action and purpose.** The whole three-card show of level 6, with two new moments. A card shows Sleepy Bear: she taps the sleepy bubble, brings Bear to the door and bobs him, and Bear mumbles "Who's there?" in the slow, low voice she chose. Another card shows Bear riding a dotted horse that is not there: she picks a wooden spoon from the tray, Bear grabs it and says "This is my horse! Giddy-up!", and she rides him to the tree.

The purpose is the rest of the study's school row (S, 6–8): *alter voice and body for a character* (TH:Pr4.b.2) and *a prop stands for something else* (TH:Cr1.b.2, Cr3.c.2). Level 3 asked for a voice on its own; here she picks the voice the scene needs, inside a show. The prop is pretend: whichever toy she picks is the horse.

No line claims that acting or pretend play develops language, feelings or self-control (the study's Lillard caution). The grown-ups' line says what she does: she picks a voice for a character and pretends a toy is something else.

## Overlap and reuse

- **Level 6, reused whole.** The stage, the three authored cards (a, b, c) and their mirror, the peeks, marks and snap, the three friends and `reactions` (shown-only), **The end**, Bow, the curtains and tassel. `layout(7, view)` already gives three marquee cards (`Math.min(3, level - 3)`) and The end (`level >= 6`).
- **Level 3, reused.** The three way bubbles: `WAYS` order (sleepy, tiny, big), `WAY_VOICE` presets, `WAY_LOOK` faces, their art and touch-down inflate.
- **New pieces.** The **tray**: one row of three 130-unit boxes that shows either the three way bubbles or three toys, depending on the open card. Three toy drawings (a wooden spoon, a cardboard box, a striped sock), three dotted *things* on cards (a horse, a hat, a pillow), the held-toy art on a puppet, and a face on a voice card.
- **Not taken from elsewhere.** Cue Studio's card sequencing stays out (that diff is the Director's chair's, now level 8). Story Weaver's TP7 *Read it in a voice* stays a hand-off. No engine helper, save field or render texture is new.

## The model (`logic.ts`)

### Card asks

- `type Toy = 'spoon' | 'box' | 'sock'`; `TOYS` in that fixed order.
- `type Thing = 'horse' | 'hat' | 'pillow'`.
- `type SceneAsk = { kind: 'voice'; way: Way } | { kind: 'prop'; thing: Thing }`. `Scene` gains `ask?: SceneAsk` and `card7?: LineId` (the pet's level 7 reading of that card), both set only in a level 7 plan.
- `ASKS7` (authored): each card has one voice scene, one prop scene and one plain scene. Together the three cards use each way once.

| Card | Scene 1 | Scene 2 | Scene 3 |
| --- | --- | --- | --- |
| **a** *Knock knock* | plain (Bunny knocks) | **voice sleepy**: "Sleepy Bear opens the door." | **prop horse**: "Bear rides his horse to the tree." |
| **b** *The lost hat* | plain (Bunny looks by the tree) | **prop hat**: "Duck finds a hat in the pond." | **voice big**: "Bunny gets her hat and shouts hooray!" |
| **c** *Surprise!* | **prop pillow**: "Duck naps on her pillow by the pond." | plain (Cat sneaks in) | **voice tiny**: "Cat tiptoes to the pond and says a sneaky boo!" |

- The scenes' puppets, places and puppet lines (`ps.sc.*`) are level 6's, unchanged. Only the pet's reading changes for an ask scene (`ps.card7.a2`, `a3`, `b2`, `b3`, `c1`, `c3`); a plain scene keeps its `ps.card.*` line.
- At level 7, `c3` has no fixed `voice`: Cat says "Boo!" in the voice she picked. Levels 4–6 keep `c3`'s fixed tiny voice and tiptoe gait. The gait stays at 7, as art.

### Plan

- `plan(7, band, rng)` draws a seeded story and `mirror` flag as level 6 does (six variants). All three scenes are used, each with its `ask` and `card7` from `ASKS7`, and `c3`'s `voice` removed.
- `LEVELS.school` becomes `{ min: 4, max: 7 }`. `prek` stays `3–5`; `lap`, `toddler` and `preschool` are unchanged. No `order` is needed.
- `LEVEL_NAMES[7] = 'Your way'`. `describeLevel(7)`: "Your way: act the whole show, picking the voice a card shows and any toy to pretend with".

### What she holds: the choice and the toy

- **The choice.** `choice: Way | null` is the lit bubble. Tapping a bubble lights it (another tap on a lit one unlights it). The open scene's puppet says "Like this?" (`ps.like`) in that way, wherever it is, peeking or standing. The choice holds until the open scene ticks, then clears.
- **The toy.** Tapping a toy makes it hop into the open scene's puppet's paw, and that puppet says its thing's line in its own voice: "This is my horse! Giddy-up!", "This is the hat!" or "This is my pillow!" (`ps.prop.{horse,hat,pillow}`). A later toy tap swaps it.
  - A puppet keeps its toy for the rest of the round (art only).
  - At card b's scene 3 the hat may hop from Duck to Bunny as she thanks him (art only; the build may skip it).

### Judging

`judge(scenes, done, bob)` keeps level 6's four results and adds two. `Bob` gains `way: Way | null` (the choice at the bob) and `holding: boolean` (the bobbing puppet holds a toy).

- **The bob is the open scene's puppet at the open scene's place:**
  - A plain scene: `{ kind: 'scene', index }`. Any choice and any toy are fine.
  - A voice scene:
    - `way` is the card's way: `scene`.
    - `way` is `null`: `{ kind: 'pick', what: 'voice', index }`. The puppet says its line in its own voice, and the pet says "Pick a voice from the bubbles!" (`ps.pick.voice`).
    - Another way: `{ kind: 'way', index, way }`. The puppet says its line in the voice she chose, so she hears it. Then the pet names the card's face: "The card shows the sleepy face." (`ps.cue.{sleepy,tiny,big}`).
  - A prop scene:
    - `holding`: `scene`, whichever toy it is.
    - Not `holding`: `{ kind: 'pick', what: 'prop', index }`. The puppet says "I need something to be my horse!" (`ps.pick.{horse,hat,pillow}`), and the toys wiggle.
- **Otherwise**, as level 6:
  - `early`: the bob matches a later unticked scene's puppet and place, judged on those alone.
  - `again`: it matches a ticked scene.
  - `free`: anything else.

  At level 7, as at 6, these just speak and are never counted.
- **Reactions.** `reactions(scenes, done)` is unchanged: a friend claps for a ticked scene and is puzzled by an unticked one at The end. How she voiced a scene, and which toy she used, never changes a reaction. The audience reacts only to whether a scene was shown.
- **Hint target.** `storyHint` at 7 returns the open scene's `{ puppet, place }`, plus `way` for a voice scene whose choice is not the card's way, or `toys: true` for a prop scene whose puppet holds nothing. The glow lights the puppet, the place's marks, and the asked bubble or all three toys. Following it takes at most three inputs (tap the bubble or a toy, drag, tap), and the scene ticks.
- **The bot's move.** `storyMove` gains `{ kind: 'way', way }` and `{ kind: 'toy', toy }`. One comes before the drag when the open scene asks for it and it is not yet met. The bot's toy is `TOYS[story index]`, so a round shows a different toy per card; any toy works.

## Screen and controls

- **The tray** (`layout(7, view).tray`, empty at every other level): three boxes of `BUBBLE` (130 × 130). Its contents follow the open card:
  - the three way bubbles for a voice scene;
  - the three toys for a prop scene;
  - nothing for a plain scene. The boxes stay laid out, but nothing is drawn or touchable.

  Mirroring never moves or reorders the tray.
- **Where it goes.**
  - **Upright:** a centred row below the front row, at `seats.y + 135`, 15 apart (level 3's portrait spacing).
    - The friends' row stays where level 6 put it (`floor + PEEK_H + 70`).
    - On the 768-wide upright views the boxes span x 174–594, clear of the guide's corner (x 0–150). The row ends above Bow and The end on all five views; the smallest gap is about 43, on the captioned view (row bottom 1033, Bow and The end top 1076).
  - **Sideways:** on the bottom line, ending 20 left of The end, 12 apart, with its centre on Bow's centre line (`h − 20 − 65`).
    - At 1024 × 768 the centres are 355, 497 and 639 at y 693. The leftmost edge, 290, is clear of the guide's corner (x 0–150), and the row's top, 628, is below the peeks (bottom 561) and the friends.
    - A wide phone held sideways (1662 × 768) puts the row at 993, 1135 and 1277.
  - **Ruled out:**
    - Between the peeks: the gap at 1024 × 768 is about 304, and the row needs 414.
    - Level 3's right-hand column: it narrows the stage by 150, and the four marks would come about 26 apart, the overlap the upright batch fixed.
    - Level 3's short-landscape row: it crosses the left peek.
- **Cards.** A voice card shows its puppet's head with that way's face and size (`WAY_LOOK`) beside a speech mark. A prop card shows the puppet beside a dotted outline of the thing. Tapping a card has the pet read it (`card7` or `card`), free.
- **Level 7 flow.**
  1. The friends wave. The pet says the instruction (`ctx.instruct('ps.instruct.7')`) and reads card 1, and the tray fills for card 1.
  2. As each scene ticks, its friend claps, the next card lifts, the pet reads it, and the tray changes.
  3. After the third scene the friends cheer and Bow appears.
  4. The end works as at level 6: tapped early, the curtains close and open, shown scenes are clapped, the first puzzled friend's line is spoken, Bow appears, and she may bow or keep acting.
- **Touch-down feedback.** A bubble inflates, a toy hops a little, a card dips, a puppet lifts. Everything else is as at level 6.

## Accounting, help and finishing

| Level | Counts a miss | Counts a hint | Never counted |
| --- | --- | --- | --- |
| 7 | a bob of the voice scene's puppet at its place in another voice she chose (`way`); each tap on The end while any scene is unticked | the glow on the open scene (its puppet and place, and the asked bubble or the toys), after the second miss on that scene or the third uncounted bob (`free`, `pick`, `early`, `again`) while it is open; at an early end, the glow on the first unticked scene at the second early end; at most one per scene | which toy she picks and any swaps; bubble taps and "Like this?"; a bob with no voice picked or no toy held (`pick`); `early`, `free` and `again` bobs; card taps, curtains, tassel; acting after an early end |

- **Why the voice is a request and the toy is not.** The card pictures one face and the pet names the mood ("sleepy", "shouts", "sneaky"), so the voice is a named ask, as at level 3. The study says the prop is never counted ("what prop stands for the horse"), so any toy ticks the scene. The toy is still needed for the tick, because pretending one is the horse is the act being asked for.
- **Supported finish.** Every round is completable:
  - The glow stays until the scene ticks.
  - Bow follows any premiere.
  - One ordinary sticker comes through `ctx.finish({ misses, hints })`.
  - Nothing is kept, and leaving early owes nothing.
- **Adaptation.** One wrong voice or one early end is still a smooth round. A glow-followed scene is supported completion, not evidence that she matched a mood to a voice unaided.

## Rule tests (`logic.test.ts`)

- **Plan.** Over 300 seeds at `school` level 7:
  - all three scenes are used;
  - exactly one voice ask, one prop ask and one plain scene;
  - all six story-and-mirror variants appear;
  - the three stories' voice asks are sleepy, big and tiny;
  - no level 7 scene has a fixed `voice`, and level 6's `c3` still has `tiny`;
  - the same seed gives the same plan.
- **Judging.**
  - A voice scene ticks only in its card's way; `null` gives `pick`, and any other way gives `way`.
  - A prop scene ticks for every toy, and gives `pick` when nothing is held.
  - A plain scene ticks under every choice, held or not.
  - `early`, `again` and `free` match level 6 for every bob that is not the open scene's puppet and place.
- **Shown-only.** `reactions` at 7 depends only on `done`. For every `done`, the same reactions come back whatever voices or toys were used.
- **Hint and bot.** From every reachable state of every variant, following `storyHint` ticks the open scene in at most three inputs, and `storyMove` finishes the round. The bot never makes a `way` miss and never taps The end early.
- **Bands.** `LEVELS.school` is 4–7; `describeLevel(7)` and `LEVEL_NAMES[7]` exist. The registry, lands, how-to and off-screen tests pass.
- **Layout.**
  - `upright.test.ts` adds level 7 to `levels`, with the tray boxes as targets.
  - A sideways test at 1024 × 768 and 1662 × 768: the tray overlaps no peek, card, Bow, The end, front-row seat or the guide's corner, and every box is 130.
  - The tray is empty at levels 1–6.

## Ghost finger, how-to card, voice and registration

- **Ghost finger.** `autotouch()` at 7 follows `storyMove`, through the public inputs:
  - for a voice scene, tap the card's bubble;
  - for a prop scene, tap the bot's toy;
  - then drag the puppet to its place and tap it;
  - after the third scene, tap Bow.

  It re-reads the layout after every resize.
- **How-to card** (`howto.ts`), a step `{ from: 7, to: 7 }`: "Act the whole show. When a card shows a face, tap the voice that fits before you act it; when it shows a dotted toy, pick any toy from the tray to pretend with." The level 4–6 narrator-and-swap note stays.
- **Voice lines.**
  - Pet lines with no slots, so they can render as clips later:
    - `ps.instruct.7`: "Act the whole show your way: pick a voice, and pick a toy to pretend with!"
    - `ps.card7.{a2,a3,b2,b3,c1,c3}`: as in the table above.
    - `ps.cue.{sleepy,tiny,big}`: "The card shows the sleepy face." (and so on).
    - `ps.pick.voice`: "Pick a voice from the bubbles!"
  - Puppet lines, device speech through `ctx.sayIn` by design:
    - `ps.like`: "Like this?"
    - `ps.prop.horse`: "This is my horse! Giddy-up!"
    - `ps.prop.hat`: "This is the hat!"
    - `ps.prop.pillow`: "This is my pillow!"
    - `ps.pick.{horse,hat,pillow}`: "I need something to be my horse!" (and so on).

  Run `node scripts/content-barrels.mjs` after the change.
- **Registration.** The ID, land (Music Mountain), skills (`acting-a-story` covers it), music (`silenced(STYLES.hub)`) and sticker art are unchanged. The game page's Grows into line gains level 7. A pet-clip READY line follows the build, as for other levels.

## Check tier (for the build)

- **Batch `puppet-stage 3` (level 7), new-interaction tier.** The tray is a new interaction.
  - `npm run typecheck`.
  - The rule tests above.
  - One scripted play through the `puppetstory` filter at level 7:
    - the voice scene with one wrong voice (a miss), then a second (the glow, one hint), then the right voice;
    - a prop scene bobbed with nothing held (the pick line), then with a toy;
    - one early The end;
    - then on to Bow.
  - One portrait screenshot of level 7 with a voice card open and the tray showing.
  - `fingerdemo` at 7.
  - `npm run build`, because the voice script and the how-to change.
- **Not run in this docs slice:** everything except the docs checks (`node scripts/check-links.mjs`, `git diff --check`, the docs tests, prettier on the changed markdown).
- **Device and person checks (parked, [DEVICE-CHECKS](../DEVICE-CHECKS.md)):** none are new. On a phone playtest a grown-up can say whether the voice the card asks for is clear from the face and the pet's reading.

## Open decisions

Each has a default that the build uses; none blocks it.

1. **The voice is a named request.** Default: the card pictures one face, and the other faces are a miss, as at level 3. Alternative: any voice ticks and the card's face is only a suggestion. That would make the level a free-performance level with nothing new to learn after level 6.
2. **One tray that changes with the card.** Default: one row of three, filled by the open card. Two fixed rows (bubbles and toys) would mean six more targets. Portrait has no room for them below the friends, and sideways has none left of The end.
3. **The card shows the face, not only the mood.** Default: the face is drawn on the card, so she matches the face she sees and the mood word she hears to a voice. A harder later step would show only the mood (a tiptoeing Cat) and leave the voice to her ear; it needs a phone playtest first.
4. **A toy is needed for the tick.** Default: needed, never judged. The alternative (the toy is decoration and the scene ticks without it) would drop the "this is the horse" act the study asks for.
5. **Three fixed toys.** Default: spoon, box and sock, in that order. A seeded set from a larger toy box is a later option, if a playtest shows the three get stale.
6. **School only.** Default: `school` 4–7; pre-K stays 3–5, because level 6's premiere is already its top.
7. **Renumbering the study.** Default: this takes level 7; the Director's chair becomes 8 and Yes, and becomes 9. Nothing past 6 was built or saved.
