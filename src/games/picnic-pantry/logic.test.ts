import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { DESIGN_H, DESIGN_W } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, nextRequest, tally } from '../../progress/coach';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  allocation,
  BATCH_CASES,
  BOTH_CASES,
  CASES,
  countPhrase,
  demand,
  explain,
  fits,
  fullMenus,
  makeRound,
  menuPhrase,
  menusThatFit,
  missedWishes,
  PAIRS,
  pairsOf,
  pantryLayout,
  reasonFor,
  remaining,
  repair,
  sameMenu,
  shortages,
  TRIPLES,
  WISH_CASES,
  wishKept,
  type Case,
  type Selection,
} from './logic';
import { VOICE } from './voice';

const byId = (id: Case['id']) => CASES.find((c) => c.id === id)!;
const named = (c: Case, ...names: string[]) => names.map((n) => c.dishes.findIndex((d) => d.name === n));
/** The seven selections of a case, pairs in both placement orders (so nine lists). */
const SELECTIONS: Selection[] = [[], [0], [1], [2], [0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]];
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

describe('Picnic Pantry: the four frozen cases', () => {
  const rows = [
    {
      id: 'A',
      fit: [
        ['Swirl', 'Crunch', [2, 0, 0]],
        ['Swirl', 'Apple Bowl', [1, 1, 0]],
      ],
      bad: ['Crunch', 'Apple Bowl'],
      jar: 2,
      sum: 4,
      has: 2,
    },
    {
      id: 'B',
      fit: [
        ['Pear Boats', 'Plum Cup', [0, 2, 0]],
        ['Pear Crumble', 'Plum Cup', [0, 1, 0]],
      ],
      bad: ['Pear Boats', 'Pear Crumble'],
      jar: 0,
      sum: 4,
      has: 3,
    },
    {
      id: 'C',
      fit: [
        ['Sunny Squares', 'Orange Cups', [0, 0, 2]],
        ['Banana Bites', 'Orange Cups', [1, 1, 0]],
      ],
      bad: ['Sunny Squares', 'Banana Bites'],
      jar: 1,
      sum: 3,
      has: 2,
    },
    {
      id: 'D',
      fit: [
        ['Berry Stack', 'Lemon Twists', [0, 1, 0]],
        ['Berry Stack', 'Zesty Oats', [1, 0, 0]],
      ],
      bad: ['Lemon Twists', 'Zesty Oats'],
      jar: 2,
      sum: 4,
      has: 2,
    },
  ] as const;

  it.each(rows)('case $id matches its table row', (row) => {
    const c = byId(row.id);
    expect(menusThatFit(c)).toHaveLength(2);
    for (const [a, b, left] of row.fit) {
      const sel = named(c, a, b);
      expect(fits(c, sel)).toBe(true);
      expect(remaining(c, sel)).toEqual(left);
    }
    const bad = named(c, ...row.bad);
    expect(fits(c, bad)).toBe(false);
    expect(shortages(c, bad)).toEqual([{ jar: row.jar, short: row.sum - row.has }]);
    expect(explain(c, bad)).toEqual([
      { jar: row.jar, needs: bad.map((d) => c.dishes[d].cost[row.jar]), sum: row.sum, pantry: row.has },
    ]);
  });

  it('every case has the level 1 shape', () => {
    for (const c of CASES) {
      for (const count of c.pantry) expect(count >= 2 && count <= 4).toBe(true);
      c.dishes.forEach((d, i) => {
        const total = d.cost[0] + d.cost[1] + d.cost[2];
        expect(total >= 2 && total <= 4).toBe(true);
        // Each dish alone fits the pantry.
        expect(shortages(c, [i])).toEqual([]);
      });
      const good = PAIRS.filter((p) => fits(c, p));
      const bad = PAIRS.filter((p) => !fits(c, p));
      expect(good).toHaveLength(2);
      expect(bad).toHaveLength(1);
      // The third pair is short on exactly one ingredient, one both of its dishes use.
      const short = shortages(c, bad[0]);
      expect(short).toHaveLength(1);
      for (const d of bad[0]) expect(c.dishes[d].cost[short[0].jar]).toBeGreaterThan(0);
      // One dish is in both menus that fit, and the two menus leave different leftovers.
      expect(good[0].filter((d) => good[1].includes(d))).toHaveLength(1);
      expect(remaining(c, good[0])).not.toEqual(remaining(c, good[1]));
      // No two dishes of a case share a name or a picture of the same shape and ingredients.
      expect(new Set(c.dishes.map((d) => d.name)).size).toBe(3);
    }
    // The short jar is not always the last one.
    const shortJar = (id: Case['id']) => {
      const c = byId(id);
      return shortages(
        c,
        PAIRS.find((p) => !fits(c, p))!,
      )[0].jar;
    };
    expect([shortJar('A'), shortJar('B'), shortJar('C')].sort()).toEqual([0, 1, 2]);
  });

  it('demand, remaining, shortages and the token allocation agree for every selection', () => {
    for (const c of CASES)
      for (const sel of SELECTIONS) {
        const need = demand(c, sel),
          left = remaining(c, sel);
        expect(fits(c, sel)).toBe(sel.length === 2 && left.every((v) => v >= 0));
        if (sel.length < 2) expect(fits(c, sel)).toBe(false);
        const got = allocation(c, sel);
        for (let j = 0; j < 3; j++) {
          expect(left[j]).toBe(c.pantry[j] - need[j]);
          const given = got.reduce((sum, g) => sum + g[j], 0);
          // The jar and the blanket together always hold the whole pantry; outlines are exactly the shortage.
          expect(given + Math.max(0, left[j])).toBe(c.pantry[j]);
          expect(need[j] - given).toBe(Math.max(0, -left[j]));
        }
        // The dish placed first is never the one left with outlines.
        if (sel.length) expect(got[0]).toEqual(c.dishes[sel[0]].cost);
      }
  });
});

