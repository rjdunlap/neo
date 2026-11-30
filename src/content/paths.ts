import { landFor, type LandId } from './lands';
import type { ColorName } from '../art/palette';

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

/**
 * Each stop's own colour, painted on the board that points to it, so the two paths out of a place never look alike
 * and a child can learn "the blue one goes to the beach". Neighbours, and the two stops either side of any place,
 * always differ (a test checks).
 */
export const STOP_COLOR: Record<PathStop, ColorName> = {
  home: 'red',
  'rainbow-meadow': 'pink',
  'bubble-beach': 'blue',
  'counting-cove': 'teal',
  'lantern-lake': 'purple',
  'story-grove': 'green',
  'tinker-lab': 'orange',
  'puzzle-peaks': 'lavender',
  'music-mountain': 'yellow',
  treehouse: 'coral',
  barnyard: 'green',
  'cozy-village': 'orange',
};

/**
 * Which way to walk from `from` to reach `to` the shorter way round the ring: -1 left, 1 right (right when both ways
 * are as long), 0 when she is already there.
 */
export function wayTo(from: PathStop, to: PathStop): -1 | 0 | 1 {
  const n = RING.length;
  const right = (RING.indexOf(to) - RING.indexOf(from) + n) % n;
  if (right === 0) return 0;
  return right <= n - right ? 1 : -1;
}
