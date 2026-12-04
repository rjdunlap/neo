# 2026-12-03 — Sand Table terrain drawing split (PR #2763)

**Changed:** Codebase review item 9 for Sand Table. The tray surface and rim, breeze shimmer, moved grains, dashed outline, dotted hint path and dune markings moved into `terrain-art.ts`. The drawing helpers reuse the existing Pixi layers and coordinate calculations. The round still decides which layers to draw and when. The game entry fell from 1,578 to 1,474 lines (56,499 to 51,920 bytes).

**Ran:** Typecheck and scoped ESLint and Prettier. All 131 focused tests passed. After integrating Rainbow Fingers, typecheck and 296 focused tests passed across Sand Table, Rainbow Fingers, lazy loading and content barrels. On gameplay tree `13134de26`, `GAME_URL=http://127.0.0.1:5263 BROWSER_SUITE=sandtable SAND_TABLE_ONLY=6 npm run test:browser` passed at 390 × 844 in Chromium. The round refused a third piece, counted one failed test and one path hint, and accepted a plan that met both goals. The inspected screenshot shows the tray, before line, trail, fence and flag. Markdown links and whitespace passed.

**Not run:** Local production build, full local units, broader browser play, ghost-finger and standalone offline checks. The existing interaction and generated assets did not change. Pull request CI runs the full units and build.