describe('Picnic Pantry: the repair hint', () => {
  const apply = (sel: Selection, step: ReturnType<typeof repair>): number[] => {
    if (step === 'lay') return [...sel];
    return 'add' in step ? [...sel, step.add] : sel.filter((d) => d !== step.putBack);
  };

  it('reaches a plan that fits in at most two edits from every selection, never through the pair that does not fit', () => {
    for (const c of CASES)
      for (const order of ORDERS)
        for (const start of SELECTIONS) {
          let sel = [...start],
            edits = 0;
          for (;;) {
            const step = repair(c, sel, { order });
            if (step === 'lay') break;
            sel = apply(sel, step);
            edits++;
            expect(edits).toBeLessThanOrEqual(2);
            if (sel.length === 2) expect(fits(c, sel)).toBe(true);
          }
          expect(fits(c, sel)).toBe(true);
        }
  });

  it('puts back the dish placed second on the pair that does not fit, in both orders', () => {
    for (const c of CASES) {
      const [a, b] = PAIRS.find((p) => !fits(c, p))!;
      expect(repair(c, [a, b])).toEqual({ putBack: b });
      expect(repair(c, [b, a])).toEqual({ putBack: a });
    }
  });

  it('starts an empty blanket with the dish that is in both menus, and adds a partner that fits', () => {
    for (const c of CASES) {
      const good = menusThatFit(c);
      const hub = good[0].find((d) => good[1].includes(d))!;
      for (const order of ORDERS) {
        expect(repair(c, [], { order })).toEqual({ add: hub });
        for (const d of [0, 1, 2]) {
          const step = repair(c, [d], { order });
          expect(step).not.toBe('lay');
          expect('add' in (step as object)).toBe(true);
          expect(fits(c, apply([d], step))).toBe(true);
        }
        // From the dish in both menus, the partner is the first card on screen.
        const partners = [0, 1, 2]
          .filter((d) => d !== hub)
          .sort((x, y) => order.indexOf(x) - order.indexOf(y));
        expect(repair(c, [hub], { order })).toEqual({ add: partners[0] });
      }
    }
  });

  it('leads to the other menu once one is laid, where one is as near', () => {
    for (const c of CASES) {
      const good = menusThatFit(c);
      const hub = good[0].find((d) => good[1].includes(d))!;
      for (const laidMenu of good) {
        const other = good.find((m) => m !== laidMenu)!;
        for (const order of ORDERS) {
          const opts = { laid: [laidMenu], order };
          let sel: number[] = [];
          for (let step = repair(c, sel, opts); step !== 'lay'; step = repair(c, sel, opts))
            sel = apply(sel, step);
          expect(sameMenu(sel, other)).toBe(true);
          sel = apply([hub], repair(c, [hub], opts));
          expect(sameMenu(sel, other)).toBe(true);
        }
      }
    }
  });
});

describe('Picnic Pantry: rounds, words and counting', () => {
  it('every seeded round is two different cases with their cards in some order', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const [a, b] = makeRound(new Rng(seed));
      expect(a.case).not.toBe(b.case);
      for (const p of [a, b]) expect([...p.order].sort()).toEqual([0, 1, 2]);
      seen.add(a.case.id + b.case.id);
    }
    expect(seen.size).toBe(12);
  });

  it('says counts in jar order and skips an empty jar', () => {
    const a = byId('A');
    expect(countPhrase(a, [2, 1, 0])).toBe('two berries and one oat');
    expect(countPhrase(a, [1, 1, 2])).toBe('one berry, one oat and two apples');
    expect(countPhrase(a, [0, 0, 0])).toBe('');
    // Every menu that fits leaves something to name, so "left in the pantry" always has words.
    for (const c of CASES)
      for (const m of menusThatFit(c)) expect(countPhrase(c, remaining(c, m))).not.toBe('');
  });

  it('counts a miss per wrong bell and one hint when the second miss on a picnic shows it', () => {
    const t = newRequestTally();
    expect(missOnRequest(t)).toBe(false);
    expect(missOnRequest(t)).toBe(true);
    hinted(t);
    expect(missOnRequest(t)).toBe(false);
    nextRequest(t);
    expect(missOnRequest(t)).toBe(false);
    expect(tally(t)).toEqual({ misses: 4, hints: 1 });
  });

  it('no line calls a menu better, a food good or bad, or a leftover waste', () => {
    const all = Object.values(VOICE).flat().join(' ').toLowerCase();
    for (const word of ['best', 'better', 'healthy', 'waste', 'wrong', 'bad', 'yummy'])
      expect(all).not.toContain(word);
  });
});

describe('Picnic Pantry: layout', () => {
  const targets = (l: ReturnType<typeof pantryLayout>): Target[] => [
    ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
    ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
    ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
    square('bell', l.bell, l.bell.w),
    { what: 'next', ...l.next },
    { what: 'another', ...l.another },
  ];

  it('fits every target in each upright view', () => {
    for (const [name, v] of Object.entries(UPRIGHT_VIEWS))
      expect(uprightProblems(v, targets(pantryLayout(v.w, v.h, true))), name).toEqual([]);
  });

  it('fits every target sideways, on the design area and on wider and taller windows', () => {
    for (const [w, h] of [
      [DESIGN_W, DESIGN_H],
      [1366, 768],
      [1024, 900],
    ])
      expect(uprightProblems({ w, h }, targets(pantryLayout(w, h, false))), `${w}x${h}`).toEqual([]);
  });

  it('keeps the dish places on the blanket and the seats beside them', () => {
    for (const upright of [true, false]) {
      const l = upright ? pantryLayout(768, 1024, true) : pantryLayout(1024, 768, false);
      for (const p of l.places) {
        expect(p.x - p.w / 2).toBeGreaterThanOrEqual(l.blanket.x - l.blanket.w / 2);
        expect(p.x + p.w / 2).toBeLessThanOrEqual(l.blanket.x + l.blanket.w / 2);
      }
      expect(l.seats).toHaveLength(4);
    }
  });
});

