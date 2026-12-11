# 2026-12-11 — Lantern Lights level 11, Five by five, three steps

**Changed:** Lantern Lights level 11 (grown-up, `LEVELS.grownup` max 11): one `PLANS` row, level 10's three-step lanterns on two 5 by 5 ponds (scramble 6, at least 8); rule tests in `logic.test.ts`; `lanterntouch` `LANTERN_ONLY=11` shares level 10's case. Screenshot `docs/screenshots/lantern-lights-11/five-three-phone.png` (390×844 at 2x, mid-pond: dark, half, lit).
**Ran:** `npx vitest run src/games/lantern-lights` (43 tests); `npx tsc --noEmit`; `BROWSER_SUITE=lanterntouch LANTERN_ONLY=11` (press, Undo, a "twice" hint, first pond lit in 11 presses against a fewest of 10, Show me a short way counting nothing, one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=lantern-lights FINGER_LEVELS=11 FINGER_BAND=grownup` (33.9 s).
**Not run:** the full vitest run, the build, the other browser suites.
