/**
 * Drop's Journey: one water drop moves between five places on a little land. Every move has a process and a driver
 * (the sun's warmth, the cold, or gravity); level 3 also offers one uphill place it can't reach from where it is.
 * Level 6 adds a sixth place, a tree on the hill, with its own two moves (`TREE_MOVES`): only there can the drop go up
 * through the roots and out of the leaves.
 * The model, the cards offered and finishing are here; where things sit is in layout.ts, drawing and timing in index.ts.
 */
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/** The five places of levels 1–5 (level 1 keeps to three of them). */
export const PLACES = ['sea', 'cloud', 'river', 'snow', 'ground'] as const;
/** Level 6's six: the five and the tree on the hill. */
export const TREE_PLACES = [...PLACES, 'tree'] as const;
export type Place = (typeof TREE_PLACES)[number];
export type Process =
  | 'evaporate'
  | 'flow'
  | 'seep'
  | 'melt'
  | 'sublimate'
  | 'rain'
  | 'rainsoak'
  | 'snowfall'
  | 'uptake'
  | 'transpire';
/** `plant`: the tree draws water up from its roots to its leaves (level 6's one move to a higher place that is not warm). */
export type Driver = 'warm' | 'cold' | 'down' | 'plant';
export type State = 'liquid' | 'ice' | 'cloud';

/** Heights on the picture: up is higher. */
export const HEIGHT: Record<Place, number> = { cloud: 4, snow: 3, tree: 3, ground: 2, river: 1, sea: 0 };
export const STATE: Record<Place, State> = {
  sea: 'liquid',
  river: 'liquid',
  ground: 'liquid',
  snow: 'ice',
  cloud: 'cloud',
  tree: 'liquid',
};

export interface Move {
  to: Place;
  process: Process;
  driver: Driver;
}
/** The lawful table of levels 1–5 (the tree has no moves here). Staying put is lawful everywhere and is a separate choice. */
export const MOVES: Record<Place, readonly Move[]> = {
  sea: [{ to: 'cloud', process: 'evaporate', driver: 'warm' }],
  river: [
    { to: 'cloud', process: 'evaporate', driver: 'warm' },
    { to: 'sea', process: 'flow', driver: 'down' },
  ],
  ground: [{ to: 'river', process: 'seep', driver: 'down' }],
  snow: [
    { to: 'river', process: 'melt', driver: 'warm' },
    { to: 'cloud', process: 'sublimate', driver: 'warm' },
  ],
  cloud: [
    { to: 'sea', process: 'rain', driver: 'down' },
    { to: 'river', process: 'rain', driver: 'down' },
    { to: 'ground', process: 'rainsoak', driver: 'down' },
    { to: 'snow', process: 'snowfall', driver: 'cold' },
  ],
  tree: [],
};

/**
 * Level 6's two extra moves, the only ways into and out of the tree: its roots take water in from the ground and draw
 * it up to the leaves, and the leaves let it out as invisible vapour that rises into the cloud. No rain onto the tree.
 */
export const TREE_MOVES: Partial<Record<Place, readonly Move[]>> = {
  ground: [{ to: 'tree', process: 'uptake', driver: 'plant' }],
  tree: [{ to: 'cloud', process: 'transpire', driver: 'warm' }],
};

/** The moves from a place at a level: the table, and at level 6 the tree's two. */
export function movesAt(from: Place, level: number): readonly Move[] {
  return planFor(level).level === 6 ? [...MOVES[from], ...(TREE_MOVES[from] ?? [])] : MOVES[from];
}

/** The places in play at a level. */
export function placesFor(level: number): readonly Place[] {
  const l = planFor(level).level;
  return l === 1 ? LEVEL1_PLACES : l === 6 ? TREE_PLACES : PLACES;
}

/** The only unlawful destinations ever offered (level 3): uphill as liquid, wrong in any picture of this land. */
export const CANT: Record<Place, readonly Place[]> = {
  sea: ['river', 'snow'],
  river: ['snow'],
  ground: ['snow'],
  snow: [],
  cloud: [],
  tree: [],
};

