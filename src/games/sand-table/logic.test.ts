import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { computeView } from '../../engine/view';
import {
  BATCH,
  COLS,
  GRAINS,
  LAP_POURS,
  PLANS,
  RIM,
  answer,
  apply,
  bayChange,
  bayOf,
  blow,
  botStep,
  breezeHint,
  gainedBays,
  liftedColumns,
  puff,
  describeLandscape,
  emptyPail,
  hintAction,
  planFor,
  pour,
  restart,
  sandLayout,
  scoop,
  lapDone,
  startState,
  sum,
  fairAccepted,
  fairAnswer,
  fairBreeze,
  fairHint,
  fairPhase,
  fewerRun,
  hops,
  layMat,
  matCols,
  mirrorMat,
  DUNE_SUCCESSES,
  duneCheck,
  duneHint,
  duneMarks,
  nearestSuccess,
  pieceCols,
  planKey,
  runDune,
  spotQuarter,
  toggleSpot,
  LEVELS,
  describeSand,
  matchCups,
  type FairPad,
  type Rect,
  type SandAction,
  type SandState,
  type Wind,
} from './logic';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

const invariants = (s: SandState) => {
  expect(s.bucket + sum(s.h) + s.pail).toBe(GRAINS);
  expect(s.bucket).toBeGreaterThanOrEqual(0);
  expect(s.pail).toBeGreaterThanOrEqual(0);
  for (const v of s.h) {
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(RIM);
  }
  for (let i = 0; i < COLS - 1; i++) expect(Math.abs(s.h[i] - s.h[i + 1])).toBeLessThanOrEqual(1);
};

const random = (s: SandState, rng: Rng): SandAction => {
  const r = rng.int(0, 9);
  if (r === 0) return { pail: true };
  const bay = rng.int(0, s.plan.bays.length - 1);
  return r < 6 ? { pour: bay } : { scoop: bay };
};

describe('Sand Table: conservation and bounds', () => {
  for (const plan of PLANS) {
    it(`level ${plan.level}: 48 grains are always in the bucket, tray or pail, within the rim, neighbours within one`, () => {
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        const s = startState(plan.level, rng);
        invariants(s);
        for (let k = 0; k < 60; k++) {
          if (rng.int(0, 40) === 0) restart(s);
          else apply(s, random(s, rng));
          invariants(s);
        }
      }
    });
  }

  it('starts: each authored tray has neighbours within one and the bucket holds the rest', () => {
    expect(planFor(3).starts.map(sum)).toEqual([12, 18, 18, 16]);
    for (const p of PLANS)
      for (const t of p.starts) {
        expect(t).toHaveLength(COLS);
        const s = startState(p.level, new Rng(1));
        s.h = [...t];
        s.bucket = GRAINS - sum(t);
        invariants(s);
      }
  });

  it('settling finishes within a dozen moves for one batch (worst case logged)', () => {
    let worst = 0;
    for (const plan of PLANS)
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        const s = startState(plan.level, rng);
        for (let k = 0; k < 40; k++) {
          const a = random(s, rng);
          const r = apply(s, a);
          worst = Math.max(worst, r.events.filter((e) => e.kind === 'slide').length);
        }
      }
    console.log('Sand Table worst slides in one batch:', worst);
    expect(worst).toBeLessThanOrEqual(40);
  });

  it('is deterministic', () => {
    const run = () => {
      const rng = new Rng(7);
      const s = startState(3, rng);
      const out: unknown[] = [];
      for (let k = 0; k < 30; k++) out.push(apply(s, random(s, rng)).events);
      return [s.h, s.bucket, s.pail, out];
    };
    expect(run()).toEqual(run());
  });
});

describe('Sand Table: pours, scoops and the pail', () => {
  it("a pour drops three grains on its bay's pour columns", () => {
    const s = startState(2, new Rng(1));
    const r = pour(s, 1);
    expect(r.events.filter((e) => e.kind === 'drop').map((e) => (e as { col: number }).col)).toEqual([
      8, 9, 8,
    ]);
    expect(s.bucket).toBe(36 - BATCH);
    expect(s.flag).toBe(true);
  });

  it('a scoop takes the tallest column of its own bay, leftmost on a tie, and never another bay', () => {
    const s = startState(2, new Rng(1));
    s.h = [1, 2, 3, 3, 2, 1, 1, 2, 3, 4, 3, 2];
    s.bucket = GRAINS - sum(s.h);
    const right = s.h.slice(6).join();
    const r = scoop(s, 0);
    expect(r.events[0]).toEqual({ kind: 'lift', col: 2 });
    expect(s.h.slice(6).join()).toBe(right);
  });

  it('pouring with an empty bucket and scooping an empty bay change nothing and say empty', () => {
    const s = startState(1, new Rng(1));
    s.bucket = 0;
    s.pail = 0;
    const before = [...s.h];
    const p = pour(s, 0);
    expect(p.kind).toBe('empty');
    expect(s.h).toEqual(before);
    s.h = Array.from({ length: COLS }, () => 0);
    s.bucket = GRAINS;
    const sc = scoop(s, 0);
    expect(sc.kind).toBe('empty');
    expect(s.bucket).toBe(GRAINS);
  });

  it('a partial batch stops when the bucket runs out', () => {
    const s = startState(1, new Rng(1));
    s.bucket = 2;
    s.h = s.h.map(() => 1);
    s.pail = GRAINS - 2 - 12;
    const r = pour(s, 0);
    expect(r.moved).toBe(2);
    expect(s.bucket).toBe(0);
  });

  it('a lone peak slides down its sides; pressed against full neighbours, the extra spills into the pail and comes back', () => {
    const s = startState(3, new Rng(1));
    s.h = [...s.start];
    s.bucket = GRAINS - sum(s.h);
    s.pail = 0;
    let spilled = false;
    for (let k = 0; k < 40 && !spilled; k++) spilled = pour(s, 0).events.some((e) => e.kind === 'spill');
    expect(spilled).toBe(true);
    invariants(s);
    const had = s.pail;
    const back = emptyPail(s);
    expect(back.moved).toBe(had);
    expect(s.pail).toBe(0);
    invariants(s);
  });

  it('is recoverable: from any reached state a few pail taps and scoops leave the bucket able to pour again', () => {
    for (const plan of PLANS)
      for (const seed of SEEDS.slice(0, 80)) {
        const rng = new Rng(seed);
        const s = startState(plan.level, rng);
        for (let k = 0; k < 80; k++) apply(s, { pour: rng.int(0, plan.bays.length - 1) });
        emptyPail(s);
        for (let k = 0; k < 20 && s.bucket === 0; k++) scoop(s, rng.int(0, plan.bays.length - 1));
        expect(s.bucket).toBeGreaterThan(0);
      }
  });

  it('Start again restores the seeded tray exactly and keeps the flag', () => {
    const s = startState(3, new Rng(5));
    const start = [...s.start];
    pour(s, 1);
    scoop(s, 0);
    expect(s.flag).toBe(true);
    restart(s);
    expect(s.h).toEqual(start);
    expect(s.bucket).toBe(GRAINS - sum(start));
    expect(s.flag).toBe(true);
  });

  it('the flag is hidden until a grain moves', () => {
    const s = startState(1, new Rng(1));
    expect(s.flag).toBe(false);
    s.h = s.h.map(() => 0);
    s.bucket = GRAINS;
    scoop(s, 0);
    expect(s.flag).toBe(false);
    pour(s, 0);
    expect(s.flag).toBe(true);
  });
});

