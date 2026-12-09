import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  AUTHORED,
  LEVELS,
  CLUES,
  CLUES3,
  LEVEL1_WORLDS,
  LEVEL3_WORLDS,
  LEVEL4_WORLDS,
  PAIRS,
  WEATHERS,
  WORLDS,
  WORLDS3,
  answerOf,
  answersFor,
  available,
  budgetClue,
  budgetFor,
  canTell,
  check,
  check3,
  clueOrder,
  cluesFor,
  decided,
  decidingPairs,
  decidingSets,
  forecastLayout,
  freshHistory,
  isMiss,
  makeCase,
  pairClue,
  pairOutcome,
  planFor,
  possible,
  postcardsMatch,
  rainUpwind,
  ruledOutBy,
  tomorrow,
  usefulClue,
  type Answer,
  type Box,
  type Case,
  type ClueId,
  type Side,
  type History,
  type World,
  type Weather,
} from './logic';

const subsets = <T>(xs: readonly T[]): T[][] =>
  xs.reduce<T[][]>((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]);
const MISSINGS: (ClueId | undefined)[] = [undefined, ...CLUES];
const ALL_CASES: Case[] = WORLDS.flatMap((w) =>
  MISSINGS.map((missing): Case => (missing ? { ...w, missing } : { ...w })),
);
const names = (s: Set<Weather>) => WEATHERS.filter((w) => s.has(w));
const W = (s: string): Weather[] => s.split(',').filter(Boolean) as Weather[];
const ALL4 = 'sunny,cloudy,rainy,snowy';

describe('tomorrow', () => {
  it('is the upwind sky, rain plus freezing gives snow, and the downwind sky never matters', () => {
    expect(WORLDS.length).toBe(36);
    for (const w of WORLDS) {
      const sky = w[w.wind];
      const want =
        sky === 'sun' ? 'sunny' : sky === 'cloud' ? 'cloudy' : w.temp === 'freezing' ? 'snowy' : 'rainy';
      expect(tomorrow(w)).toBe(want);
      if (tomorrow(w) === 'snowy') expect(sky === 'rain' && w.temp === 'freezing').toBe(true);
      const down = w.wind === 'west' ? 'east' : 'west';
      for (const s of ['sun', 'cloud', 'rain'] as const)
        expect(tomorrow({ ...w, [down]: s })).toBe(tomorrow(w));
    }
  });
});

describe('possible sets', () => {
  const rows1: [ClueId[], string][] = [
    [[], ALL4],
    [['wind'], ALL4],
    [['west'], ALL4],
    [['east'], ALL4],
    [['temp'], 'sunny,cloudy,rainy'],
    [['wind', 'west'], 'rainy,snowy'],
    [['wind', 'east'], ALL4],
    [['wind', 'temp'], 'sunny,cloudy,rainy'],
    [['west', 'east'], 'sunny,rainy,snowy'],
    [['west', 'temp'], 'sunny,cloudy,rainy'],
    [['temp', 'east'], 'sunny,cloudy,rainy'],
    [['wind', 'west', 'temp'], 'rainy'],
    [['wind', 'west', 'east'], 'rainy,snowy'],
    [['wind', 'temp', 'east'], 'sunny,cloudy,rainy'],
    [['west', 'temp', 'east'], 'sunny,rainy'],
    [['wind', 'west', 'east', 'temp'], 'rainy'],
  ];
  it('level-1 authored table, row for row (16 rows, any order)', () => {
    expect(rows1.length).toBe(16);
    expect(AUTHORED[1]).toEqual({ wind: 'west', west: 'rain', east: 'sun', temp: 'warm' });
    expect(tomorrow(AUTHORED[1])).toBe('rainy');
    for (const [open, want] of rows1) {
      expect(names(possible(AUTHORED[1], open))).toEqual(W(want));
      expect(names(possible(AUTHORED[1], [...open].reverse()))).toEqual(W(want));
    }
    expect(decided(AUTHORED[1], ['wind', 'west', 'temp'])).toBe(true);
  });
  it('level-2 authored table, row for row (8 rows)', () => {
    const c = AUTHORED[2];
    expect(c.missing).toBe('east');
    const rows: [ClueId[], string][] = [
      [[], ALL4],
      [['wind'], ALL4],
      [['west'], ALL4],
      [['temp'], 'sunny,cloudy,rainy'],
      [['wind', 'west'], ALL4],
      [['wind', 'temp'], 'sunny,cloudy,rainy'],
      [['west', 'temp'], 'sunny,cloudy,rainy'],
      [['wind', 'west', 'temp'], 'sunny,cloudy,rainy'],
    ];
    expect(rows.length).toBe(8);
    for (const [open, want] of rows) expect(names(possible(c, open))).toEqual(W(want));
    expect(available(c)).toEqual(['wind', 'west', 'temp']);
    expect(canTell(c)).toBe(false);
    expect(answerOf(c)).toBe('cant-tell');
  });
  it('contains the truth, is monotone, and a full level-1 case is decided (all 36)', () => {
    for (const c of ALL_CASES) {
      for (const open of subsets(CLUES)) {
        const p = possible(c, open);
        expect(p.has(tomorrow(c))).toBe(true);
        for (const k of CLUES)
          if (!open.includes(k)) for (const w of possible(c, [...open, k])) expect(p.has(w)).toBe(true);
      }
    }
    for (const w of WORLDS) {
      expect(decided(w, CLUES)).toBe(true);
      expect(answerOf(w)).toBe(tomorrow(w));
    }
  });
  it('has no likelihoods: a Set of weathers only, nothing numeric per weather', () => {
    for (const c of ALL_CASES)
      for (const open of subsets(CLUES)) {
        const p = possible(c, open);
        expect(p).toBeInstanceOf(Set);
        for (const w of p) expect(WEATHERS).toContain(w);
        expect(p.size).toBeGreaterThan(0);
        expect(p.size).toBeLessThanOrEqual(4);
      }
    const p: Set<Weather> = possible(AUTHORED[1], []);
    expect(Object.keys(p)).toEqual([]);
  });
  it('level-1 pool: 24 worlds with differing postcards, 8 rain upwind (12 of 36 overall)', () => {
    expect(LEVEL1_WORLDS.length).toBe(24);
    expect(LEVEL1_WORLDS.every((w) => w.west !== w.east)).toBe(true);
    expect(LEVEL1_WORLDS.filter(rainUpwind).length).toBe(8);
    expect(WORLDS.filter(rainUpwind).length).toBe(12);
    for (const w of LEVEL1_WORLDS) {
      expect(decided(w, ['wind', w.wind])).toBe(!rainUpwind(w));
      expect(decided(w, ['wind', w.wind, 'temp'])).toBe(true);
    }
  });
});

