import { describe, expect, it } from 'vitest';
import {
  CASES,
  HILLSIDE,
  KNOLL,
  QUARTERS,
  TERRACES,
  channelHint,
  dress,
  dryDay,
  expectedSigns,
  fault,
  flowOf,
  fountains,
  isEnd,
  least,
  outlets,
  passes,
  planOf,
  reachable,
  slotName,
  slotNamed,
  springs,
  verdict,
  wet,
  works,
  type Case,
} from './logic';

const plan = (c: Case, names: string[]) =>
  new Set(
    names.map((n) => {
      const s = slotNamed(c, n);
      if (s < 0) throw new Error(n);
      return s;
    }),
  );
const pid = (c: Case, id: string) => c.points.findIndex((p) => p.id === id);
const all = (c: Case) => new Set(c.slots.map((_, i) => i));

/** Every working plan, by size. */
function census(c: Case) {
  const bySize: Record<number, number> = {};
  const working: Set<number>[] = [];
  const reach = reachable(c);
  const reachOutlets = outlets(c).filter((o) => reach.has(o));
  let wetAll = 0;
  for (let m = 0; m < 1 << c.slots.length; m++) {
    const p = planOf(m, c.slots.length);
    if (reachOutlets.every((o) => wet(c, p).has(o))) wetAll++;
    if (!works(c, p)) continue;
    working.push(p);
    bySize[p.size] = (bySize[p.size] ?? 0) + 1;
  }
  return { bySize, working, wetAll };
}

const FACTS = [
  {
    c: HILLSIDE,
    subsets: 4096,
    working: 68,
    wetAll: 276,
    bySize: { 5: 1, 6: 7, 7: 19, 8: 24, 9: 14, 10: 3 },
    least: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H'],
    unreachable: [] as string[],
    stuckSwaps: [[['S-F1'], ['S-A', 'A-F1']]],
  },
  {
    c: TERRACES,
    subsets: 262144,
    working: 280,
    wetAll: 4472,
    bySize: { 8: 1, 9: 10, 10: 39, 11: 77, 12: 84, 13: 51, 14: 16, 15: 2 },
    least: ['S-F1', 'F1-F2', 'F2-G', 'G-F3', 'F3-K', 'F3-B', 'K-H1', 'K-H2'],
    unreachable: [] as string[],
    stuckSwaps: [[['S-F1'], ['S-A', 'A-F1']]],
  },
  {
    c: KNOLL,
    subsets: 131072,
    working: 1008,
    wetAll: 6448,
    bySize: { 6: 1, 7: 13, 8: 67, 9: 180, 10: 281, 11: 265, 12: 149, 13: 46, 14: 6 },
    least: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
    unreachable: ['FX'],
    stuckSwaps: [
      [['S-F1'], ['S-A', 'A-F1']],
      [['F1-F2'], ['F1-C', 'C-F2']],
      [
        ['S-F1', 'F1-F2'],
        ['S-A', 'A-F1', 'F1-C', 'C-F2'],
      ],
    ],
  },
  {
    c: QUARTERS,
    subsets: 131072,
    working: 268,
    wetAll: 5220,
    bySize: { 7: 1, 8: 10, 9: 41, 10: 80, 11: 81, 12: 43, 13: 11, 14: 1 },
    least: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'S2-F3', 'F3-H2'],
    unreachable: [] as string[],
    stuckSwaps: [
      [['S1-F1'], ['S1-A', 'A-F1']],
      [['S2-F3'], ['S1-A', 'A-E', 'E-F3']],
      [['S2-F3'], ['S2-E', 'E-F3']],
      [
        ['S1-F1', 'S2-F3'],
        ['S1-A', 'A-F1', 'A-E', 'E-F3'],
      ],
      [
        ['S1-F1', 'S2-F3'],
        ['S1-A', 'A-F1', 'S2-E', 'E-F3'],
      ],
    ],
  },
];