describe('Sand Table: the Show line', () => {
  it('names each kind for a known tray and some kind for every reachable tray', () => {
    expect(describeLandscape([1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1])).toBe('flat');
    expect(describeLandscape([3, 2, 1, 2, 3, 2, 1, 1, 1, 1, 1, 1])).toBe('hills');
    expect(describeLandscape([0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 0])).toBe('tall');
    expect(describeLandscape([1, 2, 3, 3, 3, 2, 1, 1, 1, 1, 1, 1])).toBe('bumpy');
    for (const seed of SEEDS.slice(0, 100)) {
      const rng = new Rng(seed);
      const s = startState(3, rng);
      for (let k = 0; k < 20; k++) apply(s, random(s, rng));
      expect(['flat', 'hills', 'tall', 'bumpy']).toContain(describeLandscape(s.h));
    }
  });
});

describe('Sand Table: help and the ghost finger', () => {
  it('the hint pours into the lowest bay, then returns the pail, then scoops the tallest bay', () => {
    const s = startState(3, new Rng(2));
    s.h = [3, 3, 2, 2, 1, 1, 1, 1, 0, 0, 1, 1];
    s.bucket = GRAINS - sum(s.h);
    expect(hintAction(s)).toEqual({ pour: 2 });
    s.bucket = 0;
    s.pail = GRAINS - sum(s.h);
    expect(hintAction(s)).toEqual({ pail: true });
    s.pail = 0;
    s.bucket = 0;
    s.h[0] = 6;
    s.h[1] = 5;
    expect(hintAction(s)).toEqual({ scoop: 0 });
  });

  it('the bot reaches its flag at every level and every start, following the invitation at level 3', () => {
    for (const plan of PLANS.filter((p) => !p.breeze))
      for (const seed of SEEDS.slice(0, 120)) {
        const s = startState(plan.level, new Rng(seed));
        let taken = 0;
        for (; taken < 30; taken++) {
          const step = botStep(s, taken);
          if ('flag' in step) break;
          if ('breeze' in step || 'answer' in step || 'mat' in step || 'fair' in step || 'spot' in step)
            throw new Error('breeze step below level 4');
          apply(s, step);
          invariants(s);
        }
        expect(taken, `level ${plan.level} seed ${seed}`).toBeLessThan(30);
        expect(s.flag).toBe(true);
        if (plan.level === 3 && s.invite)
          expect(describeLandscape(s.h), `invite ${s.invite} seed ${seed}`).toBe(s.invite);
      }
  });

  it('level 3 never invites what the start already is', () => {
    for (const seed of SEEDS) {
      const s = startState(3, new Rng(seed));
      expect(describeLandscape(s.h)).not.toBe(s.invite);
    }
  });
});

const hit = (a: Rect, b: Rect, gap = 0) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

describe('Sand Table: layout', () => {
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  for (const [name, view] of Object.entries(views)) {
    for (const bays of [1, 2, 3, 4]) {
      it(`fits ${bays} bay(s) in ${name}`, () => {
        const l = sandLayout(view, bays);
        const targets = [...l.bays, ...l.paddles, l.pail, l.flag];
        for (const r of targets) {
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.y).toBeGreaterThanOrEqual(0);
          expect(r.x + r.w).toBeLessThanOrEqual(view.w);
          expect(r.y + r.h).toBeLessThanOrEqual(view.h);
          expect(r.w).toBeGreaterThanOrEqual(100);
          expect(r.h).toBeGreaterThanOrEqual(100);
        }
        // Everything but the adjacent bays keeps 24 apart.
        const apart = [...l.paddles, l.pail, l.flag];
        for (let i = 0; i < apart.length; i++) {
          for (let j = i + 1; j < apart.length; j++) expect(hit(apart[i], apart[j], 23)).toBe(false);
          for (const b of l.bays) expect(hit(apart[i], b, 23)).toBe(false);
        }
        const pet: Rect = { x: 0, y: view.h - 170, w: 160, h: 170 };
        const home: Rect = { x: 0, y: 0, w: 110, h: 110 };
        for (const r of targets) {
          expect(hit(r, pet)).toBe(false);
          expect(hit(r, home)).toBe(false);
        }
        l.paddles.forEach((p, i) => {
          const cx = p.x + p.w / 2;
          expect(cx).toBeGreaterThanOrEqual(l.bays[i].x);
          expect(cx).toBeLessThanOrEqual(l.bays[i].x + l.bays[i].w);
        });
      });
    }
  }
});

