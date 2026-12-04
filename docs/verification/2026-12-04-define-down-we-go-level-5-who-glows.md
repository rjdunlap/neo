# 2026-12-04 — Define Down We Go level 5, Who glows (PR #2788)

**Changed:** docs only. A new [definition](../definitions/down-we-go-who-glows.md) for level 5 (pre-K and school), from the first definition's *What comes next*: hood the lantern where the sun dial is shut and find the friends who make their own light. Its build line replaces the define line in place, `docs/ready/next/2039-down-we-go-level-5-who-glows.md`, and names the Better voice render its nine new lines need.
**Sources:** NOAA Ocean Exploration, *What is bioluminescence?*, opened at its source this session (quoted in the definition's source check). NOAA Ocean Service's page returned 404 and Smithsonian Ocean's refused the fetch (403); nothing rests on them.
**Ran:** `node scripts/check-links.mjs`, `node scripts/ready.mjs`, `git diff --check`, `npm run format:check`, `npx vitest run scripts/ready.test.mjs scripts/docs-map.test.mjs scripts/verification.test.mjs`.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed). No coverage row, since no suite ran.
