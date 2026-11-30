import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import {
  BENCH_PARTS,
  BENCH_PROPS,
  OWNER,
  act,
  applyBench,
  askBenchHint,
  assistSteps,
  benchDone,
  benchLayout,
  benchState,
  benchTargets,
  firstBenchRound,
  hintFor,
  holder,
  isReady,
  jobHint,
  judgeBench,
  legalActions,
  missing,
  nextActions,
  pickBenchRound,
  restartBench,
  waitsFor,
  type BenchAction,
  type BenchState,
} from './workbench';

const clone = (s: BenchState): BenchState => ({
  ...s,
  where: { ...s.where },
  on: new Set(s.on),
  jobMisses: { ...s.jobMisses },
});
const sig = (s: BenchState) => `${s.where.flag}/${s.where.drum}/${[...s.on].sort().join(',')}`;
const start = () => benchState(firstBenchRound());

/** Every state reachable from the start over legal actions. */
function reachable(): Map<string, BenchState> {
  const seen = new Map<string, BenchState>();
  const queue = [start()];
  seen.set(sig(queue[0]), queue[0]);
  while (queue.length) {
    const s = queue.shift()!;
    for (const a of legalActions(s)) {
      const n = clone(s);
      act(n, a);
      if (!seen.has(sig(n))) {
        seen.set(sig(n), n);
        queue.push(n);
      }
    }
  }
  return seen;
}

function followHints(s: BenchState, limit = 20): number {
  let n = 0;
  while (!benchDone(s) && n < limit) {
    const a = hintFor(s);
    expect(a, sig(s)).not.toBeNull();
    expect(act(s, a!), `${sig(s)} ${JSON.stringify(a)}`).toBe(true);
    n++;
  }
  return n;
}

describe('Ready for Adventure level 5: rounds', () => {
  it('every seeded round starts with both props on the shelf, four parts in the tray, the bench empty', () => {
    const shelves = new Set<string>();
    const trays = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = pickBenchRound(new Rng(seed));
      expect([...r.shelf].sort()).toEqual(['drum', 'flag']);
      expect([...r.tray].sort()).toEqual([...BENCH_PARTS].sort());
      const s = benchState(r);
      expect(s.where).toEqual({ flag: 'shelf', drum: 'shelf' });
      expect(s.on.size).toBe(0);
      expect(holder(s)).toBeNull();
      shelves.add(r.shelf.join());
      trays.add(r.tray.join());
    }
    expect(shelves.size).toBe(2);
    expect(trays.size).toBeGreaterThan(5);
  });
});

