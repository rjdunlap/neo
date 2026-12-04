import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  LAKE_AUTHORED,
  LAKE_CLUES,
  LAKE_WORLDS,
  check2,
  day1Of,
  day2Of,
  forecast2,
  lakeClue,
  lakeOrder,
  makeLakeCase,
  possible2,
  ruledOut2,
  type LakeClue,
  type LakeWorld,
  type WeatherPair,
} from './lake';
import {
  LEVEL3_WORLDS,
  LEVEL4_WORLDS,
  WEATHERS,
  WORLDS3,
  budgetClue,
  clueOrder,
  cluesOf,
  decidingSets,
  freshHistory,
  type ClueId,
  type Weather,
  type World,
} from './logic';

const subsets = <T>(xs: readonly T[]): T[][] =>
  xs.reduce<T[][]>((acc, x) => [...acc, ...acc.map((set) => [...set, x])], [[]]);
const OPEN_SETS = subsets(LAKE_CLUES).filter((open) => open.length <= 4);
const ANSWER_PAIRS: WeatherPair[] = WEATHERS.flatMap((first) => WEATHERS.map((second) => [first, second]));
const key = ([first, second]: WeatherPair): `${Weather}/${Weather}` => `${first}/${second}`;

function upwind(c: LakeWorld): readonly [LakeClue, LakeClue] {
  return c.wind === 'west' ? ['nearWest', 'farWest'] : ['nearEast', 'farEast'];
}

function expectedForecast(c: LakeWorld): WeatherPair {
  const near = c.wind === 'west' ? c.nearWest : c.nearEast;
  const far = c.wind === 'west' ? c.farWest : c.farEast;
  const wet = c.temp === 'warm' ? 'rainy' : 'snowy';
  return [near === 'sun' ? 'sunny' : near === 'cloud' ? 'cloudy' : wet, far === 'sun' ? 'cloudy' : wet];
}

const openKey = (open: readonly LakeClue[]) => LAKE_CLUES.filter((clue) => open.includes(clue)).join('/');
const clueValues = (c: LakeWorld, open: readonly LakeClue[]) =>
  LAKE_CLUES.filter((clue) => open.includes(clue))
    .map((clue) => c[clue])
    .join('/');

// Group worlds by the exact clue values a player can see, then collect all answers in each group.
const EXPECTED = new Map(
  OPEN_SETS.map((open) => {
    const groups = new Map<string, Map<string, WeatherPair>>();
    for (const world of LAKE_WORLDS) {
      const values = clueValues(world, open);
      const group = groups.get(values) ?? new Map();
      const pair = expectedForecast(world);
      group.set(key(pair), pair);
      groups.set(values, group);
    }
    return [openKey(open), groups];
  }),
);

function expectedPairs(c: LakeWorld, open: readonly LakeClue[]): WeatherPair[] {
  return [...EXPECTED.get(openKey(open))!.get(clueValues(c, open))!.values()];
}

