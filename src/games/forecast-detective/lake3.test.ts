import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  LAKE3_AUTHORED,
  LAKE3_CLUES,
  LAKE3_WORLDS,
  LAKE_AUTHORED,
  LAKE_WORLDS,
  check2,
  check3,
  dayOf3,
  forecast2,
  forecast3,
  hasFourFlapAnswer,
  lake3Clue,
  lake3Order,
  lakeClue,
  lakeOrder,
  makeLake3Case,
  possible2,
  possible3,
  ruledOut3,
  tripleKey,
  upwind3,
  type Lake3Clue,
  type Lake3World,
  type TripleKey,
  type WeatherTriple,
} from './lake';
import { WEATHERS, freshHistory, type Weather } from './logic';

const subsets = <T>(xs: readonly T[], max: number): T[][] =>
  xs
    .reduce<T[][]>((acc, x) => [...acc, ...acc.map((set) => [...set, x])], [[]])
    .filter((s) => s.length <= max);
const OPEN5 = subsets(LAKE3_CLUES, 5);
const OPEN4 = OPEN5.filter((s) => s.length <= 4);
const TRIPLES: WeatherTriple[] = WEATHERS.flatMap((a) =>
  WEATHERS.flatMap((b) => WEATHERS.map((c): WeatherTriple => [a, b, c])),
);
const DAYS = [0, 1, 2] as const;
const sorted = (open: readonly Lake3Clue[]) => LAKE3_CLUES.filter((k) => open.includes(k));
const openKey = (open: readonly Lake3Clue[]) => sorted(open).join('/');
const valuesOf = (c: Lake3World, open: readonly Lake3Clue[]) =>
  sorted(open)
    .map((k) => c[k])
    .join('/');

// Independent forecast straight from the definition.
function expected3(c: Lake3World): WeatherTriple {
  const wet = c.temp === 'warm' ? 'rainy' : 'snowy';
  const [near, far, outer] =
    c.wind === 'west' ? [c.nearWest, c.farWest, c.outerWest] : [c.nearEast, c.farEast, c.outerEast];
  return [
    near === 'sun' ? 'sunny' : near === 'cloud' ? 'cloudy' : wet,
    far === 'sun' ? 'cloudy' : wet,
    outer === 'sun' ? 'cloudy' : wet,
  ];
}

// Oracle: for each open set, the triples still possible for each visible clue-value combination.
const ORACLE = new Map(
  OPEN5.map((open) => {
    const groups = new Map<string, Set<TripleKey>>();
    for (const w of LAKE3_WORLDS) {
      const v = valuesOf(w, open);
      const g = groups.get(v) ?? new Set<TripleKey>();
      g.add(tripleKey(expected3(w)));
      groups.set(v, g);
    }
    return [openKey(open), groups];
  }),
);
const left = (c: Lake3World, open: readonly Lake3Clue[]) =>
  ORACLE.get(openKey(open))!.get(valuesOf(c, open))!;
const days = (set: ReadonlySet<TripleKey>) => DAYS.map((d) => new Set(dayOf3(set, d)));

// Deterministic spread of worlds (possible3 scans all 2,916 worlds per call, so full sweeps are sampled).
function sample(n: number, seed: number): Lake3World[] {
  const rng = new Rng(seed);
  return Array.from({ length: n }, () => rng.pick(LAKE3_WORLDS));
}

const FOUR_FIXTURE: Lake3World = {
  wind: 'west',
  outerWest: 'sun',
  farWest: 'sun',
  nearWest: 'cloud',
  nearEast: 'rain',
  farEast: 'rain',
  outerEast: 'cloud',
  temp: 'warm',
};

