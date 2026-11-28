# 2026-11-28 — Memory Match level 10 five number-word pairs (PR #2405)

**Changed:** Level 10 draws five distinct word and numeral pairs from one through ten per seeded round. The shorter board gives the words more room and retains the saved level ID and school order.
**Ran:** `npm run typecheck`, 34 Memory Match rule tests, `npm run game-docs`, scoped formatting and lint, and Markdown links and whitespace checks. The rule tests reached all ten words across 100 seeds and checked the 100-unit target minimum across seven views.
**Browser:** On base `8156f25f7` with the working diff, `GAME_URL=http://127.0.0.1:5235 BROWSER_SUITE=memory,fingerdemo MEMORY_LEVELS=10 FINGER_ONLY=memory-match FINGER_LEVELS=10 FINGER_BAND=school npm run test:browser` passed. The 390 × 844 Chromium run checked word and numeral fit for all ten identities, spoken labels, free replay and exploration, two known misses, one stable hint and the round’s sticker award. Reviewed the portrait screenshot. The school ghost finger finished in 20.5 s.
**Not run:** Local production build, offline or wider browser suites.