describe('check', () => {
  const answers: Answer[] = [...WEATHERS, 'cant-tell'];
  it('follows the four rules for every case, open set and answer', () => {
    let rights = 0;
    for (const c of ALL_CASES) {
      const av = available(c);
      for (const open of subsets(av)) {
        const left = possible(c, open);
        const allOpen = open.length === av.length;
        for (const a of answers) {
          const v = check(c, open, a);
          let want: string;
          if (a === 'cant-tell') want = left.size === 1 ? 'overclaim' : allOpen ? 'right' : 'not-yet';
          else if (!left.has(a)) want = 'ruled-out';
          else if (left.size === 1) want = 'right';
          else want = allOpen ? 'overclaim' : 'not-yet';
          expect(v.kind).toBe(want);
          expect(isMiss(v)).toBe(want === 'ruled-out' || want === 'overclaim');
          if (v.kind === 'ruled-out') {
            expect(open).toContain(v.by);
            expect(ruledOutBy(c, open, a as Weather)).toBe(v.by);
          }
          if (v.kind === 'right') rights++;
        }
        if (allOpen) {
          const right = answers.filter((a) => check(c, open, a).kind === 'right');
          expect(right).toEqual([answerOf(c)]);
        }
      }
    }
    expect(rights).toBeGreaterThan(0);
  });
  it('not-yet is free; ruled-out and overclaim are misses', () => {
    expect(isMiss({ kind: 'not-yet' })).toBe(false);
    expect(isMiss({ kind: 'right' })).toBe(false);
    expect(isMiss({ kind: 'ruled-out', by: 'wind' })).toBe(true);
    expect(isMiss({ kind: 'overclaim' })).toBe(true);
    expect(check(AUTHORED[1], [], 'rainy').kind).toBe('not-yet');
    expect(check(AUTHORED[1], ['wind', 'west'], 'snowy').kind).toBe('not-yet');
    expect(check(AUTHORED[1], ['wind', 'west', 'east', 'temp'], 'snowy')).toEqual({
      kind: 'ruled-out',
      by: 'temp',
    });
    expect(check(AUTHORED[2], ['wind', 'west', 'temp'], 'sunny').kind).toBe('overclaim');
    expect(check(AUTHORED[2], ['wind', 'west', 'temp'], 'cant-tell').kind).toBe('right');
    expect(check(AUTHORED[1], ['wind', 'west', 'temp'], 'cant-tell').kind).toBe('overclaim');
  });
  it('ruledOutBy names an open clue whose presence removes the weather, cumulatively in teaching order', () => {
    for (const c of ALL_CASES)
      for (const open of subsets(available(c)))
        for (const wx of WEATHERS) {
          const by = ruledOutBy(c, open, wx);
          if (by === null) {
            if (possible(c, open).has(wx)) continue;
            throw new Error('ruled out but no remover');
          }
          expect(open).toContain(by);
          expect(possible(c, open).has(wx)).toBe(false);
          const order = clueOrder(c);
          const prior = order.slice(0, order.indexOf(by)).filter((k) => open.includes(k));
          expect(possible(c, prior).has(wx)).toBe(true);
          expect(possible(c, [...prior, by]).has(wx)).toBe(false);
          const down = c.wind === 'west' ? 'east' : 'west';
          if (by === down) expect(open).not.toContain('wind');
          expect(by).not.toBe('wind');
        }
  });
  it('clueOrder is wind, upwind postcard, temp, downwind postcard', () => {
    expect(clueOrder({ wind: 'west', west: 'sun', east: 'sun', temp: 'warm' })).toEqual([
      'wind',
      'west',
      'temp',
      'east',
    ]);
    expect(clueOrder({ wind: 'east', west: 'sun', east: 'sun', temp: 'warm' })).toEqual([
      'wind',
      'east',
      'temp',
      'west',
    ]);
  });
  it("level 2: Can't tell yet is right exactly when every available clue is open and canTell is false", () => {
    for (const c of ALL_CASES.filter((x) => x.missing)) {
      const av = available(c);
      for (const open of subsets(av)) {
        const right = check(c, open, 'cant-tell').kind === 'right';
        expect(right).toBe(open.length === av.length && !canTell(c));
      }
    }
  });
});

