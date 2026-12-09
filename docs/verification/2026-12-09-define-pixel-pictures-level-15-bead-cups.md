# 2026-12-09 — Define Pixel Pictures level 15, Bead cups (PR #3051)

**Changed:** docs only. New [definition](../definitions/pixel-pictures-weights.md) of Pixel Pictures level 15 *Bead cups*, the study's weights 4, 2, 1 rung; it decides the study's caution first (representation, not a sum puzzle: she only writes rows of squares, the bead amount is shown by a scene-owned run, never asked). Pointers in the Picture Bytes and Two keys definitions, the how-computers-work study and the game page; the Define line left Next ten and the build line `3659` joined it.

**Ran:** `node scripts/check-links.mjs`, `git diff --check`. A Python enumeration of the three-card bead key: the eight card states give the amounts 0 to 7 once each, and the round rule (`100`, `001` and one of `011`, `101`, `110`, `111`, seeded order) makes 24 different rounds.

**Not run:** code checks (docs only). The layout (three cards, cups, jar) is to be proved by the build's `bitsLayout(15, view)` test, which returns `null` rather than shrink a target.