describe('Picnic Pantry level 2: Batches for six', () => {
  const batch = (id: Case['id']) => BATCH_CASES.find((c) => c.id === id)!;
  /** Every selection of up to three batches, in every placement order (40 lists, 20 as multisets). */
  const ALL: number[][] = [[]];
  for (let n = 0; n < 3; n++)
    for (const s of ALL.filter((x) => x.length === n)) for (const d of [0, 1, 2]) ALL.push([...s, d]);
  const word = (c: Case, menu: number[]) => menuPhrase(c, menu);
  const rows = [
    {
      id: 'A',
      fit: [
        [
          ['Crunch', 'Crunch', 'Apple Bowl'],
          [1, 0, 0],
        ],
        [
          ['Crunch', 'Apple Bowl', 'Apple Bowl'],
          [0, 1, 0],
        ],
      ],
      oneJar: 0,
      two: [
        ['Swirl', 'Swirl', 'Swirl'],
        ['Swirl', 'Swirl', 'Crunch'],
      ],
    },
    {
      id: 'B',
      fit: [
        [
          ['Pear Boats', 'Plum Cup', 'Plum Cup'],
          [0, 3, 0],
        ],
        [
          ['Pear Crumble', 'Plum Cup', 'Plum Cup'],
          [0, 2, 0],
        ],
      ],
      oneJar: 0,
      two: [
        ['Pear Boats', 'Pear Crumble', 'Pear Crumble'],
        ['Pear Crumble', 'Pear Crumble', 'Pear Crumble'],
      ],
    },
    {
      id: 'C',
      fit: [
        [
          ['Banana Bites', 'Banana Bites', 'Orange Cups'],
          [1, 0, 0],
        ],
        [
          ['Banana Bites', 'Orange Cups', 'Orange Cups'],
          [0, 1, 1],
        ],
      ],
      oneJar: 1,
      two: [
        ['Sunny Squares', 'Sunny Squares', 'Sunny Squares'],
        ['Sunny Squares', 'Sunny Squares', 'Orange Cups'],
        ['Banana Bites', 'Banana Bites', 'Banana Bites'],
      ],
    },
    {
      id: 'D',
      fit: [
        [
          ['Berry Stack', 'Berry Stack', 'Lemon Twists'],
          [0, 1, 0],
        ],
        [
          ['Berry Stack', 'Berry Stack', 'Zesty Oats'],
          [1, 0, 0],
        ],
      ],
      oneJar: 2,
      two: [],
    },
  ] as const;

  it.each(rows)('case $id matches its table row', (row) => {
    const c = batch(row.id);
    const menus = menusThatFit(c);
    expect(menus).toHaveLength(2);
    for (const [names, left] of row.fit) {
      const sel = named(c, ...names);
      expect(fits(c, sel)).toBe(true);
      expect(remaining(c, sel)).toEqual(left);
      expect(menus.some((m) => sameMenu(m, sel))).toBe(true);
    }
    const each = [0, 1, 2];
    expect(fits(c, each)).toBe(false);
    expect(shortages(c, each).map((s) => s.jar)).toEqual([row.oneJar]);
    const shortTwo = fullMenus(c).filter((m) => shortages(c, m).length === 2);
    expect(shortTwo.map((m) => word(c, [...m])).sort()).toEqual(
      row.two.map((names) => word(c, named(c, ...names))).sort(),
    );
  });

  it('every case shares the level 2 properties, in two kinds of two', () => {
    expect(TRIPLES).toHaveLength(10);
    const kinds: string[] = [];
    BATCH_CASES.forEach((c, i) => {
      // Level 1's dishes and costs, new pantries.
      expect(c.dishes).toEqual(CASES[i].dishes);
      expect(c.batches).toBe(3);
      for (const n of c.pantry) expect(n >= 2 && n <= 6).toBe(true);
      c.dishes.forEach((_, d) => expect(shortages(c, [d])).toEqual([]));
      const good = menusThatFit(c);
      expect(good).toHaveLength(2);
      expect(shortages(c, [0, 1, 2])).toHaveLength(1);
      for (const m of good) {
        // One dish twice and another once.
        const counts = [0, 1, 2].map((d) => m.filter((x) => x === d).length).sort();
        expect(counts).toEqual([0, 1, 2]);
      }
      expect(remaining(c, good[0])).not.toEqual(remaining(c, good[1]));
      for (const m of fullMenus(c)) for (const v of demand(c, m)) expect(v).toBeLessThanOrEqual(6);
      const doubled = (m: readonly number[]) => m.find((d) => m.filter((x) => x === d).length === 2);
      const set = (m: readonly number[]) => [...new Set(m)].sort().join();
      kinds.push(
        doubled(good[0]) === doubled(good[1]) ? 'partner' : set(good[0]) === set(good[1]) ? 'double' : '?',
      );
    });
    expect(kinds).toEqual(['double', 'partner', 'double', 'partner']);
    // The one-of-each shortage moves: first jar in A and B, second in C, third in D.
    expect(BATCH_CASES.map((c) => shortages(c, [0, 1, 2])[0].jar)).toEqual([0, 0, 1, 2]);
  });

  it('demand, remaining, shortages and allocation agree; earlier batches get their tokens first', () => {
    for (const c of BATCH_CASES)
      for (const sel of ALL) {
        const need = demand(c, sel),
          left = remaining(c, sel),
          got = allocation(c, sel);
        expect(fits(c, sel)).toBe(sel.length === 3 && left.every((v) => v >= 0));
        for (let j = 0; j < 3; j++) {
          const given = got.reduce((sum, g) => sum + g[j], 0);
          expect(given + Math.max(0, left[j])).toBe(c.pantry[j]);
          expect(need[j] - given).toBe(Math.max(0, -left[j]));
          // A batch only has outlines on a jar once every earlier batch got all of that jar.
          got.forEach((g, k) => {
            if (g[j] < c.dishes[sel[k]].cost[j])
              for (let e = k + 1; e < sel.length; e++) expect(got[e][j]).toBe(0);
          });
        }
        if (sel.length) expect(got[0]).toEqual(c.dishes[sel[0]].cost);
      }
  });

  it('repair reaches a menu that fits in at most six edits, and only adds batches of its target', () => {
    for (const c of BATCH_CASES)
      for (const order of ORDERS)
        for (const start of ALL) {
          let sel = [...start];
          let adding = false;
          for (let step = 0; ; step++) {
            expect(step).toBeLessThanOrEqual(6);
            const r = repair(c, sel, { order });
            if (r === 'lay') break;
            if ('putBack' in r) {
              expect(adding, 'never puts back after adding').toBe(false);
              const k = sel.lastIndexOf(r.putBack);
              expect(k).toBeGreaterThanOrEqual(0);
              sel.splice(k, 1);
            } else {
              adding = true;
              expect(sel.length).toBeLessThan(3);
              sel = [...sel, r.add];
            }
          }
          expect(fits(c, sel)).toBe(true);
        }
  });

  it('puts back one of two batches as a single edit, the one placed last', () => {
    const c = batch('A');
    const [swirl, crunch, apple] = [0, 1, 2];
    // Crunch, Swirl, Crunch: the target keeps both Crunches and needs an Apple Bowl; Swirl goes back.
    expect(repair(c, [crunch, swirl, crunch])).toEqual({ putBack: swirl });
    // Swirl twice and Crunch: two Swirls go back, the later one first.
    expect(repair(c, [swirl, crunch, swirl])).toEqual({ putBack: swirl });
    expect(repair(c, [crunch, crunch])).toEqual({ add: apple });
  });

  it('explain lists one or two jars with every batch need; menuPhrase groups repeats', () => {
    for (const c of BATCH_CASES)
      for (const sel of ALL.filter((s) => s.length === 3 && !fits(c, s))) {
        const why = explain(c, sel);
        expect(why.length === 1 || why.length === 2).toBe(true);
        const need = demand(c, sel);
        for (const w of why) {
          expect(w.needs).toEqual(sel.map((d) => c.dishes[d].cost[w.jar]));
          expect(w.sum).toBe(need[w.jar]);
          expect(w.pantry).toBe(c.pantry[w.jar]);
        }
      }
    const a = batch('A');
    expect(menuPhrase(a, [0, 0, 1])).toBe('Swirl twice and Crunch');
    expect(menuPhrase(a, [0, 1, 0])).toBe('Swirl twice and Crunch');
    expect(menuPhrase(a, [1, 0, 0])).toBe('Crunch and Swirl twice');
    expect(menuPhrase(a, [1, 2, 0])).toBe('Crunch, Apple Bowl and Swirl');
    expect(menuPhrase(batch('B'), [2, 2, 2])).toBe('Plum Cup three times');
    expect(explain(a, [0, 1])).toEqual([]);
  });

  it('compares menus as multisets, and leads to the other menu once one is laid', () => {
    expect(sameMenu([1, 1, 2], [1, 2, 1])).toBe(true);
    expect(sameMenu([0, 0, 1], [0, 1, 1])).toBe(false);
    for (const c of BATCH_CASES) {
      const [m1, m2] = menusThatFit(c);
      for (const [laid, other] of [
        [m1, m2],
        [m2, m1],
      ]) {
        let sel: number[] = [];
        for (let i = 0; i < 4; i++) {
          const r = repair(c, sel, { laid: [laid] });
          if (r === 'lay') break;
          if ('add' in r) sel = [...sel, r.add];
        }
        expect(sameMenu(sel, other)).toBe(true);
      }
    }
  });

  it('draws two different level 2 cases a round', () => {
    for (let seed = 1; seed < 30; seed++) {
      const [a, b] = makeRound(new Rng(seed), 2);
      expect(a.case.batches).toBe(3);
      expect(b.case.batches).toBe(3);
      expect(a.case.id).not.toBe(b.case.id);
    }
  });
});

