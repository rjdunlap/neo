# 2026-11-29 — Market Stall level 18, the shelf you cannot pay (PR #2454)

**Changed:** Market Stall grown-up level 18 (dive slice 11, G2): `src/games/market-stall/shelf.ts` and `shelf-logic.ts`, with 3- and 5-shell coins, prices 1–15 in three trays, a Can pay / Can't pay judgement per tag, exact-payment or gap proofs, a recap of gaps 1, 2, 4 and 7, and one sticker. New `shelf.` voice lines (device speech, no clips). The grown-up window is now levels 17–18.

**Ran:** `npm run typecheck`; vitest on `src/games/market-stall` (232 pass, including the new `shelf.test.ts`: 16 rule tests plus upright geometry for level 18 upright and sideways), `src/content`, the registry tests and `scripts/voice-clips`; one scripted touch play in a standalone Playwright script (not the `woods` suite) at 390×625 with captions then 390×844: wrong answers both ways (2 as Can pay; 7 as Can pay twice gives the proof and glow), replay of a checked tag leaving the score unchanged, a tag switch keeping the two-miss count, rotation sideways and back keeping the chosen tag, all three trays by the ghost-finger rule, one sticker, no page errors. Screenshots kept outside the repo.

**Not run:** the `woods` browser suite case, `npm run build`, offline, `fingerdemo` on the how-to card.