describe('Lantern Lake third day: worlds', () => {
  it('has 2,916 distinct worlds, the noticeboard order and the three-day forecast', () => {
    expect(LAKE3_CLUES).toEqual([
      'wind',
      'outerWest',
      'farWest',
      'nearWest',
      'nearEast',
      'farEast',
      'outerEast',
      'temp',
    ]);
    expect(LAKE3_WORLDS).toHaveLength(2916);
    expect(new Set(LAKE3_WORLDS.map((w) => valuesOf(w, LAKE3_CLUES))).size).toBe(2916);
    for (const w of LAKE3_WORLDS) expect(forecast3(w)).toEqual(expected3(w));
    expect(lake3Order({ wind: 'east' })).toEqual([
      'wind',
      'nearEast',
      'farEast',
      'outerEast',
      'temp',
      'nearWest',
      'farWest',
      'outerWest',
    ]);
    expect(lake3Order({ wind: 'west' })).toEqual([
      'wind',
      'nearWest',
      'farWest',
      'outerWest',
      'temp',
      'nearEast',
      'farEast',
      'outerEast',
    ]);
  });

  it('needs at least four flaps; the four are the wind and three upwind postcards; deciding counts match', () => {
    const route = (w: Lake3World): Lake3Clue[] => ['wind', ...upwind3(w), 'temp'];
    let fours = 0;
    const fiveCounts = new Map<number, number>();
    for (const w of LAKE3_WORLDS) {
      const deciding = OPEN5.filter((open) => left(w, open).size === 1);
      expect(deciding.some((s) => s.length <= 3)).toBe(false);
      const four = deciding.filter((s) => s.length === 4);
      const fives = deciding.filter((s) => s.length === 5);
      expect(fives.map(openKey)).toContain(openKey(route(w)));
      if (four.length) {
        fours++;
        expect(hasFourFlapAnswer(w)).toBe(true);
        expect(w[upwind3(w)[0]]).not.toBe('rain');
        expect(w[upwind3(w)[1]]).toBe('sun');
        expect(w[upwind3(w)[2]]).toBe('sun');
        expect(four.map(openKey)).toEqual([openKey(['wind', ...upwind3(w)])]);
      } else {
        expect(hasFourFlapAnswer(w)).toBe(false);
      }
      fiveCounts.set(fives.length, (fiveCounts.get(fives.length) ?? 0) + 1);
    }
    expect(fours).toBe(216);
    expect(LAKE3_WORLDS.filter(hasFourFlapAnswer)).toHaveLength(216);
    expect(fiveCounts).toEqual(
      new Map([
        [1, 2700],
        [4, 216],
      ]),
    );
  });

  it('possible3 and dayOf3 agree with the oracle', () => {
    for (const w of [LAKE3_AUTHORED, ...sample(6, 7)]) {
      for (const open of OPEN4.filter((_, i) => i % 3 === 0)) {
        const got = possible3(w, open);
        expect(got).toEqual(left(w, open));
        expect(possible3(w, [...open].reverse())).toEqual(got);
        DAYS.forEach((d) => expect(dayOf3(got, d)).toEqual(days(got)[d]));
      }
    }
  });

  it('has exactly 22 day triples; later days are never sunny and rain never meets snow', () => {
    const all = new Set(LAKE3_WORLDS.map((w) => tripleKey(forecast3(w))));
    expect(all.size).toBe(22);
    for (const k of all) {
      const [a, b, c] = k.split('/') as Weather[];
      expect(b).not.toBe('sunny');
      expect(c).not.toBe('sunny');
      const set = new Set([a, b, c]);
      expect(set.has('rainy') && set.has('snowy')).toBe(false);
    }
  });

  it('leaves level 6 unchanged', () => {
    expect(LAKE_WORLDS).toHaveLength(324);
    expect(forecast2(LAKE_AUTHORED)).toEqual(['sunny', 'snowy']);
    expect(possible2(LAKE_AUTHORED, ['wind', 'nearWest', 'farWest', 'temp'])).toEqual(
      new Set(['sunny/snowy']),
    );
    expect(lakeOrder(LAKE_AUTHORED)).toEqual(['wind', 'nearWest', 'farWest', 'temp', 'nearEast', 'farEast']);
    expect(lakeClue(LAKE_AUTHORED, ['nearEast'])).toEqual({ next: 'wind', close: ['nearEast'] });
    expect(check2(LAKE_AUTHORED, [], ['sunny', 'sunny'])).toEqual({
      kind: 'ruled-out',
      reason: { kind: 'lake' },
    });
    expect(check2(LAKE_AUTHORED, ['wind', 'nearWest', 'farWest', 'temp'], ['sunny', 'snowy'])).toEqual({
      kind: 'right',
    });
  });
});