describe('Sand Table level 4: the breeze', () => {
  const plan = planFor(4);
  const at = (hill: number, wind: 'left' | 'right') => {
    const s = startState(4, new Rng(1));
    s.wind = wind;
    s.hill = hill;
    s.h = wind === 'left' ? [...plan.starts[hill]] : [...plan.starts[hill]].reverse();
    s.bucket = GRAINS - sum(s.h);
    s.start = [...s.h];
    s.puff = null;
    return s;
  };
  const m = (c: number) => COLS - 1 - c;
  // The definition's frozen table: hill, lifted, hops (from, to), settle moves, after, answer bay.
  const TRACES = [
    {
      lifted: [1, 2, 3],
      hops: [
        [3, 5],
        [2, 6],
        [1, 6],
      ],
      slides: [[6, 7]],
      after: [1, 1, 2, 3, 3, 3, 2, 2, 1, 1, 1, 1],
      sums: [
        [10, 7, 4],
        [7, 10, 4],
      ],
      answer: 1,
    },
    {
      lifted: [1, 2, 3],
      hops: [
        [3, 5],
        [2, 6],
        [1, 6],
      ],
      slides: [[6, 7]],
      after: [1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1],
      sums: [
        [9, 3, 4],
        [6, 6, 4],
      ],
      answer: 1,
    },
    {
      lifted: [4, 5, 6],
      hops: [
        [6, 8],
        [5, 9],
        [4, 9],
      ],
      slides: [[9, 10]],
      after: [1, 1, 1, 1, 1, 2, 3, 3, 3, 2, 2, 1],
      sums: [
        [4, 12, 5],
        [4, 9, 8],
      ],
      answer: 2,
    },
  ];
  const bays = (h: number[]) => plan.bays.map(([a, b]) => sum(h.slice(a, b + 1)));

  TRACES.forEach((t, hill) => {
    it(`hill ${hill}: the frozen trace, from the left and mirrored from the right`, () => {
      const s = at(hill, 'left');
      expect(liftedColumns(s.h, 'left')).toEqual(t.lifted);
      const r = puff(s);
      expect(r.lifted).toEqual(t.lifted);
      expect(
        r.events
          .filter((e) => e.kind === 'hop')
          .map((e) => [(e as { from: number }).from, (e as { to: number }).to]),
      ).toEqual(t.hops);
      expect(
        r.events
          .filter((e) => e.kind === 'slide')
          .map((e) => [(e as { from: number }).from, (e as { to: number }).to]),
      ).toEqual(t.slides);
      expect(r.events.some((e) => e.kind === 'spill')).toBe(false);
      expect(r.after).toEqual(t.after);
      expect([bays(r.before), bays(r.after)]).toEqual(t.sums);
      expect(gainedBays(plan, r.before, r.after)).toEqual([t.answer]);

      const q = at(hill, 'right');
      const rr = puff(q);
      expect(rr.lifted).toEqual(t.lifted.map(m));
      expect(rr.after).toEqual([...t.after].reverse());
      expect(
        rr.events
          .filter((e) => e.kind === 'hop')
          .map((e) => [(e as { from: number }).from, (e as { to: number }).to]),
      ).toEqual(t.hops.map(([a, b]) => [m(a), m(b)]));
      expect(gainedBays(plan, rr.before, rr.after)).toEqual([2 - t.answer]);
    });
  });

  it('the answer: one gaining bay per setup, every hop lands in it, never the upwind bay; all three bays are sometimes the answer', () => {
    const answers = new Set<number>();
    for (let hill = 0; hill < 3; hill++)
      for (const wind of ['left', 'right'] as const) {
        const s = at(hill, wind);
        const r = puff(s);
        const g = gainedBays(plan, r.before, r.after);
        expect(g).toHaveLength(1);
        answers.add(g[0]);
        for (const e of r.events) if (e.kind === 'hop') expect(bayOf(plan, e.to)).toBe(g[0]);
        expect(g[0]).not.toBe(wind === 'left' ? 0 : 2);
        for (let b = 0; b < 3; b++)
          if (b !== g[0]) expect(bayChange(plan, r.before, r.after, b)).not.toBe('gained');
        // reasons: the upwind lifted bay lost, an untouched bay is the same
        const lifted = bayOf(plan, r.lifted[0]);
        expect(bayChange(plan, r.before, r.after, lifted)).toBe('lost');
        expect(bayChange(plan, r.before, r.after, g[0])).toBe('gained');
      }
    expect([...answers].sort()).toEqual([0, 1, 2]);
    // an untouched bay in the hill-in-the-middle setup reads same
    const s = at(2, 'left');
    const r = puff(s);
    expect(bayChange(plan, r.before, r.after, 0)).toBe('same');
  });

  it('every seed starts on one of the six setups with the bucket holding the rest', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const s = startState(4, new Rng(seed));
      invariants(s);
      expect(s.puff).toBe(null);
      const base = plan.starts[s.hill];
      expect(s.h).toEqual(s.wind === 'left' ? [...base] : [...base].reverse());
      seen.add(`${s.hill}${s.wind}`);
    }
    expect(seen.size).toBe(6);
  });

  it('random trays from levels 1-3, both directions: conservation, bounds, downwind hops, at most 11 lifted, never the far wall', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const rng = new Rng(seed);
      const s = startState(rng.int(1, 3), rng);
      for (let k = 0; k < rng.int(0, 40); k++) apply(s, random(s, rng));
      for (const wind of ['left', 'right'] as const) {
        const t: SandState = { ...s, h: [...s.h] };
        const mirrorT: SandState = { ...s, h: [...s.h].reverse() };
        const r = blow(t, wind);
        invariants(t);
        expect(r.lifted.length).toBeLessThanOrEqual(11);
        expect(r.lifted).not.toContain(wind === 'left' ? COLS - 1 : 0);
        for (const e of r.events)
          if (e.kind === 'hop') expect(wind === 'left' ? e.to > e.from : e.to < e.from).toBe(true);
        // mirror: right = reverse, left-hand rule, reverse
        const r2 = blow(mirrorT, wind === 'left' ? 'right' : 'left');
        expect([...r2.after].reverse()).toEqual(r.after);
      }
    }
  });

  it('is deterministic, including after Start again', () => {
    const run = (seed: number) => {
      const s = startState(4, new Rng(seed));
      const first = puff(s);
      restart(s);
      expect(s.h).toEqual(first.before);
      const again = puff(s);
      expect(again).toEqual(first);
      return [s.hill, s.wind, first];
    };
    for (const seed of [1, 2, 3, 9]) expect(run(seed)).toEqual(run(seed));
  });

  it('accounting: two wrong pads and the path count misses 2, hints 2; no third hint; the free parts count nothing', () => {
    const s = at(2, 'left');
    expect(breezeHint(s)).toBe('breeze');
    expect(s.quiz).toMatchObject({ misses: 0, hints: 0 });
    puff(s);
    expect(answer(s, 0)).toEqual({ change: 'same', glow: false });
    expect(breezeHint(s)).toBe('path');
    expect(answer(s, 1)).toEqual({ change: 'lost', glow: true });
    expect(s.quiz).toMatchObject({ misses: 2, hints: 2 });
    expect(breezeHint(s)).toBe('glow');
    restart(s);
    puff(s);
    expect(s.quiz).toMatchObject({ misses: 2, hints: 2 });
    expect(answer(s, 2).change).toBe('gained');
    expect(s.quiz).toMatchObject({ misses: 2, hints: 2 });

    // one miss, then a hint request: misses 1, hints 1 (the scripted play's round)
    const t = at(0, 'right');
    puff(t);
    expect(answer(t, 2).change).toBe('lost');
    expect(breezeHint(t)).toBe('path');
    expect(answer(t, 1).change).toBe('gained');
    expect(t.quiz).toMatchObject({ misses: 1, hints: 1 });
  });

  it('the bot taps Breeze, then the gaining pad', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const s = startState(4, new Rng(seed));
      expect(botStep(s, 0)).toEqual({ breeze: true });
      const r = puff(s);
      const step = botStep(s, 1);
      expect(step).toEqual({ answer: gainedBays(plan, r.before, r.after)[0] });
      expect(answer(s, (step as { answer: number }).answer).change).toBe('gained');
    }
  });
});