export type Choice =
  | { kind: 'move'; to: Place; process: Process; driver: Driver }
  | { kind: 'stay' }
  | { kind: 'cant'; to: Place; reason: 'uphill' };

export interface Stop {
  place: Place;
  via: Process | 'stay';
}
export interface Journey {
  start: Place;
  stops: Stop[];
}

export type Level = 1 | 2 | 3 | 4 | 6;
export interface Plan {
  level: Level;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Where can the drop go? Three places, finish after three stops' },
  { level: 2, name: "Send it to the postcard's place, any lawful route" },
  { level: 3, name: "Can it go there? One uphill place it can't reach is a miss" },
  { level: 4, name: 'Many routes: two different ways to the same postcard' },
  { level: 6, name: 'Through a tree: roots take the drop in, leaves let it out as vapour' },
];
export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 2 },
  school: { min: 2, max: 6 },
};
/** Level 5 is the sunset sort (`sunset-logic.ts`), not a trip; it reads as level 4 here, as it always has. */
export function planFor(level: number): Plan {
  const l = Math.round(level);
  return l >= 6 ? PLANS[4] : PLANS[Math.max(1, Math.min(4, l)) - 1];
}

/** Level 1 plays among three places only; the snow and the ground are scenery. */
export const LEVEL1_PLACES: readonly Place[] = ['sea', 'cloud', 'river'];

/** Level 2's postcard requests: (start, goal), each with a shortest route of two or three moves. */
export const PAIRS: readonly (readonly [Place, Place])[] = [
  ['sea', 'snow'],
  ['snow', 'ground'],
  ['ground', 'snow'],
  ['sea', 'ground'],
  ['river', 'snow'],
];

/**
 * Level 4's postcards: (start, goal), each with at least two simple paths (no place twice), so a different second way
 * always exists. The cloud is never the postcard; the first pair is the authored round.
 */
export const PAIRS_4: readonly (readonly [Place, Place])[] = [
  ['sea', 'river'],
  ['river', 'sea'],
  ['snow', 'river'],
  ['snow', 'sea'],
  ['cloud', 'sea'],
  ['ground', 'sea'],
];

/** Level 6's seeded starts, each four moves from a finished trip (start → cloud → ground → tree → cloud). */
export const TREE_STARTS: readonly Place[] = ['sea', 'river', 'snow'];

export interface Round {
  level: Level;
  start: Place;
  goal: Place | null;
}

export function makeRound(level: number, rng: Rng, authored: boolean): Round {
  const plan = planFor(level);
  if (plan.level === 1)
    return { level: 1, start: authored ? 'sea' : rng.pick(['sea', 'river'] as const), goal: null };
  if (plan.level === 2) {
    const [start, goal] = authored ? PAIRS[0] : rng.pick(PAIRS);
    return { level: 2, start, goal };
  }
  if (plan.level === 3)
    return { level: 3, start: authored ? 'sea' : rng.pick(['sea', 'river', 'ground'] as const), goal: null };
  if (plan.level === 6) return { level: 6, start: authored ? 'sea' : rng.pick(TREE_STARTS), goal: 'tree' };
  const [start, goal] = authored ? PAIRS_4[0] : rng.pick(PAIRS_4);
  return { level: 4, start, goal };
}

/** Every lawful choice from a place at a level (moves, then stay). Level 1 keeps to its three places. */
export function lawful(level: number, from: Place): Choice[] {
  const inPlay = placesFor(level);
  return [
    ...movesAt(from, level)
      .filter((m) => inPlay.includes(m.to))
      .map((m): Choice => ({ kind: 'move', ...m })),
    { kind: 'stay' },
  ];
}

/** The move between two places at any level (the tree's moves are only ever offered at level 6). */
export function moveTo(from: Place, to: Place): Move | undefined {
  return movesAt(from, 6).find((m) => m.to === to);
}

/**
 * The cards offered at a stop. Levels 1, 2 and 6: every lawful choice, in table order. Level 3: three cards, exactly one of
 * them a can't-go card where the place has one (seeded among its uphill places), the rest lawful (seeded among them);
 * `authored` gives the first round's first stop as defined: cloud, river (can't go), stay.
 */
