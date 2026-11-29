import { FIRST_COURSE } from '../couch/courses';
import { gameLoaded, loadGame } from '../games/lazy';
import { gameById, playsByTouch } from '../games/registry';
import { playBand } from '../progress/bands';
import { store } from '../progress/store';
import type { App, Routes } from './App';
import type { Scene } from './Scene';
import { placeAtRoot } from './origin';
import { GameScene } from './scenes/GameScene';
import { HatchScene } from './scenes/HatchScene';
import { MapScene } from './scenes/MapScene';
import { PicnicScene } from './scenes/PicnicScene';
import { WoodlandScene } from './scenes/WoodlandScene';
import { MelodyScene } from './scenes/MelodyScene';
import { ChooserScene } from './scenes/ChooserScene';
import { JournalScene } from './scenes/JournalScene';
import { LandScene } from './scenes/LandScene';
import { RoomScene } from './scenes/RoomScene';
import { FriendsScene } from './scenes/FriendsScene';
import { DressScene } from './scenes/DressScene';
import { StickerBookScene } from './scenes/StickerBookScene';
import { DailyScene } from './scenes/DailyScene';
import { FriendPageScene } from './scenes/FriendPageScene';
import { LodgeScene } from './scenes/LodgeScene';

/**
 * Couch play is a chunk of its own (G3c): it loads when a grown-up first opens it, not with the island, together with
 * its games' gameplay chunks, since the scene builds rounds without waiting. The scene class is imported only here, so
 * nothing else pulls it back into the boot chunk.
 */
const couchScene = () =>
  Promise.all([import('./scenes/CouchScene'), import('../couch/load').then((m) => m.loadCouchGames())]).then(
    ([m]) => m.CouchScene,
  );

export function createRoutes(app: App): Routes {
  // A scene that waits on a chunk opens only if she is still where she asked for it and asked for nothing else that
  // waits meanwhile, so a second tap, Esc or any other route during the load (the root's own routes too) wins.
  let ticket = 0;
  const later = <T>(load: () => Promise<T>, make: (loaded: T) => Scene) => {
    const mine = ++ticket;
    const from = app.scene;
    void load().then(
      (loaded) => {
        if (mine === ticket && app.scene === from) void app.show(make(loaded));
      },
      () => undefined, // a chunk that failed to load (offline before it was cached) leaves her where she is
    );
  };
  return {
    couch: (play, origin) => later(couchScene, (Couch) => new Couch(app, play, origin)),
    start: (add) => void app.show(new ChooserScene(app, add)),
    daily: () => void app.show(new DailyScene(app)),
    hub: () => void app.show(new MapScene(app)),
    // Explore is the root's (src/rework.ts); the island never makes an Explore origin, so it falls back to the map.
    explore: () => void app.show(new MapScene(app)),
    // The age places retired with classic/ (2026-11-28): a way to one lands on Explore's entries, as at the root.
    place: () => placeAtRoot(app.go),
    hatch: (quick) => void app.show(new HatchScene(app, quick)),
    land: (id, page) => void app.show(new LandScene(app, id, { page })),
    game: (id, band = store.data.profile.band, story, again = false, origin, level) => {
      const mod = gameById(id);
      if (!mod) return;
      // A game that takes only a controller opens its couch puzzle-shelf course; the island's scene has no controller input yet.
      if (!playsByTouch(mod)) {
        const course = FIRST_COURSE[id];
        if (course) later(couchScene, (Couch) => new Couch(app, course, origin ?? { land: 'lantern-lake' }));
        return;
      }
      const scene = () => new GameScene(app, mod, playBand(mod.bands, band), story, again, origin, level);
      // A game whose gameplay is its own chunk loads it first; an eager or already-loaded game opens at once.
      if (gameLoaded(mod)) void app.show(scene());
      else later(() => loadGame(mod), scene);
    },
    picnic: (from) => void app.show(new PicnicScene(app, from)),
    woodland: (from) => void app.show(new WoodlandScene(app, from)),
    melody: (from) => void app.show(new MelodyScene(app, from)),
    // Welcome a New Friend lives at the root only (src/rework.ts); the island has no project page.
    project: () => void app.show(new MapScene(app)),
    stickers: () => void app.show(new StickerBookScene(app)),
    room: () => void app.show(new RoomScene(app)),
    friends: (previewId, origin) => void app.show(new FriendsScene(app, previewId, origin)),
    dress: (id, origin) => void app.show(new DressScene(app, id, origin)),
    friendPage: (origin) => void app.show(new FriendPageScene(app, origin)),
    lodge: (origin) => void app.show(new LodgeScene(app, origin)),
    journal: () => void app.show(new JournalScene(app)),
    // The library is the root's (src/rework.ts); the island never makes a library origin, so it opens the treehouse.
    library: () => void app.show(new RoomScene(app)),
    book: () => void app.show(new RoomScene(app)),
  };
}
