/**
 * Drop's Journey: one water drop moves between five places on a little land. Every move has a process and a driver
 * (the sun's warmth, the cold, or gravity); level 3 also offers one uphill place it can't reach from where it is.
 * The model, the cards offered and finishing are here; where things sit is in layout.ts, drawing and timing in index.ts.
 */
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export const PLACES = ['sea', 'cloud', 'river', 'snow', 'ground', 'tree', 'leaves'] as const;
export type Place = (typeof PLACES)[number];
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
  | 'transpire'
  | 'catch'
  | 'dryoff'
  | 'drip';
export type Driver = 'warm' | 'cold' | 'down' | 'plant';
export type State = 'liquid' | 'ice' | 'cloud';

/** Heights on the picture: up is higher. */
export const HEIGHT: Record<Place, number> = {
  cloud: 4,
  snow: 3,
  tree: 3,
  leaves: 3,
  ground: 2,
  river: 1,
  sea: 0,
};
export const STATE: Record<Place, State> = {
  sea: 'liquid',
  river: 'liquid',
  ground: 'liquid',
  tree: 'liquid',
  leaves: 'liquid',
  snow: 'ice',
  cloud: 'cloud',
};

export interface Move {
  to: Place;
  process: Process;
  driver: Driver;
}
/** The whole lawful table for levels 1–5. Staying put is lawful everywhere and is a separate choice. */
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
  leaves: [],
};

/** Level 6 only: the tree's roots take in ground water and its leaves release invisible vapour to the cloud. */
export const TREE_MOVES: Partial<Record<Place, readonly Move[]>> = {
  ground: [{ to: 'tree', process: 'uptake', driver: 'plant' }],
  tree: [{ to: 'cloud', process: 'transpire', driver: 'warm' }],
};

/**
 * Level 7 only: rain lands on the outside of the tree's leaves (`catch`), where the sun dries it back into the air
 * (`dryoff`) or it drips to the ground (`drip`). There is no `leaves → tree` move: rain on the leaves never goes inside.
 */
export const LEAF_MOVES: Partial<Record<Place, readonly Move[]>> = {
  cloud: [{ to: 'leaves', process: 'catch', driver: 'down' }],
  leaves: [
    { to: 'cloud', process: 'dryoff', driver: 'warm' },
    { to: 'ground', process: 'drip', driver: 'down' },
  ],
};

/** The only unlawful destinations ever offered (level 3): uphill as liquid, wrong in any picture of this land. */
export const CANT: Record<Place, readonly Place[]> = {
  sea: ['river', 'snow'],
  river: ['snow'],
  ground: ['snow'],
  snow: [],
  cloud: [],
  tree: [],
  leaves: [],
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

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface Plan {
  level: Level;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Where can the drop go? Three places, finish after three stops' },
  { level: 2, name: "Send it to the postcard's place, any lawful route" },
  { level: 3, name: "Can it go there? One uphill place it can't reach is a miss" },
  { level: 4, name: 'Many routes: two different ways to the same postcard' },
  { level: 5, name: 'Where it waits: sort pictured drops by what happens before sunset' },
  { level: 6, name: 'Through a tree: roots take the drop in, leaves let it out as vapour' },
  { level: 7, name: 'Rain on the leaves: one drop dries off the leaves, one goes through the tree' },
];
export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 2 },
  school: { min: 2, max: 7 },
};
export function planFor(level: number): Plan {
  return PLANS[Math.max(1, Math.min(7, Math.round(level))) - 1];
}

/** Level 1 plays among three places only; the snow and the ground are scenery. */
export const LEVEL1_PLACES: readonly Place[] = ['sea', 'cloud', 'river'];
/** Levels 2–5 use the five places without the tree. */
export const LEVEL2_PLACES: readonly Place[] = ['sea', 'cloud', 'river', 'snow', 'ground'];

/** Level 6 adds the tree. */
export const LEVEL6_PLACES: readonly Place[] = ['sea', 'cloud', 'river', 'snow', 'ground', 'tree'];

/** The places in play at a level: level 1 has three, levels 2–5 have five, level 6 adds the tree, level 7 its leaves. */
export function placesFor(level: number): readonly Place[] {
  const l = planFor(level).level;
  if (l === 1) return LEVEL1_PLACES;
  return l === 7 ? PLACES : l === 6 ? LEVEL6_PLACES : LEVEL2_PLACES;
}