describe('Ready for Adventure level 5: the model', () => {
  const all = reachable();

  it('reaches exactly the states the model allows, and done from every one', () => {
    // Props: shelf or bench with any of 4 part subsets (one on the bench at most), or the bag only when ready.
    let expected = 0;
    const places = ['shelf', 'bench', 'bag'] as const;
    for (const pf of places)
      for (const pd of places)
        for (let fm = 0; fm < 4; fm++)
          for (let dm = 0; dm < 4; dm++) {
            if (pf === 'bench' && pd === 'bench') continue;
            if (pf === 'bag' && fm !== 3) continue;
            if (pd === 'bag' && dm !== 3) continue;
            expected++;
          }
    expect(all.size).toBe(expected);
    for (const s of all.values()) {
      expect(BENCH_PROPS.filter((p) => s.where[p] === 'bench').length).toBeLessThanOrEqual(1);
      for (const p of BENCH_PROPS) if (s.where[p] === 'bag') expect(isReady(s, p)).toBe(true);
      expect(followHints(clone(s))).toBeLessThanOrEqual(8);
    }
  });

  it('keeps the bench rule: one prop, parts only on the bench prop, parking keeps parts, nothing undoes', () => {
    for (const s of all.values()) {
      const h = holder(s);
      for (const p of BENCH_PROPS)
        if (s.where[p] === 'shelf')
          expect(legalActions(s)).toContainEqual(h ? expect.anything() : { place: p });
      if (h) expect(legalActions(s).some((a) => 'place' in a)).toBe(false);
      for (const x of BENCH_PARTS)
        if (!s.on.has(x))
          expect(legalActions(s).some((a) => 'attach' in a && a.attach === x)).toBe(h === OWNER[x]);
      if (h) {
        const n = clone(s);
        act(n, { park: h });
        expect(n.where[h]).toBe('shelf');
        expect(n.on).toEqual(s.on);
      }
      for (const a of legalActions(s)) {
        const n = clone(s);
        act(n, a);
        for (const x of s.on) expect(n.on.has(x)).toBe(true);
        for (const p of BENCH_PROPS) if (s.where[p] === 'bag') expect(n.where[p]).toBe('bag');
      }
    }
  });

  it('accepts all eight shortest plans, and plans with parks still finish', () => {
    const plans: BenchAction[][] = [];
    for (const first of BENCH_PROPS) {
      const second = first === 'flag' ? 'drum' : 'flag';
      const orders = (p: typeof first) => {
        const [a, b] = p === 'flag' ? (['ribbon', 'star'] as const) : (['beater', 'strap'] as const);
        return [
          [a, b],
          [b, a],
        ];
      };
      for (const o1 of orders(first))
        for (const o2 of orders(second))
          plans.push([
            { place: first },
            ...o1.map((x) => ({ attach: x })),
            { pack: first },
            { place: second },
            ...o2.map((x) => ({ attach: x })),
            { pack: second },
          ]);
    }
    expect(plans).toHaveLength(8);
    for (const plan of plans) {
      const s = start();
      for (const a of plan) expect(act(s, a)).toBe(true);
      expect(benchDone(s)).toBe(true);
    }
    const s = start();
    for (const a of [
      { place: 'flag' },
      { attach: 'star' },
      { park: 'flag' },
      { place: 'drum' },
      { attach: 'beater' },
      { attach: 'strap' },
      { park: 'drum' },
      { pack: 'drum' },
      { place: 'flag' },
      { attach: 'ribbon' },
      { pack: 'flag' },
    ] as BenchAction[])
      expect(act(s, a), JSON.stringify(a)).toBe(true);
    expect(benchDone(s)).toBe(true);
  });

  it('nextActions only offers legal moves, and hintFor is one of them', () => {
    for (const s of all.values()) {
      const n = nextActions(s);
      for (const a of n) expect(legalActions(s)).toContainEqual(a);
      if (!benchDone(s)) expect(n).toContainEqual(hintFor(s));
    }
  });
});

