# The Mixed-Up Invitations

Defined 2026-11-30 for [networks study NC9](../deep-dives/subjects/networks-citizenship.md#build-slices-in-order). **Built 2026-11-30** (PR #2574: `src/content/invitations.ts`, `src/art/invitations.ts`, `InvitationsScene`; build notes in [DESIGN](../DESIGN.md#the-mixed-up-invitations)). Hazel's concert invitations arrived mixed up. Help the birds deliver a meeting-place picture, put a torn picture back together, and tuck the picture of the surprise finale into an envelope. Each job visibly gets the concert closer to opening. The errand lets the player practice passing a message along a connected route, using number labels to rebuild it, and choosing whether the picture should be visible on the way.

## Home and scope

Use the existing **Island Errand** form. The School Library gets a concert-blanket card with an envelope and a music note, alongside Woodland Picnic. Home → Creature play → Library is the entry, and the story's Back returns to the Library. This is the current home of the picnic-style errands after the [map cutover](../rework/RW08-CUTOVER.md#slice-3-the-cutover-approved-starts-when-the-developer-has-played-slices-12). Storybook Square remains a later expansion.

Offer this telling at `school`. Both fixed Relay Woods levels are already in that band's 4–7 range, and the pieces round is outside the preschool range. Keep the five school Library cards at the existing 150-unit size and use the existing five-card grid. Verify the actual hit boxes, title clearance and corner controls on short portrait and landscape. Tapping the card speaks the title. The story is available on a fresh school profile and does not change access to any game.

## Three concert jobs

Hazel sits beside the empty concert blanket. Three picture cards represent independent requests for different invitations. Any order works, including handling the surprise first. Tap Hazel to hear the first unfinished request. Completed cards flip to their pictures and can repeat their done lines without starting the job again.

| Step ID | Hazel asks | Interaction | Fixed change on return |
| --- | --- | --- | --- |
| `route` | “This friend needs the meeting picture. Can you pass it along the short way?” | Relay Woods **4**, *The short way*. Pass the picture along the connected stumps to the waving receiver. The game's comparison, retry and help stay in the round. | A bird arrives at the blanket holding a meeting-place card. “The meeting picture got through.” |
| `pieces` | “This picture came in pieces. Can you put the numbers in their places?” | Relay Woods **5**, *In pieces*. Route three numbered strips, then drag each into its matching slot as it arrives. The shuffling, placement feedback and help stay in the round. | A second bird sets a repaired invitation beside the blanket. “The pieces made a whole picture.” |
| `envelope` | “This picture shows our surprise song. Which will keep it covered on the way?” | A short in-scene choice between carrying the picture as an open postcard and putting it inside a closed envelope. | A third bird delivers the closed envelope to Hazel. “It's covered until the concert.” |

The two rounds use the existing seeded game plans. The illustrations on the blanket and finale are fixed story art. The story needs only the round's completion and adds no typed result or game mode. A round finished with help completes the same job as an independent finish. Each game round records its usual completion and sticker through GameScene and leaves its adaptive level and pins as they were. Relay Woods' optional Keep remains its own creation choice.

## The envelope choice

- Open a subview from the envelope card with the same illustrated song picture on two large controls. A picture mounted on the postcard is visible. On the other control, the picture peeks out of a wide envelope so the player can see where it will go. Each control has a spoken label and a distinct silhouette.
- A Postcard tap sends a short preview toward the carrier, whose thought bubble shows the song picture. Gently boing and say “The bird can see the song on the postcard. Try putting the picture inside something.” Bring the choices back with neither completed. After two postcard attempts, glow the envelope. A question mark repeats the request and highlights the envelope. Help and any repeated postcard choice stay local to the scene, with no round history or sticker.
- An Envelope tap tucks the card inside, sends the closed envelope past the bird with the song out of view, and brings it to Hazel. Mark the job once on successful handoff and show the fixed change. The explanation concerns what the carrier can see on this delivery. Keep the content to Hazel's fictional concert and its picture.
- During the short previews, ignore input on the choices and keep Back available. Back from the subview returns to the blanket with any completed jobs intact. Leaving or reloading before the successful handoff leaves the envelope job unfinished. Use scene-owned timing and keep the selected phase through resize so rotation cannot duplicate the handoff or restart a finished job.

## Ending, saving and replay

After all three jobs are done, the birds gather on the blanket. Hazel opens the envelope, reveals the song picture and the friends play a short, fixed pentatonic chorus. Allow tapping through the chorus and leaving throughout. Keep the **concert invitation** as a fixed memento on the ending scene. Reopen it from a small picture on the blanket once earned. Telling the story again clears this telling's steps and ending while keeping the single memento. The envelope and ending award no stickers.

Use the [existing story contract](../DESIGN.md#the-windy-picnic). Add one typed story ID, `invitations`, and the three known step IDs above. Persist only those steps, `ended` and `keepsake`. An older save starts with an empty telling. Repair drops unknown or repeated IDs, retains the known steps in story order, and requires all three before an ending can stand. A valid ending implies the keepsake, and an already earned keepsake survives a retell. Apply this through per-profile storage, backup/restore and the ordinary reset path.

The two rounds carry `{ story: 'invitations', step, level }` through GameScene. A successful finish is idempotent; the result's return opens the blanket and acknowledges the completed job. Leaving an unfinished round returns there without marking it. If all jobs were saved but the player left before the finale was shown, the next visit offers the finale. Once the opening reveal is shown, record the ending and keepsake together so leaving during the music preserves both.

## One future build

Reuse the Library entry, story routing, store methods and game-round fixtures. Add story content, a scene, picture art and spoken lines for Hazel, the requests, choice feedback and finish. Use the existing generated-voice pipeline for slot-free lines and the quiet music style around the chorus. Keep all story controls at least 100 logical units in both orientations, with on-touch feedback. No new land, game levels, registry entries or reward system are required. Relay Woods 4 and 5 are the only game dependencies.

- **Unit and layout:** prove school visibility and level validity, all request orders, duplicate completion, bad-save repair, old-save defaults, the end/retell/keepsake transitions, profile isolation and backup/restore. Check the fifth Library card and story controls for overlap and clipping, including the two choice states.
- **Story and navigation:** typecheck, unit suite, build, `world`, and one filtered story play in short portrait. Enter from the Library, leave an unfinished round, finish both fixed rounds with their usual stickers and unchanged adaptive levels, try Postcard twice, rotate, complete Envelope, resume a partially told story, finish, then retell and verify the memento is retained. Confirm the other Library entries and story return routes.
- **Offline:** reopen the story and its saved jobs from the built app offline, and check the story art and generated lines work with the existing offline voice behavior.
