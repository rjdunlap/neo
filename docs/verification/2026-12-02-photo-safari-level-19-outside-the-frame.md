# 2026-12-02 — Photo Safari level 19 Outside the frame (PR #2664)

**Changed:** School level 19 opens a visiting friend’s cropped photo to judge four claims with the thumbs. The album earns one sticker, and these photos create no journal entries.
**Ran:** `npm run typecheck`, 268 focused tests for Safari, registry, how-to, captions and voice clips, scoped lint and formatting, the content-barrel generator, generated game docs, links and diff. `BROWSER_SUITE=batch BATCH_ONLY=safari SAFARI_LEVELS=19` passed with Chromium touch at 390 × 844 (`http://localhost:5259`): free reveal, captions, rotation during judgement, two misses, one glow hint and one sticker with no journal change. The check measured 36 frozen poses and verified the bot’s answer. Reviewed crop and widened-photo screenshots.
**Ran:** `BROWSER_SUITE=fingerdemo FINGER_ONLY=photo-safari FINGER_LEVELS=19 FINGER_BAND=school` finished in 15.6s with reduced-motion crossfade.
**Not run:** local production build, full unit suite, broader browser play or offline checks.
