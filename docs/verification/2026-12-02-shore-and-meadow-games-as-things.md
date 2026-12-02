# 2026-12-02 — Shore and meadow games as things of their place

**Changed:** Fourteen flat pictures in Counting Cove, Bubble Beach and Rainbow Meadow are redrawn as things standing in their place (`src/art/place-objects/shore.ts` and `meadow.ts`). All place pictures are now listed in `PLACE_PICTURES` (`src/art/place-objects/index.ts`), and each game's `hubIcon` returns `placePicture(id)`.

**Checked:** the place-pictures unit test now covers all 35 pictures (each is its game's own picture, stands on the ground and fits a spot); type check and lint; the unit tests of every changed game; a contact sheet and phone screenshots of the three places for a young and a grown-up profile.
