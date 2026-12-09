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
export const LAKE_ISLAND: Record<Lake3Island, string> = {
  outerWest: 'Fern Isle',
  outerEast: 'Gull Isle',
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

// ---- level 7: a third day, with an outer island on each side ----

/** Level 7's six islands in map order, west to east. */
export const LAKE3_ISLANDS = [
  'outerWest',
  'farWest',
  'nearWest',
  'nearEast',
  'farEast',
  'outerEast',
] as const;
export type Lake3Island = (typeof LAKE3_ISLANDS)[number];
export const LAKE3_CLUES = ['wind', ...LAKE3_ISLANDS, 'temp'] as const;
export type Lake3Clue = (typeof LAKE3_CLUES)[number];
export const LAKE3_BUDGET = 5;

export interface Lake3World extends LakeWorld {
  outerWest: Sky;
  outerEast: Sky;
}

export type Day3 = 0 | 1 | 2;
export type WeatherTriple = readonly [Weather, Weather, Weather];
export type TripleKey = `${Weather}/${Weather}/${Weather}`;

/** Wind from the east: Bell Isle's cloud, Owl Isle's sun one step wetter, Gull Isle's cloud as rain, frozen to snow. */
export const LAKE3_AUTHORED: Lake3World = {
  wind: 'east',
  outerWest: 'sun',
  farWest: 'rain',
  nearWest: 'cloud',
  nearEast: 'cloud',
  farEast: 'sun',
  outerEast: 'cloud',
  temp: 'freezing',
};

export const LAKE3_WORLDS: readonly Lake3World[] = LAKE_WORLDS.flatMap((w) =>
  SKIES.flatMap((outerWest) => SKIES.map((outerEast) => ({ ...w, outerWest, outerEast }))),
);

/** The wind's side, from the town outward: near, far, outer. */
export function upwind3(w: Pick<LakeWorld, 'wind'>): readonly [Lake3Island, Lake3Island, Lake3Island] {
  return w.wind === 'west' ? ['nearWest', 'farWest', 'outerWest'] : ['nearEast', 'farEast', 'outerEast'];
}

/** Tomorrow the near sky; the day after and the third day the far and outer skies, one lake crossing wetter. */
export function forecast3(w: Lake3World): WeatherTriple {
  const [near, far, outer] = upwind3(w);
  return [weatherOf(w[near], w.temp), weatherOf(wetter(w[far]), w.temp), weatherOf(wetter(w[outer]), w.temp)];
}

export const tripleKey = ([a, b, c]: WeatherTriple): TripleKey => `${a}/${b}/${c}`;
const outcomes3 = LAKE3_WORLDS.map((world) => ({ world, triple: tripleKey(forecast3(world)) }));

export function possible3(c: Lake3World, open: readonly Lake3Clue[]): Set<TripleKey> {
  const triples = new Set<TripleKey>();
  for (const { world, triple } of outcomes3) {
    if (open.every((clue) => c[clue] === world[clue])) triples.add(triple);
  }
  return triples;
}

/** The weathers still possible on one day. */
export function dayOf3(triples: ReadonlySet<TripleKey>, day: Day3): Set<Weather> {
  const weathers = new Set<Weather>();
  for (const triple of triples) weathers.add((triple.split('/') as Weather[])[day]);
  return weathers;
}

export function lake3Order(c: Pick<LakeWorld, 'wind'>): Lake3Clue[] {
  const mine = upwind3(c);
  const other = upwind3({ wind: c.wind === 'west' ? 'east' : 'west' });
  return ['wind', ...mine, 'temp', ...other];
}

const fiveFlapSets = subsets(LAKE3_BUDGET, LAKE3_CLUES);
const decidingFives = new Map<string, Lake3Clue[][]>();
function decidingFivesOf(c: Lake3World): Lake3Clue[][] {
  const id = LAKE3_CLUES.map((k) => c[k]).join();
  let sets = decidingFives.get(id);
  if (!sets) {
    sets = fiveFlapSets.filter((flaps) => possible3(c, flaps).size === 1);
    decidingFives.set(id, sets);
  }
  return sets;
}

export function lake3Clue(c: Lake3World, open: readonly Lake3Clue[]) {
  return budgetStep(
    lake3Order(c),
    () => decidingFivesOf(c),
    () => possible3(c, open).size === 1,
    open,
    LAKE3_BUDGET,
  );
}

export type Lake3Reason =
  { kind: 'clue'; day: Day3; by: Lake3Clue } | { kind: 'lake'; day: 1 | 2 } | { kind: 'shared' };

export type Lake3Verdict =
  { kind: 'right' } | { kind: 'not-yet'; settled: Day3[] } | { kind: 'ruled-out'; reason: Lake3Reason };

const DAYS3 = [0, 1, 2] as const;

function exclusion3(
  c: Lake3World,
  open: readonly Lake3Clue[],
  triple: WeatherTriple,
  left: ReadonlySet<TripleKey>,
) {
  const day = DAYS3.find((d) => !dayOf3(left, d).has(triple[d]));
  if (day === undefined) return { kind: 'shared' } as const;
  if (day > 0 && triple[day] === 'sunny') return { kind: 'lake', day: day as 1 | 2 } as const;
  const seen: Lake3Clue[] = [];
  for (const by of lake3Order(c)) {
    if (!open.includes(by)) continue;
    seen.push(by);
    if (!dayOf3(possible3(c, seen), day).has(triple[day])) return { kind: 'clue', day, by } as const;
  }
  throw new Error('An excluded weather must be ruled out by a flap or the lake rule');
}

export function ruledOut3(
  c: Lake3World,
  open: readonly Lake3Clue[],
  triple: WeatherTriple,
): Lake3Reason | null {
  const left = possible3(c, open);
  return left.has(tripleKey(triple)) ? null : exclusion3(c, open, triple, left);
}

export function check3(c: Lake3World, open: readonly Lake3Clue[], triple: WeatherTriple): Lake3Verdict {
  const left = possible3(c, open);
  if (!left.has(tripleKey(triple))) return { kind: 'ruled-out', reason: exclusion3(c, open, triple, left) };
  if (left.size === 1) return { kind: 'right' };
  return { kind: 'not-yet', settled: DAYS3.filter((d) => dayOf3(left, d).size === 1) };
}

/** Four flaps (the wind and its three postcards) decide when no day can bring rain. */
export function hasFourFlapAnswer(c: Lake3World): boolean {
  const [near, far, outer] = upwind3(c);
  return c[near] !== 'rain' && c[far] === 'sun' && c[outer] === 'sun';
}

const fourFlapWorlds = LAKE3_WORLDS.filter(hasFourFlapAnswer);

export function makeLake3Case(rng: Rng, authored: boolean, h: History): { c: Lake3World; next: History } {
  const c = { ...(authored ? LAKE3_AUTHORED : rng.pick(h.sinceMatch >= 2 ? fourFlapWorlds : LAKE3_WORLDS)) };
  return { c, next: { ...h, sinceMatch: hasFourFlapAnswer(c) ? 0 : h.sinceMatch + 1 } };
}

// ---- level 8: the wind turns overnight ----

export type LakeSide = LakeWorld['wind'];
/** Level 6's world plus tomorrow night's wind (`wind` stays tonight's). */
export interface TurnWorld extends LakeWorld {
  turn: LakeSide;
}
/** The two vanes first, then the four postcards in map order and the thermometer. */
export const TURN_CLUES = ['wind', 'turn', ...LAKE_ISLANDS, 'temp'] as const;
export type TurnClue = (typeof TURN_CLUES)[number];
export const TURN_BUDGET = 5;

/** Tonight from the west, tomorrow night from the east: Reed Isle's cloud, then Owl Isle's cloud as rain. */
export const TURN_AUTHORED: TurnWorld = {
  wind: 'west',
  turn: 'east',
  farWest: 'sun',
  nearWest: 'cloud',
  nearEast: 'rain',
  farEast: 'cloud',
  temp: 'warm',
};

export const TURN_WORLDS: readonly TurnWorld[] = LAKE_WORLDS.flatMap((w) =>
  (['west', 'east'] as const).map((turn) => ({ ...w, turn })),
);

const nearOf = (side: LakeSide): LakeIsland => (side === 'west' ? 'nearWest' : 'nearEast');
const farOf = (side: LakeSide): LakeIsland => (side === 'west' ? 'farWest' : 'farEast');

/** The island each day reads: tonight's near island, then tomorrow night's far island. */
export function turnIslands(w: Pick<TurnWorld, 'wind' | 'turn'>): readonly [LakeIsland, LakeIsland] {
  return [nearOf(w.wind), farOf(w.turn)];
}

export function forecastTurn(w: TurnWorld): WeatherPair {
  const [near, far] = turnIslands(w);
  return [weatherOf(w[near], w.temp), weatherOf(wetter(w[far]), w.temp)];
}

const outcomesTurn = TURN_WORLDS.map((world) => ({ world, pair: pairKey(forecastTurn(world)) }));

export function possibleTurn(c: TurnWorld, open: readonly TurnClue[]): Set<PairKey> {
  const pairs = new Set<PairKey>();
  for (const { world, pair } of outcomesTurn) {
    if (open.every((clue) => c[clue] === world[clue])) pairs.add(pair);
  }
  return pairs;
}

/** Both vanes, the two postcards they name, the thermometer, then the other two postcards in map order. */
export function turnOrder(c: Pick<TurnWorld, 'wind' | 'turn'>): TurnClue[] {
  const [near, far] = turnIslands(c);
  const rest = LAKE_ISLANDS.filter((k) => k !== near && k !== far);
  return ['wind', 'turn', near, far, 'temp', ...rest];
}

const turnFiveSets = subsets(TURN_BUDGET, TURN_CLUES);
const turnFives = new Map<string, TurnClue[][]>();
/** Every five-flap set that decides both days in this world. */
export function decidingTurnFives(c: TurnWorld): TurnClue[][] {
  const id = TURN_CLUES.map((k) => c[k]).join();
  let sets = turnFives.get(id);
  if (!sets) {
    sets = turnFiveSets.filter((flaps) => possibleTurn(c, flaps).size === 1);
    turnFives.set(id, sets);
  }
  return sets;
}

export function turnClue(c: TurnWorld, open: readonly TurnClue[]) {
  return budgetStep(
    turnOrder(c),
    () => decidingTurnFives(c),
    () => possibleTurn(c, open).size === 1,
    open,
    TURN_BUDGET,
  );
}

/** `shared` here is only ever the one thermometer: rainy one day and snowy the other. */
export type TurnReason = { kind: 'clue'; day: Day; by: TurnClue } | { kind: 'lake' } | { kind: 'shared' };
export type TurnVerdict =
  { kind: 'right' } | { kind: 'not-yet'; settled: Day | null } | { kind: 'ruled-out'; reason: TurnReason };

function exclusionTurn(
  c: TurnWorld,
  open: readonly TurnClue[],
  pair: WeatherPair,
  left: ReadonlySet<PairKey>,
): TurnReason {
  const first = day1Of(left);
  const second = day2Of(left);
  if (first.has(pair[0]) && second.has(pair[1])) return { kind: 'shared' };
  const day = first.has(pair[0]) ? 1 : 0;
  if (day === 1 && pair[1] === 'sunny') return { kind: 'lake' };
  const seen: TurnClue[] = [];
  for (const by of turnOrder(c)) {
    if (!open.includes(by)) continue;
    seen.push(by);
    if (!dayOf(possibleTurn(c, seen), day).has(pair[day])) return { kind: 'clue', day, by };
  }
  throw new Error('An excluded weather must be ruled out by a flap or the lake rule');
}

export function ruledOutTurn(c: TurnWorld, open: readonly TurnClue[], pair: WeatherPair): TurnReason | null {
  const left = possibleTurn(c, open);
  return left.has(pairKey(pair)) ? null : exclusionTurn(c, open, pair, left);
}

export function checkTurn(c: TurnWorld, open: readonly TurnClue[], pair: WeatherPair): TurnVerdict {
  const left = possibleTurn(c, open);
  if (!left.has(pairKey(pair))) return { kind: 'ruled-out', reason: exclusionTurn(c, open, pair, left) };
  if (left.size === 1) return { kind: 'right' };
  const first = day1Of(left);
  const second = day2Of(left);
  return { kind: 'not-yet', settled: first.size === 1 ? 0 : second.size === 1 ? 1 : null };
}

/** Four flaps (both vanes and the two postcards they name) decide when tomorrow can't rain and the day after can't. */
export function hasTurnFourFlaps(c: TurnWorld): boolean {
  const [near, far] = turnIslands(c);
  return c[near] !== 'rain' && c[far] === 'sun';
}
export const turned = (c: TurnWorld): boolean => c.turn !== c.wind;

const turnFourWorlds = TURN_WORLDS.filter(hasTurnFourFlaps);
const turnedWorlds = TURN_WORLDS.filter(turned);
const turnedFourWorlds = turnFourWorlds.filter(turned);

/** A four-flap world at least one round in three, and a turned wind at least one round in two. */
export function makeTurnCase(rng: Rng, authored: boolean, h: History): { c: TurnWorld; next: History } {
  const four = h.sinceMatch >= 2;
  const turn = h.sinceTurn >= 1;
  const pool = four ? (turn ? turnedFourWorlds : turnFourWorlds) : turn ? turnedWorlds : TURN_WORLDS;
  const c = { ...(authored ? TURN_AUTHORED : rng.pick(pool)) };
  return {
    c,
    next: {
      ...h,
      sinceMatch: hasTurnFourFlaps(c) ? 0 : h.sinceMatch + 1,
      sinceTurn: turned(c) ? 0 : h.sinceTurn + 1,
    },
  };
}

// ---- level 9: three days of turning wind ----

/** Level 7's world plus tomorrow night's wind (`turn`) and the third night's (`third`); `wind` stays tonight's. */
export interface Turn3World extends Lake3World {
  turn: LakeSide;
  third: LakeSide;
}
/** Postcards in map order on the top row; the three vanes and the thermometer below. */
export const TURN3_CLUES = ['wind', 'turn', 'third', ...LAKE3_ISLANDS, 'temp'] as const;
export type Turn3Clue = (typeof TURN3_CLUES)[number];
export const TURN3_BUDGET = 7;

/**
 * East, then west, then east again (it turns twice): Bell Isle's cloud, Pine Isle's sun one step wetter, then Gull
 * Isle's cloud as rain, frozen to snow.
 */
export const TURN3_AUTHORED: Turn3World = {
  wind: 'east',
  turn: 'west',
  third: 'east',
  outerWest: 'sun',
  farWest: 'sun',
  nearWest: 'rain',
  nearEast: 'cloud',
  farEast: 'rain',
  outerEast: 'cloud',
  temp: 'freezing',
};

const SIDES = ['west', 'east'] as const;
export const TURN3_WORLDS: readonly Turn3World[] = LAKE3_WORLDS.flatMap((w) =>
  SIDES.flatMap((turn) => SIDES.map((third) => ({ ...w, turn, third }))),
);

const outerOf = (side: LakeSide): Lake3Island => (side === 'west' ? 'outerWest' : 'outerEast');

/** The island each day reads: tonight's near island, tomorrow night's far island, the third night's outer island. */
export function turn3Islands(
  w: Pick<Turn3World, 'wind' | 'turn' | 'third'>,
): readonly [Lake3Island, Lake3Island, Lake3Island] {
  return [nearOf(w.wind), farOf(w.turn), outerOf(w.third)];
}

export function forecastTurn3(w: Turn3World): WeatherTriple {
  const [near, far, outer] = turn3Islands(w);
  return [weatherOf(w[near], w.temp), weatherOf(wetter(w[far]), w.temp), weatherOf(wetter(w[outer]), w.temp)];
}

const TEMPS = ['freezing', 'warm'] as const;
const either = <T>(open: readonly Turn3Clue[], k: Turn3Clue, value: T, all: readonly T[]): readonly T[] =>
  open.includes(k) ? [value] : all;

/**
 * The day triples over the worlds that agree with the open flaps. Only the three winds, the three islands they name
 * and the thermometer shape a forecast, so this walks those (at most 432 combinations) rather than all 11,664 worlds.
 */
export function possibleTurn3(c: Turn3World, open: readonly Turn3Clue[]): Set<TripleKey> {
  const triples = new Set<TripleKey>();
  for (const wind of either(open, 'wind', c.wind, SIDES)) {
    for (const turn of either(open, 'turn', c.turn, SIDES)) {
      for (const third of either(open, 'third', c.third, SIDES)) {
        const [near, far, outer] = turn3Islands({ wind, turn, third });
        for (const temp of either(open, 'temp', c.temp, TEMPS)) {
          for (const a of either(open, near, c[near], SKIES)) {
            for (const b of either(open, far, c[far], SKIES)) {
              for (const d of either(open, outer, c[outer], SKIES)) {
                triples.add(
                  tripleKey([weatherOf(a, temp), weatherOf(wetter(b), temp), weatherOf(wetter(d), temp)]),
                );
              }
            }
          }
        }
      }
    }
  }
  return triples;
}

/** The three vanes, the three postcards they name, the thermometer, then the other three postcards in map order. */
export function turn3Order(c: Pick<Turn3World, 'wind' | 'turn' | 'third'>): Turn3Clue[] {
  const named = turn3Islands(c);
  const rest = LAKE3_ISLANDS.filter((k) => !named.includes(k));
  return ['wind', 'turn', 'third', ...named, 'temp', ...rest];
}

const turn3SevenSets = subsets(TURN3_BUDGET, TURN3_CLUES);
const turn3Sevens = new Map<string, Turn3Clue[][]>();
/** Every seven-flap set that decides all three days in this world. */
export function decidingTurn3Sevens(c: Turn3World): Turn3Clue[][] {
  const id = TURN3_CLUES.map((k) => c[k]).join();
  let sets = turn3Sevens.get(id);
  if (!sets) {
    sets = turn3SevenSets.filter((flaps) => possibleTurn3(c, flaps).size === 1);
    turn3Sevens.set(id, sets);
  }
  return sets;
}

export function turn3Clue(c: Turn3World, open: readonly Turn3Clue[]) {
  return budgetStep(
    turn3Order(c),
    () => decidingTurn3Sevens(c),
    () => possibleTurn3(c, open).size === 1,
    open,
    TURN3_BUDGET,
  );
}

/** `shared` here is only ever the one thermometer: rainy one day and snowy another. */
export type Turn3Reason =
  { kind: 'clue'; day: Day3; by: Turn3Clue } | { kind: 'lake'; day: 1 | 2 } | { kind: 'shared' };
export type Turn3Verdict =
  { kind: 'right' } | { kind: 'not-yet'; settled: Day3[] } | { kind: 'ruled-out'; reason: Turn3Reason };

function exclusionTurn3(
  c: Turn3World,
  open: readonly Turn3Clue[],
  triple: WeatherTriple,
  left: ReadonlySet<TripleKey>,
): Turn3Reason {
  const day = DAYS3.find((d) => !dayOf3(left, d).has(triple[d]));
  if (day === undefined) return { kind: 'shared' };
  if (day > 0 && triple[day] === 'sunny') return { kind: 'lake', day: day as 1 | 2 };
  const seen: Turn3Clue[] = [];
  for (const by of turn3Order(c)) {
    if (!open.includes(by)) continue;
    seen.push(by);
    if (!dayOf3(possibleTurn3(c, seen), day).has(triple[day])) return { kind: 'clue', day, by };
  }
  throw new Error('An excluded weather must be ruled out by a flap or the lake rule');
}

export function ruledOutTurn3(
  c: Turn3World,
  open: readonly Turn3Clue[],
  triple: WeatherTriple,
): Turn3Reason | null {
  const left = possibleTurn3(c, open);
  return left.has(tripleKey(triple)) ? null : exclusionTurn3(c, open, triple, left);
}

export function checkTurn3(c: Turn3World, open: readonly Turn3Clue[], triple: WeatherTriple): Turn3Verdict {
  const left = possibleTurn3(c, open);
  if (!left.has(tripleKey(triple)))
    return { kind: 'ruled-out', reason: exclusionTurn3(c, open, triple, left) };
  if (left.size === 1) return { kind: 'right' };
  return { kind: 'not-yet', settled: DAYS3.filter((d) => dayOf3(left, d).size === 1) };
}

/** Six flaps (the three vanes and the postcards they name) decide when no day can bring rain. */
export function hasTurn3SixFlaps(c: Turn3World): boolean {
  const [near, far, outer] = turn3Islands(c);
  return c[near] !== 'rain' && c[far] === 'sun' && c[outer] === 'sun';
}
/** At level 9 a turn means the third night's wind differs from tomorrow night's. */
export const thirdTurned = (c: Turn3World): boolean => c.third !== c.turn;

const turn3SixWorlds = TURN3_WORLDS.filter(hasTurn3SixFlaps);
const thirdTurnedWorlds = TURN3_WORLDS.filter(thirdTurned);
const thirdTurnedSixWorlds = turn3SixWorlds.filter(thirdTurned);

/** A six-flap world at least one round in three, and a third-night turn at least one round in two. */
export function makeTurn3Case(rng: Rng, authored: boolean, h: History): { c: Turn3World; next: History } {
  const six = h.sinceMatch >= 2;
  const turn = h.sinceTurn >= 1;
  const pool = six ? (turn ? thirdTurnedSixWorlds : turn3SixWorlds) : turn ? thirdTurnedWorlds : TURN3_WORLDS;
  const c = { ...(authored ? TURN3_AUTHORED : rng.pick(pool)) };
  return {
    c,
    next: {
      ...h,
      sinceMatch: hasTurn3SixFlaps(c) ? 0 : h.sinceMatch + 1,
      sinceTurn: thirdTurned(c) ? 0 : h.sinceTurn + 1,
    },
  };
}