describe('Picnic Pantry level 2: layout', () => {
  const targets = (l: ReturnType<typeof pantryLayout>): Target[] => [
    ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
    ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
    ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
    square('bell', l.bell, l.bell.w),
    { what: 'next', ...l.next },
    { what: 'another', ...l.another },
  ];

  it('fits every target upright and sideways with three places', () => {
    for (const [name, v] of Object.entries(UPRIGHT_VIEWS))
      expect(uprightProblems(v, targets(pantryLayout(v.w, v.h, true, 3))), name).toEqual([]);
    for (const [w, h] of [
      [DESIGN_W, DESIGN_H],
      [1366, 768],
      [1024, 900],
    ])
      expect(uprightProblems({ w, h }, targets(pantryLayout(w, h, false, 3))), `${w}x${h}`).toEqual([]);
  });

  it('keeps three places on the blanket with six seats', () => {
    for (const upright of [true, false]) {
      const l = upright ? pantryLayout(768, 1024, true, 3) : pantryLayout(1024, 768, false, 3);
      expect(l.places).toHaveLength(3);
      for (const p of l.places) {
        expect(p.x - p.w / 2).toBeGreaterThanOrEqual(l.blanket.x - l.blanket.w / 2);
        expect(p.x + p.w / 2).toBeLessThanOrEqual(l.blanket.x + l.blanket.w / 2);
      }
      expect(l.seats).toHaveLength(6);
    }
  });
});