describe.each(FACTS)('The Water Commissioner, case $c.id', (f) => {
  const { c } = f;
  const { bySize, working, wetAll } = census(c);
  const goodSigns = expectedSigns(c);

  it('matches the exhaustive counts and unreachable outlets in the definition', () => {
    const reach = reachable(c);
    expect(
      outlets(c)
        .filter((o) => !reach.has(o))
        .map((o) => c.points[o].id),
    ).toEqual(f.unreachable);
    expect(1 << c.slots.length).toBe(f.subsets);
    expect(working.length).toBe(f.working);
    expect(bySize).toEqual(f.bySize);
    expect(wetAll).toBe(f.wetAll);
  });

  it('has exactly one least plan, the authored one in water order', () => {
    const found = least(c);
    expect(found).toHaveLength(1);
    expect(new Set(found[0])).toEqual(plan(c, f.least));
    expect(c.least.map((s) => slotName(c, s))).toEqual(f.least);
  });

  it('has the exact stuck plans above the least', () => {
    const stuck = working.filter(
      (p) =>
        p.size > c.least.length &&
        [...p].every((s) => {
          const q = new Set(p);
          q.delete(s);
          return !works(c, q);
        }),
    );
    const expected = f.stuckSwaps.map(([drop, add]) => {
      const s = new Set([...plan(c, f.least)].filter((x) => !drop.some((d) => slotNamed(c, d) === x)));
      plan(c, add).forEach((x) => s.add(x));
      return s;
    });
    expect(stuck).toHaveLength(expected.length);
    for (const exp of expected)
      expect(stuck.some((s) => s.size === exp.size && [...exp].every((x) => s.has(x)))).toBe(true);
    for (const s of stuck) expect(verdict(c, s)).toBe('other-way');
  });

  it('fails fountains first at F1 with every slot laid, from the higher spring', () => {
    const r = fault(c, all(c), goodSigns);
    expect(r?.kind).toBe('first');
    if (r?.kind === 'first') {
      expect(c.points[r.fountain].id).toBe('F1');
      expect(r.spring).toBe(springs(c)[0]);
    }
  });

  it('agrees with a brute-force dry day on every plan that wets every reachable outlet', () => {
    // Every way the dry day's drops could take forks, each drop leaving from either spring: a fountain absorbs a drop and
    // then overflows, a bath or house drinks, a dead end spills. Fountains-first fails exactly when some routing lets a
    // bath or house drink while a reachable fountain of its own quarter is not full.
    const reach = reachable(c);
    const reachOutlets = outlets(c).filter((o) => reach.has(o));
    const fs = fountains(c).filter((fo) => reach.has(fo));
    const sources = springs(c);
    const early = (p: Set<number>): boolean => {
      const out = (u: number) =>
        [...p].flatMap((s) => {
          const fl = flowOf(c, s);
          return fl && fl.from === u ? [fl.to] : [];
        });
      const go = (full: Set<number>, drops: number): boolean => {
        if (drops === 0) return false;
        // Walk one drop from the spring, branching at every fork.
        const walk = (u: number): boolean => {
          const k = c.points[u].kind;
          if (k === 'fountain' && !full.has(u)) return go(new Set([...full, u]), drops - 1);
          if (isEnd(k))
            return (
              fs.some((fo) => !full.has(fo) && c.points[fo].quarter === c.points[u].quarter) ||
              go(full, drops - 1)
            );
          const next = out(u);
          if (!next.length) return go(full, drops - 1);
          return next.some(walk);
        };
        return sources.some(walk);
      };
      return go(new Set(), fs.length);
    };
    let checked = 0;
    for (let m = 0; m < 1 << c.slots.length; m++) {
      const p = planOf(m, c.slots.length);
      if (!reachOutlets.every((o) => wet(c, p).has(o))) continue;
      checked++;
      expect(early(p), slotsOf(c, p)).toBe(!works(c, p));
    }
    expect(checked).toBe(f.wetAll);
  });

  it('flat slots and slots from a bath or house carry nothing on', () => {
    for (const [s, [a, b]] of c.slots.entries()) {
      if (c.points[a].h === c.points[b].h) expect(flowOf(c, s)).toBeNull();
      const fl = flowOf(c, s);
      if (fl && !passes(c.points[fl.from].kind)) {
        const w = wet(c, new Set([...c.least, s]));
        expect(w.has(fl.to) && !c.least.some((t) => flowOf(c, t)?.to === fl.to)).toBe(false);
      }
    }
  });

  it('hints from the empty plan, all slots and every trap reach the least plan one change at a time', () => {
    const startPairs: { p: Set<number>; signs: Set<number> }[] = [
      { p: new Set<number>(), signs: new Set<number>() },
      { p: all(c), signs: new Set(fountains(c)) },
      ...TRAPS.filter((t) => t.c === c).map((t) => ({
        p: plan(c, t.plan),
        signs: new Set((t.signs ?? []).map((id) => pid(c, id))),
      })),
    ];
    for (const start of startPairs) {
      const p = new Set(start.p);
      const signs = new Set(start.signs);
      const diff = () =>
        [...p].filter((s) => !c.least.includes(s)).length +
        c.least.filter((s) => !p.has(s)).length +
        [...signs].filter((x) => !goodSigns.has(x)).length +
        [...goodSigns].filter((x) => !signs.has(x)).length;
      let guard = 40;
      while (guard-- > 0) {
        const h = channelHint(c, p, signs);
        if (!h) break;
        const before = diff();
        if (h.kind === 'sign') {
          if (h.hang) {
            expect(goodSigns.has(h.fountain)).toBe(true);
            expect(signs.has(h.fountain)).toBe(false);
            signs.add(h.fountain);
          } else {
            expect(goodSigns.has(h.fountain)).toBe(false);
            expect(signs.has(h.fountain)).toBe(true);
            signs.delete(h.fountain);
          }
        } else if (h.lay) {
          expect(c.least).toContain(h.slot);
          expect(p.has(h.slot)).toBe(false);
          p.add(h.slot);
        } else {
          expect(c.least).not.toContain(h.slot);
          expect(p.has(h.slot)).toBe(true);
          p.delete(h.slot);
        }
        expect(diff()).toBe(before - 1);
      }
      expect(p).toEqual(new Set(c.least));
      expect(signs).toEqual(goodSigns);
      expect(verdict(c, p, signs)).toBe('finish');
    }
  });

  it('the dry day shows the verdict: an early drink when fountains first fails, the chain otherwise', () => {
    const reach = reachable(c);
    const fs = fountains(c).filter((fo) => reach.has(fo));
    const good = dryDay(c, new Set(c.least), goodSigns);
    expect(good).toHaveLength(fs.length);
    expect(good.map((d) => d.path[d.path.length - 1])).toEqual(fs);
    for (const t of TRAPS.filter((x) => x.c === c && x.kind === 'first')) {
      const p = plan(c, t.plan);
      const signs = new Set((t.signs ?? []).map((id) => pid(c, id)));
      const r = fault(c, p, signs)!;
      const first = dryDay(c, p, signs)[0].path;
      if (r.kind === 'first') {
        expect(first[first.length - 1]).toBe(r.outlet);
        expect(first).not.toContain(r.fountain);
      }
    }
  });

  it('the seed only dresses the slope', () => {
    let seed = 1;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const d = dress(c, rng);
    const reach = reachable(c);
    const fs = fountains(c).filter((fo) => reach.has(fo));
    expect([...d.dropOrder].sort()).toEqual(fs.map((_, i) => i));
    expect(d.houseStyle).toHaveLength(c.points.length);
  });
});

