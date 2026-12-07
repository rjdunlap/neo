import type { BandLevels } from '../../progress/difficulty';
import type { Rng } from '../../engine/random';

/**
 * Market Days' rules (docs/definitions/market-days.md#the-model-logicts): towns on an integer lattice, a day's walk is one
 * lattice step (diagonals included), and neighbouring towns must hold their market on different days. Pure: no Pixi.
 */
export interface Town {
  x: number;
  y: number;
}
export interface MarketMap {
  towns: readonly Town[];
}

/** The first map, `fair`: eight towns on a 5 × 4 lattice, thirteen neighbour pairs, the least number of days is 3. */
export const FAIR: MarketMap = {
  towns: [
    { x: 3, y: 1 },
    { x: 3, y: 2 },
    { x: 4, y: 1 },
    { x: 2, y: 3 },
    { x: 2, y: 2 },
    { x: 1, y: 1 },
    { x: 1, y: 2 },
    { x: 0, y: 1 },
  ],
};
export const LATTICE = { w: 5, h: 4 } as const;

/**
 * Level 4's map, `crossroads` (docs/definitions/market-days-four.md): ten towns on the same lattice, eighteen neighbour pairs
 * and exactly one square of four towns (1, 2, 4 and 5), so the least number of days is 4.
 */
export const CROSSROADS: MarketMap = {
  towns: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 3, y: 0 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 4, y: 1 },
    { x: 2, y: 2 },
    { x: 3, y: 2 },
    { x: 2, y: 3 },
  ],
};

/** The map seen in a mirror: left-right, top-bottom, both or neither. Neighbours and degrees do not change. */
export function mirror(map: MarketMap, flipX: boolean, flipY: boolean): MarketMap {
  return {
    towns: map.towns.map((t) => ({
      x: flipX ? LATTICE.w - 1 - t.x : t.x,
      y: flipY ? LATTICE.h - 1 - t.y : t.y,
    })),
  };
}

/** Two towns a day's walk apart: lattice distance squared at most 2. Derived, never stored. */
export function neighbourPairs(map: MarketMap): [number, number][] {
  const out: [number, number][] = [];
  const t = map.towns;
  for (let i = 0; i < t.length; i++)
    for (let j = i + 1; j < t.length; j++)
      if ((t[i].x - t[j].x) ** 2 + (t[i].y - t[j].y) ** 2 <= 2) out.push([i, j]);
  return out;
}

export function neighbourLists(map: MarketMap): number[][] {
  const lists: number[][] = map.towns.map(() => []);
  for (const [a, b] of neighbourPairs(map)) {
    lists[a].push(b);
    lists[b].push(a);
  }
  return lists;
}

/** Three towns that are all a day apart: they need three different days. */
export function triangles(map: MarketMap): [number, number, number][] {
  const near = neighbourLists(map);
  const out: [number, number, number][] = [];
  for (let a = 0; a < near.length; a++)
    for (const b of near[a])
      if (b > a) for (const c of near[b]) if (c > b && near[a].includes(c)) out.push([a, b, c]);
  return out;
}

/** Four towns that are all a day apart (with this neighbour rule, a lattice square): they need four different days. */
export function squares(map: MarketMap): [number, number, number, number][] {
  const near = neighbourLists(map);
  return triangles(map).flatMap(([a, b, c]) =>
    near[c]
      .filter((d) => d > c && near[a].includes(d) && near[b].includes(d))
      .map((d) => [a, b, c, d] as [number, number, number, number]),
  );
}

/** A banner per town, or -1 for none yet. */
export type Assignment = readonly number[];
export const EMPTY = -1;

/** Each pair of neighbours holding the same banner (both placed). */
export function clashes(map: MarketMap, assign: Assignment): [number, number][] {
  return neighbourPairs(map).filter(([a, b]) => assign[a] !== EMPTY && assign[a] === assign[b]);
}

/** Towns that share a banner with a neighbour. */
export function inConflict(map: MarketMap, assign: Assignment): Set<number> {
  const s = new Set<number>();
  for (const [a, b] of clashes(map, assign)) {
    s.add(a);
    s.add(b);
  }
  return s;
}

/** The banners a town may take without clashing with a placed neighbour. */
export function options(map: MarketMap, assign: Assignment, town: number, days: number): number[] {
  const near = neighbourLists(map)[town];
  const out: number[] = [];
  for (let d = 0; d < days; d++) if (!near.some((n) => assign[n] === d)) out.push(d);
  return out;
}

