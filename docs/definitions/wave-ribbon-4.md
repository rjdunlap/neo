# Wave Ribbon, level 4: two pulses meet

**Built:** level 4 (grown-up only), on top of [levels 1–3](wave-ribbon.md). Grown-ups now run 3–4; school stays at 1–3. The rules are `src/games/wave-ribbon/logic4.ts`, the scene `meet.ts`, the layout `meetLayout` in `layout.ts`; levels 1–3 are unchanged.

## What changes

One ribbon with a driver at each end. A tall pulse always leaves the left end; she sets the right pulse with two toggles, small or tall and up or down, then taps Send and both leave together. A bead on a post in the middle rides the ribbon where the crests meet, and faint dashed guides show each pulse on its own so the pink ribbon can be read as their sum.

**The claim she checks:** what happens after the pulses meet? Three pictured cards: each pulse **carries on through** the other (the tall one ends at the right, the other at the left), they **bounce back**, or they **wipe each other out**. The first is right.

**What a run can show.** Two tall up pulses look the same passing or bouncing, so that run unlocks nothing and the pet says so (free). A smaller or upside-down right pulse tells them apart, and the cards unlock once such a run has reached the far ends. A tall up against a tall down pulse goes flat for an instant at the meeting, which is where the "wipe out" idea comes from, and then both come out the other side.

## The toy model

Closed form, as levels 1–3: the ribbon's height is the left pulse plus the right pulse (the same raised-cosine hump, 240 units a second), and the ends are soft ties that let a pulse go, with no reflection. Frames are a sixth of a second so the crests meet exactly on frame 10 and reach the far ends on frame 17 of 21. The how-to card says it is a toy model. Superposition and pass-through are the standard behaviour of small (linear) waves; nothing here claims anything about sound, energy or real strings beyond that.

## Misses, help and finishing

Sending, stepping, replaying and changing the right pulse are free. A Check before an informative run, or with no card picked, only nudges. A wrong card is one miss (not again for the same unchanged choice), replays the run (turning a look-alike pair upside down first) and explains; after two misses the right card glows. Help, once per identity: run a tall down pulse against the tall up one; then glow the right card. Done waits on a right Check; one sticker with or without help.

## Layout

Upright: the bench (700 × 345) under Home and the help button, with room for two tall pulses added (144 units up or down) and the frame ruler; the size and way toggles (160 × 100); three claim cards (220 × 120); then the six round buttons as at level 3. Sideways: the bench across the top, toggles and cards below, the button bar at the bottom. Every target is at least 100 units. New lines use the `ribbonmeet.` prefix and device speech until the Kokoro clips are rendered.