/** The moves available from `place` at `level`: level 6 merges `TREE_MOVES` into `MOVES`, level 7 `LEAF_MOVES` too. */
export function movesAt(place: Place, level: number): readonly Move[] {
  const l = planFor(level).level;
  if (l < 6) return MOVES[place];
  return [...MOVES[place], ...(TREE_MOVES[place] ?? []), ...(l === 7 ? (LEAF_MOVES[place] ?? []) : [])];
}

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
  if (plan.level === 7) return { level: 7, start: 'cloud', goal: 'tree' };
  if (plan.level === 6)
    return { level: 6, start: authored ? 'sea' : rng.pick(['sea', 'river', 'snow'] as const), goal: 'tree' };
  const [start, goal] = authored ? PAIRS_4[0] : rng.pick(PAIRS_4);
  return { level: 4, start, goal };
}

/** Every lawful choice from a place at a level (moves, then stay). */
export function lawful(level: number, from: Place): Choice[] {
  const allowed = placesFor(level);
  return [
    ...movesAt(from, level)
      .filter((m) => allowed.includes(m.to))
      .map((m): Choice => ({ kind: 'move', ...m })),
    { kind: 'stay' },
  ];
}

export function moveTo(from: Place, to: Place, level = 7): Move | undefined {
  return movesAt(from, level).find((m) => m.to === to);
}

/**
 * The cards offered at a stop. Levels 1–2: every lawful choice, in table order. Level 3: three cards, exactly one of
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
  return l === 7 ? 6 : l === 2 || l === 6 ? 5 : l === 4 ? 4 : 3;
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
  if (round.level === 6) return j.stops.some((s) => s.via === 'transpire');
  // Level 7 needs both trips; the scene keeps the first trip's kind and asks `canFinish7`.
  if (round.level === 7) return false;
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

/** When the leaf glows to suggest stopping (not a hint): six stops at level 1, six moves at level 3, six moves after transpire at level 6. */
export function enough(round: Round, j: Journey): boolean {
  if (round.level === 1) return j.stops.length >= 6;
  if (round.level === 3) return moves(j) >= 6;
  if (round.level === 6) {
    const done = j.stops.findIndex((s) => s.via === 'transpire');
    return done >= 0 && j.stops.slice(done + 1).filter((s) => s.via !== 'stay').length >= 6;
  }
  return false;
}

/** Fewest moves from a place to a goal by lawful moves. */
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
 * Level 6 BFS over `(place, inTree)` to reach a `transpire` stop: fewest moves from `(from, inTree)` to finish.
 * When `finished` is already true, distance is 0.
 */
export function distance6(from: Place, inTree = from === 'tree', finished = false): number {
  if (finished) return 0;
  type StateKey = `${Place}:${0 | 1}:${0 | 1}`;
  const key = (p: Place, tree: boolean, done: boolean): StateKey => `${p}:${tree ? 1 : 0}:${done ? 1 : 0}`;
  const start: [Place, boolean, boolean] = [from, inTree, false];
  const seen = new Map<StateKey, number>([[key(...start), 0]]);
  const queue: [Place, boolean, boolean][] = [start];
  while (queue.length) {
    const [p, tree, done] = queue.shift()!;
    const d = seen.get(key(p, tree, done))!;
    if (done) return d;
    for (const m of movesAt(p, 6)) {
      const nextTree = tree || m.to === 'tree';
      const nextDone = done || m.process === 'transpire';
      const k = key(m.to, nextTree, nextDone);
      if (!seen.has(k)) {
        seen.set(k, d + 1);
        queue.push([m.to, nextTree, nextDone]);
      }
    }
  }
  return Infinity;
}

/**
 * The card the hint points at: at level 2 the next card on a shortest route to the postcard; at level 6 the next
 * card on a shortest route over `(place, has-been-in-the-tree)` to transpire (or `-1` if already finished);
 * otherwise the first lawful move. Never a can't-go card.
 */