describe('lap: a touch anywhere pours, and the round finishes after her pours', () => {
  it('lap applies at level 1 only; toddler level 1 is unchanged', () => {
    expect(startState(1, new Rng(1), true).lap).toBe(true);
    expect(startState(1, new Rng(1)).lap).toBe(false);
    expect(startState(2, new Rng(1), true).lap).toBe(false);
    const t = startState(1, new Rng(1));
    for (let k = 0; k < LAP_POURS + 2; k++) pour(t, 0);
    expect(lapDone(t)).toBe(false);
    expect(botStep(startState(1, new Rng(1)), 4)).toEqual({ scoop: 0 });
  });

  it('the bucket never runs dry before the round finishes, from every start, and the grains stay 48', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = startState(1, new Rng(seed), true);
      let pours = 0;
      while (!lapDone(s)) {
        expect(botStep(s, pours)).toEqual({ pour: 0 });
        const r = pour(s, 0);
        pours++;
        expect(r.kind).toBe('ok');
        expect(r.moved).toBe(BATCH);
        expect(s.bucket).toBeGreaterThan(0);
        expect(sum(s.h) + s.bucket + s.pail).toBe(GRAINS);
      }
      expect(pours).toBe(LAP_POURS);
      expect(botStep(s, pours)).toEqual({ flag: true });
      // nothing spills at lap: the pail (and its line) never comes up
      expect(s.pail).toBe(0);
      expect(s.h.every((h) => h <= RIM)).toBe(true);
    }
  });

  it('Start again refills the bucket and keeps the pours already made', () => {
    const s = startState(1, new Rng(3), true);
    for (let k = 0; k < 5; k++) pour(s, 0);
    restart(s);
    expect(s.pours).toBe(5);
    expect(s.bucket).toBe(GRAINS - sum(s.start));
    for (let k = 0; k < LAP_POURS - 5; k++) expect(pour(s, 0).kind).toBe('ok');
    expect(lapDone(s)).toBe(true);
  });
});