describe('hints', () => {
  it('lead somewhere: decided or all open within three steps; strict shrink when any clue would shrink', () => {
    for (const c of ALL_CASES) {
      const av = available(c);
      for (const start of subsets(av)) {
        let open: ClueId[] = [...start];
        let steps = 0;
        while (!decided(c, open) && open.length < av.length) {
          const k = usefulClue(c, open);
          expect(k).not.toBeNull();
          expect(av).toContain(k);
          expect(open).not.toContain(k);
          const size = possible(c, open).size;
          const closed = av.filter((x) => !open.includes(x));
          if (closed.some((x) => possible(c, [...open, x]).size < size))
            expect(possible(c, [...open, k!]).size).toBeLessThan(size);
          open = [...open, k!];
          steps++;
          expect(steps).toBeLessThanOrEqual(3);
        }
        expect(decided(c, open) || open.length === av.length).toBe(true);
      }
    }
  });
  it('is null exactly when decided or nothing is closed', () => {
    for (const c of ALL_CASES) {
      const av = available(c);
      for (const open of subsets(av)) {
        expect(usefulClue(c, open) === null).toBe(decided(c, open) || open.length === av.length);
      }
    }
  });
  it('picks the fewest-left clue (the thermometer first at the start), then ties in teaching order', () => {
    expect(usefulClue(AUTHORED[1], [])).toBe('temp');
    // the missing-wind case: nothing shrinks the set, so the order decides
    expect(usefulClue({ ...AUTHORED[1], west: 'sun', east: 'sun', missing: 'temp' }, ['wind'])).toBe('west');
    expect(usefulClue(AUTHORED[1], ['wind'])).toBe('west');
    expect(usefulClue(AUTHORED[1], ['wind', 'west'])).toBe('temp');
  });
});

describe('seeded rounds', () => {
  const run = (level: number, seed: number, n: number): Case[] => {
    const rng = new Rng(seed);
    let h: History = freshHistory();
    const out: Case[] = [];
    for (let i = 0; i < n; i++) {
      const r = makeCase(level, rng, i === 0, h);
      out.push(r.c);
      h = r.next;
    }
    return out;
  };
  it('the first round of each level is the authored case', () => {
    for (const lv of [1, 2, 3] as const)
      for (let s = 1; s <= 20; s++) expect(run(lv, s, 1)[0]).toEqual(AUTHORED[lv]);
  });
  it('makeCase is pure: same seed and history give the same case and history', () => {
    for (const lv of [1, 2, 3])
      for (let s = 1; s <= 50; s++) {
        expect(run(lv, s, 8)).toEqual(run(lv, s, 8));
        const a = makeCase(lv, new Rng(s), false, freshHistory());
        const b = makeCase(lv, new Rng(s), false, freshHistory());
        expect(a).toEqual(b);
      }
  });
  it('level 1: postcards differ, always decidable, and rain upwind in every window of three rounds (300 seeds)', () => {
    for (let s = 1; s <= 300; s++) {
      const cs = run(1, s, 14);
      cs.slice(1).forEach((c) => {
        expect(c.west).not.toBe(c.east);
        expect(c.missing).toBeUndefined();
      });
      cs.forEach((c) => expect(canTell(c)).toBe(true));
      for (let i = 0; i + 3 <= cs.length; i++) expect(cs.slice(i, i + 3).some(rainUpwind)).toBe(true);
    }
  });
  it("level 2: both kinds occur, they alternate after the authored round, never two can't-tell in a row (300 seeds)", () => {
    let tell = 0,
      cant = 0;
    for (let s = 1; s <= 300; s++) {
      const cs = run(2, s, 10);
      const kinds = cs.map(canTell);
      expect(kinds[0]).toBe(false);
      for (let i = 1; i < kinds.length; i++) expect(kinds[i]).toBe(!kinds[i - 1]);
      kinds.forEach((k) => (k ? tell++ : cant++));
      cs.forEach((c) => expect(c.missing).toBeDefined());
    }
    expect(tell).toBeGreaterThan(0);
    expect(cant).toBeGreaterThan(0);
  });
  it("answers: four weathers at level 1, plus Can't tell at level 2", () => {
    expect(answersFor(1)).toEqual([...WEATHERS]);
    expect(answersFor(2)).toEqual([...WEATHERS, 'cant-tell']);
    expect(answersFor(3)).toEqual([...WEATHERS]);
  });
});

describe('layout', () => {
  const VIEWS = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  const overlap = (a: Box, b: Box) =>
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
  const inside = (b: Box, v: { w: number; h: number }) =>
    b.x - b.w / 2 >= 0 && b.y - b.h / 2 >= 0 && b.x + b.w / 2 <= v.w && b.y + b.h / 2 <= v.h;
  const corner = (b: Box, x0: number, y0: number, x1: number, y1: number) =>
    b.x - b.w / 2 < x1 && b.x + b.w / 2 > x0 && b.y - b.h / 2 < y1 && b.y + b.h / 2 > y0;
  for (const [name, v] of Object.entries(VIEWS)) {
    for (const level of [1, 2, 3, 4, 5]) {
      it(`${name}, level ${level}: big targets, inside, apart, corners clear`, () => {
        const l = forecastLayout(v, level)!;
        expect(l).not.toBeNull();
        expect(l.cards.length).toBe(answersFor(level).length);
        expect(Object.keys(l.flaps).sort()).toEqual([...cluesFor(level)].sort());
        const targets = [l.rule, ...cluesFor(level).map((k) => l.flaps[k]), ...l.cards, l.checkBtn];
        for (const b of targets) {
          expect(b.w).toBeGreaterThanOrEqual(100);
          expect(b.h).toBeGreaterThanOrEqual(100);
          expect(inside(b, v)).toBe(true);
          expect(corner(b, 0, 0, 120, 215)).toBe(false);
          expect(corner(b, 0, v.h - 170, 170, v.h)).toBe(false);
        }
        for (let i = 0; i < targets.length; i++)
          for (let k = i + 1; k < targets.length; k++) expect(overlap(targets[i], targets[k])).toBe(false);
        for (const k of cluesFor(level)) {
          expect(l.flaps[k].w).toBeGreaterThanOrEqual(150);
          expect(l.flaps[k].h).toBeGreaterThanOrEqual(150);
        }
        expect(l.rule.w).toBeGreaterThanOrEqual(110);
        expect(l.rule.h).toBeGreaterThanOrEqual(110);
        for (const c of l.cards) {
          expect(c.w).toBeGreaterThanOrEqual(150);
          expect(c.h).toBeGreaterThanOrEqual(170);
        }
        expect(l.checkBtn.w).toBeGreaterThanOrEqual(130);
        expect(l.checkBtn.h).toBeGreaterThanOrEqual(130);
      });
    }
  }
});