describe('Lantern Lake third day: authored case and fixture', () => {
  const c = LAKE3_AUTHORED;
  const set = (...ks: string[]) => new Set(ks);

  it('matches the authored table row for row', () => {
    expect(c).toEqual({
      wind: 'east',
      outerWest: 'sun',
      farWest: 'rain',
      nearWest: 'cloud',
      nearEast: 'cloud',
      farEast: 'sun',
      outerEast: 'cloud',
      temp: 'freezing',
    });
    expect(forecast3(c)).toEqual(['cloudy', 'cloudy', 'snowy']);
    // The thermometer alone rules out one of rain or snow on every day (12 left); every other flap alone leaves all 22.
    for (const clue of LAKE3_CLUES) expect(possible3(c, [clue]).size).toBe(clue === 'temp' ? 12 : 22);

    const windBell = possible3(c, ['wind', 'nearEast']);
    expect(windBell.size).toBe(7);
    expect(dayOf3(windBell, 0)).toEqual(new Set(['cloudy']));

    const wbo = possible3(c, ['wind', 'nearEast', 'farEast']);
    expect(wbo).toEqual(set('cloudy/cloudy/cloudy', 'cloudy/cloudy/rainy', 'cloudy/cloudy/snowy'));

    expect(possible3(c, ['wind', 'nearEast', 'farEast', 'outerEast'])).toEqual(
      set('cloudy/cloudy/rainy', 'cloudy/cloudy/snowy'),
    );
    expect(possible3(c, ['wind', 'nearEast', 'farEast', 'temp'])).toEqual(
      set('cloudy/cloudy/cloudy', 'cloudy/cloudy/snowy'),
    );

    const bgt = possible3(c, ['wind', 'nearEast', 'outerEast', 'temp']);
    expect(dayOf3(bgt, 0)).toEqual(new Set(['cloudy']));
    expect(dayOf3(bgt, 1)).toEqual(new Set(['cloudy', 'snowy']));
    expect(dayOf3(bgt, 2)).toEqual(new Set(['snowy']));

    const ogt = possible3(c, ['wind', 'farEast', 'outerEast', 'temp']);
    expect(dayOf3(ogt, 0)).toEqual(new Set(['sunny', 'cloudy', 'snowy']));
    expect(dayOf3(ogt, 1)).toEqual(new Set(['cloudy']));
    expect(dayOf3(ogt, 2)).toEqual(new Set(['snowy']));
    expect(ogt.size).toBeGreaterThan(1);

    const five: Lake3Clue[] = ['wind', 'nearEast', 'farEast', 'outerEast', 'temp'];
    expect(possible3(c, five)).toEqual(set('cloudy/cloudy/snowy'));
    for (const open of OPEN5) {
      if (open.some((k) => ['outerWest', 'farWest', 'nearWest'].includes(k)))
        expect(possible3(c, open).size).toBeGreaterThan(1);
    }
    expect(OPEN5.filter((open) => possible3(c, open).size === 1).map(openKey)).toEqual([openKey(five)]);
  });

  it('matches the four-flap fixture', () => {
    const f = FOUR_FIXTURE;
    expect(forecast3(f)).toEqual(['cloudy', 'cloudy', 'cloudy']);
    expect(hasFourFlapAnswer(f)).toBe(true);
    const four: Lake3Clue[] = ['wind', 'outerWest', 'farWest', 'nearWest'];
    const want = [four, ...(['temp', 'nearEast', 'farEast', 'outerEast'] as const).map((k) => [...four, k])];
    expect(new Set(OPEN5.filter((open) => possible3(f, open).size === 1).map(openKey))).toEqual(
      new Set(want.map(openKey)),
    );
    expect(hasFourFlapAnswer(c)).toBe(false);
  });
});

describe('Lantern Lake third day: the Check', () => {
  type R = NonNullable<ReturnType<typeof ruledOut3>>;
  // The reason, written from the definition: tomorrow first, then the later days, then shared.
  function expectedReason(
    c: Lake3World,
    open: readonly Lake3Clue[],
    triple: WeatherTriple,
    set: ReadonlySet<TripleKey>,
  ): R {
    const ds = days(set);
    const day = DAYS.find((d) => !ds[d].has(triple[d]));
    if (day === undefined) return { kind: 'shared' };
    if (day > 0 && triple[day] === 'sunny') return { kind: 'lake', day: day as 1 | 2 };
    const order = lake3Order(c).filter((k) => open.includes(k));
    const by = order.find((_, i) => !days(left(c, order.slice(0, i + 1)))[day].has(triple[day]));
    if (!by) throw new Error('no ruling clue');
    return { kind: 'clue', day, by };
  }

  it('is total and classifies every triple with the first applicable reason, across open sets of up to five', () => {
    const counts = new Map<string, number>();
    const notYetShapes = new Set<string>();
    // Each check recomputes possible3 over all worlds, so sample: the authored case, the fixture
    // and a few seeded worlds, with every open set of up to two flaps and every third larger set.
    const worlds = [LAKE3_AUTHORED, FOUR_FIXTURE, ...sample(4, 11)];
    const opens = OPEN5.filter((s, i) => s.length <= 2 || i % 3 === 0);
    for (const c of worlds) {
      for (const open of opens) {
        const set = left(c, open);
        for (const triple of TRIPLES) {
          const reason = ruledOut3(c, open, triple);
          const verdict = check3(c, open, triple);
          let category: string;
          if (set.has(tripleKey(triple))) {
            expect(reason).toBeNull();
            if (set.size === 1) {
              expect(verdict).toEqual({ kind: 'right' });
              category = 'right';
            } else {
              const settled = DAYS.filter((d) => days(set)[d].size === 1);
              expect(verdict).toEqual({ kind: 'not-yet', settled });
              notYetShapes.add(settled.join());
              category = 'not-yet';
            }
          } else {
            const want = expectedReason(c, open, triple, set);
            expect(reason).toEqual(want);
            expect(verdict).toEqual({ kind: 'ruled-out', reason: want });
            category = `${want.kind}:${'day' in want ? want.day : ''}`;
          }
          counts.set(category, (counts.get(category) ?? 0) + 1);
        }
      }
    }
    for (const category of [
      'right',
      'not-yet',
      'clue:0',
      'clue:1',
      'clue:2',
      'lake:1',
      'lake:2',
      'shared:',
    ]) {
      expect(counts.get(category), category).toBeGreaterThan(0);
    }
    // Every mix of settled and open days, never all three settled while still not-yet.
    expect(notYetShapes).toEqual(new Set(['', '0', '1', '2', '0,1', '0,2', '1,2']));
  });

  it('names exactly the settled days on the authored case', () => {
    const c = LAKE3_AUTHORED;
    expect(check3(c, ['wind', 'nearEast', 'farEast', 'temp'], ['cloudy', 'cloudy', 'snowy'])).toEqual({
      kind: 'not-yet',
      settled: [0, 1],
    });
    expect(check3(c, ['wind', 'nearEast', 'outerEast', 'temp'], ['cloudy', 'cloudy', 'snowy'])).toEqual({
      kind: 'not-yet',
      settled: [0, 2],
    });
    expect(
      check3(c, ['wind', 'nearEast', 'farEast', 'outerEast', 'temp'], ['cloudy', 'cloudy', 'snowy']),
    ).toEqual({ kind: 'right' });
    expect(check3(c, [], ['cloudy', 'sunny', 'snowy'])).toEqual({
      kind: 'ruled-out',
      reason: { kind: 'lake', day: 1 },
    });
  });
});