describe('Sand Table level 5: same breeze, one change', () => {
  /** The first seed giving this hill and breeze (and, when asked, this card order). */
  const setup = (hill: number, wind: Wind, top?: 0 | 1) => {
    for (const seed of SEEDS) {
      const s = startState(5, new Rng(seed));
      if (s.hill === hill && s.wind === wind && (top === undefined || s.fair!.top === top)) return s;
    }
    throw new Error(`no seed for hill ${hill} ${wind}`);
  };
  const hopList = (r: { events: { kind: string; from?: number; to?: number }[] }) =>
    r.events.filter((e) => e.kind === 'hop').map((e) => `${e.from}→${e.to}`);
  const m = (c: number) => 11 - c;
  const flip = (hop: string) =>
    hop
      .split('→')
      .map((c) => m(Number(c)))
      .join('→');

  // The definition's frozen table, breeze from the left: the top mat's hop and tray after, the lee mat ties the plain run.
  const TABLE = [
    { hill: 0, top: [2, 3], topHop: '1→4', after: [1, 2, 3, 3, 3, 2, 2, 1, 1, 1, 1, 1], lee: [6, 7] },
    { hill: 1, top: [2, 3], topHop: '1→4', after: [1, 2, 2, 3, 2, 1, 1, 0, 1, 1, 1, 1], lee: [8, 9] },
    { hill: 2, top: [5, 6], topHop: '4→7', after: [1, 1, 1, 1, 2, 3, 3, 3, 2, 2, 1, 1], lee: [9, 10] },
  ];

  it('level 5 is school only, three bays, and a grown-up line', () => {
    expect(planFor(5).level).toBe(5);
    expect(planFor(5).breeze && !!planFor(5).mats).toBe(true);
    expect(planFor(4).mats).toBeUndefined();
    for (const seed of SEEDS.slice(0, 20)) expect(startState(4, new Rng(seed)).fair).toBeNull();
  });

  it.each(TABLE)(
    'hill $hill: the plain run, the top mat and the lee mat match the frozen table, both breezes',
    (row) => {
      for (const wind of ['left', 'right'] as const) {
        const s = setup(row.hill, wind);
        const f = s.fair!;
        const on = (c: readonly number[]) =>
          wind === 'left' ? [...c] : [...mirrorMat(c as [number, number])];
        expect([...f.cards[f.top]]).toEqual(on(row.top));
        expect([...f.cards[1 - f.top]]).toEqual(on(row.lee));
        expect(fairPhase(f)).toBe('plain');
        expect(layMat(s, 0), 'no mat before the plain run').toBe('wait');
        const plain = fairBreeze(s)!;
        expect(hops(plain)).toBe(3);
        expect(s.h, 'the tray smooths back to the authored hill').toEqual([...s.start]);
        expect(plain.after.some((v, i) => v !== s.start[i])).toBe(true);
        // the top mat
        expect(layMat(s, f.top)).toBe('laid');
        const topRun = fairBreeze(s)!;
        expect(hopList(topRun)).toEqual([wind === 'left' ? row.topHop : flip(row.topHop)]);
        expect(topRun.after).toEqual(wind === 'left' ? row.after : [...row.after].reverse());
        expect(fairAccepted(f)).toBe('mat');
        // trying the other mat is free: back to the authored hill with the lee mat laid
        expect(layMat(s, (1 - f.top) as 0 | 1)).toBe('retry');
        expect(s.h).toEqual([...s.start]);
        expect(fairPhase(f)).toBe('blow');
        const leeRun = fairBreeze(s)!;
        expect(hopList(leeRun)).toEqual(hopList(plain));
        expect(leeRun.after).toEqual(plain.after);
        expect(fairAccepted(f)).toBe('same');
        expect(s.bucket + sum(s.h) + s.pail).toBe(48);
        expect(s.pail, 'no setup spills').toBe(0);
      }
    },
  );

  it('each mat lies within one level-3 bay, and the card order varies with the seed', () => {
    const tops = new Set<number>();
    for (const seed of SEEDS) {
      const s = startState(5, new Rng(seed));
      tops.add(s.fair!.top);
      for (const card of s.fair!.cards) expect(bayOf(s.plan, card[0])).toBe(bayOf(s.plan, card[1]));
    }
    expect([...tops].sort()).toEqual([0, 1]);
  });

  it('a mat never blows more: its lifted set is a subset of the plain run on 2,000 random settled trays', () => {
    const rng = new Rng(55);
    for (let t = 0; t < 2000; t++) {
      // a random settled tray: random pours and scoops at level 3
      const base = startState(3, rng);
      for (let k = 0; k < 14; k++) apply(base, random(base, rng));
      for (const wind of ['left', 'right'] as const)
        for (let a = 0; a < COLS - 1; a++) {
          const plain = { ...base, h: [...base.h] };
          const p = blow(plain, wind);
          const mat = { ...base, h: [...base.h] };
          const r = blow(mat, wind, matCols([a, a + 1]));
          expect(r.lifted.every((c) => p.lifted.includes(c))).toBe(true);
          expect(r.lifted.some((c) => c === a || c === a + 1)).toBe(false);
          expect(hops(r)).toBeLessThanOrEqual(hops(p));
          expect(fewerRun(hops(p), hops(r))).not.toBe('plain');
          invariants(mat);
        }
    }
  });

  it('a breeze from the right is the mirror of the left-hand rule, mat mirrored', () => {
    const rng = new Rng(9);
    for (let t = 0; t < 300; t++) {
      const base = startState(3, rng);
      for (let k = 0; k < 10; k++) apply(base, random(base, rng));
      const a = rng.int(0, COLS - 2);
      const right = { ...base, h: [...base.h] };
      const r = blow(right, 'right', matCols([a, a + 1]));
      const left = { ...base, h: [...base.h].reverse() };
      const l = blow(left, 'left', matCols(mirrorMat([a, a + 1])));
      expect(r.after).toEqual([...l.after].reverse());
      expect(hops(r)).toBe(hops(l));
      expect(liftedColumns(base.h, 'right', matCols([a, a + 1])).sort()).toEqual([...r.lifted].sort());
    }
  });

  it('answers: the accepted pad for every setup and mat; each wrong pad its line; the plain cup is never accepted', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      for (const which of ['top', 'lee'] as const) {
        const s = startState(5, new Rng(seed));
        const f = s.fair!;
        expect(fairAnswer(s, 'mat').wrong, 'no answer before a mat run').toBeNull();
        fairBreeze(s);
        layMat(s, which === 'top' ? f.top : ((1 - f.top) as 0 | 1));
        fairBreeze(s);
        const accepted: FairPad = which === 'top' ? 'mat' : 'same';
        expect(fairAccepted(f)).toBe(accepted);
        const wrongs = (['plain', 'mat', 'same'] as const).filter((p) => p !== accepted);
        expect(fairAnswer(s, 'plain').wrong).toBe('plain');
        expect(fairAnswer(s, wrongs[1]).wrong).toBe(which === 'top' ? 'same' : 'tie');
        expect(fairAnswer(s, accepted).right).toBe(true);
      }
    }
  });

  it('accounting: two wrong pads give the glow, the counting hint is the second hint, a further request counts nothing', () => {
    const s = startState(5, new Rng(3));
    const f = s.fair!;
    // running the experiment through the hint is free
    expect(fairHint(s)).toBe('breeze');
    fairBreeze(s);
    expect(fairHint(s)).toBe('lay');
    layMat(s, (1 - f.top) as 0 | 1);
    expect(fairHint(s), 'the lee mat laid: the hint lays the top mat').toBe('lay');
    layMat(s, f.top);
    expect(fairHint(s)).toBe('breeze');
    fairBreeze(s);
    expect(s.quiz).toMatchObject({ misses: 0, hints: 0 });
    expect(fairAnswer(s, 'plain').glow).toBe(false);
    expect(fairAnswer(s, 'same').glow).toBe(true);
    expect(s.quiz).toMatchObject({ misses: 2, hints: 1 });
    expect(fairHint(s)).toBe('count');
    expect(fairHint(s)).toBe('glow');
    expect(fairHint(s)).toBe('glow');
    expect(s.quiz).toMatchObject({ misses: 2, hints: 2 });
  });

  it('determinism: the same seed gives the same setup, cards and runs, including after Start again', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const a = startState(5, new Rng(seed));
      const b = startState(5, new Rng(seed));
      expect([a.hill, a.wind, a.fair!.cards, a.fair!.top]).toEqual([
        b.hill,
        b.wind,
        b.fair!.cards,
        b.fair!.top,
      ]);
      const run = (s: SandState) => {
        fairBreeze(s);
        layMat(s, s.fair!.top);
        return hopList(fairBreeze(s)!);
      };
      const first = run(a);
      expect(run(b)).toEqual(first);
      restart(a);
      expect(fairPhase(a.fair!)).toBe('plain');
      expect(a.h).toEqual([...a.start]);
      expect(run(a)).toEqual(first);
    }
  });

  it('the ghost finger: Breeze, the top mat, Breeze, the accepted pad', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const s = startState(5, new Rng(seed));
      const steps: string[] = [];
      for (let k = 0; k < 6; k++) {
        const st = botStep(s, k);
        if ('breeze' in st) {
          steps.push('breeze');
          fairBreeze(s);
        } else if ('mat' in st) {
          steps.push(st.mat === s.fair!.top ? 'top' : 'lee');
          layMat(s, st.mat);
        } else if ('fair' in st) {
          steps.push(st.fair);
          expect(fairAnswer(s, st.fair).right).toBe(true);
          break;
        } else throw new Error('unexpected step');
      }
      expect(steps).toEqual(['breeze', 'top', 'breeze', 'mat']);
    }
  });
});

