import { landFor, type LandId } from './lands';

/**
 * "Next door" (the developer, 2026-11-29): the island is never one screen. She is always somewhere, Home or one of the
 * eleven places, and each place has a path at each edge to its neighbours. The places stand in one ring, so walking
 * left or right always comes round again, and Home sits in it between Cozy Village and Rainbow Meadow. The island map
 * (a location's Back) still jumps anywhere at once.
 */
export type PathStop = LandId | 'home';

/** The ring, walking right: Home, then round the island's shore and back through its middle to Cozy Village. */
export const RING: readonly PathStop[] = [
  'home',
  'rainbow-meadow',
  'bubble-beach',
  'counting-cove',
  'lantern-lake',
  'story-grove',
  'tinker-lab',
  'puzzle-peaks',
  'music-mountain',
  'treehouse',
  'barnyard',
  'cozy-village',
];

/** Where the path at each edge of `stop` leads: `left` walks one step back round the ring, `right` one step on. */
export function neighbours(stop: PathStop): { left: PathStop; right: PathStop } {
  const i = RING.indexOf(stop);
  if (i < 0) throw new Error(`${stop} is not on the path`);
  const n = RING.length;
  return { left: RING[(i - 1 + n) % n], right: RING[(i + 1) % n] };
}

/** The name a sign carries: the place's name, or Home. */
export const stopName = (stop: PathStop): string => (stop === 'home' ? 'Home' : landFor(stop).name);
