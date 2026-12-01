import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { contourLayout, corners, MIN_TARGET, overlaps } from './layout';
import {
  activeRoad,
  chooseRoute,
  contourHint,
  contourPlan,
  contourRoad,
  contourStart,
  CONTOUR_CASES,
  fallingSettings,
  fallNeeded,
  falls,
  LEVELS,
  MAX_CONTOUR_STEP,
  nextCase,
  openContour,
  planFor,
  pressContour,
  pressesLeft,
  ROUTES,
  stretchesOf,
  Tally,
  waterBotMove,
  type ContourPlan,
  type ContourState,
  type Route,
} from './logic';

/** Water Road level 6, Round the hill or through it: docs/definitions/water-road-6-8.md (level 6). */
const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
const plans = SEEDS.map((s) => contourPlan(new Rng(s)));
const blank = (route: Route) => (route === 'round' ? [0, 0, 0, 0] : [0]);
const settings = (c: ContourPlan['cases'][number], route: Route) =>
  fallingSettings(contourRoad(c, route, blank(route)));

describe('level 6: plans', () => {
  it('is the contour level (school, under the siphon), without renumbering levels 1–5', () => {
    expect(planFor(6).id).toBe('contour');
    expect(planFor(5).id).toBe('valley');
    expect(planFor(4).id).toBe('downhill');
    expect(planFor(7).id).toBe('siphon');
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 3, max: 8 });
    expect(rangeFor(LEVELS, 'prek')).toEqual({ min: 2, max: 4 });
  });

  it('two cases; heights 0–7; both roads always have a falling setting; the sill sits between', () => {
    for (const plan of plans) {
      expect(plan.cases).toHaveLength(CONTOUR_CASES);
      for (const c of plan.cases) {
        expect(c.spring).toBeLessThanOrEqual(MAX_CONTOUR_STEP);
        expect(c.spring - c.fountain).toBeGreaterThanOrEqual(5);
        expect(c.fountain).toBeLessThan(c.sill);
        expect(c.sill).toBeLessThan(c.spring);
        for (const route of ROUTES) {
          expect(settings(c, route).length).toBeGreaterThanOrEqual(1);
          // Neither road starts already falling, and every start is in range.
          expect(falls(contourRoad(c, route, c.start[route]))).toBe(false);
          for (const h of c.start[route]) {
            expect(h).toBeGreaterThanOrEqual(0);
            expect(h).toBeLessThanOrEqual(MAX_CONTOUR_STEP);
          }
          expect(c.start[route]).toHaveLength(stretchesOf(route) - 1);
        }
      }
    }
  });

  it('the tunnel is always shorter, but neither road needs less fall in both cases', () => {
    for (const plan of plans) {
      const [a, b] = plan.cases;
      expect(stretchesOf('tunnel')).toBeLessThan(stretchesOf('round'));
      const tunnelCheaper = plan.cases.map((c) => fallNeeded(c, 'tunnel') < fallNeeded(c, 'round'));
      const roundCheaper = plan.cases.map((c) => fallNeeded(c, 'round') < fallNeeded(c, 'tunnel'));
      expect(tunnelCheaper.filter(Boolean)).toHaveLength(1);
      expect(roundCheaper.filter(Boolean)).toHaveLength(1);
      // The least fall each road needs is exactly what its falling settings use.
      for (const c of [a, b])
        for (const route of ROUTES)
          expect(c.spring - c.fountain).toBeGreaterThanOrEqual(fallNeeded(c, route));
    }
  });

  it('the authored counts: 6 → 1 has one round setting and two tunnel settings; 7 → 1 has five and one', () => {
    const six = { spring: 6, fountain: 1, sill: 3 };
    const seven = { spring: 7, fountain: 1, sill: 5 };
    const count = (c: typeof six, route: Route) =>
      fallingSettings(contourRoad(c, route, blank(route))).length;
    expect(fallingSettings(contourRoad(six, 'round', blank('round')))).toEqual([[5, 4, 3, 2]]);
    expect(count(six, 'tunnel')).toBe(2);
    expect(count(seven, 'round')).toBe(5);
    expect(count(seven, 'tunnel')).toBe(1);
  });

  it('seeds vary the order and the shifted 7 → 2 case', () => {
    const firsts = new Set(plans.map((p) => `${p.cases[0].spring}-${p.cases[0].fountain}`));
    expect(firsts).toEqual(new Set(['6-1', '7-2', '7-1']));
    const same = contourPlan(new Rng(42));
    expect(contourPlan(new Rng(42))).toEqual(same);
  });
});