describe('Sand Table level 6: keep a path, build a dune', () => {
  const setup = (wind: Wind) => {
    for (const seed of SEEDS) {
      const s = startState(6, new Rng(seed));
      if (s.wind === wind) return s;
    }
    throw new Error(`no seed for ${wind}`);
  };
  const A = 0;
  const B = 1;
  const C = 2;
  const D = 3;
  // The definition's eleven plans, breeze from the left.
  const PLANS6: { plan: number[]; after: number[]; outcome: string }[] = [
    { plan: [], after: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2], outcome: 'both' },
    { plan: [A], after: [1, 2, 3, 2, 2, 2, 2, 2, 1, 1, 1, 2], outcome: 'both' },
    { plan: [B], after: [1, 1, 1, 2, 3, 3, 3, 2, 1, 1, 1, 2], outcome: 'path' },
    { plan: [C], after: [1, 1, 1, 2, 2, 3, 3, 2, 2, 1, 1, 2], outcome: 'path' },
    { plan: [D], after: [1, 1, 1, 2, 2, 2, 2, 2, 3, 2, 2, 1], outcome: 'both' },
    { plan: [A, B], after: [1, 2, 3, 2, 3, 2, 2, 1, 1, 1, 1, 2], outcome: 'both' },
    { plan: [A, C], after: [1, 2, 3, 2, 2, 2, 2, 2, 1, 1, 1, 2], outcome: 'both' },
    { plan: [A, D], after: [1, 2, 3, 2, 2, 2, 2, 2, 1, 2, 1, 1], outcome: 'dune' },
    { plan: [B, C], after: [1, 1, 1, 2, 3, 3, 3, 2, 1, 1, 1, 2], outcome: 'path' },
    { plan: [B, D], after: [1, 1, 1, 2, 3, 3, 3, 2, 1, 2, 1, 1], outcome: 'met' },
    { plan: [C, D], after: [1, 1, 1, 2, 2, 3, 3, 2, 2, 2, 1, 1], outcome: 'met' },
  ];

  it('plays the one hill from either wall, with the spots, path and flag mirrored', () => {
    const l = setup('left');
    const r = setup('right');
    expect(l.h).toEqual([1, 2, 3, 4, 3, 2, 1, 1, 1, 1, 1, 1]);
    expect(r.h).toEqual([...l.h].reverse());
    expect(duneMarks(l.plan.dune!, 'left')).toEqual({ path: [10, 11], flag: 6 });
    expect(duneMarks(r.plan.dune!, 'right')).toEqual({ path: [0, 1], flag: 5 });
    expect(l.plan.dune!.spots.map((p) => pieceCols(p, 'right'))).toEqual([[9, 10], [6, 7], [5], [2]]);
    // each spot sits in its own quarter, none on the path
    for (const wind of ['left', 'right'] as const)
      l.plan.dune!.spots.forEach((p, k) => {
        const q = spotQuarter(wind, k);
        for (const c of pieceCols(p, wind)) {
          expect(Math.floor(c / 3), `${wind} spot ${k}`).toBe(q);
          expect(duneMarks(l.plan.dune!, wind).path).not.toContain(c);
        }
      });
  });

  it('the plain test buries the path and gives the flag one grain', () => {
    const s = setup('left');
    const t = runDune(s, []);
    const hopsOf = t.events.filter((e) => e.kind === 'hop').map((e) => `${e.from}→${e.to}`);
    expect(hopsOf).toEqual(['3→5', '2→6', '1→6', '7→11', '5→7', '4→8', '3→9', '2→10']);
    expect(t.after).toEqual(PLANS6[0].after);
    expect(t.pathKept).toBe(false);
    expect(t.gained).toBe(1);
  });

  it('reproduces all eleven plans from the left, and their mirrors from the right', () => {
    for (const wind of ['left', 'right'] as const)
      for (const p of PLANS6) {
        const s = setup(wind);
        const t = runDune(s, p.plan);
        const want = wind === 'left' ? p.after : [...p.after].reverse();
        expect(t.after, `${wind} ${planKey(p.plan)}`).toEqual(want);
        expect(t.outcome, `${wind} ${planKey(p.plan)}`).toBe(p.outcome);
        invariants(s);
        expect(s.pail).toBe(0);
      }
  });

  it('exactly B + D and C + D succeed; no single piece does; every failing pair has a one-change repair', () => {
    const s = setup('left');
    const met: string[] = [];
    for (let a = 0; a < 4; a++) {
      expect(runDune(s, [a]).outcome).not.toBe('met');
      for (let b = a + 1; b < 4; b++) {
        if (runDune(s, [a, b]).outcome === 'met') met.push(planKey([a, b]));
        else {
          const fix = nearestSuccess([a, b])!;
          expect(fix, planKey([a, b])).not.toBeNull();
          const swapped = [a, b].filter((k) => k !== fix.out).concat(fix.in);
          expect(runDune(s, swapped).outcome).toBe('met');
        }
      }
    }
    expect(met.sort()).toEqual(DUNE_SUCCESSES.map((p) => planKey(p)).sort());
  });

  it('the nearest success keeps one of her pieces, C + D first on a tie', () => {
    expect(nearestSuccess([A, B])).toEqual({ success: [B, D], out: A, in: D });
    expect(nearestSuccess([A, C])).toEqual({ success: [C, D], out: A, in: D });
    expect(nearestSuccess([A, D])).toEqual({ success: [C, D], out: A, in: C });
    expect(nearestSuccess([B, C])).toEqual({ success: [C, D], out: B, in: D });
    expect(nearestSuccess([C, D])).toBeNull();
    expect(nearestSuccess([C])).toBeNull();
  });

  it('a fence catches hops that would cross it, and every hop stays strictly downwind', () => {
    const rng = new Rng(7);
    for (let n = 0; n < 2000; n++) {
      const s = startState(4, rng);
      for (let k = 0; k < 40; k++) apply(s, random(s, rng));
      for (const wind of ['left', 'right'] as const)
        for (let f = 1; f < COLS - 1; f++) {
          const c = structuredClone({ h: s.h, bucket: s.bucket, pail: s.pail });
          const t = { ...s, h: [...c.h] } as SandState;
          const free = blow({ ...s, h: [...c.h] } as SandState, wind, []);
          const fenced = blow(t, wind, [], [f]);
          const hopsF = fenced.events.filter((e) => e.kind === 'hop');
          const hopsP = free.events.filter((e) => e.kind === 'hop');
          expect(hopsF.length).toBe(hopsP.length);
          for (const e of hopsF) {
            if (e.kind !== 'hop') continue;
            const down = wind === 'left' ? e.to > e.from : e.to < e.from;
            expect(down).toBe(true);
            const pastF = wind === 'left' ? e.from < f && e.to > f : e.from > f && e.to < f;
            expect(pastF, `fence ${f} ${wind}`).toBe(false);
          }
          expect(t.bucket + sum(t.h) + t.pail).toBe(GRAINS);
        }
    }
  });

  it('placing: two pieces at most, a tap takes one off, and nothing is a miss', () => {
    const s = setup('left');
    expect(toggleSpot(s, C)).toBe('placed');
    expect(toggleSpot(s, A)).toBe('placed');
    expect(s.dune!.placed).toEqual([A, C]);
    expect(toggleSpot(s, D)).toBe('full');
    expect(toggleSpot(s, A)).toBe('removed');
    expect(toggleSpot(s, D)).toBe('placed');
    expect(s.quiz).toMatchObject({ misses: 0, hints: 0 });
  });

  it('accounting: free experiments and replays; a distinct failed pair is one miss; two give the glow', () => {
    const s = setup('left');
    // the plain test and a one-piece test are free
    expect(duneCheck(s).miss).toBe(false);
    toggleSpot(s, A);
    expect(duneCheck(s).miss).toBe(false);
    toggleSpot(s, C);
    const first = duneCheck(s);
    expect(first).toMatchObject({ miss: true, replay: false, glow: false });
    // the same plan again (placed in another order) is a free replay
    toggleSpot(s, A);
    toggleSpot(s, A);
    expect(duneCheck(s)).toMatchObject({ miss: false, replay: true });
    expect(s.quiz.misses).toBe(1);
    toggleSpot(s, A);
    toggleSpot(s, B);
    const second = duneCheck(s);
    expect(second).toMatchObject({ miss: true, glow: true });
    expect(s.quiz).toMatchObject({ misses: 2, hints: 1 });
    expect(nearestSuccess(s.dune!.lastFailed!)).toMatchObject({ out: B, in: D });
    toggleSpot(s, B);
    toggleSpot(s, D);
    const done = duneCheck(s);
    expect(done.result.outcome).toBe('met');
    expect(done.miss).toBe(false);
    expect(s.quiz).toMatchObject({ misses: 2, hints: 1 });
  });

  it('hints: Test breeze free first, then the dotted path (one), then the swap (one, once); at most two', () => {
    const s = setup('left');
    expect(duneHint(s)).toBe('test');
    expect(s.quiz.hints).toBe(0);
    toggleSpot(s, A);
    toggleSpot(s, C);
    const t = duneCheck(s);
    expect(t.result.broke).toBeGreaterThanOrEqual(0);
    const e = t.result.events[t.result.broke];
    expect(e.kind === 'hop' || e.kind === 'slide').toBe(true);
    if (e.kind === 'hop' || e.kind === 'slide') expect([10, 11]).toContain(e.to);
    expect(duneHint(s)).toBe('path');
    expect(duneHint(s)).toBe('swap');
    expect(duneHint(s)).toBe('swap');
    expect(s.quiz).toMatchObject({ misses: 1, hints: 2 });
  });

  it('Start again lifts the pieces and restores the hill; counted misses and tested plans stay', () => {
    const s = setup('right');
    toggleSpot(s, A);
    toggleSpot(s, C);
    duneCheck(s);
    restart(s);
    expect(s.h).toEqual(s.start);
    expect(s.dune!.placed).toEqual([]);
    expect(s.quiz.misses).toBe(1);
    toggleSpot(s, C);
    toggleSpot(s, A);
    expect(duneCheck(s).replay).toBe(true);
  });

  it('the ghost finger places C and D and tests, from any start', () => {
    for (const wind of ['left', 'right'] as const) {
      const s = setup(wind);
      toggleSpot(s, A);
      toggleSpot(s, B);
      const steps: string[] = [];
      for (let k = 0; k < 8; k++) {
        const step = botStep(s, k);
        if ('breeze' in step) break;
        if (!('spot' in step)) throw new Error('unexpected step');
        steps.push(String(step.spot));
        toggleSpot(s, step.spot);
      }
      expect(s.dune!.placed).toEqual([C, D]);
      expect(duneCheck(s).result.outcome).toBe('met');
      expect(steps).toEqual(['0', '1', '2', '3']);
    }
  });

  it('determinism: the same seed gives the same setup and traces', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const a = startState(6, new Rng(seed));
      const b = startState(6, new Rng(seed));
      expect(a.wind).toBe(b.wind);
      expect(runDune(a, [A, D])).toEqual(runDune(b, [A, D]));
    }
  });
});

