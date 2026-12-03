import type { LandId } from './lands';

/**
 * A place made of scenes ("Next door", the scene pass of 2026-12-02): rather than its games standing in rows on a lawn,
 * a place is one or more hand-laid scenes, side by side like the rooms of a point-and-click game, and each game is a
 * thing in its scene (the lanterns in the sky, the ducklings on the water). Walking off an edge goes to the next scene,
 * and from the last one to the place next door. Kept free of Pixi so the layout tests can check every spot.
 */

/** A spot as shares of the view, `x` of its width and `y` of its height, with a size (1 at the design size). */
export type At = readonly [x: number, y: number, s?: number];

/** Where something stands in a scene: one spot for a tall view (a phone or a tablet held upright), one for a wide one. */
export interface Spot {
  tall: At;
  wide: At;
}

export interface PlaceScene {
  /** Its key, for its drawing (`SCENE_ART`) and the tests. */
  key: string;
  /** Its name, on the edge that walks to it from the scene next to it. */
  name: string;
  /** Where its ground starts, as a share of the view's height. */
  horizon: { tall: number; wide: number };
  /** Its games, each where it stands, in the order the keys visit them. */
  games: readonly ({ id: string } & Spot)[];
  /** Where the host and the signpost stand. */
  host: Spot;
  sign: Spot;
  /** Things to poke that are not games: they wiggle and make a sound (`SCENE_ART`'s `pokes`, by index). */
  pokes?: readonly Spot[];
}

/** A view is laid out tall when it is clearly taller than wide (a phone, or an iPad, held upright). */
export const isTall = (v: { w: number; h: number }) => v.h > v.w * 1.15;

/**
 * The size one unit of a scene stands at: laid out for an upright phone (768 wide, about 1600 tall) when tall, so a shorter
 * tall view (an iPad held upright) shrinks things to fit, and for the design height when wide.
 */
export const sceneUnit = (v: { w: number; h: number }) =>
  isTall(v) ? Math.min(v.w / 768, v.h / 1600) : v.h / 768;

/** How large the two ways out stand in a scene's bottom corners (`TrailEnd`): a little smaller on a wide screen. */
export const scenePeekScale = (v: { w: number; h: number }) => (isTall(v) ? 0.75 : 0.6) * sceneUnit(v);

/** A spot in view units, its size in scene units times `sceneUnit`. */
export function spotIn(spot: Spot, v: { w: number; h: number }): { x: number; y: number; s: number } {
  const [x, y, s = 1] = isTall(v) ? spot.tall : spot.wide;
  return { x: x * v.w, y: y * v.h, s: s * sceneUnit(v) };
}

/** The ground line of a scene in this view. */
export const sceneGround = (scene: PlaceScene, v: { w: number; h: number }) =>
  (isTall(v) ? scene.horizon.tall : scene.horizon.wide) * v.h;

/**
 * Lantern Lake, five scenes walking right from Counting Cove to Story Grove: the lake itself (its water games), the
 * boathouse lawn (the table games), the cottage garden (the word, garden and paint-mixing puzzles), the lookout under the stars (the
 * detective puzzles) and the market (the town's puzzles).
 */
