import type { Rng } from '../../engine/random';
import {
  SKIES,
  budgetStep,
  subsets,
  weatherOf,
  type History,
  type Sky,
  type Temp,
  type Weather,
} from './logic';

export const LAKE_ISLANDS = ['farWest', 'nearWest', 'nearEast', 'farEast'] as const;
export type LakeIsland = (typeof LAKE_ISLANDS)[number];
export const LAKE_ISLAND: Record<LakeIsland, string> = {
  farWest: 'Pine Isle',
  nearWest: 'Reed Isle',
  nearEast: 'Bell Isle',
  farEast: 'Owl Isle',
};
export const LAKE_CLUES = ['wind', ...LAKE_ISLANDS, 'temp'] as const;
export type LakeClue = (typeof LAKE_CLUES)[number];
export const LAKE_BUDGET = 4;

export interface LakeWorld extends Record<LakeIsland, Sky> {
  wind: 'west' | 'east';
  temp: Temp;
}

export type Day = 0 | 1;
export type WeatherPair = readonly [Weather, Weather];
type PairKey = `${Weather}/${Weather}`;

export const LAKE_AUTHORED: LakeWorld = {
  wind: 'west',
  farWest: 'cloud',
  nearWest: 'sun',
  nearEast: 'rain',
  farEast: 'sun',
  temp: 'freezing',
};

export const LAKE_WORLDS: readonly LakeWorld[] = (['west', 'east'] as const).flatMap((wind) =>
  SKIES.flatMap((farWest) =>
    SKIES.flatMap((nearWest) =>
      SKIES.flatMap((nearEast) =>
        SKIES.flatMap((farEast) =>
          (['freezing', 'warm'] as const).map((temp) => ({
            wind,
            farWest,
            nearWest,
            nearEast,
            farEast,
            temp,
          })),
        ),
      ),
    ),
  ),
);

export function upwindIslands(w: LakeWorld): readonly [LakeIsland, LakeIsland] {
  return w.wind === 'west' ? ['nearWest', 'farWest'] : ['nearEast', 'farEast'];
}

export function wetter(sky: Sky): Sky {
  return sky === 'sun' ? 'cloud' : 'rain';
}

export function forecast2(w: LakeWorld): WeatherPair {
  const [near, far] = upwindIslands(w);
  return [weatherOf(w[near], w.temp), weatherOf(wetter(w[far]), w.temp)];
}

const pairKey = ([first, second]: WeatherPair): PairKey => `${first}/${second}`;
const outcomes = LAKE_WORLDS.map((world) => ({ world, pair: pairKey(forecast2(world)) }));

export function possible2(c: LakeWorld, open: readonly LakeClue[]): Set<PairKey> {
  const pairs = new Set<PairKey>();
  for (const { world, pair } of outcomes) {
    if (open.every((clue) => c[clue] === world[clue])) pairs.add(pair);
  }
  return pairs;
}

function dayOf(pairs: ReadonlySet<PairKey>, day: Day): Set<Weather> {
  const weathers = new Set<Weather>();
  for (const pair of pairs) weathers.add((pair.split('/') as [Weather, Weather])[day]);
  return weathers;
}

export const day1Of = (pairs: ReadonlySet<PairKey>): Set<Weather> => dayOf(pairs, 0);
export const day2Of = (pairs: ReadonlySet<PairKey>): Set<Weather> => dayOf(pairs, 1);

export function lakeOrder(c: LakeWorld): LakeClue[] {
  const [near, far] = upwindIslands(c);
  const [otherNear, otherFar] = upwindIslands({ ...c, wind: c.wind === 'west' ? 'east' : 'west' });
  return ['wind', near, far, 'temp', otherNear, otherFar];
}

const fourFlapSets = subsets(LAKE_BUDGET, LAKE_CLUES);
export function lakeClue(c: LakeWorld, open: readonly LakeClue[]) {
  return budgetStep(
    lakeOrder(c),
    () => fourFlapSets.filter((flaps) => possible2(c, flaps).size === 1),
    () => possible2(c, open).size === 1,
    open,
    LAKE_BUDGET,
  );
}

export type LakeReason = { kind: 'clue'; day: Day; by: LakeClue } | { kind: 'lake' } | { kind: 'shared' };

export type LakeVerdict =
  { kind: 'right' } | { kind: 'not-yet'; settled: Day | null } | { kind: 'ruled-out'; reason: LakeReason };

function exclusion(
  c: LakeWorld,
  open: readonly LakeClue[],
  pair: WeatherPair,
  first: ReadonlySet<Weather>,
  second: ReadonlySet<Weather>,
): LakeReason {
  if (first.has(pair[0]) && second.has(pair[1])) return { kind: 'shared' };
  const day = first.has(pair[0]) ? 1 : 0;
  if (day === 1 && pair[1] === 'sunny') return { kind: 'lake' };
  const seen: LakeClue[] = [];
  for (const by of lakeOrder(c)) {
    if (!open.includes(by)) continue;
    seen.push(by);
    if (!dayOf(possible2(c, seen), day).has(pair[day])) return { kind: 'clue', day, by };
  }
  throw new Error('An excluded weather must be ruled out by a flap or the lake rule');
}

export function ruledOut2(c: LakeWorld, open: readonly LakeClue[], pair: WeatherPair): LakeReason | null {
  const left = possible2(c, open);
  return left.has(pairKey(pair)) ? null : exclusion(c, open, pair, day1Of(left), day2Of(left));
}

export function check2(c: LakeWorld, open: readonly LakeClue[], pair: WeatherPair): LakeVerdict {
  const left = possible2(c, open);
  const first = day1Of(left);
  const second = day2Of(left);
  if (!left.has(pairKey(pair))) return { kind: 'ruled-out', reason: exclusion(c, open, pair, first, second) };
  if (left.size === 1) return { kind: 'right' };
  return { kind: 'not-yet', settled: first.size === 1 ? 0 : second.size === 1 ? 1 : null };
}

export function hasThreeFlapAnswer(c: LakeWorld): boolean {
  const [near, far] = upwindIslands(c);
  return c[near] !== 'rain' && c[far] === 'sun';
}

const threeFlapWorlds = LAKE_WORLDS.filter(hasThreeFlapAnswer);

export function makeLakeCase(rng: Rng, authored: boolean, h: History): { c: LakeWorld; next: History } {
  const c = { ...(authored ? LAKE_AUTHORED : rng.pick(h.sinceMatch >= 2 ? threeFlapWorlds : LAKE_WORLDS)) };
  return { c, next: { ...h, sinceMatch: hasThreeFlapAnswer(c) ? 0 : h.sinceMatch + 1 } };
}
