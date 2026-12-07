# 2026-12-03 — Define Orchard Rows level 11, Side by side (docs only)

**Changed:** [definition](../definitions/orchard-rows-11.md) for the second grown-up rung of Orchard Rows: two baskets dealt into the same number of rows, and she finds the most rows both share with none left over (the greatest common factor), in levels 4–6's `BasketOrchard` with a two-basket strip and a split bed. The Next ten define line 1859 became the build line, the dive's slice list and the docs map gained a line.

**Checked:** a scratch script enumerated every basket pair from 12 to 48 against the rules (greatest common factor at least 4 and at most half the smaller basket, a one-basket near miss above the answer inside the 3-to-half range) and the cell size of both orchards at every row count in the 768 × 1365, 1024 × 768, 1024 × 1365 and 1365 × 768 views using `basketLayout`'s bed with a 30-unit split. Baskets up to 48 fell to about 10 units at 2 rows in 1024 × 768, so the bank stops at 36 and the arrows start at 3 rows (tightest cell about 20 units, over `MIN_CELL` 18). That leaves 14 pairs with answers 4, 6, 8 and 9.

**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs`, `git diff --check`, `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs`.

**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