const slotsOf = (c: Case, p: Set<number>) => [...p].map((s) => slotName(c, s)).join(' ');

const TRAPS: {
  c: Case;
  plan: string[];
  signs?: string[];
  kind: string;
  fountain?: string;
  outlet?: string;
  outlets?: string[];
  slot?: string;
  why?: string;
  spring?: string;
}[] = [
  {
    c: HILLSIDE,
    plan: ['S-F1', 'F1-F2', 'F1-B', 'F2-D', 'D-H'],
    kind: 'first',
    fountain: 'F2',
    outlet: 'B',
  },
  { c: HILLSIDE, plan: ['S-F1', 'F1-F2', 'F2-B', 'B-H'], kind: 'dry', outlet: 'H', slot: 'B-H', why: 'end' },
  {
    c: HILLSIDE,
    plan: ['S-A', 'A-C', 'C-F2', 'S-F1', 'F2-B', 'F2-D', 'D-H'],
    kind: 'dry',
    outlet: 'F2',
    slot: 'C-F2',
    why: 'flat',
  },
  {
    c: TERRACES,
    plan: ['S-F1', 'F1-F2', 'F1-E', 'E-F3', 'F3-K', 'F3-B', 'K-H1', 'K-H2'],
    kind: 'first',
    fountain: 'F2',
    outlet: 'B',
  },
  {
    c: TERRACES,
    plan: ['S-F1', 'S-A', 'A-F2', 'F2-G', 'G-F3', 'F3-K', 'F3-B', 'K-H1', 'K-H2'],
    kind: 'first',
    fountain: 'F1',
    outlet: 'B',
  },
  {
    c: TERRACES,
    plan: ['S-F1', 'F1-F2', 'F2-G', 'G-K', 'K-H1', 'K-H2', 'G-F3', 'F3-B'],
    kind: 'first',
    fountain: 'F3',
    outlet: 'H1',
    outlets: ['H1', 'H2'],
  },
  {
    c: TERRACES,
    plan: ['S-F1', 'F1-F2', 'F2-G', 'G-F3', 'F3-K', 'F3-B', 'K-H1', 'H1-H2'],
    kind: 'dry',
    outlet: 'H2',
    slot: 'H1-H2',
    why: 'end',
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
    signs: [],
    kind: 'unsaid',
    fountain: 'FX',
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
    signs: ['FX', 'F1'],
    kind: 'signed',
    fountain: 'F1',
  },
  {
    c: KNOLL,
    plan: ['FX-C', 'C-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
    signs: ['FX'],
    kind: 'dry',
    outlet: 'F1',
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'S-C', 'C-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2'],
    signs: ['FX'],
    kind: 'first',
    fountain: 'F1',
    outlet: 'B',
    outlets: ['B', 'H1', 'H2'],
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'F2-B', 'F1-C', 'C-D', 'D-H1', 'D-H2'],
    signs: ['FX'],
    kind: 'first',
    fountain: 'F2',
    outlet: 'H1',
    outlets: ['H1', 'H2'],
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'S-A', 'A-B', 'F2-D', 'D-H1', 'D-H2'],
    signs: ['FX'],
    kind: 'first',
    fountain: 'F1',
    outlet: 'B',
    outlets: ['B'],
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'B-H1', 'D-H2'],
    signs: ['FX'],
    kind: 'dry',
    outlet: 'H1',
    slot: 'B-H1',
    why: 'end',
  },
  {
    c: KNOLL,
    plan: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'H1-H2'],
    signs: ['FX'],
    kind: 'dry',
    outlet: 'H2',
    slot: 'H1-H2',
    why: 'flat',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'S2-F3', 'F3-H2', 'S2-E', 'E-F2'],
    kind: 'first',
    fountain: 'F1',
    outlet: 'B',
    outlets: ['B', 'H1'],
    spring: 'S2',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2', 'S2-F3'],
    kind: 'first',
    fountain: 'F3',
    outlet: 'H2',
    outlets: ['H2'],
    spring: 'S1',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'S2-F3', 'F3-D', 'D-H2'],
    kind: 'first',
    fountain: 'F3',
    outlet: 'H2',
    outlets: ['H2'],
    spring: 'S1',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'S2-F3', 'F3-H2', 'F3-D', 'D-H1'],
    kind: 'first',
    fountain: 'F1',
    outlet: 'H1',
    outlets: ['H1'],
    spring: 'S2',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'F2-F3', 'F3-H2'],
    kind: 'dry',
    outlet: 'F3',
    slot: 'F2-F3',
    why: 'flat',
  },
  {
    c: QUARTERS,
    plan: ['S1-F1', 'F1-F2', 'F2-B', 'B-H1', 'S2-F3', 'F3-H2'],
    kind: 'dry',
    outlet: 'H1',
    slot: 'B-H1',
    why: 'end',
  },
];