describe('level 3: two flaps', () => {
  const key = (p: readonly ClueId[]) => [...p].sort().join('+');
  const upwind = (w: { wind: Side }): ClueId => w.wind;
  const downwind = (w: { wind: Side }): ClueId => (w.wind === 'west' ? 'east' : 'west');

  it('pair table: 16 worlds decide only by wind + upwind postcard, 8 also by both postcards, 12 (rain upwind) never', () => {
    expect(PAIRS.length).toBe(6);
    let windOnly = 0,
      both = 0,
      none = 0;
    for (const w of WORLDS) {
      const got = decidingPairs(w).map(key).sort();
      const sure = key(['wind', upwind(w)]);
      if (rainUpwind(w)) {
        expect(got).toEqual([]);
        none++;
      } else if (w.west === w.east) {
        expect(got).toEqual([sure, key(['west', 'east'])].sort());
        both++;
      } else {
        expect(got).toEqual([sure]);
        windOnly++;
      }
    }
    expect([windOnly, both, none]).toEqual([16, 8, 12]);
    expect(LEVEL3_WORLDS.length).toBe(24);
    for (const w of LEVEL3_WORLDS) {
      expect(rainUpwind(w)).toBe(false);
      for (const p of decidingPairs(w)) expect(p).not.toContain('temp');
    }
  });

  it('the sure route: wind + upwind postcard decides every level 3 world; first picks complete 24, 16, 16, 0', () => {
    const completes = (w: (typeof LEVEL3_WORLDS)[number], k: ClueId) =>
      decidingPairs(w).some((p) => p.includes(k));
    for (const w of LEVEL3_WORLDS) expect(decided(w, ['wind', upwind(w)])).toBe(true);
    const counts = CLUES.map((k) => LEVEL3_WORLDS.filter((w) => completes(w, k)).length);
    expect(counts).toEqual([24, 16, 16, 0]);
  });

  it('the authored case, row for row, and the two-pair example', () => {
    const c = AUTHORED[3];
    expect(tomorrow(c)).toBe('sunny');
    const rows: [ClueId[], string][] = [
      [['wind'], ALL4],
      [['west'], ALL4],
      [['east'], ALL4],
      [['temp'], 'sunny,cloudy,snowy'],
      [['wind', 'west'], ALL4],
      [['wind', 'east'], 'sunny'],
      [['wind', 'temp'], 'sunny,cloudy,snowy'],
      [['west', 'east'], 'sunny,rainy,snowy'],
      [['west', 'temp'], 'sunny,cloudy,snowy'],
      [['east', 'temp'], 'sunny,cloudy,snowy'],
    ];
    for (const [open, want] of rows) expect(names(possible(c, open))).toEqual(W(want));
    expect(decidingPairs(c).map(key)).toEqual([key(['wind', 'east'])]);
    const two = { wind: 'west', west: 'cloud', east: 'cloud', temp: 'warm' } as const;
    expect(tomorrow(two)).toBe('cloudy');
    expect(decidingPairs(two).map(key).sort()).toEqual([key(['wind', 'west']), key(['west', 'east'])].sort());
    expect(names(possible(two, ['wind', 'east']))).toEqual(W(ALL4));
    for (const k of ['wind', 'west', 'east'] as const)
      expect(names(possible(two, [k, 'temp']))).toEqual(W('sunny,cloudy,rainy'));
  });

  it('check3 and pairOutcome', () => {
    for (const w of LEVEL3_WORLDS) {
      for (const k of CLUES)
        for (const a of WEATHERS) {
          const v = check3(w, [k], a);
          expect(v.kind).toBe(possible(w, [k]).has(a) ? 'not-yet' : 'ruled-out');
          expect(v).toEqual(check(w, [k], a));
        }
      for (const p of PAIRS) {
        expect(pairOutcome(w, p)).toBe(possible(w, p).size > 1 ? 'dead-end' : 'decides');
        if (pairOutcome(w, p) !== 'decides') continue;
        for (const a of WEATHERS) {
          const v = check3(w, p, a);
          if (a === tomorrow(w)) expect(v).toEqual({ kind: 'right' });
          else {
            expect(v.kind).toBe('ruled-out');
            if (v.kind === 'ruled-out') expect(p).toContain(v.by);
          }
        }
      }
    }
  });

  it('hints lead somewhere: a deciding pair within two hints from every reachable state, never the thermometer first', () => {
    for (const w of LEVEL3_WORLDS) {
      expect(pairClue(w, [])).toBe('wind');
      const starts: ClueId[][] = [[], ...CLUES.map((k) => [k]), ...decidingPairs(w).map((p) => [...p])];
      for (const start of starts) {
        let open = [...start],
          hints = 0;
        while (!(open.length === budgetFor(3) && decided(w, open))) {
          const k = pairClue(w, open);
          expect(k).not.toBeNull();
          if (k === 'restart') open = ['wind'];
          else open.push(k!);
          hints++;
          expect(open.length).toBeLessThanOrEqual(budgetFor(3));
          expect(hints).toBeLessThanOrEqual(2);
        }
        if (start.length === budgetFor(3)) expect(pairClue(w, open)).toBeNull();
      }
      expect(pairClue(w, ['wind'])).toBe(upwind(w));
      expect(pairClue(w, [upwind(w)])).toBe('wind');
      expect(pairClue(w, ['temp'])).toBe('restart');
      expect(pairClue(w, [downwind(w)])).toBe(postcardsMatch(w) ? upwind(w) : 'restart');
    }
  });

  it('seeded rounds: authored first, then from LEVEL3_WORLDS with matching postcards in every window of three (300 seeds)', () => {
    for (let s = 1; s <= 300; s++) {
      const rng = new Rng(s);
      let h: History = freshHistory();
      const cs: Case[] = [];
      for (let i = 0; i < 12; i++) {
        const r = makeCase(3, rng, i === 0, h);
        cs.push(r.c);
        h = r.next;
      }
      expect(cs[0]).toEqual(AUTHORED[3]);
      for (const c of cs) {
        expect(LEVEL3_WORLDS).toContainEqual(c);
        expect(c.missing).toBeUndefined();
      }
      // The authored case's postcards differ; from then on no three rounds in a row lack a matching pair.
      for (let i = 0; i + 3 <= cs.length; i++) expect(cs.slice(i, i + 3).some(postcardsMatch)).toBe(true);
    }
  });

  it('level 3 is on the ladder without renumbering 1–2, and lays out exactly as level 1', () => {
    expect(planFor(3).level).toBe(3);
    expect(planFor(3.4).level).toBe(3);
    expect(planFor(1).level).toBe(1);
    expect(planFor(2).level).toBe(2);
    for (const v of [computeView(1024, 768), computeView(768, 1024), computeView(844, 390)])
      expect(forecastLayout(v, 3)).toEqual(forecastLayout(v, 1));
  });
});