describe('Ready for Adventure level 5: gestures and counts', () => {
  const withFlagOnBench = () => {
    const s = start();
    act(s, { place: 'flag' });
    return s;
  };

  it('places, parks and attaches without counting', () => {
    const s = start();
    applyBench(s, judgeBench(s, { prop: 'flag' }, { bench: true }));
    expect(s.where.flag).toBe('bench');
    applyBench(s, judgeBench(s, { part: 'star' }, { bench: true }));
    applyBench(s, judgeBench(s, { part: 'ribbon' }, { prop: 'flag' }));
    expect(isReady(s, 'flag')).toBe(true);
    applyBench(s, judgeBench(s, { prop: 'flag' }, { shelf: true }));
    expect(s.where.flag).toBe('shelf');
    applyBench(s, judgeBench(s, { prop: 'flag' }, { bag: true }));
    expect(s.where.flag).toBe('bag');
    expect([s.misses, s.hints]).toEqual([0, 0]);
  });

  it('bench nudges are free, never glow, and name the actual blocker', () => {
    const s = withFlagOnBench();
    for (let i = 0; i < 5; i++) {
      const v = judgeBench(s, { prop: 'drum' }, { bench: true });
      expect(v).toEqual({ kind: 'nudge', why: 'busy', prop: 'flag' });
      applyBench(s, v);
      const w = judgeBench(s, { part: 'strap' }, { prop: 'drum' });
      expect(w).toEqual({ kind: 'nudge', why: 'first', prop: 'drum' });
      applyBench(s, w);
    }
    expect([s.misses, s.hints, s.glow, s.jobMisses.drum ?? 0]).toEqual([0, 0, null, 0]);
    expect(waitsFor(s, 'strap')).toBe('flag');
    expect(waitsFor(s, 'star')).toBeNull();
  });

  it('a wrong part, an unready pack and a loose part in the bag each charge one miss to the right job', () => {
    const s = withFlagOnBench();
    applyBench(s, judgeBench(s, { part: 'strap' }, { prop: 'flag' }));
    expect([s.misses, s.jobMisses.drum]).toEqual([1, 1]);
    const v = judgeBench(s, { prop: 'flag' }, { bag: true });
    expect(v).toMatchObject({ kind: 'refuse', reason: 'notReady', job: 'flag', part: 'ribbon' });
    applyBench(s, v);
    expect([s.misses, s.jobMisses.flag, s.glow]).toEqual([2, 1, null]);
    applyBench(s, judgeBench(s, { part: 'star' }, { bag: true }));
    expect([s.misses, s.hints, s.glow, s.jobMisses.flag]).toEqual([3, 1, 'flag', 0]);
    // An attach on the lit job clears it.
    applyBench(s, judgeBench(s, { part: 'ribbon' }, { bench: true }));
    expect(s.glow).toBeNull();
  });

  it('an unready pack names a part that is actually missing', () => {
    for (const s of reachable().values())
      for (const p of BENCH_PROPS) {
        const v = judgeBench(s, { prop: p }, { bag: true });
        if (v.kind === 'refuse') expect(s.on.has(v.part)).toBe(false);
        if (v.kind === 'refuse') expect(v.part).toBe(missing(s, p));
      }
  });

  it('two misses on one job glow it and count one hint; an attach in between resets; jobs never combine', () => {
    const s = withFlagOnBench();
    applyBench(s, judgeBench(s, { part: 'beater' }, { prop: 'flag' })); // drum 1
    applyBench(s, judgeBench(s, { part: 'ribbon' }, { bag: true })); // flag 1
    expect([s.hints, s.glow]).toEqual([0, null]);
    applyBench(s, judgeBench(s, { part: 'ribbon' }, { bench: true })); // flag attach: reset
    applyBench(s, judgeBench(s, { prop: 'flag' }, { bag: true })); // flag 1 (star missing)
    expect([s.hints, s.glow]).toEqual([0, null]);
    applyBench(s, judgeBench(s, { part: 'strap' }, { prop: 'flag' })); // drum 2: glows drum
    expect([s.misses, s.hints, s.glow]).toEqual([4, 1, 'drum']);
    // The lit drum must wait for the bench: the companion parks the flag first.
    expect(jobHint(s, 'drum')).toEqual({ place: 'drum' });
    expect(assistSteps(s, 'drum')).toEqual([{ park: 'flag' }, { place: 'drum' }]);
  });

  it('assisted actions from every state and every lit job reach done', () => {
    for (const st of reachable().values())
      for (const job of BENCH_PROPS) {
        const s = clone(st);
        let n = 0;
        while (s.where[job] !== 'bag' && n++ < 10)
          for (const a of assistSteps(s, job)) expect(act(s, a)).toBe(true);
        expect(s.where[job]).toBe('bag');
        expect(followHints(s)).toBeLessThanOrEqual(8);
        expect(benchDone(s)).toBe(true);
      }
  });

  it('Show a hint glows hintFor and counts once; following hints from the start takes exactly eight actions', () => {
    const s = start();
    expect(askBenchHint(s)).toBe('glow');
    expect(askBenchHint(s)).toBe('repeat');
    expect([s.hints, s.glow]).toEqual([1, 'flag']);
    expect(jobHint(s, s.glow!)).toEqual(hintFor(s));
    expect(followHints(start())).toBe(8);
  });

  it('Start again restores the start and keeps misses and hints', () => {
    const s = withFlagOnBench();
    act(s, { attach: 'ribbon' });
    applyBench(s, judgeBench(s, { part: 'star' }, { bag: true }));
    askBenchHint(s);
    restartBench(s);
    expect(sig(s)).toBe(sig(start()));
    expect([s.misses, s.hints, s.glow]).toEqual([1, 1, null]);
  });
});

describe('Ready for Adventure level 5: layout', () => {
  const views = {
    ...UPRIGHT_VIEWS,
    short: computeView(375, 601, NO_INSETS, true),
    'sideways tablet': computeView(1024, 768),
    'upright tablet': computeView(768, 1024),
    'sideways phone': computeView(844, 390),
    'sideways notch': computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  it.each(Object.entries(views))('fits on %s at full size, clear of Home and the guide', (_, v) => {
    const l = benchLayout(v);
    expect(l).not.toBeNull();
    const targets = benchTargets(l!).map(({ what, r }) => ({
      what,
      x: r.x + r.w / 2,
      y: r.y + r.h / 2,
      w: r.w,
      h: r.h,
    }));
    expect(uprightProblems(v, targets)).toEqual([]);
    expect(l!.card.w).toBeGreaterThanOrEqual(260);
    expect(l!.card.h).toBeGreaterThanOrEqual(150);
    expect(l!.bench.w).toBeGreaterThanOrEqual(220);
    expect(l!.bench.h).toBeGreaterThanOrEqual(200);
    for (const r of l!.shelf) expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(150);
    for (const r of l!.tray) expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(120);
    expect([l!.bag.w, l!.bag.h]).toEqual([230, 210]);
  });
});