export function offer(level: number, from: Place, rng: Rng, authored = false): Choice[] {
  const plan = planFor(level);
  const ok = lawful(level, from);
  if (plan.level !== 3) return ok;
  if (authored && from === 'sea') return [ok[0], { kind: 'cant', to: 'river', reason: 'uphill' }, ok[1]];
  const cants = CANT[from];
  const nLawful = cants.length ? 2 : 3;
  const picked = rng.shuffle(ok.slice()).slice(0, nLawful);
  const cards: Choice[] = cants.length
    ? [...picked, { kind: 'cant', to: rng.pick(cants), reason: 'uphill' }]
    : picked;
  return rng.shuffle(cards);
}

/** The most cards any stop offers at a level (the land keeps one size for the round). */
export function maxCards(level: number): number {
  const l = planFor(level).level;
  return l === 2 || l === 6 ? 5 : l === 4 ? 4 : 3;
}

export function isLawful(c: Choice): boolean {
  return c.kind !== 'cant';
}

export function here(j: Journey): Place {
  return j.stops.length ? j.stops[j.stops.length - 1].place : j.start;
}

/** One step: a new journey for a move or a stay; a can't-go card leaves the journey as it was. */
export function step(j: Journey, c: Choice): { journey: Journey } | { wrong: 'uphill' } {
  const from = here(j);
  if (c.kind === 'cant') return { wrong: c.reason };
  if (c.kind === 'stay')
    return { journey: { start: j.start, stops: [...j.stops, { place: from, via: 'stay' }] } };
  const m = moveTo(from, c.to);
  if (!m) throw new Error(`no move ${from} → ${c.to}`);
  return { journey: { start: j.start, stops: [...j.stops, { place: m.to, via: m.process }] } };
}

export function moves(j: Journey): number {
  return j.stops.filter((s) => s.via !== 'stay').length;
}

/**
 * Level 4 passes `first`, the first trip's route once it has reached the postcard: the round finishes when a second,
 * different trip gets there too (`offer4` never lets it repeat the first).
 */
export function canFinish(round: Round, j: Journey, first: readonly Place[] | null = null): boolean {
  if (round.level === 1) return j.stops.length >= 3;
  if (round.level === 2) return round.goal !== null && here(j) === round.goal && j.stops.length > 0;
  if (round.level === 4)
    return first !== null && round.goal !== null && here(j) === round.goal && j.stops.length > 0;
  if (round.level === 6) return throughTree(j);
  return moves(j) >= 4;
}

// ---- level 4: many routes ----

/** The places a trip has visited, start first. */
export function routeOf(j: Journey): Place[] {
  return [j.start, ...j.stops.map((s) => s.place)];
}

const sameRoute = (a: readonly Place[], b: readonly Place[]) =>
  a.length === b.length && a.every((p, i) => p === b[i]);

/**
 * Every whole route that carries `route` on to `goal` by moves to places not yet on it, in table order (so the first
 * of the shortest is always the same one). A route already at the goal is its own only completion.
 */
export function completions(route: readonly Place[], goal: Place): Place[][] {
  const end = route[route.length - 1];
  if (end === goal) return route.length > 1 ? [route.slice()] : [];
  return MOVES[end].filter((m) => !route.includes(m.to)).flatMap((m) => completions([...route, m.to], goal));
}

/** Every simple path from `start` to `goal` (no place twice). */
export function simplePaths(start: Place, goal: Place): Place[][] {
  return completions([start], goal);
}

/** True when the route can still reach `goal` without revisiting a place, and (given `first`) by a different way. */
export function stillOpen(
  route: readonly Place[],
  goal: Place,
  first: readonly Place[] | null = null,
): boolean {
  return completions(route, goal).some((r) => !first || !sameRoute(r, first));
}

/** Level 4's cards: every move from the route's end that keeps a (new) way open, in table order. No stay. */
export function offer4(
  route: readonly Place[],
  goal: Place,
  first: readonly Place[] | null = null,
): Choice[] {
  const end = route[route.length - 1];
  if (end === goal && route.length > 1) return [];
  return MOVES[end]
    .filter((m) => !route.includes(m.to) && stillOpen([...route, m.to], goal, first))
    .map((m): Choice => ({ kind: 'move', ...m }));
}

