import { loadAllGames } from '../games/lazy';
import { GAMES } from '../games/registry';
import { COUCH_INFO } from './catalog';
import { FIRST_COURSE } from './courses';

/** The games couch play can open: its catalog and the games whose only route is a couch course. */
export const couchGames = () => {
  const ids = new Set([...Object.keys(COUCH_INFO), ...Object.keys(FIRST_COURSE)]);
  return GAMES.filter((g) => ids.has(g.id));
};

/**
 * Couch play builds its rounds and demonstrations without waiting (`CouchScene`), so the route loads every couch game's
 * gameplay chunk (G3c) before the scene opens. Offline the chunks are precached; a failed load leaves her where she is.
 */
export const loadCouchGames = () => loadAllGames(couchGames());