describe('Lantern Lake third day: hints', () => {
  // possible3 scans all worlds, so: every world for open sets of up to one flap, a seeded sample of
  // worlds for sets of two to four flaps (every such set is still tried for each sampled world).
  it('decides within five hints, never opens a sixth flap, and restarts close only the other side', () => {
    const cases: [Lake3World, Lake3Clue[]][] = [];
    const small = OPEN4.filter((s) => s.length <= 1);
    const big = OPEN4.filter((s) => s.length >= 2);
    for (const w of sample(40, 3)) for (const s of small) cases.push([w, s]);
    for (const w of [LAKE3_AUTHORED, ...sample(45, 5), ...LAKE3_WORLDS.filter(hasFourFlapAnswer).slice(0, 5)])
      for (const s of big) cases.push([w, s]);

    for (const [c, start] of cases) {
      const mine = ['wind', ...upwind3(c), 'temp'] as const;
      const tail = (open: readonly Lake3Clue[]) => left(c, open).size === 1;
      let open = [...start];
      let steps = 0;
      while (!tail(open)) {
        const hint = lake3Clue(c, open);
        if (!hint) throw new Error(`No hint for ${JSON.stringify(c)} with ${open.join(',')}`);
        expect(open).not.toContain(hint.next);
        for (const k of hint.close) {
          expect(open).toContain(k);
          expect(mine as readonly string[]).not.toContain(k);
        }
        expect(hint.close.length).toBeLessThanOrEqual(3);
        open = [...open.filter((k) => !hint.close.includes(k)), hint.next];
        expect(open.length).toBeLessThanOrEqual(5);
        steps++;
        expect(steps).toBeLessThanOrEqual(5);
      }
      expect(lake3Clue(c, open)).toBeNull();
      expect(left(c, open)).toEqual(new Set([tripleKey(forecast3(c))]));
    }
  });
});

describe('Lantern Lake third day: rounds', () => {
  it('opens on the authored case and keeps a four-flap world in every stretch of three', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = new Rng(seed);
      const replay = new Rng(seed);
      const first = makeLake3Case(rng, true, freshHistory());
      expect(first.c).toEqual(LAKE3_AUTHORED);
      expect(makeLake3Case(replay, true, freshHistory())).toEqual(first);
      let history = first.next;
      let since = 1;
      for (let round = 0; round < 9; round++) {
        const { c, next } = makeLake3Case(rng, false, history);
        expect(makeLake3Case(replay, false, history)).toEqual({ c, next });
        expect(LAKE3_WORLDS).toContainEqual(c);
        since = hasFourFlapAnswer(c) ? 0 : since + 1;
        expect(since).toBeLessThan(3);
        expect(next.sinceMatch).toBe(since);
        history = next;
      }
    }
  });
});
