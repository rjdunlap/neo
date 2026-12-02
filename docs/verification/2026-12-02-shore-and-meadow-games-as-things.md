# 2026-12-02 — Shore, meadow, mountain, canyon and barnyard games as things of their place

**Changed:** Twenty-seven flat pictures in Counting Cove, Bubble Beach, Rainbow Meadow, Music Mountain, Painted Canyon and the Barnyard are redrawn as things standing in their place (`src/art/place-objects/shore.ts`, `meadow.ts` and `hills.ts`). All place pictures are now listed in `PLACE_PICTURES` (`src/art/place-objects/index.ts`), and each game's `hubIcon` returns `placePicture(id)`.

**Checked:** the place-pictures unit test now covers all 48 pictures (each is its game's own picture, stands on the ground and fits a spot); type check and lint; the unit tests of every changed game; a contact sheet and phone screenshots of the six places for a young and a grown-up profile.
