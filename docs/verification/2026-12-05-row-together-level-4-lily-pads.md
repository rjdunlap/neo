# 2026-12-05 — Row Together level 4, Lily pads (PR #2834)

**Changed:** Preschool level 4 (`preschool: {3,4}`): four authored lily-pad trips, swept leaf contact, dock arrows, how-to card and ghost finger. Screenshots in `docs/screenshots/row-together-lily-pads/` (390×844 at 2x).
**Ran:** `npm run typecheck`; `npx vitest run src/games/row-together` (61 passed, 14 new level-4 logic cases plus arrow and lily layout tests); `npx vitest run src/content src/games` after `npm run game-docs`; eslint clean; `BROWSER_SUITE=rowtogether` PASS (level 4: two wrong-oar contacts = 2 misses, two helped trips clearing the pad on each side = 2 hints, dock wait keeps the next trip still, sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=row-together FINGER_LEVELS=4` PASS in 43.8 s.
**Not run:** `npm run build`, full `npm test`, offline.
