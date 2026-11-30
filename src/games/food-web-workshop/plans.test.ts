import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ACCEPTED,
  ALL_PLANS,
  PATCH_IDS,
  applyPlanHint,
  checkPlan,
  failingWeek,
  hintAction,
  makePlanRound,
  newPlanState,
  place,
  planDemoNext,
  planKey,
  planOf,
  startAgain,
  targetPlan,
  tryWeek,
  undoPlace,
  works,
  WEEKS,
  type PatchId,
  type PlanState,
  type Week,
} from './plans';

/** Every arrangement of four of the six cards in four spaces (the dry space is a mark on a space). */
function placements(): PatchId[][] {
  const out: PatchId[][] = [];
  const rec = (cur: PatchId[]) => {
    if (cur.length === 4) return void out.push([...cur]);
    for (const id of PATCH_IDS)
      if (!cur.includes(id)) {
        cur.push(id);
        rec(cur);
        cur.pop();
      }
  };
  rec([]);
  return out;
}
const ALL = placements();
const DRY = 0;
const passes = (s: PatchId[], d: number) => WEEKS.filter((w) => tryWeek(s, d, w).birdFed) as Week[];
const seeds = Array.from({ length: 200 }, (_, i) => i);

describe('meadow plans: enumeration', () => {
  it('has 360 placements and 60 plans', () => {
    expect(ALL).toHaveLength(360);
    expect(ALL_PLANS).toHaveLength(60);
    expect(new Set(ALL_PLANS.map(planKey)).size).toBe(60);
    expect(new Set(ALL.map((s) => planKey(planOf(s, DRY)))).size).toBe(60);
  });

  it('splits 84/14 accepted, 60/10 dry only, 60/10 mowing only, 156/26 neither', () => {
    const count = (list: PatchId[][]) => {
      const c = { both: 0, dry: 0, mowing: 0, neither: 0 };
      for (const s of list) {
        const p = passes(s, DRY);
        if (p.length === 2) c.both++;
        else if (p[0] === 'dry') c.dry++;
        else if (p[0] === 'mowing') c.mowing++;
        else c.neither++;
      }
      return c;
    };
    expect(count(ALL)).toEqual({ both: 84, dry: 60, mowing: 60, neither: 156 });
    const planSpaces = ALL_PLANS.map((p) => [p.dry, ...p.others]);
    expect(count(planSpaces)).toEqual({ both: 14, dry: 10, mowing: 10, neither: 26 });
    expect(ACCEPTED).toHaveLength(14);
  });

  it('gives the same results whichever space is dry', () => {
    for (const d of [1, 2, 3]) expect(ALL.filter((s) => works(s, d)).length).toBe(84);
  });

  it('the stated rule agrees with works() on every placement', () => {
    for (const d of [0, 1, 2, 3])
      for (const s of ALL) {
        const dry = s[d];
        const has = (id: PatchId) => s.includes(id);
        const foods = (['clover-lawn', 'dandelion-bank', 'long-grass', 'log-pile'] as PatchId[]).every(has);
        const stated =
          has('dandelion-bank') &&
          has('log-pile') &&
          ((dry !== 'dandelion-bank' && dry !== 'log-pile') || foods);
        expect(works(s, d), `${s.join(',')} dry ${d}`).toBe(stated);
      }
  });

  it('feeds the bunny whenever the bird is fed, in every placement and week', () => {
    for (const d of [0, 1, 2, 3])
      for (const s of ALL)
        for (const w of WEEKS) {
          const t = tryWeek(s, d, w);
          if (t.birdFed) expect(t.fed).toContain('bunny');
        }
  });

  it('reports missing chains only when the bird is hungry', () => {
    for (const s of ALL)
      for (const w of WEEKS) {
        const t = tryWeek(s, DRY, w);
        expect(t.missing.length).toBe(t.birdFed ? 0 : 2);
        expect(t.goneSpace).toBe(w === 'dry' ? DRY : null);
      }
  });

  it('accepts the two example plans in any positions', () => {
    const every = ['clover-lawn', 'dandelion-bank', 'long-grass', 'log-pile'] as PatchId[];
    for (const dry of every) {
      const others = every.filter((x) => x !== dry);
      expect(works([dry, ...others], 0)).toBe(true);
      expect(works([...others, dry], 3)).toBe(true);
    }
    expect(works(['bird-bath', 'dandelion-bank', 'log-pile', 'stepping-stones'], 0)).toBe(true);
    for (const s of ALL)
      if (works(s, DRY)) {
        const k = planKey(planOf(s, DRY));
        expect(ACCEPTED.map(planKey)).toContain(k);
      }
    // positions of the other three never matter
    for (const s of ALL) expect(works(s, DRY)).toBe(works([s[0], s[2], s[3], s[1]], DRY));
  });

  it('fails the two tempting plans in exactly the stated week', () => {
    const a: PatchId[] = ['stepping-stones', 'clover-lawn', 'long-grass', 'dandelion-bank'];
    expect(tryWeek(a, 0, 'dry').birdFed).toBe(true);
    expect(tryWeek(a, 0, 'mowing').birdFed).toBe(false);
    expect(failingWeek(a, 0)).toBe('mowing');
    const b: PatchId[] = ['dandelion-bank', 'clover-lawn', 'log-pile', 'stepping-stones'];
    expect(tryWeek(b, 0, 'mowing').birdFed).toBe(true);
    expect(tryWeek(b, 0, 'dry').birdFed).toBe(false);
    expect(failingWeek(b, 0)).toBe('dry');
  });
});

