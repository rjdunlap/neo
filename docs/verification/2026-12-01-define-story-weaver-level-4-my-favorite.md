# 2026-12-01 — Define Story Weaver level 4, My favorite (PR #2624)

**Changed:** [definition](../definitions/story-weaver-4.md) of Story Weaver level 4, the writing-composition study's WC4: a one-page opinion for the owl (a favorite place or friend from the game's own tiles, a reason checked as true of it, an optional *also*, a closing), with level 3's reason accounting. Its build line goes to READY's Queued game slices; the definition line leaves Next ten; the study, its recommendation row and the docs map point at it.
**Checked:** Story Weaver's `logic.ts` on `origin/main` (levels 1–3, `PAGE_PARTS`, `slotBoxes`, the reason accounting, the bot) and `art.ts`'s glyph table for reusable pictures; the voice-clip prefixes (`weaver` is rendered, so the build's five slot-free lines need clips); the true and untrue reason tables for one-to-one consistency and for pairs a child could argue (left out).
**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** no code changed, so no typecheck, unit or browser check; the animal facts' source check is the build's.
