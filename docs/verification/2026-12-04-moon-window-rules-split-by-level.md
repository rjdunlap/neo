# 2026-12-04 — Moon Window rules split by level (PR #2772)

**Changed.** Codebase review item 9. `logic.ts` keeps the level plans, levels 1–4 and every board's layout. Levels 5–6 (Linked views), 7–8 (Notes and the model) and 9–10 (Eclipses) each have a rules file. All three depend on `cycle.ts` for the shared lunar model. `logic.ts` fell from 1,508 to 728 lines and exposes the same 128 names to existing callers.

**Checks.** Compared the text of all 171 top-level declarations and the public export names before and after the split. The shared stop list gained an export within `cycle.ts`. Typecheck, 227 focused tests including 54 Moon Window rule tests (one shared test skipped), scoped Prettier and ESLint, Markdown links and whitespace passed. The first typecheck and test run found a missing `MIN_DIFFERENCE` import in Notes and the model, which the passing rerun covered.

The rules tier used the existing automated coverage for all ten levels. Browser and offline suites were skipped. Required PR CI runs full formatting, lint, unit tests and the production build.
