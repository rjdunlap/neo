import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { corners, MIN_TARGET, overlaps, siphonLayout, siphonY } from './layout';
import {
  LEVELS,
  MAX_SIPHON_STEP,
  nextSiphonCase,
  openSiphon,
  planFor,
  pressSiphon,
  reachesSiphon,
  SIPHON_CASES,
  siphonHint,
  siphonPlan,
  siphonStart,
  waterBotMove,
  wastedFall,
  type SiphonState,
} from './logic';

/** Water Road level 7, The siphon: docs/definitions/water-road-6-8.md (level 7). */
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const plans = SEEDS.map((s) => siphonPlan(new Rng(s)));
const heights = Array.from({ length: MAX_SIPHON_STEP + 1 }, (_, i) => i);

describe('level 7: plans', () => {
  it('is the siphon level at the top of school, without renumbering levels 1–6', () => {
    expect(planFor(7).id).toBe('siphon');
    expect(planFor(6).id).toBe('contour');
    expect(LEVELS.school?.max).toBe(8);
    expect(rangeFor(LEVELS, 'school').max).toBe(8);
  });

  it('the water arrives exactly when the receiving tank is lower than the header, over every pair 0–8', () => {
    for (const h of heights) for (const r of heights) expect(reachesSiphon(h, r)).toBe(r < h);
  });

  it('case 1 is header 5 or 6 with the tank one or two above; case 2 starts level, header 4–7', () => {
    for (const plan of plans) {
      expect(plan.cases).toHaveLength(SIPHON_CASES);
      const [a, b] = plan.cases;
      expect([5, 6]).toContain(a.header);
      expect([1, 2]).toContain(a.start - a.header);
      expect(b.header).toBeGreaterThanOrEqual(4);
      expect(b.header).toBeLessThanOrEqual(7);
      expect(b.start).toBe(b.header);
      for (const c of plan.cases) {
        expect(c.start).toBeLessThanOrEqual(MAX_SIPHON_STEP);
        expect(c.start).toBeGreaterThanOrEqual(0);
        expect(reachesSiphon(c.header, c.start)).toBe(false);
        // Solvable: some tank height is below the header and within range.
        expect(heights.some((r) => reachesSiphon(c.header, r))).toBe(true);
        expect(siphonStart(plan, plan.cases.indexOf(c))).toEqual({
          case: plan.cases.indexOf(c),
          receiving: c.start,
          done: false,
        });
      }
    }
  });

  it('seeds vary the plan and the same seed gives the same plan', () => {
    expect(new Set(plans.map((p) => p.cases[0].header))).toEqual(new Set([5, 6]));
    expect(new Set(plans.map((p) => p.cases[1].header))).toEqual(new Set([4, 5, 6, 7]));
    expect(new Set(plans.map((p) => p.cases[0].start - p.cases[0].header))).toEqual(new Set([1, 2]));
    expect(siphonPlan(new Rng(42))).toEqual(siphonPlan(new Rng(42)));
  });
});

