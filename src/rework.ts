import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { App, type Routes } from './app/App';
import { placeAtRoot } from './app/origin';
import { createRoutes } from './app/routes';
import { applySettings } from './app/settings';
import { loadCastArt } from './art/creatures/cast';
import { isLocation, LocationScene } from './app/scenes/LocationScene';
import { loadCollectionArt } from './creatures/companion';
import { ArcadeScene } from './app/scenes/ArcadeScene';
import { DailyScene } from './app/scenes/DailyScene';
import { ExploreScene } from './app/scenes/ExploreScene';
import { HomeScene } from './app/scenes/HomeScene';
import { MapScene } from './app/scenes/MapScene';
import { LibraryScene } from './app/scenes/LibraryScene';
import { PlayScene } from './app/scenes/PlayScene';
import { BookScene } from './app/scenes/BookScene';
import { ProjectScene } from './app/scenes/ProjectScene';
import { loadHomeBackdrop } from './art/home/backdrop';
import { loadLocationArt } from './art/locations';
import { store } from './progress/store';

/**
 * Puddle Island, the one page (the island game at `classic/` retired at RW08's cutover, 2026-11-28). It boots to
 * "Who's playing?", then the person's Home, a yard to tap around (docs/rework/HOME.md#the-yard): `hub` is Home, `room` is
 * creature play, Places is the island map and a built location (RW13) replaces its land. `?daily` opens today's six
 * (`DailyScene`) once in Home's place.
 */
async function boot() {
  await store.load();
  applySettings();
  await Promise.all([document.fonts.load('600 40px Fredoka'), document.fonts.load('500 20px Fredoka')]).catch(
    () => {},
  );
  const app = new App();
  await app.init(document.getElementById('app')!);
  const island = createRoutes(app);
  const query = new URLSearchParams(location.search);
  let daily = query.has('daily');
  // At the root a location's Back returns to Explore's Places (RW08); its games' results come back to the location.
  const atRoot: Routes['land'] = (id, page) =>
    isLocation(id)
      ? void app.show(new LocationScene(app, id, () => app.go.explore('places'), page))
      : island.land(id, page);
  if (import.meta.env.DEV && query.has('cast')) {
    app.go = island;
    // RW02b step 3: the second-wave six, on the dev server only, so their sprites stay out of the build.
    await (await import('./dev/cast-preview')).showCast(app);
  } else if (import.meta.env.DEV && query.has('paper')) {
    app.go = island;
    // The paper cut-out style's swatch book (docs/ART-STYLE.md), on the dev server only.
    await (await import('./dev/paper-lab')).showPaperLab(app);
  } else {
    // "Who's playing?" waits only for what it and the first screen after it draw: the collection (the chooser's portraits
    // and their wearables) and Home's backdrop (Home, and the six a phone opens first). The residents' art (RW14 slice 2)
    // and the location pictures (slice 4) load behind the chooser (G3a); a location entered before they finish keeps its
    // land's code-drawn host and scenery. In the paper look both are near no-ops: the cast is drawn on first use and
    // the painted pictures are off (`PAINTED_LOCATIONS`); `?paintedpets` loads the cast's sprites.
    await Promise.all([loadCollectionArt(), loadHomeBackdrop()]);
    app.creatureWorld = true;
    app.go = {
      ...island,
      // `?daily` (D10): after "Who's playing?" the day's six open once in Home's place; their Back, and Home after that, is Home.
      hub: () => {
        const six = daily;
        daily = false;
        // Every device, phone included, has Home (2026-11-28). A guest (play-first slice 2) sees the six and their
        // rounds on every device, nothing else, until Add me.
        void app.show(six || store.entry.guest ? new DailyScene(app) : new HomeScene(app));
      },
      // On a phone, "Who's playing?" still opens the six first (what the grown-ups play daily); their Back is Home.
      start: (add) => {
        if (app.onPhone) daily = true;
        island.start(add);
      },
      // Any way into the six takes a pending `?daily` too (D8's starting view opens them straight from "Who's playing?"),
      // so the six's Back is Home rather than the six again.
      daily: () => {
        daily = false;
        island.daily();
      },
      room: () => void app.show(new PlayScene(app)),
      library: () => void app.show(new LibraryScene(app)),
      book: (at) => void app.show(new BookScene(app, at)),
      project: (from, origin) => void app.show(new ProjectScene(app, from, origin)),
      // The Arcade is an Explore entry with its own scene (docs/rework/ARCADE.md); Family play has no page of its own
      // (U6b), so couch play's Back to it opens the entries.
      // Places is the island map (2026-11-28): the yard's signpost, a location's Back and a `{ explore: 'places' }`
      // origin all land on it.
      explore: (entry, page, filter) =>
        void app.show(
          entry === 'arcade'
            ? new ArcadeScene(app, page ?? 0, filter)
            : entry === 'places'
              ? new MapScene(app, true)
              : new ExploreScene(app, entry === 'family' ? null : (entry ?? null), page ?? 0),
        ),
      land: atRoot,
      // No age places at the root (RW08 slice 2): Little surprises' stops, its Explore and a game with no origin come back to Explore's entries (U6b).
      place: () => placeAtRoot(app.go),
    };
    app.go.start();
    void Promise.all([loadCastArt(), loadLocationArt()]);
  }
  if (import.meta.env.DEV) {
    Object.assign(window, { neo: app });
    // Scripted checks of the root (`BROWSER_SUITE=home`) drive it with the same kit as the island.
    void import('./dev/testkit');
  }
  registerSW({ immediate: true });
}

void boot();