describe('level 6: accounting and the hint', () => {
  it('switching roads and pressing arrows are free and keep each road; a press stays within 0–7', () => {
    for (const plan of plans.slice(0, 50)) {
      let s = contourStart(plan);
      const round = [...s.piers.round];
      s = chooseRoute(s, 'tunnel');
      expect(s.route).toBe('tunnel');
      expect(s.piers.round).toEqual(round);
      for (let k = 0; k < 10; k++) s = pressContour(plan, s, 0, 1).state;
      expect(s.piers.tunnel[0]).toBe(MAX_CONTOUR_STEP);
      expect(pressContour(plan, s, 0, 1).bumped).toBe(true);
      s = chooseRoute(s, 'round');
      expect(s.piers.round).toEqual(round);
    }
  });

  it('an opening that pools is one miss and changes nothing; either falling road completes the case', () => {
    for (const plan of plans.slice(0, 50)) {
      const t = new Tally();
      let s = contourStart(plan);
      const o = openContour(plan, s);
      expect(o.event).toBe('stuck');
      expect(o.state).toEqual(s);
      t.miss();
      expect(t.misses).toBe(1);
      expect(t.glowing).toBe(false);
      for (const route of ROUTES) {
        const c = plan.cases[0];
        s = { ...chooseRoute(contourStart(plan), route) };
        s.piers = { ...s.piers, [route]: settings(c, route)[0] };
        const ok = openContour(plan, s);
        expect(ok.event).toBe('falls');
        expect(ok.state.done).toBe(true);
      }
    }
  });

  it('the hint counts at most once per case', () => {
    const t = new Tally();
    t.miss();
    t.miss();
    t.help();
    expect(t.hints).toBe(1);
    t.next();
    expect(t.glowing).toBe(false);
    t.help();
    expect(t.hints).toBe(2);
  });

  it('on either road, from random reachable states, every hinted press strictly reduces the presses left to 0', () => {
    for (const [i, plan] of plans.entries()) {
      const rng = new Rng(1000 + i);
      for (const route of ROUTES)
        for (let k = 0; k < plan.cases.length; k++) {
          let s: ContourState = chooseRoute(contourStart(plan, k), route);
          for (let w = 0; w < 6; w++)
            s = pressContour(
              plan,
              s,
              rng.int(0, s.piers[route].length - 1),
              rng.pick([1, -1] as const),
            ).state;
          for (let guard = 0; guard < 40; guard++) {
            const h = contourHint(plan, s);
            if (!h) break;
            const before = pressesLeft(activeRoad(plan, s));
            s = pressContour(plan, s, h.pier, h.dir).state;
            expect(pressesLeft(activeRoad(plan, s))).toBe(before - 1);
          }
          expect(falls(activeRoad(plan, s))).toBe(true);
        }
    }
  });

  it('the ghost finger never opens a road that pools and finishes both cases', () => {
    for (const plan of plans) {
      let s = contourStart(plan);
      for (let guard = 0; guard < 80; guard++) {
        const m = waterBotMove(plan, s);
        if (!m) break;
        if ('drag' in m || m.tap === 'card' || m.tap === 'outlet')
          throw new Error('only arrows and Open at level 6');
        if (m.tap === 'open') {
          const o = openContour(plan, s);
          expect(o.event).toBe('falls');
          s = o.state.case + 1 < plan.cases.length ? nextCase(plan, o.state) : o.state;
        } else s = pressContour(plan, s, m.pier, m.dir).state;
      }
      expect(s.case).toBe(1);
      expect(s.done).toBe(true);
    }
  });
});

describe('level 6: layout', () => {
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  for (const [name, v] of Object.entries(views))
    it(`fits at ${name} on both roads: every input at least 100, inside, clear of the corners and each other`, () => {
      const l = contourLayout(v);
      expect(l).not.toBeNull();
      for (const route of ROUTES) {
        const rs = [
          ...l!.arrows[route].flatMap((a) => [a.up, a.down]),
          l!.routes.round,
          l!.routes.tunnel,
          l!.open,
        ];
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
      }
      expect(l!.arrows.round).toHaveLength(4);
      expect(l!.arrows.tunnel).toHaveLength(1);
    });
});
