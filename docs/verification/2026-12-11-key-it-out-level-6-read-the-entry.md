# 2026-12-11 — Key It Out level 6, Read the entry

**Changed:** `key-it-out` level 6 (*Read the entry*), school band: the key stops one question early and its last branch opens a written entry (a lead, "the one with a part", "the other one") for the last two creatures. Rules and keep filter, an entry view on the Key page, faults and hints that open it, rotation keeping it open, a how-to step and ghost finger, and 26 voice lines under the unrendered prefix `keyentry.*` (the definition said `key.entry.*`; clips come in a later voice pass, queued). `KEYITOUT_ONLY` filter added to the `keyitout5` suite.

**Ran (2026-12-11):** `npx tsc --noEmit -p .` clean; `npx eslint src/games/key-it-out` clean; `npx vitest run src/games/key-it-out src/content/howto.test.ts src/games/registry.test.ts src/games/grownup-thumbs.test.ts scripts/voice-clips` all pass (119 key-it-out tests). Browser `BROWSER_SUITE=keyitout5 KEYITOUT_ONLY=6` passed: a page wrong at the entry counted once with the entry open and the line lit, rotation keeping the open entry, lift and refill free, Help, play-out, one sticker, return. `BROWSER_SUITE=fingerdemo FINGER_ONLY=key-it-out FINGER_LEVELS=6 FINGER_BAND=school` passed in 16.9 s. Phone screenshots in `docs/screenshots/key-it-out-6/`.

**Not run:** the full `npm test`, the build (no shared files or assets changed), a re-run of the level-5 `keyitout5` play.