describe('Picnic Pantry level 3: Two wishes', () => {
  const wishCase = (id: Case['id']) => WISH_CASES.find((c) => c.id === id)!;
  /** Each case's table row (docs/definitions/picnic-pantry-wishes.md#the-cases-frozen), by dish name. */
  const TABLE: Record<
    Case['id'],
    { fit: [string[], number[]][]; missesWish: [string[], number][]; short: string[][]; nowhere: string }
  > = {
    A: {
      fit: [
        [
          ['Apple Nests', 'Rosy Cups'],
          [2, 1, 1],
        ],
        [
          ['Apple Nests', 'Berry Boats'],
          [1, 1, 1],
        ],
      ],
      missesWish: [
        [['Apple Nests', 'Apple Tower'], 0],
        [['Rosy Cups', 'Berry Boats'], 1],
      ],
      short: [
        ['Apple Tower', 'Rosy Cups'],
        ['Apple Tower', 'Berry Boats'],
      ],
      nowhere: 'Apple Tower',
    },
    B: {
      fit: [
        [
          ['Pear Bites', 'Plum Boats'],
          [1, 1, 2],
        ],
        [
          ['Pear Bites', 'Plum Bowl'],
          [1, 1, 1],
        ],
      ],
      missesWish: [
        [['Pear Bites', 'Pear Tower'], 1],
        [['Plum Boats', 'Plum Bowl'], 0],
      ],
      short: [
        ['Plum Boats', 'Pear Tower'],
        ['Plum Bowl', 'Pear Tower'],
      ],
      nowhere: 'Pear Tower',
    },
    C: {
      fit: [
        [
          ['Banana Squares', 'Orange Drops'],
          [1, 1, 2],
        ],
        [
          ['Banana Stack', 'Orange Drops'],
          [1, 1, 1],
        ],
      ],
      missesWish: [
        [['Banana Squares', 'Banana Stack'], 0],
        [['Orange Drops', 'Sunny Crumble'], 1],
      ],
      short: [
        ['Banana Squares', 'Sunny Crumble'],
        ['Banana Stack', 'Sunny Crumble'],
      ],
      nowhere: 'Sunny Crumble',
    },
    D: {
      fit: [
        [
          ['Lemon Cups', 'Berry Squares'],
          [1, 2, 1],
        ],
        [
          ['Lemon Cups', 'Berry Crumble'],
          [1, 1, 1],
        ],
      ],
      missesWish: [
        [['Lemon Cups', 'Lemon Boats'], 0],
        [['Berry Squares', 'Berry Crumble'], 1],
      ],
      short: [
        ['Berry Squares', 'Lemon Boats'],
        ['Berry Crumble', 'Lemon Boats'],
      ],
      nowhere: 'Lemon Boats',
    },
  };
  /** The eleven selections of a four-dish case, pairs in both placement orders. */
  const selections = (c: Case): Selection[] => [
    [],
    ...[0, 1, 2, 3].map((d) => [d]),
    ...pairsOf(c).flatMap(([a, b]) => [
      [a, b],
      [b, a],
    ]),
  ];
  const unwished = (c: Case) => [0, 1, 2].find((j) => !c.wishes!.includes(j))!;

  it('each frozen case matches its table row', () => {
    expect(WISH_CASES.map((c) => c.id)).toEqual(['A', 'B', 'C', 'D']);
    for (const c of WISH_CASES) {
      const row = TABLE[c.id];
      expect(pairsOf(c)).toHaveLength(6);
      const fitting = menusThatFit(c);
      expect(fitting).toHaveLength(2);
      for (const [names, left] of row.fit) {
        const m = named(c, ...names);
        expect(fits(c, m), `${c.id} ${names}`).toBe(true);
        expect(remaining(c, m)).toEqual(left);
      }
      for (const [names, w] of row.missesWish) {
        const m = named(c, ...names);
        expect(missedWishes(c, m), `${c.id} ${names}`).toEqual([w]);
        expect(shortages(c, m)).toEqual([]);
        expect(reasonFor(c, m)).toEqual({ wish: w });
      }
      for (const names of row.short) {
        const m = named(c, ...names);
        expect(missedWishes(c, m)).toEqual([]);
        const j = unwished(c);
        expect(shortages(c, m)).toEqual([{ jar: j, short: 1 }]);
        expect(reasonFor(c, m)).toEqual({
          jar: j,
          needs: m.map((d) => c.dishes[d].cost[j]),
          sum: 5,
          pantry: 4,
        });
      }
      const [nowhere] = named(c, row.nowhere);
      expect(fitting.some((m) => m.includes(nowhere))).toBe(false);
    }
  });

  it('every case shares the level 3 properties', () => {
    for (const c of WISH_CASES) {
      const [w0, w1] = c.wishes!;
      expect(w0).toBeLessThan(w1);
      expect(c.dishes).toHaveLength(4);
      for (const d of c.dishes) {
        const total = d.cost[0] + d.cost[1] + d.cost[2];
        expect(total).toBeGreaterThanOrEqual(2);
        expect(total).toBeLessThanOrEqual(4);
        expect(d.cost.filter((v) => v > 0)).toHaveLength(2);
        // Exactly one wished ingredient per dish, and each dish alone fits the pantry.
        expect(Number(d.cost[w0] > 0) + Number(d.cost[w1] > 0)).toBe(1);
        expect(d.cost.every((v, j) => v <= c.pantry[j])).toBe(true);
      }
      for (const w of c.wishes!) expect(c.dishes.filter((d) => d.cost[w] > 0)).toHaveLength(2);
      for (const n of c.pantry) expect(n >= 2 && n <= 6).toBe(true);
      const [m1, m2] = menusThatFit(c);
      expect(m1.filter((d) => m2.includes(d))).toHaveLength(1);
      expect(remaining(c, m1)).not.toEqual(remaining(c, m2));
      // Every wrong pair fails for exactly one reason.
      for (const p of pairsOf(c))
        if (!fits(c, p)) expect(missedWishes(c, p).length + shortages(c, p).length, `${c.id} ${p}`).toBe(1);
      for (const p of pairsOf(c)) for (const v of demand(c, p)) expect(v).toBeLessThanOrEqual(6);
    }
  });

  it('demand, remaining, shortages, wishes and fits agree for all eleven selections', () => {
    for (const c of WISH_CASES)
      for (const sel of selections(c)) {
        const need = demand(c, sel);
        expect(remaining(c, sel)).toEqual(need.map((v, j) => c.pantry[j] - v));
        expect(shortages(c, sel).map((s) => s.jar)).toEqual([0, 1, 2].filter((j) => need[j] > c.pantry[j]));
        for (const w of [0, 1])
          expect(wishKept(c, sel, w)).toBe(sel.some((d) => c.dishes[d].cost[c.wishes![w]] > 0));
        expect(missedWishes(c, sel)).toEqual([0, 1].filter((w) => !wishKept(c, sel, w)));
        expect(fits(c, sel)).toBe(
          sel.length === 2 && shortages(c, sel).length === 0 && missedWishes(c, sel).length === 0,
        );
      }
  });

  it('repair reaches a menu that fits in at most three edits from every selection, in any card order', () => {
    const orders = (function perms(xs: number[]): number[][] {
      return xs.length <= 1
        ? [xs]
        : xs.flatMap((x) => perms(xs.filter((y) => y !== x)).map((p) => [x, ...p]));
    })([0, 1, 2, 3]);
    expect(orders).toHaveLength(24);
    for (const c of WISH_CASES)
      for (const order of orders)
        for (const start of selections(c)) {
          let sel = [...start];
          let edits = 0;
          for (;;) {
            const step = repair(c, sel, { order });
            if (step === 'lay') break;
            if ('add' in step) {
              expect(sel).not.toContain(step.add);
              sel.push(step.add);
            } else sel.splice(sel.indexOf(step.putBack), 1);
            edits++;
            expect(sel.length).toBeLessThanOrEqual(2);
            expect(edits, `${c.id} from ${start}`).toBeLessThanOrEqual(3);
          }
          expect(fits(c, sel)).toBe(true);
        }
  });

  it('starts an empty blanket with the shared dish, and leads to the other menu once one is laid', () => {
    for (const c of WISH_CASES) {
      const [m1, m2] = menusThatFit(c);
      const shared = m1.find((d) => m2.includes(d))!;
      expect(repair(c, [])).toEqual({ add: shared });
      for (const laid of [m1, m2]) {
        const other = laid === m1 ? m2 : m1;
        let sel: number[] = [];
        for (let i = 0; i < 3; i++) {
          const step = repair(c, sel, { laid: [laid] });
          if (step === 'lay') break;
          if ('add' in step) sel.push(step.add);
          else sel.splice(sel.indexOf(step.putBack), 1);
        }
        expect(sameMenu(sel, other)).toBe(true);
      }
    }
  });

  it('draws two different level 3 cases a round, four-card orders and two different wishing guests', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const [a, b] = makeRound(new Rng(seed), 3);
      expect(a.case).not.toBe(b.case);
      for (const p of [a, b]) {
        expect(WISH_CASES).toContain(p.case);
        expect([...p.order].sort()).toEqual([0, 1, 2, 3]);
        const [g1, g2] = p.wishers!;
        expect(g1).not.toBe(g2);
        for (const g of [g1, g2]) expect(g >= 0 && g < 4).toBe(true);
        seen.add(`${g1}${g2}`);
      }
    }
    expect(seen.size).toBe(12);
    // Levels 1 and 2 draw no wishers, and their seeded rounds are what they were.
    for (const level of [1, 2])
      for (const p of makeRound(new Rng(7), level)) expect(p.wishers).toBeUndefined();
  });

  it('keeps levels 1 and 2 as they were', () => {
    for (const c of [...CASES, ...BATCH_CASES]) {
      expect(c.dishes).toHaveLength(3);
      expect(c.wishes).toBeUndefined();
    }
    for (const c of CASES) expect(pairsOf(c)).toEqual(PAIRS);
    expect(explain(wishCase('A'), named(wishCase('A'), 'Apple Tower', 'Rosy Cups'))).toHaveLength(1);
  });

  it('wish lines name a wish, never a need to avoid something', () => {
    const lines = Object.entries(VOICE)
      .filter(([id]) => id.startsWith('pantry.wish'))
      .flatMap(([, v]) => v);
    expect(lines.length).toBe(3);
    for (const line of lines)
      for (const word of ["can't", 'cannot', 'allergic', 'avoid', 'never', "doesn't eat"])
        expect(line.toLowerCase()).not.toContain(word);
  });

  describe('layout', () => {
    const targets = (l: ReturnType<typeof pantryLayout>): Target[] => [
      ...l.jars.map((b, i) => ({ what: `jar ${i}`, ...b })),
      ...l.places.map((b, i) => ({ what: `place ${i}`, ...b })),
      ...l.cards.map((b, i) => ({ what: `card ${i}`, ...b })),
      ...l.wishers.map((b, i) => ({ what: `wisher ${i}`, ...b })),
      square('bell', l.bell, l.bell.w),
      { what: 'next', ...l.next },
      { what: 'another', ...l.another },
    ];

    it('fits every target upright and sideways with four cards and two wishing friends', () => {
      for (const [name, v] of Object.entries(UPRIGHT_VIEWS)) {
        const l = pantryLayout(v.w, v.h, true, 2, 4);
        expect([l.cards.length, l.wishers.length]).toEqual([4, 2]);
        expect(uprightProblems(v, targets(l)), name).toEqual([]);
      }
      for (const [w, h] of [
        [DESIGN_W, DESIGN_H],
        [1366, 768],
        [1024, 900],
      ]) {
        const l = pantryLayout(w, h, false, 2, 4);
        expect([l.cards.length, l.wishers.length]).toEqual([4, 2]);
        expect(uprightProblems({ w, h }, targets(l)), `${w}x${h}`).toEqual([]);
      }
    });

    it('keeps two places on the blanket with four seats, and no wishers at levels 1 and 2', () => {
      for (const upright of [true, false]) {
        const l = upright ? pantryLayout(768, 1024, true, 2, 4) : pantryLayout(1024, 768, false, 2, 4);
        for (const p of l.places) {
          expect(p.x - p.w / 2).toBeGreaterThanOrEqual(l.blanket.x - l.blanket.w / 2);
          expect(p.x + p.w / 2).toBeLessThanOrEqual(l.blanket.x + l.blanket.w / 2);
        }
        expect(l.seats).toHaveLength(4);
        for (const places of [2, 3] as const)
          expect(pantryLayout(768, 1024, upright, places).wishers).toEqual([]);
      }
    });
  });
});

