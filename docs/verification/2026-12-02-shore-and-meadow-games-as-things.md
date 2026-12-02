# 2026-12-02 — The rest of the places' games as things of their place

**Changed:** Forty-six flat pictures in the other ten places are redrawn as things standing in their place (`src/art/place-objects/shore.ts`, `meadow.ts`, `hills.ts` and `village-peaks-grove.ts`). Memory Match's pinned picture fingerprint is updated for its new picture. All place pictures are now listed in `PLACE_PICTURES` (`src/art/place-objects/index.ts`), and each game's `hubIcon` returns `placePicture(id)`.

**Checked:** the place-pictures unit test now covers all 67 pictures (each is its game's own picture, stands on the ground and fits a spot); type check and lint; the unit tests of every changed game; a contact sheet and phone screenshots of the ten places for a young and a grown-up profile.