describe('Lantern Lake worlds', () => {
  it('has 324 distinct combinations with exactly ten possible forecasts', () => {
    expect(LAKE_CLUES).toEqual(['wind', 'farWest', 'nearWest', 'nearEast', 'farEast', 'temp']);
    expect(LAKE_WORLDS).toHaveLength(324);
    expect(new Set(LAKE_WORLDS.map((world) => clueValues(world, LAKE_CLUES))).size).toBe(324);
    for (const world of LAKE_WORLDS) expect(forecast2(world)).toEqual(expectedForecast(world));
    const allowed = new Set(LAKE_WORLDS.map((world) => key(forecast2(world))));
    expect(allowed.size).toBe(10);
    expect(allowed).not.toContain('rainy/snowy');
    expect(allowed).not.toContain('snowy/rainy');
    expect([...allowed].every((pair) => !pair.endsWith('/sunny'))).toBe(true);
  });

  it('always needs at least three flaps and accepts every deciding three or four', () => {
    const fourCounts = new Map<number, number>();
    let threeWorlds = 0;
    for (const world of LAKE_WORLDS) {
      const [near, far] = upwind(world);
      const threes: LakeClue[][] = [];
      const fours: LakeClue[][] = [];
      for (const open of OPEN_SETS) {
        const pairs = possible2(world, open);
        expect(pairs).toEqual(new Set(expectedPairs(world, open).map(key)));
        if (pairs.size !== 1) continue;
        if (open.length === 3) threes.push(open);
        else if (open.length === 4) fours.push(open);
        else throw new Error(`Only ${open.length} flaps decided for ${JSON.stringify(world)}`);
      }
      expect(threes.map(openKey)).toEqual(
        world[near] !== 'rain' && world[far] === 'sun' ? [openKey(['wind', near, far])] : [],
      );
      if (threes.length) {
        threeWorlds++;
        expect(fours.filter((set) => threes[0].every((clue) => set.includes(clue)))).toHaveLength(3);
      }
      expect(fours.map(openKey)).toContain(openKey(['wind', near, far, 'temp']));
      fourCounts.set(fours.length, (fourCounts.get(fours.length) ?? 0) + 1);
    }
    expect(threeWorlds).toBe(72);
    expect(fourCounts).toEqual(
      new Map([
        [1, 252],
        [3, 64],
        [4, 8],
      ]),
    );
  });

  it('matches every clue row in the authored case and the mirrored three-flap fixture', () => {
    const c = LAKE_AUTHORED;
    expect(c).toEqual({
      wind: 'west',
      farWest: 'cloud',
      nearWest: 'sun',
      nearEast: 'rain',
      farEast: 'sun',
      temp: 'freezing',
    });
    expect(forecast2(c)).toEqual(['sunny', 'snowy']);
    for (const clue of LAKE_CLUES) {
      const count = possible2(c, [clue]).size;
      expect(count).toBeGreaterThanOrEqual(6);
      expect(count).toBeLessThanOrEqual(10);
    }
    const rows: [LakeClue[], string[]][] = [
      [
        ['wind', 'nearWest'],
        ['sunny/cloudy', 'sunny/rainy', 'sunny/snowy'],
      ],
      [
        ['wind', 'nearWest', 'farWest'],
        ['sunny/rainy', 'sunny/snowy'],
      ],
      [
        ['wind', 'nearWest', 'temp'],
        ['sunny/cloudy', 'sunny/snowy'],
      ],
      [
        ['wind', 'farWest', 'temp'],
        ['sunny/snowy', 'cloudy/snowy', 'snowy/snowy'],
      ],
      [['wind', 'nearWest', 'farWest', 'temp'], ['sunny/snowy']],
    ];
    for (const [open, pairs] of rows) {
      expect(possible2(c, open)).toEqual(new Set(pairs));
      expect(possible2(c, [...open].reverse())).toEqual(new Set(pairs));
    }
    for (const open of OPEN_SETS) {
      if (open.includes('nearEast') || open.includes('farEast'))
        expect(possible2(c, open).size).toBeGreaterThan(1);
    }
    expect(lakeClue(c, ['nearEast'])).toEqual({ next: 'wind', close: ['nearEast'] });
    expect(lakeClue(c, ['farEast'])).toEqual({ next: 'wind', close: ['farEast'] });
    expect(lakeClue(c, ['wind', 'nearWest', 'farWest', 'nearEast'])).toEqual({
      next: 'temp',
      close: ['nearEast'],
    });
    const east: LakeWorld = {
      wind: 'east',
      farWest: 'rain',
      nearWest: 'rain',
      nearEast: 'cloud',
      farEast: 'sun',
      temp: 'warm',
    };
    const deciding = OPEN_SETS.filter((open) => possible2(east, open).size === 1).map(openKey);
    const three: LakeClue[] = ['wind', 'nearEast', 'farEast'];
    const eastDeciding: LakeClue[][] = [
      three,
      [...three, 'temp'],
      [...three, 'nearWest'],
      [...three, 'farWest'],
    ];
    expect(new Set(deciding)).toEqual(new Set(eastDeciding.map(openKey)));
    expect(forecast2(east)).toEqual(['cloudy', 'cloudy']);
  });
});