describe('Picnic Pantry level 4: One dish for both', () => {
  /** Each case's table row (docs/definitions/picnic-pantry-both.md#the-cases-frozen), by dish name. */
  const TABLE: Record<
    Case['id'],
    {
      fit: [string[], number[]][];
      missesWish: [string[], number];
      short: { names: string[]; jar: number; needs: number[]; sum: number; pantry: number }[];
    }
  > = {
    A: {
      fit: [
        [
          ['Orchard Cups', 'Oat Nests'],
          [1, 1, 1],
        ],
        [
          ['Apple Crisp', 'Berry Rafts'],
          [0, 0, 1],
        ],
      ],
      missesWish: [['Apple Crisp', 'Oat Nests'], 0],
      short: [
        { names: ['Orchard Cups', 'Apple Crisp'], jar: 2, needs: [2, 3], sum: 5, pantry: 4 },
        { names: ['Orchard Cups', 'Berry Rafts'], jar: 0, needs: [1, 2], sum: 3, pantry: 2 },
        { names: ['Oat Nests', 'Berry Rafts'], jar: 1, needs: [2, 2], sum: 4, pantry: 3 },
      ],
    },
    B: {
      fit: [
        [
          ['Pear Pancakes', 'Purple Cups'],
          [0, 1, 1],
        ],
        [
          ['Plum Crumble', 'Pear Sails'],
          [1, 0, 1],
        ],
      ],
      missesWish: [['Purple Cups', 'Pear Sails'], 1],
      short: [
        { names: ['Pear Pancakes', 'Plum Crumble'], jar: 1, needs: [1, 2], sum: 3, pantry: 2 },
        { names: ['Pear Pancakes', 'Pear Sails'], jar: 0, needs: [2, 2], sum: 4, pantry: 3 },
        { names: ['Plum Crumble', 'Purple Cups'], jar: 2, needs: [2, 3], sum: 5, pantry: 4 },
      ],
    },
    C: {
      fit: [
        [
          ['Banana Bars', 'Orange Tower'],
          [1, 0, 1],
        ],
        [
          ['Orange Bake', 'Tropic Boats'],
          [1, 1, 0],
        ],
      ],
      missesWish: [['Orange Bake', 'Orange Tower'], 1],
      short: [
        { names: ['Banana Bars', 'Orange Bake'], jar: 1, needs: [2, 2], sum: 4, pantry: 3 },
        { names: ['Banana Bars', 'Tropic Boats'], jar: 2, needs: [1, 2], sum: 3, pantry: 2 },
        { names: ['Tropic Boats', 'Orange Tower'], jar: 0, needs: [2, 3], sum: 5, pantry: 4 },
      ],
    },
    D: {
      fit: [
        [
          ['Sunrise Cups', 'Berry Porridge'],
          [0, 1, 1],
        ],
        [
          ['Lemon Squares', 'Jam Boats'],
          [1, 1, 0],
        ],
      ],
      missesWish: [['Berry Porridge', 'Jam Boats'], 1],
      short: [
        { names: ['Sunrise Cups', 'Lemon Squares'], jar: 2, needs: [1, 2], sum: 3, pantry: 2 },
        { names: ['Sunrise Cups', 'Jam Boats'], jar: 0, needs: [2, 2], sum: 4, pantry: 3 },
        { names: ['Lemon Squares', 'Berry Porridge'], jar: 1, needs: [2, 3], sum: 5, pantry: 4 },
      ],
    },
  };
  const selections = (c: Case): Selection[] => [
    [],
    ...[0, 1, 2, 3].map((d) => [d]),
    ...pairsOf(c).flatMap(([a, b]) => [
      [a, b],
      [b, a],
    ]),
  ];
  const unwished = (c: Case) => [0, 1, 2].find((j) => !c.wishes!.includes(j))!;

  it('each frozen case matches its table row, including reasonFor on every wrong pair', () => {
    expect(BOTH_CASES.map((c) => c.id)).toEqual(['A', 'B', 'C', 'D']);
    for (const c of BOTH_CASES) {
      const row = TABLE[c.id];
      expect(pairsOf(c)).toHaveLength(6);
      const fitting = menusThatFit(c);
      expect(fitting).toHaveLength(2);
      for (const [names, left] of row.fit) {
        const m = named(c, ...names);
        expect(fits(c, m), `${c.id} ${names}`).toBe(true);
        expect(remaining(c, m)).toEqual(left);
        expect(reasonFor(c, m)).toBeNull();
      }
      const [missNames, w] = row.missesWish;
      const missSel = named(c, ...missNames);
      expect(missedWishes(c, missSel)).toEqual([w]);
      expect(shortages(c, missSel)).toEqual([]);
      expect(reasonFor(c, missSel)).toEqual({ wish: w });

      for (const s of row.short) {
        const m = named(c, ...s.names);
        expect(missedWishes(c, m)).toEqual([]);
        expect(shortages(c, m)).toEqual([{ jar: s.jar, short: s.sum - s.pantry }]);
        expect(reasonFor(c, m)).toEqual({ jar: s.jar, needs: s.needs, sum: s.sum, pantry: s.pantry });
      }
    }
  });

  it('every case shares the level 4 properties and keeps a shortage on a wished jar', () => {
    for (const c of BOTH_CASES) {
      const [w0, w1] = c.wishes!;
      const u = unwished(c);
      expect(w0).toBeLessThan(w1);
      expect(c.dishes).toHaveLength(4);
      const both = c.dishes.filter((d) => d.cost[w0] > 0 && d.cost[w1] > 0);
      expect(both).toHaveLength(1);
      expect(both[0].cost[u]).toBe(0);
      for (const d of c.dishes) {
        const total = d.cost[0] + d.cost[1] + d.cost[2];
        expect(total).toBeGreaterThanOrEqual(2);
        expect(total).toBeLessThanOrEqual(4);
        expect(d.cost.filter((v) => v > 0)).toHaveLength(2);
        expect(d.cost.every((v, j) => v <= c.pantry[j])).toBe(true);
        if (d !== both[0]) {
          expect(Number(d.cost[w0] > 0) + Number(d.cost[w1] > 0)).toBe(1);
          expect(d.cost[u]).toBeGreaterThan(0);
        }
      }
      for (const n of c.pantry) expect(n >= 2 && n <= 6).toBe(true);
      const [m1, m2] = menusThatFit(c);
      // Disjoint menus, and the both-wish dish is in exactly one.
      expect(m1.filter((d) => m2.includes(d))).toEqual([]);
      const bothIdx = c.dishes.indexOf(both[0]);
      expect(Number(m1.includes(bothIdx)) + Number(m2.includes(bothIdx))).toBe(1);
      expect(remaining(c, m1)).not.toEqual(remaining(c, m2));
      // Every dish is in some menu that fits.
      for (let d = 0; d < 4; d++) expect(m1.includes(d) || m2.includes(d)).toBe(true);
      // Every wrong pair fails for one reason; at least one pair is short on a wished jar.
      const wrong = pairsOf(c).filter((p) => !fits(c, p));
      expect(wrong).toHaveLength(4);
      for (const p of wrong)
        expect(missedWishes(c, p).length + shortages(c, p).length, `${c.id} ${p}`).toBe(1);
      expect(wrong.some((p) => shortages(c, p).some((s) => c.wishes!.includes(s.jar)))).toBe(true);
      for (const p of pairsOf(c)) for (const v of demand(c, p)) expect(v).toBeLessThanOrEqual(5);
    }
  });

  it('repair reaches a menu that fits in at most two edits from every selection, in any card order', () => {
    const orders = (function perms(xs: number[]): number[][] {
      return xs.length <= 1
        ? [xs]
        : xs.flatMap((x) => perms(xs.filter((y) => y !== x)).map((p) => [x, ...p]));
    })([0, 1, 2, 3]);
    expect(orders).toHaveLength(24);
    for (const c of BOTH_CASES)
      for (const order of orders)
        for (const start of selections(c)) {
          let sel = [...start];
          let edits = 0;
          for (;;) {
            const step = repair(c, sel, { order });
            if (step === 'lay') break;
            if ('add' in step) {
              expect(sel).not.toContain(step.add);
              sel.push(step.add);
            } else sel.splice(sel.indexOf(step.putBack), 1);
            edits++;
            expect(sel.length).toBeLessThanOrEqual(2);
            expect(edits, `${c.id} from ${start}`).toBeLessThanOrEqual(2);
          }
          expect(fits(c, sel)).toBe(true);
        }
  });

  it('with a menu laid, repair from empty leads to the other menu', () => {
    for (const c of BOTH_CASES) {
      const [m1, m2] = menusThatFit(c);
      for (const laid of [m1, m2]) {
        const other = laid === m1 ? m2 : m1;
        let sel: number[] = [];
        for (let i = 0; i < 2; i++) {
          const step = repair(c, sel, { laid: [laid] });
          if (step === 'lay') break;
          if ('add' in step) sel.push(step.add);
          else sel.splice(sel.indexOf(step.putBack), 1);
        }
        expect(repair(c, sel, { laid: [laid] })).toBe('lay');
        expect(sameMenu(sel, other)).toBe(true);
      }
    }
  });

  it('draws two different level 4 cases a round, four-card orders and two different wishing guests', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const [a, b] = makeRound(new Rng(seed), 4);
      expect(a.case).not.toBe(b.case);
      for (const p of [a, b]) {
        expect(BOTH_CASES).toContain(p.case);
        expect([...p.order].sort()).toEqual([0, 1, 2, 3]);
        const [g1, g2] = p.wishers!;
        expect(g1).not.toBe(g2);
        for (const g of [g1, g2]) expect(g >= 0 && g < 4).toBe(true);
        seen.add(`${g1}${g2}`);
      }
    }
    expect(seen.size).toBe(12);
  });

  it('no level 4 dish name repeats a name from levels 1 to 3', () => {
    const earlier = new Set(
      [...CASES, ...BATCH_CASES, ...WISH_CASES].flatMap((c) => c.dishes.map((d) => d.name)),
    );
    for (const c of BOTH_CASES)
      for (const d of c.dishes) expect(earlier.has(d.name), `${c.id} ${d.name}`).toBe(false);
  });
});
