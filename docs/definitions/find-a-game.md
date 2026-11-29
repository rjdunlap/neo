# Find a game: favorites, recent games and a name search (D9, definition)

*Definition for discovery action [D9](../ROADMAP.md#discovery-actions), written 2026-11-29. D9a is a reconciliation of what is already built; D9b is the one build slice; D9c stays a proposal. D9b built 2026-11-29 ([PR #2466](https://github.com/rjdunlap/neo/pull/2466)): the Topics sheet stands its tiles closer, never smaller, when fifteen would run off the bottom; the field rests right of the Topics button after Done, so Back, Home and Topics stay reachable; an exact name ranks first.*

## What D9 asked, and what already exists

The roadmap row asks for "one pictured home shelf first, showing all remembered favorites through pages and recent completed games", then optional older-reader search and input filters as a later slice, with this exit evidence: find a known game without paging the whole path, truthful labels, browsing changes no progress, and return restores shelf, query and page.

Since the row was written, the root became the only page ([RW08 cutover](../rework/RW08-CUTOVER.md), 2026-11-28) and the [Arcade](../rework/ARCADE.md) took the place of All games ([one way to browse](one-way-to-browse.md), U6a and U6b). Measured on `origin/main` the same day:

| D9 asked for | Where it is now | Source |
| --- | --- | --- |
| All remembered favorites, through pages | Explore's **Favorites** entry (four a page, newest first) and the Arcade's **Favourites** filter (hearted games, newest first, paged); an empty Favorites opens the Arcade on her own games | `favoriteGames` in `src/content/explore.ts`, `arcadeList('hearts', …)` in `src/content/arcade.ts` |
| Recent completed games | The Arcade's **Played before** filter: every game with a finished round, last played first, from the round history (not from launches or abandoned rounds) | `lastPlayed` and `arcadeList('played', …)` |
| A pictured shelf | Every Arcade card is the game's own hub picture with its name and tags, a demonstration in the spotlight and the green Play | `ArcadeScene` |
| Return restores shelf and page | A game started from the Arcade keeps the origin `{ explore: 'arcade', page }`; the filter and the spotlit game are kept for the visit in `arcadeMemory` | `ArcadeScene`, `src/content/arcade.ts` |
| Reuse the D7 pools | D7's Hearts and Played-lately scopes read the same favorites and history | `src/content/pick.ts` |

**D9a, the shelf, is therefore built** and needs no second shelf. A separate home shelf would duplicate the Arcade's filters and add a third way to browse, which U6 removed on purpose. What is still missing is the first line of the exit evidence: the Arcade holds all 206 games, so a grown-up or a reading school child who knows a game's name still pages through All games (dozens of pages, at least four cards a page) to reach it.

The favorites limit is unchanged and stays out of scope: `FAVORITES_MAX` is 12 and a thirteenth heart drops the oldest (`src/content/shelf.ts`). Changing that limit, or saying so when it happens, is its own choice; this packet does not touch it.

## D9b: Find, a name search in the Arcade (the build slice)

### Who sees it

The **school** and **grownup** bands only, the two bands whose players read. Younger bands never see the tile, so navigation still never requires reading; at school and grownup every other filter still works without typing. A guest at those bands sees it too, since searching saves nothing.

### What the player does

1. **The Find tile.** The Topics sheet gains one tile, **Find**, after Favourites and before the subjects: a magnifying-glass picture (a new `findIcon()` in `src/ui/icons.ts`, Pixi `Graphics` in palette colours) with the name under it. Its spoken line is `find.open` ("Find a game by its name!").
2. **The field.** Tapping Find closes the sheet and opens a plain HTML search field fixed along the top of the screen, over the canvas, with the phone's own keyboard. This is the same approach as the chooser's HTML page (`ChooserScene`): `<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30">`, labelled "Find a game", with a clear (×) button and a Done button, each at least 64 CSS pixels (grown-up and school readers). The field takes focus at once so the keyboard rises.
3. **The grid follows the typing.** On each input, the Arcade's own grid shows the matching games from page one, with the spotlight moving to the first match (no demonstration starts while the field has focus, so the ghost finger never runs under the keyboard). Done, Enter or a tap on the grid blurs the field and drops the keyboard; the field stays, showing the query, so the result is visible and the query can be edited. Tapping a card then spotlights it and a second tap or Play starts it, exactly as on every other filter.
4. **The Topics pill** shows the filter as `Find: "rib"` (the query cut to 12 characters). Choosing another tile on the Topics sheet closes the field and keeps no query.
5. **No match.** The grid's empty text reads "No game is called that. Try fewer letters." and the pet says `find.none` once per query that newly becomes empty (not on every keystroke). An empty query shows All games' order, so clearing the field is never a dead end.

### The rule (pure, in `src/content/arcade.ts`)

`findGames(query, band, games, lands)` returns the games whose **displayed name** (`mod.name`, the text on the card and the spotlight, so the label is literal and truthful) matches:

- **Normalise** both sides: lower case, accents removed (`normalize('NFD')` without combining marks), `&` read as `and`, every other run of non-letters and non-digits as one space, trimmed.
- **Match** when every word of the query is a prefix of some word of the name, in any order ("pop bub" finds Bubble Pop; "read and" and "read &" both find Read & Do).
- **Order:** names that start with the whole query first, then the other matches; inside each group, the All games order (hers and younger land by land, then the other ages), so her own games lead and the other ages still appear, tagged as today. Nothing is hidden by band.
- The query is cut to 30 characters before matching. Couch-only games are listed with their Pads tag, as All games lists them.

`ArcadeFilter` gains `'find'`; `arcadeFilters` takes the band and includes `'find'` only for school and grownup. `isArcadeFilter` and the remembered filter use the same band, so a remembered `'find'` falls back to For me if the player's band no longer reads.

### Memory and returning

`arcadeMemory` gains `query: string`, kept for the visit only and never saved (the save format does not change). A game started from a Find result keeps the origin `{ explore: 'arcade', page }` as today; Back from its result reopens the Arcade on Find with the same query, page and spotlit game, with the field showing but **not focused** (no keyboard jumps up on return). `forgetArcade()`, already called on a player change, also clears the query, so one person's search never reaches another. Leaving the Arcade by Back or Home removes the HTML field; a scene destroyed mid-typing removes its listeners and element in `destroy()`.

### Words and wiring

- Voice lines in `src/content/voice-script.ts`: `find.open` and `find.none` (a `find.` prefix, not `arcade.`, because every `arcade.` line must have a rendered clip; `find.` is not among the rendered prefixes in `scripts/voice-clips/clips.mjs`, so these stay on device speech until a voice slice adds the prefix and renders them); run `node scripts/content-barrels.mjs`. Device speech until clips are rendered.
- `filterName('find')` is "Find"; `filterLine('find')` is `find.open`.
- `src/app/scenes/ArcadeScene.ts`: the HTML field (created in the scene, appended to `document.body`, removed in `destroy()` and on leaving Find), the input handler that recomputes `list`, `page = 0` and the spotlight, and the Topics pill text. `src/creatures/arcade-layout.ts` is unchanged except that the upright area must fit fifteen tiles; the existing `topicsLayout` test, which counts `arcadeFilters`, is run with the school band so it counts Find.
- No keyboard shortcut in this slice (typing a letter on the Arcade to open Find is a later idea), no change to Explore, the six, the mix, couch play or any game.

### Accepted and not established

- The field covers the top bar while the keyboard is up; Back and Home are reachable again after Done. On a phone held sideways the keyboard may cover most of the grid while typing; the grid is what Done reveals.
- Whether a school-age reader uses Find, and how a phone's keyboard sits over the Arcade, are phone-playtest questions, not build checks.

## D9c: input and length filters (a proposal, not ready)

Filters by input (touch, controller, keyboard) or round length remain [Arcade slice 4](../rework/ARCADE.md#slices)'s proposal. Tags already show Pads for a controller-only game. Input filters wait until a playtest note asks to find games by how they are played; length needs a measured round length per level that the catalog does not keep. Neither is a READY line.

## Build checks (D9b)

Shell and navigation tier, narrowed by what changes (one scene, one content module, two voice lines, no save, no route):

- `npm run typecheck`; `src/content/arcade.test.ts`: every game is found by its full displayed name and is then on the first page (first among the "starts with" group or within the first four); prefix, any-order, accent, `&`/`and` and punctuation cases; an empty query gives All games' order; a query with no match gives an empty list; `'find'` is offered at school and grownup only and a remembered `'find'` at a younger band falls back to For me; the query is bounded; `forgetArcade` clears it.
- `src/creatures/arcade-layout.test.ts` at the school band (fifteen tiles fit the upright area clear of the guide corner); the voice-script and barrels tests.
- `npm run build` (a shared scene and voice script change).
- One filtered browser play on the Arcade at the school band: open Find, type a partial name, Done, start the game, Back to the same query, page and spotlight, then clear the query; one upright screenshot with the field and its results. No `world` run is needed, since no route changes, and no offline check, since nothing is saved or added to the precache.