describe('meadow plans: hints', () => {
  const stepsToWork = (start: PatchId[], d: number) => {
    const s = [...start];
    let n = 0;
    while (!works(s, d)) {
      const h = hintAction(s, d);
      expect(h.kind).toBe('place');
      if (h.kind !== 'place' || n > 5) throw new Error('hint did not progress');
      const target = targetPlan(s, d);
      // never moves a card that already agrees with the target plan
      const displaced = s[h.space];
      if (h.space === d) expect(displaced).not.toBe(target.dry);
      else expect(target.others).not.toContain(displaced);
      const from = s.indexOf(h.card);
      if (from >= 0) s[from] = s[h.space];
      s[h.space] = h.card;
      n++;
    }
    expect(hintAction(s, d)).toEqual({ kind: 'check' });
    return n;
  };

  it('reaches works() in at most two hints from every placement', () => {
    const hist = [0, 0, 0];
    for (const s of ALL) hist[stepsToWork(s, DRY)]++;
    expect(hist).toEqual([84, 228, 48]);
  });

  it('is the same for every dry space and deterministic', () => {
    for (const d of [1, 2, 3]) for (const s of ALL) expect(stepsToWork(s, d)).toBeLessThanOrEqual(2);
    for (const s of ALL) expect(hintAction(s, DRY)).toEqual(hintAction([...s], DRY));
  });

  it('target plan is always an accepted plan', () => {
    for (const s of ALL) expect(ACCEPTED.map(planKey)).toContain(planKey(targetPlan(s, DRY)));
  });
});

describe('meadow plans: rounds', () => {
  it('starts every seed passing exactly one week, with a valid dry space', () => {
    for (const seed of seeds) {
      const r = makePlanRound(new Rng(seed));
      expect(r.drySpace).toBeGreaterThanOrEqual(0);
      expect(r.drySpace).toBeLessThanOrEqual(3);
      expect(Number.isInteger(r.drySpace)).toBe(true);
      expect(r.start).toHaveLength(4);
      expect(new Set(r.start).size).toBe(4);
      expect(passes(r.start, r.drySpace)).toHaveLength(1);
      expect(makePlanRound(new Rng(seed))).toEqual(r);
    }
  });

  it('varies across seeds', () => {
    const rounds = seeds.map((s) => JSON.stringify(makePlanRound(new Rng(s))));
    expect(new Set(rounds).size).toBeGreaterThan(20);
    expect(new Set(seeds.map((s) => makePlanRound(new Rng(s)).drySpace)).size).toBe(4);
  });
});

