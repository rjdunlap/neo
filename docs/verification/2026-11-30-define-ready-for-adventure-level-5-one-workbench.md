# 2026-11-30 — Define Ready for Adventure level 5, One workbench

**Changed:** docs only: the new definition `docs/definitions/ready-for-adventure-5.md`, the routines-and-self-care study's build-slice row 5, the level 4 definition's pointer to level 5, and READY's Next ten (the define line removed, the build line added).
**Ran:** `node scripts/check-links.mjs`; `git diff --check`; the `ready`, `verification` and `docs-map` script tests.
**Not run:** no code, browser, layout or device check (nothing is built). The layout sizes come from the upright views' logical sizes on main (768 wide, 1206–1662 tall), checked with a throwaway vitest run.