describe('level 4: three flaps, rain or snow', () => {
  const key = (p: readonly ClueId[]) => [...p].sort().join('+');
  const up = (w: { wind: Side }): ClueId => w.wind;
  const down = (w: { wind: Side }): ClueId => (w.wind === 'west' ? 'east' : 'west');
  const bothRain = (w: { west: string; east: string }) => w.west === 'rain' && w.east === 'rain';
  const route = (w: { wind: Side }) => key(['wind', up(w), 'temp']);
  const TRIPLES: ClueId[][] = subsets(CLUES).filter((s) => s.length === 3);

  it('budget: two at level 3, three at level 4; decidingSets at two are the deciding pairs', () => {
    expect(budgetFor(3)).toBe(2);
    expect(budgetFor(4)).toBe(3);
    expect(TRIPLES.length).toBe(4);
    for (const w of WORLDS) expect(decidingSets(w, 2)).toEqual(decidingPairs(w).map((p) => [...p]));
  });

  it('triple table: 8 worlds decide only by the route, 4 (both rain) also by both postcards + thermometer', () => {
    for (const w of WORLDS) expect(decidingSets(w, 3).length).toBeGreaterThan(0);
    expect(LEVEL4_WORLDS.length).toBe(12);
    expect(LEVEL4_WORLDS).toEqual(WORLDS.filter((w) => decidingPairs(w).length === 0));
    let routeOnly = 0,
      both = 0;
    for (const w of LEVEL4_WORLDS) {
      const got = decidingSets(w, 3).map(key).sort();
      if (bothRain(w)) {
        expect(got).toEqual([route(w), key(['west', 'east', 'temp'])].sort());
        both++;
      } else {
        expect(got).toEqual([route(w)]);
        routeOnly++;
      }
      for (const t of decidingSets(w, 3)) expect(t).toContain('temp');
      expect(names(possible(w, ['wind', 'west', 'east']))).toEqual(W('rainy,snowy'));
    }
    expect([routeOnly, both]).toEqual([8, 4]);
  });

  it('the sure route decides all 12; first picks and pairs complete as the definition counts', () => {
    const completes = (w: (typeof LEVEL4_WORLDS)[number], open: ClueId[]) =>
      decidingSets(w, 3).some((t) => open.every((k) => t.includes(k)));
    for (const w of LEVEL4_WORLDS) expect(decided(w, ['wind', up(w), 'temp'])).toBe(true);
    const count = (f: (w: (typeof LEVEL4_WORLDS)[number]) => ClueId[]) =>
      LEVEL4_WORLDS.filter((w) => completes(w, f(w))).length;
    expect(count(() => ['wind'])).toBe(12);
    expect(count((w) => [up(w)])).toBe(12);
    expect(count((w) => [down(w)])).toBe(4);
    expect(count(() => ['temp'])).toBe(12);
    expect(count((w) => ['wind', up(w)])).toBe(12);
    expect(count(() => ['wind', 'temp'])).toBe(12);
    expect(count((w) => [up(w), 'temp'])).toBe(12);
    expect(count(() => ['west', 'east'])).toBe(4);
    expect(count((w) => [down(w), 'temp'])).toBe(4);
    expect(count((w) => ['wind', down(w)])).toBe(0);
  });

  it('the authored case, row for row, and the both-rain example', () => {
    const c = AUTHORED[4];
    expect(tomorrow(c)).toBe('snowy');
    const rows: [ClueId[], string][] = [
      [['wind'], ALL4],
      [['west'], ALL4],
      [['east'], ALL4],
      [['temp'], 'sunny,cloudy,snowy'],
      [['wind', 'west'], ALL4],
      [['wind', 'east'], 'rainy,snowy'],
      [['wind', 'temp'], 'sunny,cloudy,snowy'],
      [['west', 'east'], 'sunny,rainy,snowy'],
      [['west', 'temp'], 'sunny,cloudy,snowy'],
      [['east', 'temp'], 'sunny,cloudy,snowy'],
      [['wind', 'west', 'east'], 'rainy,snowy'],
      [['wind', 'west', 'temp'], 'sunny,cloudy,snowy'],
      [['wind', 'east', 'temp'], 'snowy'],
      [['west', 'east', 'temp'], 'sunny,snowy'],
    ];
    for (const [open, want] of rows) expect(names(possible(c, open))).toEqual(W(want));
    expect(decidingSets(c, 3).map(key)).toEqual([key(['wind', 'east', 'temp'])]);
    const rain = { wind: 'west', west: 'rain', east: 'rain', temp: 'warm' } as const;
    expect(tomorrow(rain)).toBe('rainy');
    expect(decidingSets(rain, 3).map(key).sort()).toEqual(
      [key(['wind', 'west', 'temp']), key(['west', 'east', 'temp'])].sort(),
    );
    expect(names(possible(rain, ['wind', 'west', 'east']))).toEqual(W('rainy,snowy'));
    expect(names(possible(rain, ['wind', 'east', 'temp']))).toEqual(W('sunny,cloudy,rainy'));
  });

  it('check3 at one, two and three open; pairOutcome is the dead end exactly when three leave more than one', () => {
    for (const w of LEVEL4_WORLDS) {
      for (const open of subsets(CLUES).filter((s) => s.length === 1 || s.length === 2))
        for (const a of WEATHERS)
          expect(check3(w, open, a).kind).toBe(possible(w, open).has(a) ? 'not-yet' : 'ruled-out');
      for (const t of TRIPLES) {
        expect(pairOutcome(w, t)).toBe(possible(w, t).size > 1 ? 'dead-end' : 'decides');
        if (pairOutcome(w, t) !== 'decides') continue;
        for (const a of WEATHERS) {
          const v = check3(w, t, a);
          if (a === tomorrow(w)) expect(v).toEqual({ kind: 'right' });
          else {
            expect(v.kind).toBe('ruled-out');
            if (v.kind === 'ruled-out') expect(t).toContain(v.by);
          }
        }
      }
    }
  });

  it('budgetClue at two is the level 3 hint on every level 3 state', () => {
    for (const w of LEVEL3_WORLDS)
      for (const open of [[], ...CLUES.map((k) => [k])] as ClueId[][]) {
        const h = budgetClue(w, open, 2);
        const p = pairClue(w, open);
        if (p === 'restart') expect(h).toEqual({ next: 'wind', close: open });
        else expect(h).toEqual({ next: p, close: [] });
      }
  });

  it('the level 3 glow (budgetClue at two) closes only a flap no pair can use, then its lit flaps decide', () => {
    for (const w of LEVEL3_WORLDS)
      for (const start of [[], ...CLUES.map((k) => [k])] as ClueId[][]) {
        const first = budgetClue(w, start, 2)!;
        for (const k of first.close) expect(decidingPairs(w).some((p) => p.includes(k))).toBe(false);
        let open = start.filter((k) => !first.close.includes(k));
        for (let h = budgetClue(w, open, 2); h; h = budgetClue(w, open, 2)) {
          expect(h.close).toEqual([]);
          open = [...open, h.next];
        }
        expect(open.length).toBe(2);
        expect(decided(w, open)).toBe(true);
      }
    // With matching postcards, a downwind postcard already open stays open (the glow used to close it).
    const match = LEVEL3_WORLDS.find(postcardsMatch)!;
    expect(budgetClue(match, [down(match)], 2)).toEqual({ next: match.wind, close: [] });
  });

  it('hints lead somewhere: a deciding three within three hints from every state, never the downwind postcard', () => {
    for (const w of LEVEL4_WORLDS) {
      for (const start of subsets(CLUES).filter((s) => s.length <= 2)) {
        let open = [...start],
          hints = 0;
        while (!(open.length === 3 && decided(w, open))) {
          const h = budgetClue(w, open, 3);
          expect(h).not.toBeNull();
          if (!h) break;
          expect(h.next).not.toBe(down(w));
          if (h.close.length > 0) {
            expect(h.close).toEqual([down(w)]);
            open = open.filter((k) => !h.close.includes(k));
          }
          expect(open).not.toContain(h.next);
          open.push(h.next);
          hints++;
          expect(open.length).toBeLessThanOrEqual(3);
          expect(hints).toBeLessThanOrEqual(3);
        }
        expect(budgetClue(w, open, 3)).toBeNull();
      }
      expect(budgetClue(w, [], 3)).toEqual({ next: 'wind', close: [] });
    }
  });

  it('seeded rounds: authored first, then from LEVEL4_WORLDS with both rain in every window of three (300 seeds)', () => {
    for (let s = 1; s <= 300; s++) {
      const rng = new Rng(s);
      let h: History = freshHistory();
      const cs: Case[] = [];
      for (let i = 0; i < 12; i++) {
        const r = makeCase(4, rng, i === 0, h);
        cs.push(r.c);
        h = r.next;
      }
      expect(cs[0]).toEqual(AUTHORED[4]);
      for (const c of cs) {
        expect(LEVEL4_WORLDS).toContainEqual(c);
        expect(c.missing).toBeUndefined();
      }
      for (let i = 0; i + 3 <= cs.length; i++) expect(cs.slice(i, i + 3).some(bothRain)).toBe(true);
    }
  });

  it('level 4 is on the ladder without renumbering 1–3, and lays out exactly as level 1', () => {
    expect(planFor(4).level).toBe(4);
    expect(planFor(4.4).level).toBe(4);
    expect(planFor(3).level).toBe(3);
    expect(answersFor(4)).toEqual([...WEATHERS]);
    for (const v of [computeView(1024, 768), computeView(768, 1024), computeView(844, 390)])
      expect(forecastLayout(v, 4)).toEqual(forecastLayout(v, 1));
  });
});