/**
 * Every proper assignment with `days` banners that keeps the placed towns as they are, up to `cap`. Empty when the placed towns
 * already clash. Backtracking over the unplaced towns in descending degree.
 */
export function solve(map: MarketMap, days: number, fixed: Assignment, cap = 10): number[][] {
  const out: number[][] = [];
  if (clashes(map, fixed).length) return out;
  const near = neighbourLists(map);
  const order = fixed
    .map((_, i) => i)
    .filter((i) => fixed[i] === EMPTY)
    .sort((a, b) => near[b].length - near[a].length || a - b);
  const cur = [...fixed];
  const go = (k: number) => {
    if (out.length >= cap) return;
    if (k === order.length) {
      out.push([...cur]);
      return;
    }
    const t = order[k];
    for (let d = 0; d < days; d++) {
      if (near[t].some((n) => cur[n] === d)) continue;
      cur[t] = d;
      go(k + 1);
      cur[t] = EMPTY;
    }
  };
  go(0);
  return out;
}

export const bannersUsed = (assign: Assignment): number => new Set(assign.filter((v) => v !== EMPTY)).size;
export const placedCount = (assign: Assignment): number => assign.filter((v) => v !== EMPTY).length;

/** One level's plan. `offered` banners are on the tray; the round is won with at most `target` of them. */
export interface MarketPlan {
  /** The map before its seeded mirror: `FAIR` for levels 1–3, `CROSSROADS` for level 4. */
  map: MarketMap;
  offered: number;
  target: number;
  /** Towns set at the start, given banners 0, 1, 2… in order (level 1: a triangle on the map's lower left; level 4: one
   * town of each day, which makes the four-day finish unique). */
  preset: readonly number[];
}

/** The corner triangle level 1 sets: towns 3, 4 and 6 are all a day apart. */
export const PRESET_TRIANGLE: readonly number[] = [3, 4, 6];

const PLANS: Record<number, MarketPlan> = {
  1: { map: FAIR, offered: 3, target: 3, preset: PRESET_TRIANGLE },
  2: { map: FAIR, offered: 3, target: 3, preset: [] },
  3: { map: FAIR, offered: 4, target: 3, preset: [] },
  4: { map: CROSSROADS, offered: 4, target: 4, preset: [0, 5, 6, 9] },
};
export const LEVELS: BandLevels = { grownup: { min: 1, max: 4 }, school: { min: 1, max: 2 } };

export function planFor(level: number): MarketPlan {
  return PLANS[Math.max(1, Math.min(4, Math.round(level)))];
}

export function describeLevel(level: number): string {
  if (level <= 1) return 'Three days: give each town a market day, three towns already set';
  if (level === 2) return 'Start from nothing: three market days for every town';
  if (level === 3) return 'Fewest days: four banners offered, finish with only three';
  return 'Four days: a bigger map with a square of four towns, four towns already set';
}

/** A seeded round: the map's mirror, and which style each banner takes (see `STYLE_ORDER` in the game). */
export interface MarketRound {
  map: MarketMap;
  plan: MarketPlan;
  /** The banners the preset towns start with (index per town; EMPTY elsewhere). */
  start: number[];
  /** Which of the four banner looks each banner index takes. */
  looks: number[];
}

export function makeRound(level: number, rng: Rng): MarketRound {
  const plan = planFor(level);
  const map = mirror(plan.map, rng.chance(0.5), rng.chance(0.5));
  const looks = rng.shuffle([0, 1, 2, 3]);
  const start = map.towns.map(() => EMPTY);
  plan.preset.forEach((t, i) => (start[t] = i));
  return { map, plan, start, looks };
}

/** Whether the round is won: every town has a banner, none clashes, and no more than `target` banners are used. */
export function isDone(map: MarketMap, plan: MarketPlan, assign: Assignment): boolean {
  return (
    placedCount(assign) === map.towns.length &&
    !clashes(map, assign).length &&
    bannersUsed(assign) <= plan.target
  );
}

/** All placed and clash-free but too many banners used (level 3's four-banner finish): not done, not a miss. */
export function tooManyDays(map: MarketMap, plan: MarketPlan, assign: Assignment): boolean {
  return (
    placedCount(assign) === map.towns.length &&
    !clashes(map, assign).length &&
    bannersUsed(assign) > plan.target
  );
}

/**
 * A legal placement that leaves some town with no banner it may take (the solver finds no extension). The town with no day
 * left, or null when the placed towns can still be finished.
 */