export function hintFor(
  round: Round,
  from: Place,
  cards: readonly Choice[],
  tapped: ReadonlySet<number> = new Set(),
  finished = false,
): number {
  const live = cards.map((c, i) => ({ c, i })).filter(({ c, i }) => isLawful(c) && !tapped.has(i));
  if (round.level === 2 && round.goal) {
    const d = distance(from, round.goal);
    const next = live.find(({ c }) => c.kind === 'move' && distance(c.to, round.goal!) === d - 1);
    if (next) return next.i;
  }
  if (round.level === 6) {
    if (finished) return -1;
    const inTree = from === 'tree';
    const d = distance6(from, inTree, false);
    const next = live.find(({ c }) => {
      if (c.kind !== 'move') return false;
      const nextDone = c.process === 'transpire';
      const nextTree = inTree || c.to === 'tree';
      return distance6(c.to, nextTree, nextDone) === d - 1;
    });
    if (next) return next.i;
  }
  return (live.find(({ c }) => c.kind === 'move') ?? live[0]).i;
}

/** The sticker's stop: cloud, snow or river, seeded. */
export function stickerPlace(seed: number): Place {
  return (['cloud', 'snow', 'river'] as const)[Math.abs(seed) % 3];
}

// ---- level 7: rain on the leaves ----

/** The two kinds of trip home to the cloud at level 7. */
export type Kind = 'off' | 'through';

/** The kind of trip a move brings home: drying off the leaves, or out of the tree's leaves after the roots took it in. */
export function homeKind(process: Process): Kind | null {
  return process === 'dryoff' ? 'off' : process === 'transpire' ? 'through' : null;
}

/** True once one trip of each kind is home. */
export function canFinish7(first: Kind | null, second: Kind | null): boolean {
  return first !== null && second !== null && first !== second;
}

const LEAF_PROCESSES: readonly Process[] = ['catch', 'dryoff', 'drip'];

/**
 * Level 7's lawful moves on the trip in progress: once the first trip is home, the move that would bring this one home
 * the same way is left out (after an off-the-leaves trip, the leaves' dry-off; after a through-the-tree trip, the
 * roots' uptake, since inside the tree the only way home is the kind already found). `done` lifts the rule.
 */
export function moves7(from: Place, first: Kind | null, done = false): Move[] {
  return movesAt(from, 7).filter(
    (m) => done || !first || (first === 'off' ? m.process !== 'dryoff' : m.process !== 'uptake'),
  );
}

/** Level 7's cards: every lawful move under `moves7`, then Stay. */
export function offer7(from: Place, first: Kind | null, done = false): Choice[] {
  return [...moves7(from, first, done).map((m): Choice => ({ kind: 'move', ...m })), { kind: 'stay' }];
}

/**
 * Fewest moves from `(from, first)` until both kinds of trip are home (0 once `done`). A first trip home starts the
 * next in the cloud, which is where it already is, so the state is just the place and the first kind.
 */
export function distance7(from: Place, first: Kind | null, done = false): number {
  if (done) return 0;
  const key = (p: Place, k: Kind | null) => `${p}:${k ?? '-'}`;
  const seen = new Map<string, number>([[key(from, first), 0]]);
  const queue: [Place, Kind | null][] = [[from, first]];
  while (queue.length) {
    const [p, k] = queue.shift()!;
    const d = seen.get(key(p, k))!;
    for (const m of moves7(p, k)) {
      const home = homeKind(m.process);
      if (home && k && home !== k) return d + 1;
      const next: Kind | null = k ?? home;
      if (!seen.has(key(m.to, next))) {
        seen.set(key(m.to, next), d + 1);
        queue.push([m.to, next]);
      }
    }
  }
  return Infinity;
}

/**
 * Level 7's hint: the card on a shortest way to both trips home, preferring the leaves' moves on a tie (so before any
 * trip is home it aims at the nearer kind, off the leaves); `-1` once both are home.
 */
export function hint7(from: Place, first: Kind | null, cards: readonly Choice[], done = false): number {
  if (done) return -1;
  const d = distance7(from, first);
  const after = (c: Choice): number => {
    if (c.kind !== 'move') return Infinity;
    const home = homeKind(c.process);
    if (home && first && home !== first) return 0;
    return distance7(c.to, first ?? home);
  };
  const ok = cards.map((c, i) => ({ c, i })).filter(({ c }) => after(c) === d - 1);
  const leafy = ok.find(({ c }) => c.kind === 'move' && LEAF_PROCESSES.includes(c.process));
  return (leafy ?? ok[0] ?? { i: cards.findIndex((c) => c.kind === 'move') }).i;
}
