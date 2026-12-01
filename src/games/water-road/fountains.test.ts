import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { corners, fountainLayout, fountainY, MIN_TARGET, overlaps } from './layout';
import {
  FOUNTAIN_DAY_SET,
  fountainPlan,
  fountainProblem,
  fountainsFirst,
  fountainsHint,
  fountainStart,
  LEVELS,
  MAX_OUTLET,
  MIN_OUTLET,
  nextFountainDay,
  openFountains,
  planFor,
  pressOutlet,
  runsAt,
  waterBotMove,
  type FountainState,
  type Outlets,
} from './logic';

/** Water Road level 8, The fountains first: docs/definitions/water-road-6-8.md (level 8). */
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const plans = SEEDS.map((s) => fountainPlan(new Rng(s)));
const hs = [1, 2, 3, 4, 5];
const triples: Outlets[] = hs.flatMap((fountains) =>
  hs.flatMap((baths) => hs.map((houses) => ({ fountains, baths, houses }))),
);
const key = (o: Outlets) => `${o.fountains},${o.baths},${o.houses}`;
const l1 = (a: Outlets, b: Outlets) =>
  Math.abs(a.fountains - b.fountains) + Math.abs(a.baths - b.baths) + Math.abs(a.houses - b.houses);

describe('level 8: plans', () => {
  it('is the fountains level at the top of school, without renumbering levels 1–7', () => {
    expect(planFor(8).id).toBe('fountains');
    expect(planFor(7).id).toBe('siphon');
    expect(LEVELS.school?.max).toBe(8);
    expect(rangeFor(LEVELS, 'school').max).toBe(8);
  });

  it('every plan has both days with distinct (dry, full), each starting invalid', () => {
    const orders = new Set<string>();
    for (const plan of plans) {
      expect(plan.level).toBe(8);
      expect(plan.days).toHaveLength(2);
      expect(new Set(plan.days.map((d) => `${d.dry}/${d.full}`))).toEqual(new Set(['2/4', '1/3']));
      orders.add(plan.days.map((d) => d.dry).join());
      for (const d of plan.days) {
        expect(d.dry).toBeLessThan(d.full);
        expect(fountainsFirst(d, d.start)).toBe(false);
        for (const h of Object.values(d.start)) {
          expect(h).toBeGreaterThanOrEqual(MIN_OUTLET);
          expect(h).toBeLessThanOrEqual(MAX_OUTLET);
        }
      }
    }
    expect(orders).toEqual(new Set(['2,1', '1,2']));
  });

  it('the same seed gives the same plan, and the shared day set is never mutated', () => {
    const before = JSON.stringify(FOUNTAIN_DAY_SET);
    expect(fountainPlan(new Rng(42))).toEqual(fountainPlan(new Rng(42)));
    const p = fountainPlan(new Rng(7));
    p.days[0].start.baths = 5;
    expect(JSON.stringify(FOUNTAIN_DAY_SET)).toBe(before);
  });
});

describe('level 8: the rule', () => {
  it('an outlet runs when the water reaches it', () => {
    for (const h of hs) for (const s of hs) expect(runsAt(h, s)).toBe(s >= h);
  });

  it('over all 125 triples, accepts exactly fountains <= dry and dry < baths, houses <= full', () => {
    for (const d of FOUNTAIN_DAY_SET) {
      const valid = triples.filter((o) => fountainsFirst(d, o));
      for (const o of triples) {
        const expected =
          o.fountains <= d.dry &&
          o.baths > d.dry &&
          o.baths <= d.full &&
          o.houses > d.dry &&
          o.houses <= d.full;
        expect(fountainsFirst(d, o)).toBe(expected);
        expect(fountainProblem(d, o) === null).toBe(expected);
      }
      expect(valid).toHaveLength(d.dry === 2 ? 8 : 4);
      // Baths above, below and level with houses are all accepted.
      expect(valid.some((o) => o.baths > o.houses)).toBe(true);
      expect(valid.some((o) => o.baths < o.houses)).toBe(true);
      expect(valid.some((o) => o.baths === o.houses)).toBe(true);
    }
  });
});

describe('level 8: accounting', () => {
  it('pressing is free state only, steps by one, and bumps softly at 1 and 5', () => {
    const s = fountainStart(plans[0]);
    for (const outlet of ['fountains', 'baths', 'houses'] as const) {
      let t: FountainState = s;
      for (let k = 0; k < 8; k++) t = pressOutlet(t, outlet, 1).state;
      expect(t.outlets[outlet]).toBe(MAX_OUTLET);
      expect(pressOutlet(t, outlet, 1)).toEqual({ state: t, bumped: true });
      for (let k = 0; k < 8; k++) t = pressOutlet(t, outlet, -1).state;
      expect(t.outlets[outlet]).toBe(MIN_OUTLET);
      expect(pressOutlet(t, outlet, -1)).toEqual({ state: t, bumped: true });
      const up = pressOutlet(t, outlet, 1);
      expect(up.bumped).toBe(false);
      expect(up.state.outlets[outlet]).toBe(2);
      expect(up.state.done).toBe(false);
      expect(Object.keys(up.state).sort()).toEqual(['day', 'done', 'outlets']);
    }
    const done: FountainState = { ...s, done: true };
    expect(pressOutlet(done, 'baths', 1)).toEqual({ state: done, bumped: false });
  });

  it('opening an invalid triple is a miss naming the first problem and moves nothing; valid passes', () => {
    for (const plan of plans.slice(0, 4)) {
      plan.days.forEach((d, i) => {
        for (const o of triples) {
          const s: FountainState = { day: i, outlets: { ...o }, done: false };
          const r = openFountains(plan, s);
          if (fountainsFirst(d, o)) {
            expect(r.event).toBe('pass');
            expect(r.problem).toBeNull();
            expect(r.state).toEqual({ ...s, done: true });
          } else {
            expect(r.event).toBe('miss');
            expect(r.state).toEqual(s);
            expect(r.state.outlets).toEqual(o);
            const expected =
              o.baths <= d.dry || o.houses <= d.dry ? 'bath' : o.fountains > d.dry ? 'fountain' : 'full';
            expect(r.problem).toBe(expected);
          }
        }
      });
    }
  });
});