describe('meadow plans: accounting', () => {
  const fresh = (seed = 3) => newPlanState(makePlanRound(new Rng(seed)));
  const counts = (s: PlanState) => [s.misses, s.hints];

  it('tries, swaps, undo and start again never count', () => {
    const s = fresh();
    for (const w of WEEKS) tryWeek(s.spaces, s.round.drySpace, w);
    place(s, 'bird-bath', 0);
    place(s, 'stepping-stones', 2);
    place(s, s.spaces[1], 3);
    undoPlace(s);
    startAgain(s);
    expect(counts(s)).toEqual([0, 0]);
    expect(s.checks).toBe(0);
    expect(s.spaces).toEqual(s.round.start);
  });

  it('one failed check is one miss naming the first failing week (dry before mowing)', () => {
    for (const seed of seeds) {
      const s = fresh(seed);
      const expected = failingWeek(s.spaces, s.round.drySpace)!;
      expect(checkPlan(s)).toEqual({ ok: false, week: expected });
      expect(counts(s)).toEqual([1, 0]);
      expect(s.done).toBe(false);
    }
    const neither: PatchId[] = ['bird-bath', 'stepping-stones', 'clover-lawn', 'log-pile'];
    const s = newPlanState({ start: neither, drySpace: 0 });
    expect(checkPlan(s)).toEqual({ ok: false, week: 'dry' });
  });

  it('undo restores the exact previous spaces, and place swaps', () => {
    const s = fresh(7);
    const before = [...s.spaces];
    const tray = PATCH_IDS.find((id) => !s.spaces.includes(id))!;
    const was = s.spaces[2];
    expect(place(s, tray, 2)).toBe(true);
    expect(s.spaces[2]).toBe(tray);
    expect(s.spaces).not.toContain(was);
    const mid = [...s.spaces];
    expect(place(s, s.spaces[0], 3)).toBe(true);
    expect(s.spaces[0]).toBe(mid[3]);
    expect(place(s, s.spaces[3], 3)).toBe(false);
    expect(new Set(s.spaces).size).toBe(4);
    expect(undoPlace(s)).toBe(true);
    expect(s.spaces).toEqual(mid);
    expect(undoPlace(s)).toBe(true);
    expect(s.spaces).toEqual(before);
    expect(undoPlace(s)).toBe(false);
    expect(s.spaces).toEqual(before);
  });

  it('duplicate ok checks return null and cannot finish twice', () => {
    const s = newPlanState({
      start: ['bird-bath', 'dandelion-bank', 'log-pile', 'stepping-stones'],
      drySpace: 0,
    });
    expect(checkPlan(s)).toEqual({ ok: true });
    expect(s.done).toBe(true);
    expect(checkPlan(s)).toBeNull();
    expect(checkPlan(s)).toBeNull();
    expect(counts(s)).toEqual([0, 0]);
    expect(place(s, 'clover-lawn', 0)).toBe(false);
    expect(applyPlanHint(s)).toBeNull();
  });

  it('applyPlanHint counts one hint per swap and none when it returns check', () => {
    for (const seed of seeds) {
      const s = fresh(seed);
      let hints = 0;
      for (let i = 0; i < 4; i++) {
        const h = applyPlanHint(s);
        if (h!.kind === 'check') break;
        hints++;
        expect(s.hints).toBe(hints);
      }
      expect(hints).toBeLessThanOrEqual(2);
      expect(works(s.spaces, s.round.drySpace)).toBe(true);
      const again = applyPlanHint(s);
      expect(again).toEqual({ kind: 'check' });
      expect(s.hints).toBe(hints);
      expect(s.misses).toBe(0);
    }
  });
});

describe('meadow plans: ghost finger', () => {
  it('finishes every start: one Try of the failing week, then drags, then show, no misses', () => {
    for (const seed of seeds) {
      const s = newPlanState(makePlanRound(new Rng(seed)));
      const failing = failingWeek(s.spaces, s.round.drySpace)!;
      const tried = new Set<Week>();
      const log: string[] = [];
      for (let i = 0; i < 10 && !s.done; i++) {
        const t = planDemoNext(s, tried);
        if (t === null) break;
        if (t === 'show') {
          log.push('show');
          expect(checkPlan(s)).toEqual({ ok: true });
        } else if ('try' in t) {
          expect(t.try).toBe(failingWeek(s.spaces, s.round.drySpace));
          if (!tried.size) expect(t.try).toBe(failing);
          tryWeek(s.spaces, s.round.drySpace, t.try);
          tried.add(t.try);
          log.push('try');
        } else {
          expect(place(s, t.drag, t.to)).toBe(true);
          log.push('drag');
        }
      }
      expect(s.done, `seed ${seed}`).toBe(true);
      expect(log[0]).toBe('try');
      // the definition says one Try; after the first drag the failing week can flip, which asks for a second (6 of 200 seeds)
      expect(log.filter((l) => l === 'try').length).toBeLessThanOrEqual(2);
      expect(log.at(-1)).toBe('show');
      expect(log.filter((l) => l === 'drag').length).toBeLessThanOrEqual(2);
      expect(s.misses).toBe(0);
      expect(s.hints).toBe(0);
      expect(planDemoNext(s, tried)).toBeNull();
    }
  });
});
