# One whole, many ways: grown-ups’ fractions discussion card (definition R8)

*Defined 2026-11-28 · docs only · fractions study slice **R8** ([build slices](../deep-dives/subjects/fractions.md#build-slices-in-order)).*

**Status:** built 2026-11-28 ([PR #2422](https://github.com/rjdunlap/neo/pull/2422)); matches this definition, with an extra 390-wide school-band check and screenshot (`parent-talk-cards-ribbon.png`) in `talkCards()`.

This packet scopes the plain-HTML grown-ups’ discussion card **One whole, many ways** on the grown-ups’ page (`src/parent/panel.ts`). In the [fractions study](../deep-dives/subjects/fractions.md#build-slices-in-order), slice **R8** names three existing-surface follow-ups:

1. **Memory Match’s same-share deck** — already built 2026-11-28 as [Memory Match level 14](../games/memory-match.md) (*Same share*).
2. **Pet Kitchen’s equivalent measures** — already built 2026-10-31 as [Pet Kitchen level 15](../games/pet-kitchen.md) (*One cup, many ways*).
3. **The plain-HTML discussion card *One whole, many ways*** — defined here alone, with no duplicate queue entry for the two built game levels.

It adds one conversation card to `TALK_CARDS` (`src/content/talk.ts`) under the existing **At home → Something to talk about** block ([talk-cards definition](talk-cards.md)).

## Purpose and references

The fractions study ([G, page](../deep-dives/subjects/fractions.md#what-people-can-do-and-an-answer-for-every-audience), [similar games](../deep-dives/subjects/fractions.md#similar-games-and-tools)) proposes a plain-HTML discussion card with two drawn ribbon diagrams so a grown-up and child can look together and talk about:

- **Same whole, different cuts:** two equal-length strips cut into halves and quarters whose shaded amounts reach the exact same endpoint (`CCSS 1.G.A.3`, `2.G.A.3`, `3.NF.A.3`).
- **What counts as the whole:** pointing to one smaller piece and asking how the names change when that piece is treated as one whole (`CCSS 3.NF.A.3d`, `4.NF.A.1–2`; [Fraction Talks](https://fractiontalks.com/about/)’ *"What counts as the whole?"*).

**Source check (standing rule S1):** No new source was opened for this definition. The study already opened CCSS `1.G.A.3`, `2.G.A.3`, `3.NF.A.1–3`, `4.NF.A.1–2`, the [IES Practice Guide (2010)](https://ies.ed.gov/ncee/wwc/docs/practiceguide/fractions_pg_093010.pdf) and the [Fraction Talks](https://fractiontalks.com/about/) about page. Before merging the build, the building session reads the exact card lines, the two SVG strips and the source sentence against those anchors and confirms:

1. Every claim stays strictly observational — no copied diagrams from Fraction Talks and no learning or transfer claim.
2. No food, cutting-tool (`scissors`, `knife`), loose under-3 object or measuring/homework word appears anywhere in the card.

## Where and when the card shows

- **Key:** `'ribbon-workshop'` in `TALK_CARDS` (`src/content/talk.ts`), paired with [Ribbon Workshop](../games/ribbon-workshop.md) (`bands: ['school', 'grownup']`, Counting Cove).
- **Who sees it:** under [`talkCards`](talk-cards.md#which-cards-show), the card is eligible only on a **`school`** profile (ages 6–12) that has at least one saved round of `ribbon-workshop`, ordered by most recent round inside the existing two-card **Something to talk about** cap.
- **Who never sees it:** `lap`, `toddler`, `preschool` and `prek` profiles do not see `ribbon-workshop` in `visibleGames(band, GAMES)`; `grownup` profiles return `[]` from `talkCards` (no conversation card for an adult playing alone). Because `ribbon-workshop` lists neither `lap` nor `toddler`, no `under2` line is required.
- **No interaction, no tracking:** no `input`, `button`, `a`, `details` or `select` inside `[data-at-home]`, and no `SaveData` or profile field is added or changed.

## Card wording (`TALK_CARDS['ribbon-workshop']`)

Copied verbatim into `TALK_CARDS` during the build. Lengths and word checks are verified below against `src/content/talk.test.ts` and `src/content/offscreen-rules.ts`.

- **Title (20 chars, limit 40):**
  `One whole, many ways`
- **Paragraph 1 (136 chars, limit 240):**
  `Look at the two ribbons together with {name}. Ask: "Do both shaded parts reach the same spot? What makes two quarters match one half?"`
- **Paragraph 2 (137 chars, limit 240):**
  `Then point to one small piece on the bottom ribbon and ask: "If that piece were one whole, how many wholes would the whole ribbon be?"`
- **Paragraph 3 (136 chars, limit 240):**
  `Let {name} explain it their way first, then share how you see it. Different cuts and different wholes change the name, not the ribbon.`
- **Source sentence (109 chars; rendered by the panel after `"From Ribbon Workshop. "`):**
  `Asking what counts as the whole and inviting different explanations follows Fraction Talks classroom practice.`

**Wording check summary:** no `{}` brace remains after `{name}` substitution; zero words from `EVERY_BAND`, `DEFERRED_CLASSES` (no `scissors`, `food`, `water`), `UNDER_3`, `CLAIMS` (`learn`, `teach`, `skill`, `helps`, …) or `MEASURING` (`ready`, `able`, `yet`, `should`, …).

## Two printed ribbon diagrams (plain HTML / inline SVG)

Because the card invites looking together at two equal-length strips with different partition lines, `TalkCard` gains an optional `diagrams` field and renders a non-interactive inline SVG inside `data-talk-card="ribbon-workshop"`:

- **Model (`src/content/talk.ts`):**
  - `export type RibbonStrip = { parts: number; shaded: number };`
  - Add `diagrams?: readonly RibbonStrip[]` to `TalkCard`, and pass `diagrams` through the items returned by `talkCards(...)` when present (`undefined` otherwise, leaving existing tests unchanged).
  - For `'ribbon-workshop'`: `diagrams: [{ parts: 2, shaded: 1 }, { parts: 4, shaded: 2 }]`.
- **Pure SVG helper (`ribbonDiagramSvg` in `src/content/talk.ts`):**
  - Returns a single inline `<svg class="parent__diagram" viewBox="0 0 280 72" aria-hidden="true">` containing two equal-width horizontal ribbon strips (`x = 8` to `x = 272`, width `264`):
    - **Top strip (`y = 8`, height `22`):** 2 equal cells (`width = 132`), first cell shaded, internal cut line at `x = 140`.
    - **Bottom strip (`y = 42`, height `22`):** 4 equal cells (`width = 66`), first 2 cells shaded, internal cut lines at `x = 74`, `140`, `206`.
    - **Alignment guide:** one vertical dashed line at `x = 140` (`y = 4` to `y = 68`) showing that the two shaded regions reach the exact same endpoint.
  - **No embedded fraction labels or numbers** inside the SVG, so the child and grown-up can compare the shaded lengths by eye first and also reinterpret one small piece as `1 whole` in paragraph 2.
- **Panel & CSS (`src/parent/panel.ts`, `src/style.css`):**
  - Inside `atHomeSection()`’s `talk.map(...)`, render `${diagrams?.length ? ribbonDiagramSvg(diagrams) : ''}` between the bold title and the paragraphs (still plain, non-interactive markup inside `div.parent__idea`).
  - Style `.parent__diagram { display: block; width: 100%; max-width: 280px; height: auto; margin: 8px 0; }` so a 390-wide phone renders the diagram crisply with zero horizontal overflow (`scrollWidth <= clientWidth`).

## Tests and checks (shell and panel tier)

Kept light per [talk-cards.md](talk-cards.md#check-tier) (no game logic, save schema, audio or navigation changed):

1. **Unit tests (`src/content/talk.test.ts`):**
   - Existing `TALK_CARDS` loop validates `'ribbon-workshop'` (registered game ID, title `<= 40`, 2–4 lines each `<= 240`, `EVERY_BAND`, `DEFERRED_CLASSES`, `CLAIMS`, `MEASURING`).
   - Update `'holds all six defined cards'` to include `'ribbon-workshop'` (seven defined cards).
   - **Band visibility:** appears for a `school` profile with a saved `ribbon-workshop` round; returns `[]` for `lap`, `toddler`, `preschool`, `prek` (even with a stub round) and `grownup`.
   - **Diagram invariant:** every strip in `diagrams` has `0 < shaded < parts`, all strips share the same shaded fraction (`1 * 4 === 2 * 2`), and `ribbonDiagramSvg` emits both strips over the same `[8, 272]` x-span, a dashed line at `x = 140`, and zero interactive tags (`<input`, `<button`, `<a`, `<details`, `<select`).
   - **Proof the tests bite:** temporarily insert `'scissors'` or `'learn'` into the `ribbon-workshop` card wording, watch `talk.test.ts` fail, and restore.
2. **Typecheck, unit suite and build:** `npm run typecheck`, `npm test` (including `talk.test.ts`), `npm run build`.
3. **Filtered browser check (`BROWSER_SUITE=talkcards`):** extend `talkCards()` in `scripts/browser/suites/grown-ups.mjs` (after the existing `prek` Notice Board check) to open a `school` test profile with a saved `ribbon-workshop` round at 390×844, confirm `[data-talk-card="ribbon-workshop"]` renders the title, three paragraphs, `.parent__diagram` `<svg>`, and `"From Ribbon Workshop."`, confirm zero `input, button, a, details, select` inside `[data-at-home]`, confirm `scrollWidth <= clientWidth`, and capture one 390-wide screenshot. No `world`, `offline`, `fingerdemo` or game suite.

## Left out

- No printable sheet or paper-cutting instructions (`scissors` is a deferred practical-care class, and the study excludes food and cutting-tool tasks).
- No duplicate build slice for Memory Match (*Same share*, level 14) or Pet Kitchen (*One cup, many ways*, level 15), both already built.
- No change to the two-card cap in **Something to talk about**, `SaveData`, or any game’s `logic.ts`.
- Whether a family reads the card or uses the questions at home stays outside automated verification.

## Open decisions

None. The defaults above match [talk-cards.md](talk-cards.md) and the [fractions study](../deep-dives/subjects/fractions.md#anchors-and-evidence-limits).