describe('level 5: three islands', () => {
  const key = (p: readonly ClueId[]) => [...p].sort().join('+');
  const POSTCARDS: ClueId[] = ['west', 'north', 'east'];
  const sets = (n: number) => subsets(CLUES3).filter((s) => s.length === n);
  const alike = (w: World) => w.west === w.north && w.north === w.east && w.west !== 'rain';
  const route = (w: World): ClueId[] => ['wind', w.wind, 'temp'];

  it('has 162 worlds, every one with the north island', () => {
    expect(WORLDS3.length).toBe(162);
    expect(new Set(WORLDS3.map((w) => JSON.stringify(w))).size).toBe(162);
    for (const w of WORLDS3) expect(w.north).toBeDefined();
    expect(WORLDS3.filter(rainUpwind).length).toBe(54);
  });

  it('the world tables: no single clue decides; only wind + upwind postcard pairs, and only without rain upwind', () => {
    let pairWorlds = 0,
      postcardThrees = 0;
    for (const w of WORLDS3) {
      for (const [k] of sets(1)) expect(decided(w, [k])).toBe(false);
      const pairs = decidingSets(w, 2).map(key);
      if (rainUpwind(w)) expect(pairs).toEqual([]);
      else {
        expect(pairs).toEqual([key(['wind', w.wind])]);
        pairWorlds++;
      }
      const threes = decidingSets(w, 3).map(key);
      expect(threes).toContain(key(route(w)));
      if (rainUpwind(w)) expect(threes).toEqual([key(route(w))]);
      else {
        // Any three holding the wind and its postcard, and the three postcards only when all alike.
        const withPair = sets(3).filter((s) => s.includes('wind') && s.includes(w.wind));
        const expected = withPair.map(key);
        if (alike(w)) expected.push(key(POSTCARDS));
        expect(threes.sort()).toEqual(expected.sort());
      }
      if (decided(w, POSTCARDS)) postcardThrees++;
    }
    expect(pairWorlds).toBe(108);
    expect(postcardThrees).toBe(12);
  });

  it('teaching order: the wind, the upwind island, the thermometer, then the other islands in map order', () => {
    expect(clueOrder({ wind: 'north', west: 'sun', north: 'sun', east: 'sun', temp: 'warm' })).toEqual([
      'wind',
      'north',
      'temp',
      'west',
      'east',
    ]);
    expect(clueOrder({ wind: 'east', west: 'sun', north: 'sun', east: 'sun', temp: 'warm' })).toEqual([
      'wind',
      'east',
      'temp',
      'west',
      'north',
    ]);
    // Levels 1–4 keep their four-clue order.
    expect(clueOrder(AUTHORED[4])).toEqual(['wind', 'east', 'temp', 'west']);
    expect(available(AUTHORED[5])).toEqual([...CLUES3]);
    expect(available(AUTHORED[4])).toEqual([...CLUES]);
  });

  it('a level 5 case is never judged against two-island worlds, or the reverse', () => {
    // Two-island worlds have no north: wind + west would decide a level 4 case with the west wind.
    const two: World = { wind: 'west', west: 'sun', east: 'rain', temp: 'warm' };
    expect(decided(two, ['wind', 'west'])).toBe(true);
    // The wind alone leaves every sky at both sizes, but only a three-island case ever hears of the north.
    expect(possible({ ...two, north: 'cloud' }, ['west', 'east']).has('cloudy')).toBe(true);
    expect(possible(two, ['west', 'east']).has('cloudy')).toBe(false);
  });

  it('the authored case, row by row', () => {
    const c = AUTHORED[5];
    expect(c).toEqual({ wind: 'north', west: 'rain', north: 'cloud', east: 'sun', temp: 'warm' });
    expect(tomorrow(c)).toBe('cloudy');
    const left = (open: ClueId[]) => [...possible(c, open)].sort();
    const completes = (open: ClueId[]) => decidingSets(c, 3).some((s) => open.every((k) => s.includes(k)));
    for (const [k] of sets(1)) expect(completes([k])).toBe(true);
    expect(left(['temp'])).toEqual(['cloudy', 'rainy', 'sunny']);
    expect(left(['west']).length).toBe(4);
    expect(left(['wind', 'north'])).toEqual(['cloudy']);
    for (const open of [
      ['wind', 'west'],
      ['wind', 'east'],
    ] as ClueId[][]) {
      expect(left(open).length).toBe(4);
      expect(completes(open)).toBe(true);
    }
    expect(left(['wind', 'temp'])).toEqual(['cloudy', 'rainy', 'sunny']);
    expect(left(['north', 'temp'])).toEqual(['cloudy', 'rainy', 'sunny']);
    for (const open of [
      ['west', 'east'],
      ['west', 'temp'],
      ['east', 'temp'],
    ] as ClueId[][])
      expect(completes(open)).toBe(false);
    for (const third of ['west', 'east', 'temp'] as ClueId[])
      expect(pairOutcome(c, ['wind', 'north', third])).toBe('decides');
    for (const open of [
      ['wind', 'west', 'east'],
      ['wind', 'west', 'temp'],
      ['wind', 'east', 'temp'],
      ['west', 'north', 'east'],
      ['west', 'north', 'temp'],
      ['west', 'east', 'temp'],
      ['north', 'east', 'temp'],
    ] as ClueId[][])
      expect(pairOutcome(c, open)).toBe('dead-end');
  });

  it('the rain-upwind fixture: only wind + Hill Isle + thermometer decides', () => {
    const c: World = { wind: 'west', west: 'rain', north: 'sun', east: 'rain', temp: 'freezing' };
    expect(tomorrow(c)).toBe('snowy');
    expect(decidingSets(c, 3).map(key)).toEqual([key(['wind', 'west', 'temp'])]);
    expect([...possible(c, ['wind', 'west', 'east'])].sort()).toEqual(['rainy', 'snowy']);
  });

  it('check3: the one weather left is right; a ruled-out weather names an open clue; a third flap keeps it decided', () => {
    for (const w of WORLDS3) {
      if (!rainUpwind(w)) {
        const open: ClueId[] = ['wind', w.wind];
        expect(check3(w, open, tomorrow(w))).toEqual({ kind: 'right' });
        for (const k of CLUES3.filter((x) => !open.includes(x))) expect(decided(w, [...open, k])).toBe(true);
      }
      for (const open of [...sets(1), ...sets(2), ...sets(3)])
        for (const weather of WEATHERS) {
          const v = check3(w, open, weather);
          if (v.kind === 'ruled-out') expect(open).toContain(v.by);
        }
      for (const open of sets(3))
        expect(pairOutcome(w, open)).toBe(possible(w, open).size > 1 ? 'dead-end' : 'decides');
    }
  });

  it('hints lead somewhere: within three, never a fourth flap, only the route, restarts close one or two postcards', () => {
    const starts = [[], ...sets(1), ...sets(2)];
    for (const w of WORLDS3) {
      for (const start of starts) {
        let open = [...start];
        let hints = 0;
        for (;;) {
          const h = budgetClue(w, open, 3);
          if (decided(w, open)) {
            expect(h).toBeNull();
            break;
          }
          expect(h).not.toBeNull();
          hints++;
          expect(hints).toBeLessThanOrEqual(3);
          // The route, or (all-alike worlds with two other postcards open) the upwind postcard to finish the three.
          expect(route(w)).toContain(h!.next);
          if (h!.close.length > 0) {
            expect(h!.close.length).toBeLessThanOrEqual(2);
            for (const k of h!.close) {
              expect(POSTCARDS).toContain(k);
              expect(k).not.toBe(w.wind);
            }
          }
          open = [...open.filter((k) => !h!.close.includes(k)), h!.next];
          expect(open.length).toBeLessThanOrEqual(3);
          expect(new Set(open).size).toBe(open.length);
        }
      }
    }
  });

  it('a restart closes two postcards only when both off-route postcards are open and cannot be completed', () => {
    const c = AUTHORED[5];
    expect(budgetClue(c, ['west', 'east'], 3)).toEqual({ next: 'wind', close: ['west', 'east'] });
    expect(budgetClue(c, ['wind', 'west'], 3)).toEqual({ next: 'north', close: [] });
    expect(budgetClue(c, ['wind', 'north'], 3)).toBeNull();
  });

  it('levels 3–4: the decided guard never fires below the budget', () => {
    for (const w of LEVEL3_WORLDS)
      for (const [k] of subsets(CLUES).filter((s) => s.length === 1)) expect(decided(w, [k])).toBe(false);
    for (const w of LEVEL4_WORLDS)
      for (const open of subsets(CLUES).filter((s) => s.length <= 2)) expect(decided(w, open)).toBe(false);
  });

  it('seeded rounds: the authored case first, then three-island worlds, rain upwind at least one round in three', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = new Rng(seed);
      let h: History = freshHistory();
      const cs: Case[] = [];
      for (let i = 0; i < 9; i++) {
        const r = makeCase(5, rng, i === 0, h);
        cs.push(r.c);
        h = r.next;
      }
      expect(cs[0]).toEqual(AUTHORED[5]);
      for (const c of cs) {
        expect(WORLDS3).toContainEqual(c);
        expect(c.missing).toBeUndefined();
      }
      for (let i = 1; i + 3 <= cs.length; i++) expect(cs.slice(i, i + 3).some(rainUpwind)).toBe(true);
    }
    const a = makeCase(5, new Rng(7), false, freshHistory()).c;
    expect(makeCase(5, new Rng(7), false, freshHistory()).c).toEqual(a);
  });

  it('level 5 is on the ladder without renumbering 1–4; its board has five flaps and the north island', () => {
    expect(planFor(5).level).toBe(5);
    expect(planFor(4).level).toBe(4);
    expect(budgetFor(5)).toBe(3);
    expect(answersFor(5)).toEqual([...WEATHERS]);
    expect(cluesFor(5)).toEqual([...CLUES3]);
    expect(cluesFor(4)).toEqual([...CLUES]);
    for (const v of [computeView(1024, 768), computeView(844, 390)]) {
      const l = forecastLayout(v, 5)!;
      expect(l.windmill).toBeDefined();
      expect(forecastLayout(v, 4)!.windmill).toBeUndefined();
      // Sideways: five flaps in one row, map order, and the rule card below the first flap.
      const xs = CLUES3.map((k) => l.flaps[k].x);
      expect([...xs].sort((p, q) => p - q)).toEqual(xs);
      expect(new Set(CLUES3.map((k) => l.flaps[k].y)).size).toBe(1);
      expect(l.rule.x).toBe(l.flaps.wind.x);
      expect(l.rule.y).toBeGreaterThan(l.flaps.wind.y);
    }
  });
});

it('adds Lantern Lake, its third day and the turning winds as the grown-up top without extending the school ladder', () => {
  expect(planFor(6).level).toBe(6);
  expect(planFor(7).level).toBe(7);
  expect(planFor(8).level).toBe(8);
  expect(planFor(9).level).toBe(9);
  expect(planFor(10).level).toBe(9);
  expect(budgetFor(6)).toBe(4);
  expect(budgetFor(7)).toBe(5);
  expect(budgetFor(8)).toBe(5);
  expect(budgetFor(9)).toBe(7);
  expect(LEVELS.school?.max).toBe(5);
  expect(LEVELS.grownup?.max).toBe(9);
});
