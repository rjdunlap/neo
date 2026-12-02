# 2026-12-02 — Flat game pictures on stands

**Changed:** About 60 game pictures that are flat cards, tiles or boards (`FLAT_PICTURES`, `src/art/stands.ts`) now stand on a little easel (upright pictures) or a board on two posts (wide ones) where they stand in a place, so they read as things in the scenery rather than stickers on the grass (`makeLandmark`). The picture is lifted off the ground by the stand and its touch area grows to match. A first step after the developer asked for the game pictures to fit the island's new look; redrawing them as objects of their place follows.

**Checked:** a unit test that every listed id is a real game and that the stands stay above the ground line; land layout and route tests; phone screenshots of Lantern Lake before and after.