describe('level 8: the hint', () => {
  it('from all 125 triples, following the hint reaches a valid triple without a bump, in the minimum presses', () => {
    for (const d of FOUNTAIN_DAY_SET) {
      const plan = { level: 8 as const, days: [{ ...d, start: d.start }] };
      const valid = triples.filter((o) => fountainsFirst(d, o));
      for (const o of triples) {
        const minimal = Math.min(...valid.map((v) => l1(o, v)));
        let s: FountainState = { day: 0, outlets: { ...o }, done: false };
        let presses = 0;
        for (let guard = 0; guard < 30; guard++) {
          const h = fountainsHint(plan, s);
          if (!h) break;
          const p = pressOutlet(s, h.outlet, h.dir);
          expect(p.bumped).toBe(false);
          s = p.state;
          presses++;
        }
        expect(fountainsHint(plan, s)).toBeNull();
        expect(fountainsFirst(d, s.outlets)).toBe(true);
        expect(presses).toBe(minimal);
        expect(valid.map(key)).toContain(key(s.outlets));
      }
    }
  });

  it('a valid triple or a finished day gives no hint', () => {
    for (const d of FOUNTAIN_DAY_SET) {
      const plan = { level: 8 as const, days: [{ ...d, start: d.start }] };
      for (const o of triples.filter((t) => fountainsFirst(d, t)))
        expect(fountainsHint(plan, { day: 0, outlets: o, done: false })).toBeNull();
    }
    expect(fountainsHint(plans[0], { ...fountainStart(plans[0]), done: true })).toBeNull();
  });

  it('the first hint of each day raises a low outlet', () => {
    for (const plan of plans) {
      plan.days.forEach((_, i) => {
        const h = fountainsHint(plan, fountainStart(plan, i));
        expect(h?.dir).toBe(1);
        expect(['baths', 'houses']).toContain(h?.outlet);
      });
    }
  });
});

describe('level 8: the ghost finger', () => {
  it('follows the hint, then opens, and finishes both days', () => {
    for (const plan of plans) {
      let s = fountainStart(plan);
      for (let guard = 0; guard < 80; guard++) {
        const m = waterBotMove(plan, s);
        if (!m) break;
        if (!('tap' in m) || (m.tap !== 'outlet' && m.tap !== 'open'))
          throw new Error('only outlets and Open');
        if (m.tap === 'outlet') {
          expect(m).toMatchObject(fountainsHint(plan, s)!);
          const p = pressOutlet(s, m.outlet, m.dir);
          expect(p.bumped).toBe(false);
          s = p.state;
        } else {
          expect(fountainsHint(plan, s)).toBeNull();
          const o = openFountains(plan, s);
          expect(o.event).toBe('pass');
          s = o.state.day + 1 < plan.days.length ? nextFountainDay(plan, o.state) : o.state;
        }
      }
      expect(s.day).toBe(1);
      expect(s.done).toBe(true);
      expect(waterBotMove(plan, s)).toBeNull();
    }
  });
});

describe('level 8: layout', () => {
  const short = computeView(375, 601, NO_INSETS, true);
  const views = { sideways: computeView(1024, 768), ...UPRIGHT_VIEWS, short };
  for (const [name, v] of Object.entries(views))
    it(`fits at ${name}: inputs at least 100, inside, clear of the corners and each other`, () => {
      const l = fountainLayout(v);
      expect(l).not.toBeNull();
      const rs = [...l!.arrows.flatMap((a) => [a.up, a.down]), l!.open];
      expect(rs).toHaveLength(7);
      for (const r of rs) {
        expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(MIN_TARGET);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
        for (const c of corners(v)) expect(overlaps(r, c)).toBe(false);
      }
      for (let i = 0; i < rs.length; i++)
        for (let j = i + 1; j < rs.length; j++) expect(overlaps(rs[i], rs[j])).toBe(false);
      expect(fountainY(l!, 5)).toBeLessThan(fountainY(l!, 1));
      if (v.upright) {
        const targets: Target[] = rs.map((r, i) => ({
          what: `input${i}`,
          x: r.x + r.w / 2,
          y: r.y + r.h / 2,
          w: r.w,
          h: r.h,
        }));
        expect(uprightProblems(v, targets)).toEqual([]);
      }
    });
});