export function deadEnd(map: MarketMap, plan: MarketPlan, assign: Assignment): number | null {
  if (clashes(map, assign).length) return null;
  if (solve(map, plan.offered, assign, 1).length) return null;
  for (let t = 0; t < map.towns.length; t++)
    if (assign[t] === EMPTY && !options(map, assign, t, plan.offered).length) return t;
  return null;
}

/**
 * A dead end no town shows yet: the placed towns cannot be finished, but every empty town still has a day. Follows the towns
 * with only one day left (giving each that day, on a copy) until some town has none, and returns that town; null when the
 * board can still be finished, already shows a town with no day (`deadEnd`), or the towns with one day left run out first.
 * Level 4's set towns make most wrong first moves this kind (docs/definitions/market-days-four.md).
 */
export function deadAhead(map: MarketMap, plan: MarketPlan, assign: Assignment): number | null {
  if (clashes(map, assign).length || deadEnd(map, plan, assign) !== null) return null;
  if (solve(map, plan.offered, assign, 1).length) return null;
  const a = [...assign];
  for (let guard = 0; guard < a.length; guard++) {
    const empty = a.flatMap((v, t) => (v === EMPTY ? [t] : []));
    const none = empty.find((t) => !options(map, a, t, plan.offered).length);
    if (none !== undefined) return none;
    const one = empty.find((t) => options(map, a, t, plan.offered).length === 1);
    if (one === undefined) return null;
    a[one] = options(map, a, one, plan.offered)[0];
  }
  return null;
}

export type HintKind =
  /** A town the placed banners decide; `banner` is its only banner. */
  | { kind: 'forced'; town: number; banner: number }
  /** Nothing is forced yet: a town of a triangle, to place any banner in it (every banner is as good as another). */
  | { kind: 'triangle'; town: number; banner: number; triangle: [number, number, number] }
  /** Level 3 with too many banners placed: the towns that hold the extra banner. */
  | { kind: 'fewer'; towns: number[] }
  /** The placed towns cannot be finished: a town with no day left, or (`ahead`) the town that runs out once the towns with
   * one day left are filled. */
  | { kind: 'stuck'; town: number | null; ahead?: true };

/**
 * The help she is shown: a town with one day left, else a forced town the solver finds (the same banner in every finish), otherwise a town of a
 * triangle with a banner the solver can finish with. Never names a placed town.
 */
export function hintFor(map: MarketMap, plan: MarketPlan, assign: Assignment): HintKind | null {
  if (placedCount(assign) === map.towns.length) return null;
  const over = assign.flatMap((v, i) => (v >= plan.target ? [i] : []));
  if (over.length) return { kind: 'fewer', towns: over };
  const ext = solve(map, plan.target, assign, 2000);
  if (!ext.length) {
    const now = deadEnd(map, plan, assign);
    const ahead = now === null ? deadAhead(map, plan, assign) : null;
    return ahead === null ? { kind: 'stuck', town: now } : { kind: 'stuck', town: ahead, ahead: true };
  }
  // A town with one day left comes first, so "This town only has one day left" is true of the town it names.
  for (let t = 0; t < map.towns.length; t++)
    if (assign[t] === EMPTY && options(map, assign, t, plan.target).length === 1)
      return { kind: 'forced', town: t, banner: ext[0][t] };
  // Otherwise a town the same in every finish (its neighbours alone do not show it yet).
  for (let t = 0; t < map.towns.length; t++) {
    if (assign[t] !== EMPTY) continue;
    const b = ext[0][t];
    if (ext.every((e) => e[t] === b)) return { kind: 'forced', town: t, banner: b };
  }
  const tri = triangles(map).find((tr) => tr.some((t) => assign[t] === EMPTY)) ?? triangles(map)[0];
  const town = tri.find((t) => assign[t] === EMPTY) ?? tri[0];
  return { kind: 'triangle', town, banner: ext[0][town], triangle: tri };
}

/**
 * The town a key press moves the ring to: the nearest town lying in that direction (0 right, 1 down, 2 left, 3 up, as the
 * pad reports it), preferring one straight along the line over one off to the side. Null when nothing lies that way.
 */
export function townToward(map: MarketMap, from: number, dir: number): number | null {
  const [dx, dy] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ][dir] ?? [0, 0];
  const here = map.towns[from];
  let best: number | null = null;
  let bestCost = Infinity;
  map.towns.forEach((t, i) => {
    const along = (t.x - here.x) * dx + (t.y - here.y) * dy;
    if (i === from || along <= 0) return;
    const side = Math.abs((t.x - here.x) * dy - (t.y - here.y) * dx);
    const cost = along + 2 * side;
    if (cost < bestCost) {
      bestCost = cost;
      best = i;
    }
  });
  return best;
}