/** Level 4's hint: the next place on the first shortest route still open (different from `first` once it is set). */
export function hint4(
  route: readonly Place[],
  goal: Place,
  first: readonly Place[] | null,
  cards: readonly Choice[],
): number {
  const open = completions(route, goal).filter((r) => !first || !sameRoute(r, first));
  const best = open.reduce<Place[] | null>((a, r) => (a && a.length <= r.length ? a : r), null);
  const next = best?.[route.length];
  const i = cards.findIndex((c) => c.kind === 'move' && c.to === next);
  return i >= 0 ? i : 0;
}

/** The index of the first stop where two routes part (both start at the same place), or -1 if one contains the other. */
export function partsAt(a: readonly Place[], b: readonly Place[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return i;
  return -1;
}

// ---- level 6: through a tree ----

/** True once the drop has left the tree through its leaves (level 6's finish). */
export function throughTree(j: Journey): boolean {
  return j.stops.some((s) => s.via === 'transpire');
}

/** Moves made after the drop first left the tree's leaves. */
function movesAfterTree(j: Journey): number {
  const i = j.stops.findIndex((s) => s.via === 'transpire');
  return i < 0 ? 0 : j.stops.slice(i + 1).filter((s) => s.via !== 'stay').length;
}

/** Fewest moves to a finished level 6 trip: to the tree, then out through its leaves (0 once it has been through). */
export function treeDistance(from: Place, done: boolean): number {
  return done ? 0 : from === 'tree' ? 1 : distance(from, 'tree', 6) + 1;
}

/**
 * When the leaf glows to suggest stopping (not a hint): six stops at level 1, six moves at level 3, six moves after the
 * drop has gone through the tree at level 6.
 */
export function enough(round: Round, j: Journey): boolean {
  if (round.level === 1) return j.stops.length >= 6;
  if (round.level === 3) return moves(j) >= 6;
  if (round.level === 6) return movesAfterTree(j) >= 6;
  return false;
}

/** Fewest moves from a place to a goal by lawful moves (the five places; at level 6 the tree too). */
export function distance(from: Place, goal: Place, level = 2): number {
  const seen = new Map<Place, number>([[from, 0]]);
  const queue: Place[] = [from];
  while (queue.length) {
    const p = queue.shift()!;
    if (p === goal) return seen.get(p)!;
    for (const m of movesAt(p, level))
      if (!seen.has(m.to)) {
        seen.set(m.to, seen.get(p)! + 1);
        queue.push(m.to);
      }
  }
  return Infinity;
}

/**
 * The card the hint points at: at level 2 the next card on a shortest route to the postcard; at level 6, until the drop
 * has been through the tree, the next card on a shortest route into the tree and out of its leaves (`done`: it has);
 * otherwise the first lawful move (so the drop travels and the finish comes nearer). Never a can't-go card.
 */
export function hintFor(
  round: Round,
  from: Place,
  cards: readonly Choice[],
  tapped: ReadonlySet<number> = new Set(),
  done = false,
): number {
  const live = cards.map((c, i) => ({ c, i })).filter(({ c, i }) => isLawful(c) && !tapped.has(i));
  if (round.level === 6 && !done) {
    const d = treeDistance(from, false);
    const next = live.find(
      ({ c }) => c.kind === 'move' && treeDistance(c.to, c.process === 'transpire') === d - 1,
    );
    if (next) return next.i;
  }
  if (round.level === 2 && round.goal) {
    const d = distance(from, round.goal);
    const next = live.find(({ c }) => c.kind === 'move' && distance(c.to, round.goal!) === d - 1);
    if (next) return next.i;
  }
  return (live.find(({ c }) => c.kind === 'move') ?? live[0]).i;
}

/** The sticker's stop: cloud, snow or river, seeded. */
export function stickerPlace(seed: number): Place {
  return (['cloud', 'snow', 'river'] as const)[Math.abs(seed) % 3];
}