describe('The Water Commissioner traps', () => {
  it.each(TRAPS.map((t, i) => [i, t] as const))('trap %i returns its named fault', (_, t) => {
    const signs = new Set((t.signs ?? []).map((id) => pid(t.c, id)));
    const r = fault(t.c, plan(t.c, t.plan), signs);
    expect(r?.kind).toBe(t.kind);
    if (r?.kind === 'unsaid' || r?.kind === 'signed') {
      expect(t.c.points[r.fountain].id).toBe(t.fountain);
    }
    if (r?.kind === 'first') {
      expect(t.c.points[r.fountain].id).toBe(t.fountain);
      expect(t.c.points[r.outlet].id).toBe(t.outlet);
      if (t.outlets) expect(r.outlets.map((o) => t.c.points[o].id)).toEqual(t.outlets);
      if (t.spring) expect(t.c.points[r.spring].id).toBe(t.spring);
    }
    if (r?.kind === 'dry') {
      expect(t.c.points[r.outlet].id).toBe(t.outlet);
      expect(r.slot === undefined ? undefined : slotName(t.c, r.slot).split('-').sort()).toEqual(
        t.slot?.split('-').sort(),
      );
      expect(r.why).toBe(t.why);
    }
    expect(verdict(t.c, plan(t.c, t.plan), signs)).toBe('miss');
  });

  it('a working plan with a spare channel says one can be lifted', () => {
    const p = new Set([...HILLSIDE.least, slotNamed(HILLSIDE, 'S-A')]);
    expect(verdict(HILLSIDE, p)).toBe('extra');
    const k = plan(KNOLL, ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2', 'S-FX', 'FX-C', 'C-F2']);
    expect(verdict(KNOLL, k, new Set([pid(KNOLL, 'FX')]))).toBe('extra');
    const q = new Set([...QUARTERS.least, slotNamed(QUARTERS, 'S2-E'), slotNamed(QUARTERS, 'E-F3')]);
    expect(verdict(QUARTERS, q)).toBe('extra');
    expect(verdict(QUARTERS, new Set(QUARTERS.least))).toBe('finish');
    const long = plan(QUARTERS, ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'S1-A', 'A-E', 'E-F3', 'F3-H2']);
    expect(verdict(QUARTERS, long)).toBe('other-way');
  });

  it('two springs: the east spring alone, the west spring alone and the joint reading', () => {
    const c = QUARTERS;
    const from = (sp: string) =>
      new Set(c.slots.flatMap((_, s) => (flowOf(c, s)?.from === pid(c, sp) ? [s] : [])));
    const east = from('S2');
    const west = from('S1');
    const ends = outlets(c).filter((o) => isEnd(c.points[o].kind));
    // The joint reading: every fountain before every bath and house, town-wide.
    const joint = (p: Set<number>) =>
      outlets(c).every((o) => wet(c, p).has(o)) &&
      fountains(c).every((fo) => {
        const w = wet(c, p, fo);
        return ends.every((e) => !w.has(e));
      });
    let noEast = 0;
    let noWest = 0;
    let jointWorks = 0;
    const noEastBySize: Record<number, number> = {};
    for (let m = 0; m < 1 << c.slots.length; m++) {
      const p = planOf(m, c.slots.length);
      if (joint(p)) jointWorks++;
      if (!works(c, p)) continue;
      if (![...p].some((s) => east.has(s))) {
        noEast++;
        noEastBySize[p.size] = (noEastBySize[p.size] ?? 0) + 1;
      }
      if (![...p].some((s) => west.has(s))) noWest++;
    }
    expect(noEast).toBe(12);
    expect(Math.min(...Object.keys(noEastBySize).map(Number))).toBe(9);
    expect(noEastBySize[9]).toBe(2);
    expect(noWest).toBe(0);
    expect(jointWorks).toBe(0);
  });

  it('every case keeps heights falling with screen height and points within the grid', () => {
    for (const c of CASES)
      for (const p of c.points) for (const q of c.points) if (p.h > q.h) expect(p.y).toBeLessThan(q.y);
  });
});