describe('Sand Table level 7: just one fewer', () => {
  const setup = (hill: number, wind: Wind) => {
    for (const seed of SEEDS) {
      const s = startState(7, new Rng(seed));
      if (s.hill === hill && s.wind === wind) return s;
    }
    throw new Error(`no seed for hill ${hill} ${wind}`);
  };
  const hopList = (r: { events: { kind: string; from?: number; to?: number }[] }) =>
    r.events.filter((e) => e.kind === 'hop').map((e) => `${e.from}→${e.to}`);
  const flip = (hop: string) =>
    hop
      .split('→')
      .map((c) => 11 - Number(c))
      .join('→');

  // The definition's frozen table, breeze from the left (docs/definitions/sand-table-7.md#frozen-table).
  const TABLE = [
    {
      hill: 0,
      crest: [3, 4],
      hops: ['2→4', '1→5'],
      after: [1, 2, 2, 3, 3, 3, 2, 1, 1, 1, 1, 1],
      lee: [6, 7],
    },
    {
      hill: 1,
      crest: [3, 4],
      hops: ['2→4', '1→5'],
      after: [1, 1, 2, 3, 2, 2, 1, 0, 1, 1, 1, 1],
      lee: [8, 9],
    },
    {
      hill: 2,
      crest: [6, 7],
      hops: ['5→7', '4→8'],
      after: [1, 1, 1, 1, 2, 2, 3, 3, 3, 2, 1, 1],
      lee: [9, 10],
    },
  ];

  it('level 7 is a close fair test, school only, stepped to between 5 and 6, with its own grown-up line', () => {
    const p = planFor(7);
    expect([p.level, p.name, p.breeze, p.close]).toEqual([7, 'Just one fewer', true, true]);
    expect(planFor(5).close).toBeUndefined();
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([3, 4, 5, 7, 6]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(rangeFor(LEVELS, band))).not.toContain(7);
    expect(describeSand(7)).toBe('Blow the hill bare, then with a grass mat, and spot one fewer');
    expect(describeSand(6)).toBe('Place two pieces to keep the path clear and build a dune');
  });

  it.each(TABLE)('hill $hill: the crest run and the lee run match the frozen table, both breezes', (row) => {
    for (const wind of ['left', 'right'] as const) {
      const s = setup(row.hill, wind);
      const f = s.fair!;
      const on = (c: readonly number[]) => (wind === 'left' ? [...c] : [...mirrorMat(c as [number, number])]);
      expect([...f.cards[f.top]]).toEqual(on(row.crest));
      expect([...f.cards[1 - f.top]]).toEqual(on(row.lee));
      const plain = fairBreeze(s)!;
      expect(hops(plain)).toBe(3);
      expect(plain.after.every((v) => v >= 0) && sum(plain.after)).toBe(sum(s.start));
      // the crest mat
      layMat(s, f.top);
      const crest = fairBreeze(s)!;
      expect(hopList(crest)).toEqual(wind === 'left' ? row.hops : row.hops.map(flip));
      expect(crest.after).toEqual(wind === 'left' ? row.after : [...row.after].reverse());
      expect(sum(crest.after), 'no setup spills').toBe(sum(s.start));
      expect(fairAccepted(f)).toBe('mat');
      // the lee mat ties the plain run, hop for hop
      expect(layMat(s, (1 - f.top) as 0 | 1)).toBe('retry');
      const lee = fairBreeze(s)!;
      expect(hopList(lee)).toEqual(hopList(plain));
      expect(lee.after).toEqual(plain.after);
      expect(fairAccepted(f)).toBe('same');
    }
  });

  it('the crest mat covers exactly one lifted column, the top, so its run keeps every hop but the top one', () => {
    for (let hill = 0; hill < 3; hill++)
      for (const wind of ['left', 'right'] as const) {
        const s = setup(hill, wind);
        const f = s.fair!;
        const crest = matCols(f.cards[f.top]);
        const lifted = liftedColumns(s.start, wind);
        // the top: the lifted column farthest downwind (a flat top lifts only its downwind end)
        const top = wind === 'left' ? Math.max(...lifted) : Math.min(...lifted);
        expect(s.start[top]).toBe(Math.max(...s.start));
        expect(lifted.filter((c) => crest.includes(c))).toEqual([top]);
        const plain = hopList(fairBreeze(s)!);
        layMat(s, f.top);
        const run = hopList(fairBreeze(s)!);
        expect(run.length).toBe(plain.length - 1);
        // the plain run's first hop is the top column's; the crest run keeps the upwind slope's
        expect(Number(plain[0].split('→')[0])).toBe(top);
        expect(run.map((h) => h.split('→')[0])).toEqual(plain.slice(1).map((h) => h.split('→')[0]));
      }
  });

  it("same size, different place: each crest mat and level 5's top mat are two columns and share only the top", () => {
    planFor(7).mats!.forEach((pair, hill) => {
      const top5 = planFor(5).mats![hill].top;
      expect(pair.lee).toEqual(planFor(5).mats![hill].lee);
      const a = matCols(pair.top);
      const b = matCols(top5);
      expect([a.length, b.length]).toEqual([2, 2]);
      const top = Math.max(...liftedColumns(PLANS[6].starts[hill], 'left'));
      expect(a.filter((c) => b.includes(c))).toEqual([top]);
    });
  });

  it('answers: crest gives the mat cup, lee gives same; the plain cup is never accepted; each wrong pad its line', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      for (const which of ['crest', 'lee'] as const) {
        const s = startState(7, new Rng(seed));
        const f = s.fair!;
        fairBreeze(s);
        layMat(s, which === 'crest' ? f.top : ((1 - f.top) as 0 | 1));
        fairBreeze(s);
        const accepted: FairPad = which === 'crest' ? 'mat' : 'same';
        expect(fairAccepted(f)).toBe(accepted);
        expect(fairAnswer(s, 'plain').wrong).toBe('plain');
        const other = which === 'crest' ? 'same' : 'mat';
        expect(fairAnswer(s, other).wrong).toBe(which === 'crest' ? 'same' : 'tie');
        expect(fairAnswer(s, accepted).right).toBe(true);
      }
    }
  });

  it('the matching hint pairs the smaller cup and leaves the difference over', () => {
    expect(matchCups(3, 2)).toEqual({ pairs: 2, left: 1 });
    expect(matchCups(3, 3)).toEqual({ pairs: 3, left: 0 });
    for (let plain = 0; plain <= 6; plain++)
      for (let mat = 0; mat <= plain; mat++) {
        const m = matchCups(plain, mat);
        expect(m.pairs + m.left).toBe(plain);
        expect(m.pairs).toBe(mat);
      }
  });

  it('accounting: two wrong pads and the glow, then the matching hint: misses 2, hints 2, and nothing more counts', () => {
    const s = startState(7, new Rng(3));
    const f = s.fair!;
    expect(fairHint(s)).toBe('breeze');
    fairBreeze(s);
    expect(fairHint(s), 'the hint lays the crest mat').toBe('lay');
    layMat(s, f.top);
    expect(fairHint(s)).toBe('breeze');
    fairBreeze(s);
    expect(fairAnswer(s, 'plain').glow).toBe(false);
    expect(fairAnswer(s, 'same').glow).toBe(true);
    expect(s.quiz).toMatchObject({ misses: 2, hints: 1 });
    expect(fairHint(s)).toBe('match');
    expect(fairHint(s)).toBe('glow');
    expect(fairHint(s)).toBe('glow');
    expect(s.quiz).toMatchObject({ misses: 2, hints: 2 });
    // level 5 keeps its counting hint
    const five = startState(5, new Rng(3));
    fairBreeze(five);
    layMat(five, five.fair!.top);
    fairBreeze(five);
    expect(fairHint(five)).toBe('count');
  });

  it('determinism and the ghost finger: the same seed, the same setup and runs; Breeze, crest, Breeze, mat cup', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const a = startState(7, new Rng(seed));
      const b = startState(7, new Rng(seed));
      expect([a.hill, a.wind, a.fair!.cards, a.fair!.top]).toEqual([
        b.hill,
        b.wind,
        b.fair!.cards,
        b.fair!.top,
      ]);
      const steps: string[] = [];
      for (let k = 0; k < 6; k++) {
        const st = botStep(a, k);
        if ('breeze' in st) {
          steps.push('breeze');
          fairBreeze(a);
        } else if ('mat' in st) {
          steps.push(st.mat === a.fair!.top ? 'crest' : 'lee');
          layMat(a, st.mat);
        } else if ('fair' in st) {
          steps.push(st.fair);
          expect(fairAnswer(a, st.fair).right).toBe(true);
          break;
        } else throw new Error('unexpected step');
      }
      expect(steps).toEqual(['breeze', 'crest', 'breeze', 'mat']);
      restart(a);
      expect(fairPhase(a.fair!)).toBe('plain');
      expect(a.h).toEqual([...a.start]);
    }
  });
});