describe('checking a two-day forecast', () => {
  it('classifies all 16 answers in every world and open state, with the first applicable reason', () => {
    const counts = new Map<string, number>();
    for (const c of LAKE_WORLDS) {
      const [near, far] = upwind(c);
      const order = [
        'wind',
        near,
        far,
        'temp',
        ...upwind({ ...c, wind: c.wind === 'east' ? 'west' : 'east' }),
      ] as const;
      expect(lakeOrder(c)).toEqual(order);
      for (const open of OPEN_SETS) {
        const pairs = expectedPairs(c, open);
        const days = [new Set(pairs.map((pair) => pair[0])), new Set(pairs.map((pair) => pair[1]))] as const;
        const possible = possible2(c, open);
        expect(day1Of(possible)).toEqual(days[0]);
        expect(day2Of(possible)).toEqual(days[1]);
        const prefixes = order
          .filter((clue) => open.includes(clue))
          .map((clue, i, clues) => ({
            clue,
            pairs: expectedPairs(c, clues.slice(0, i + 1)),
          }));
        for (const pair of ANSWER_PAIRS) {
          let expected: ReturnType<typeof check2>;
          if (pairs.some((allowed) => key(allowed) === key(pair))) {
            expected =
              pairs.length === 1
                ? { kind: 'right' }
                : { kind: 'not-yet', settled: days[0].size === 1 ? 0 : days[1].size === 1 ? 1 : null };
          } else {
            const day = !days[0].has(pair[0]) ? 0 : !days[1].has(pair[1]) ? 1 : null;
            if (day === null) expected = { kind: 'ruled-out', reason: { kind: 'shared' } };
            else if (day === 1 && pair[1] === 'sunny')
              expected = { kind: 'ruled-out', reason: { kind: 'lake' } };
            else {
              const by = prefixes.find(({ pairs: prefixPairs }) =>
                prefixPairs.every((p) => p[day] !== pair[day]),
              )?.clue;
              if (!by) throw new Error(`No clue eliminates day ${day}: ${key(pair)} with ${open.join(',')}`);
              expected = { kind: 'ruled-out', reason: { kind: 'clue', day, by } };
            }
          }

          const verdict = check2(c, open, pair);
          const reason = expected.kind === 'ruled-out' ? expected.reason : null;
          if (!sameVerdict(verdict, expected) || !sameReason(ruledOut2(c, open, pair), reason)) {
            expect(
              { verdict, reason: ruledOut2(c, open, pair) },
              `${JSON.stringify(c)}: ${open.join(',')} → ${key(pair)}`,
            ).toEqual({ verdict: expected, reason });
          }
          const category =
            expected.kind === 'ruled-out'
              ? expected.reason.kind === 'clue'
                ? `clue:${expected.reason.day}`
                : expected.reason.kind
              : expected.kind === 'not-yet'
                ? `not-yet:${expected.settled}`
                : expected.kind;
          counts.set(category, (counts.get(category) ?? 0) + 1);
        }
      }
    }
    for (const category of [
      'right',
      'not-yet:0',
      'not-yet:1',
      'not-yet:null',
      'clue:0',
      'clue:1',
      'lake',
      'shared',
    ]) {
      expect(counts.get(category), category).toBeGreaterThan(0);
    }
    expect(counts.get('shared')).toBe(6272 + 13936 + 640);
  });

  it('rules out a sunny second day before any flaps and accepts a settled forecast in either order of reveal', () => {
    const c = LAKE_AUTHORED;
    expect(check2(c, [], ['sunny', 'sunny'])).toEqual({ kind: 'ruled-out', reason: { kind: 'lake' } });
    expect(check2(c, ['wind', 'nearWest', 'farWest'], ['sunny', 'snowy'])).toEqual({
      kind: 'not-yet',
      settled: 0,
    });
    expect(check2(c, ['wind', 'farWest', 'temp'], ['sunny', 'snowy'])).toEqual({
      kind: 'not-yet',
      settled: 1,
    });
    expect(check2(c, ['wind', 'nearWest', 'farWest', 'temp'], ['sunny', 'snowy'])).toEqual({ kind: 'right' });
  });
});