const LAKE: readonly PlaceScene[] = [
  {
    key: 'lake',
    name: 'The lake',
    horizon: { tall: 0.3, wide: 0.4 },
    games: [
      { id: 'lantern-lights', tall: [0.5, 0.29, 1.5], wide: [0.5, 0.39, 0.7] },
      { id: 'island-bridges', tall: [0.28, 0.45, 1.4], wide: [0.16, 0.54, 0.92] },
      { id: 'tide-tables', tall: [0.84, 0.5, 1.3], wide: [0.9, 0.5, 0.95] },
      { id: 'pond-conga', tall: [0.42, 0.545, 1.5], wide: [0.46, 0.59, 1.0] },
      { id: 'species-comeback', tall: [0.27, 0.66, 1.35], wide: [0.27, 0.75, 0.95] },
      { id: 'harbor-orders', tall: [0.76, 0.67, 1.3], wide: [0.75, 0.7, 0.95] },
      { id: 'lift-rounds', tall: [0.64, 0.84, 1.2], wide: [0.6, 0.86, 0.9] },
    ],
    host: { tall: [0.2, 0.84], wide: [0.2, 0.97] },
    sign: { tall: [0.8, 0.84], wide: [0.8, 0.97] },
    pokes: [
      { tall: [0.58, 0.38, 1.2], wide: [0.62, 0.48, 0.9] },
      { tall: [0.46, 0.77, 1.3], wide: [0.36, 0.88, 1] },
    ],
  },
  {
    key: 'boathouse',
    name: 'Boathouse',
    horizon: { tall: 0.3, wide: 0.38 },
    games: [
      { id: 'number-nook', tall: [0.3, 0.5, 1.5], wide: [0.2, 0.66, 1.05] },
      { id: 'gem-swap', tall: [0.75, 0.47, 1.45], wide: [0.74, 0.56, 1.05] },
      { id: 'tile-pairs', tall: [0.5, 0.62, 1.6], wide: [0.52, 0.68, 1.15] },
      { id: 'pyramid-solitaire', tall: [0.24, 0.75, 1.45], wide: [0.36, 0.9, 0.95] },
      { id: 'brain-break', tall: [0.77, 0.73, 1.45], wide: [0.64, 0.9, 0.95] },
      { id: 'snowball-merge', tall: [0.5, 0.84, 1], wide: [0.92, 0.71, 0.8] },
      { id: 'box-balance', tall: [0.5, 0.38, 1.3], wide: [0.46, 0.5, 0.9] },
    ],
    host: { tall: [0.2, 0.84], wide: [0.2, 0.97] },
    sign: { tall: [0.8, 0.84], wide: [0.8, 0.97] },
    pokes: [{ tall: [0.3, 0.235, 1.2], wide: [0.18, 0.185, 0.9] }],
  },
  {
    key: 'garden',
    name: 'Cottage garden',
    horizon: { tall: 0.28, wide: 0.36 },
    games: [
      { id: 'word-search', tall: [0.23, 0.47, 1.5], wide: [0.13, 0.6, 1.05] },
      { id: 'picture-logic', tall: [0.78, 0.47, 1.45], wide: [0.85, 0.54, 1] },
      { id: 'sudoku-garden', tall: [0.5, 0.61, 1.6], wide: [0.36, 0.66, 1.1] },
      { id: 'word-code', tall: [0.24, 0.74, 1.5], wide: [0.36, 0.92, 1] },
      { id: 'fence-the-field', tall: [0.76, 0.72, 1.5], wide: [0.64, 0.87, 0.95] },
      { id: 'key-it-out', tall: [0.54, 0.84, 1.1], wide: [0.62, 0.6, 0.9] },
      { id: 'mixing-room', tall: [0.5, 0.36, 1.2], wide: [0.88, 0.78, 0.85] },
    ],
    host: { tall: [0.2, 0.84], wide: [0.2, 0.97] },
    sign: { tall: [0.8, 0.84], wide: [0.8, 0.97] },
    pokes: [{ tall: [0.86, 0.255, 1.3], wide: [0.62, 0.25, 1] }],
  },
  {
    key: 'lookout',
    name: 'Lookout',
    horizon: { tall: 0.34, wide: 0.42 },
    games: [
      { id: 'observatory-files', tall: [0.7, 0.4, 1.3], wide: [0.75, 0.5, 0.95] },
      { id: 'outcrop-detective', tall: [0.24, 0.47, 1.5], wide: [0.15, 0.58, 1.05] },
      { id: 'truth-bridge', tall: [0.5, 0.56, 1.6], wide: [0.42, 0.65, 1.1] },
      { id: 'shadow-play', tall: [0.78, 0.71, 1.45], wide: [0.9, 0.71, 0.9] },
      { id: 'two-tablets', tall: [0.24, 0.75, 1.45], wide: [0.36, 0.91, 1] },
      { id: 'jar-clues', tall: [0.56, 0.84, 1.1], wide: [0.65, 0.91, 0.95] },
    ],
    host: { tall: [0.2, 0.84], wide: [0.2, 0.97] },
    sign: { tall: [0.8, 0.84], wide: [0.8, 0.97] },
    pokes: [{ tall: [0.84, 0.13, 1], wide: [0.3, 0.3, 0.8] }],
  },
  {
    key: 'market',
    name: 'Market',
    horizon: { tall: 0.3, wide: 0.38 },
    games: [
      { id: 'market-days', tall: [0.25, 0.45, 1.4], wide: [0.18, 0.6, 1] },
      { id: 'water-commissioner', tall: [0.78, 0.43, 1.2], wide: [0.86, 0.55, 0.85] },
      { id: 'village-planner', tall: [0.55, 0.6, 1.35], wide: [0.55, 0.58, 0.95] },
      { id: 'count-the-ballots', tall: [0.2, 0.6, 1.3], wide: [0.4, 0.76, 0.85] },
      { id: 'sum-crates', tall: [0.8, 0.72, 1.3], wide: [0.72, 0.74, 0.95] },
      { id: 'workshop-detective', tall: [0.36, 0.72, 1.2], wide: [0.36, 0.93, 0.9] },
      { id: 'workshop-cases', tall: [0.56, 0.84, 1.1], wide: [0.65, 0.93, 0.85] },
    ],
    host: { tall: [0.2, 0.84], wide: [0.2, 0.97] },
    sign: { tall: [0.8, 0.84], wide: [0.8, 0.97] },
    pokes: [{ tall: [0.52, 0.41, 1.1], wide: [0.36, 0.45, 0.85] }],
  },
];

/** The places built as scenes so far; the rest still stand their games in rows (`landLayout`). */
export const PLACE_SCENES: Partial<Record<LandId, readonly PlaceScene[]>> = {
  'lantern-lake': LAKE,
};

/**
 * A side's games (hers, or the bigger kids') split into the place's scenes, in walking order, leaving out a scene with
 * none of them. A game that is in no scene joins the last, so nothing is ever lost (a test keeps every place's list in
 * its scenes).
 */
export function scenePages<T>(
  scenes: readonly PlaceScene[],
  side: readonly T[],
  idOf: (t: T) => string,
): { scene: PlaceScene; games: T[] }[] {
  const pages = scenes
    .map((scene) => ({
      scene,
      games: scene.games.flatMap((g) => side.filter((t) => idOf(t) === g.id)),
    }))
    .filter((p) => p.games.length > 0);
  const placed = new Set(scenes.flatMap((s) => s.games.map((g) => g.id)));
  const stray = side.filter((t) => !placed.has(idOf(t)));
  if (stray.length) {
    if (pages.length) pages[pages.length - 1].games.push(...stray);
    else pages.push({ scene: scenes[scenes.length - 1], games: [...stray] });
  }
  return pages;
}

/** Where a game stands in its scene; a stray game (in no scene) stands along the foot of the scene. */
export function gameSpot(scene: PlaceScene, id: string, index: number, count: number): Spot {
  const spot = scene.games.find((g) => g.id === id);
  if (spot) return spot;
  const x = (index + 1) / (count + 1);
  return { tall: [x, 0.78, 0.9], wide: [x, 0.8, 0.8] };
}
