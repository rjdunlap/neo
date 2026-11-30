# 2026-11-29 — Retire the island RoomScene (PR #2531)

The developer cast and paper previews share the root routes to creature play, the library and the Collection Book. Removed the old furnishing scene, its sticker picker and its exclusive artwork, speech and write methods. The old room data still validates on load and is included in backups. Thought Bubbles keeps its window drawing through the shared window module.

- Passed typecheck, lint, scoped format, production build, links and whitespace checks. The focused navigation, save, room and voice tests passed all 70 cases.
- Chromium on `http://localhost:4391/` passed `BROWSER_SUITE=world` and opened both developer previews and all three shared destinations. The production preview at `http://localhost:4392/` passed root offline navigation and `OFFLINE_ROOT_ONLY=book`. The original offline clicks used older Home coordinates. Updated the harness to use the folded Map and the treehouse door.
- Chromium `BROWSER_SUITE=journal,creations` passed on the dev server. The journal checked five discovery sources, the library return, reload and portrait. Creations checked all three visual media, tunes, bring-back and take-down, reload and portrait. The initial creations run missed an Undo tap under concurrent checks. The repeat passed.
- The full local suite passed 24,338 tests and skipped five. Market Stall and Lemonade Stand had the previously recorded local sticker snapshot failures, and Secret Code hit its level 11 generation performance limit under concurrent checks. The PR's Linux CI runs the full suite.