function sameReason(a: ReturnType<typeof ruledOut2>, b: ReturnType<typeof ruledOut2>): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind === 'clue' && b.kind === 'clue') return a.day === b.day && a.by === b.by;
  return a.kind === b.kind;
}

function sameVerdict(a: ReturnType<typeof check2>, b: ReturnType<typeof check2>): boolean {
  if (a.kind === 'not-yet' && b.kind === 'not-yet') return a.settled === b.settled;
  if (a.kind === 'ruled-out' && b.kind === 'ruled-out') return sameReason(a.reason, b.reason);
  return a.kind === b.kind;
}

describe('Lantern Lake hints and rounds', () => {
  it('decides from every start with up to three open clues, within four hints and the flap budget', () => {
    for (const c of LAKE_WORLDS) {
      const [near, far] = upwind(c);
      for (const start of OPEN_SETS.filter((open) => open.length <= 3)) {
        let open = [...start];
        for (let step = 0; step < 4 && expectedPairs(c, open).length !== 1; step++) {
          const hint = lakeClue(c, open);
          if (!hint) throw new Error(`No hint for ${JSON.stringify(c)} with ${open.join(',')}`);
          expect(open).not.toContain(hint.next);
          expect(LAKE_CLUES).toContain(hint.next);
          for (const clue of hint.close) {
            expect(open).toContain(clue);
            expect(['wind', near, far, 'temp']).not.toContain(clue);
          }
          open = [...open.filter((clue) => !hint.close.includes(clue)), hint.next];
          expect(open.length).toBeLessThanOrEqual(4);
        }
        expect(expectedPairs(c, open)).toEqual([expectedForecast(c)]);
        expect(lakeClue(c, open)).toBeNull();
      }
    }
  });

  it('uses the authored opener and keeps a solvable three-flap round in every stretch of three', () => {
    const worlds = new Set(LAKE_WORLDS.map((c) => clueValues(c, LAKE_CLUES)));
    for (let seed = 1; seed <= 300; seed++) {
      const rng = new Rng(seed);
      const replay = new Rng(seed);
      const first = makeLakeCase(rng, true, freshHistory());
      expect(first.c).toEqual(LAKE_AUTHORED);
      expect(makeLakeCase(replay, true, freshHistory())).toEqual(first);
      let history = first.next;
      let sinceThree = 1;
      for (let round = 0; round < 9; round++) {
        const { c, next } = makeLakeCase(rng, false, history);
        expect(makeLakeCase(replay, false, history)).toEqual({ c, next });
        expect(worlds.has(clueValues(c, LAKE_CLUES))).toBe(true);
        const route: LakeClue[] = ['wind', ...upwind(c)];
        expect(expectedPairs(c, [...route, 'temp'])).toEqual([expectedForecast(c)]);
        sinceThree = expectedPairs(c, route).length === 1 ? 0 : sinceThree + 1;
        expect(sinceThree).toBeLessThan(3);
        expect(next.sinceMatch).toBe(sinceThree);
        history = next;
      }
    }
  });
});

describe('shared budget hint regression', () => {
  it('preserves the teaching-order route for every open state of levels 3–5', () => {
    const levels: [readonly World[], number][] = [
      [LEVEL3_WORLDS, 2],
      [LEVEL4_WORLDS, 3],
      [WORLDS3, 3],
    ];
    for (const [worlds, budget] of levels) {
      for (const world of worlds) {
        const order = clueOrder(world);
        const route = order.slice(0, budget);
        const sets = decidingSets(world, budget);
        for (const open of subsets(cluesOf(world))) {
          const hint = budgetClue(world, open, budget);
          if (
            open.length >= budget ||
            decidingSets(world, open.length).some((set) => open.every((c) => set.includes(c)))
          ) {
            expect(hint).toBeNull();
            continue;
          }
          const extendsOpen = (set: ClueId[]) => open.every((clue) => set.includes(clue));
          const completion = extendsOpen(route) ? route : sets.find(extendsOpen);
          const close = completion ? [] : open.filter((clue) => !route.includes(clue));
          const next = order.find((clue) => (completion ?? route).includes(clue) && !open.includes(clue));
          expect(hint).toEqual({ next, close });
        }
      }
    }
  });
});