describe('level 7: accounting and the hint', () => {
  it('pressing an arrow is free, steps by one, and bumps softly at 0 and 8', () => {
    for (const plan of plans.slice(0, 50)) {
      let s = siphonStart(plan);
      const r0 = s.receiving;
      const up = pressSiphon(s, 1);
      expect(up.bumped).toBe(r0 === MAX_SIPHON_STEP);
      expect(up.state.receiving).toBe(Math.min(r0 + 1, MAX_SIPHON_STEP));
      expect(up.state.done).toBe(false);
      for (let k = 0; k < 12; k++) s = pressSiphon(s, 1).state;
      expect(s.receiving).toBe(MAX_SIPHON_STEP);
      expect(pressSiphon(s, 1)).toEqual({ state: s, bumped: true });
      for (let k = 0; k < 12; k++) s = pressSiphon(s, -1).state;
      expect(s.receiving).toBe(0);
      expect(pressSiphon(s, -1)).toEqual({ state: s, bumped: true });
      expect(pressSiphon(s, 1)).toEqual({ state: { ...s, receiving: 1 }, bumped: false });
    }
  });

  it('opening short leaves everything unchanged; arriving sets done; wasted fall never blocks arrival', () => {
    for (const plan of plans) {
      for (let i = 0; i < plan.cases.length; i++) {
        const header = plan.cases[i].header;
        for (const r of heights) {
          const s: SiphonState = { case: i, receiving: r, done: false };
          const o = openSiphon(plan, s);
          if (r >= header) {
            expect(o.event).toBe('short');
            expect(o.state).toEqual(s);
            expect(o.wasted).toBe(false);
          } else {
            expect(o.event).toBe('arrives');
            expect(o.state).toEqual({ ...s, done: true });
            expect(o.wasted).toBe(wastedFall(header, r));
          }
        }
      }
    }
    expect(wastedFall(6, 3)).toBe(true);
    expect(wastedFall(6, 4)).toBe(false);
    expect(wastedFall(6, 5)).toBe(false);
    expect(wastedFall(6, 6)).toBe(false);
  });

  it('the hint is the down arrow iff the tank is not lower than the header; following it always arrives', () => {
    for (const plan of plans.slice(0, 100)) {
      for (let i = 0; i < plan.cases.length; i++) {
        const header = plan.cases[i].header;
        for (const r of heights) {
          let s: SiphonState = { case: i, receiving: r, done: false };
          const h = siphonHint(plan, s);
          if (r >= header) expect(h).toEqual({ dir: -1 });
          else expect(h).toBeNull();
          for (let guard = 0; guard < 12 && siphonHint(plan, s); guard++) {
            const before = s.receiving;
            const p = pressSiphon(s, -1);
            expect(p.bumped).toBe(false);
            expect(p.state.receiving).toBe(before - 1);
            s = p.state;
          }
          expect(siphonHint(plan, s)).toBeNull();
          const o = openSiphon(plan, s);
          expect(o.event).toBe('arrives');
          expect(o.state.done).toBe(true);
          // The hint stops at the first tank that arrives, so it never wastes more than needed.
          expect(r >= header ? s.receiving : r).toBe(r >= header ? header - 1 : r);
        }
      }
    }
  });

  it('a finished case gives no hint and no ghost move', () => {
    const plan = plans[0];
    const s: SiphonState = { case: 0, receiving: 0, done: true };
    expect(siphonHint(plan, s)).toBeNull();
    expect(waterBotMove(plan, s)).toBeNull();
    expect(pressSiphon(s, 1)).toEqual({ state: s, bumped: false });
  });

  it('the ghost finger plays both cases to the end and never opens short', () => {
    for (const plan of plans) {
      let s = siphonStart(plan);
      for (let guard = 0; guard < 40; guard++) {
        const m = waterBotMove(plan, s);
        if (!m) break;
        if ('drag' in m || m.tap === 'card') throw new Error('only arrows and Open at level 7');
        if (m.tap === 'open') {
          const o = openSiphon(plan, s);
          expect(o.event).toBe('arrives');
          s = o.state.case + 1 < plan.cases.length ? nextSiphonCase(plan, o.state) : o.state;
        } else {
          expect(m.dir).toBe(-1);
          s = pressSiphon(s, m.dir).state;
        }
      }
      expect(s.case).toBe(1);
      expect(s.done).toBe(true);
    }
  });
});

describe('level 7: layout', () => {
  const short = computeView(375, 601, NO_INSETS, true);
  const views = {
    sideways: computeView(1024, 768),
    ...UPRIGHT_VIEWS,
    short,
  };
  for (const [name, v] of Object.entries(views))
    it(`fits at ${name}: inputs at least 100, inside, clear of the corners and each other`, () => {
      const l = siphonLayout(v);
      expect(l).not.toBeNull();
      const rs = [l!.up, l!.down, l!.open];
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
      // The tank heights climb up the screen, and the header sits left of the receiving tank.
      expect(siphonY(l!, 8)).toBeLessThan(siphonY(l!, 0));
      expect(siphonY(l!, 0)).toBe(l!.floor);
      expect(l!.headerX).toBeLessThan(l!.receivingX);
      if (v.upright) {
        const targets: Target[] = Object.entries({ up: l!.up, down: l!.down, open: l!.open }).map(
          ([what, r]) => ({
            what,
            x: r.x + r.w / 2,
            y: r.y + r.h / 2,
            w: r.w,
            h: r.h,
          }),
        );
        expect(uprightProblems(v, targets)).toEqual([]);
      }
    });
});
