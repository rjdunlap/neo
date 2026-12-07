import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  ALL_CARRIERS,
  ALL_UNITS,
  CARRIERS,
  destination,
  travels,
  CRITTER_R,
  FURRY,
  PLANS,
  SEED_HIT,
  SeedState,
  TestState,
  UNITS,
  arrives,
  changed,
  isFair,
  knownTrip,
  LEVELS,
  planFor,
  roundFor,
  seedLayout,
  testCards,
  testLayout,
  CARD,
  GLASS,
  type Carrier,
  type Test,
  type Target,
  type Unit,
} from './logic';

type Act = { t: 'unit'; u: Unit } | { t: 'carrier'; c: Carrier } | { t: 'finish' } | { t: 'land' };
const ACTS: Act[] = [
  ...UNITS.map((u) => ({ t: 'unit', u }) as Act),
  ...CARRIERS.map((c) => ({ t: 'carrier', c }) as Act),
  { t: 'finish' },
  { t: 'land' },
];

function apply(s: SeedState, a: Act) {
  if (a.t === 'unit') return s.tapUnit(a.u);
  if (a.t === 'carrier') return s.tapCarrier(a.c);
  if (a.t === 'finish') return s.tapFinish();
  return s.land();
}

function tap(s: SeedState, t: Target) {
  const out = 'unit' in t ? s.tapUnit(t.unit) : 'carrier' in t ? s.tapCarrier(t.carrier) : s.tapFinish();
  if (s.trip) s.land();
  return out;
}

/** Follow the hint to the end; returns the trips taken. */
function followHints(s: SeedState): number {
  let trips = 0;
  for (let i = 0; i < 30 && !s.done; i++) {
    const h = s.hintAction();
    expect(h).not.toBeNull();
    const before = s.trials.length;
    const out = tap(s, h!);
    if (out.kind === 'trip') trips++;
    void before;
  }
  return trips;
}

const STARTS: Array<[number, Unit[] | undefined]> = [
  [1, undefined],
  [2, undefined],
  [3, ['plume', 'burr']],
  [3, ['burr', 'plume']],
];

describe('the table', () => {
  it('only plume+breeze and burr+fur travel', () => {
    for (const u of UNITS)
      for (const c of CARRIERS) {
        const state = new SeedState(3);
        state.tapUnit(u);
        const out = state.tapCarrier(c);
        expect(out.kind).toBe('trip');
        if (out.kind === 'trip')
          expect(out.trip.arrived).toBe((u === 'plume' && c === 'breeze') || (u === 'burr' && c === 'fur'));
      }
  });
});

describe('conservation', () => {
  for (const [level, order] of STARTS) {
    it(`level ${level} ${order?.join(',') ?? ''}: every unit has exactly one place after any sequence`, () => {
      let visited = 0;
      const walk = (path: Act[], depth: number) => {
        const s = new SeedState(level, order);
        for (const a of path) apply(s, a);
        visited++;
        for (const u of s.order) expect(['patch', 'fur', 'tray']).toContain(s.place[u]);
        expect(Object.keys(s.place).sort()).toEqual([...s.order].sort());
        if (depth === 0) return;
        for (const a of ACTS) walk([...path, a], depth - 1);
      };
      walk([], level === 3 ? 5 : 6);
      expect(visited).toBeGreaterThan(100);
    });
  }

  it('actions during a trip return none and change nothing', () => {
    const s = new SeedState(3);
    s.tapUnit('plume');
    expect(s.tapCarrier('breeze').kind).toBe('trip');
    const snap = JSON.stringify(s.place);
    expect(s.tapUnit('burr').kind).toBe('none');
    expect(s.tapCarrier('fur').kind).toBe('none');
    expect(s.tapFinish().kind).toBe('none');
    expect(JSON.stringify(s.place)).toBe(snap);
    s.land();
    expect(s.place.plume).toBe('tray');
  });
});

describe('hints lead to the fewest trips', () => {
  for (const [level, order] of STARTS) {
    const fewest = level === 3 ? 2 : 1;
    it(`level ${level} ${order?.join(',') ?? ''}: following hintAction finishes in ${fewest}`, () => {
      const s = new SeedState(level, order);
      expect(followHints(s)).toBe(fewest);
      expect(s.done).toBe(true);
      expect(s.hintAction()).toBeNull();
      expect(s.trials.every((t) => t.arrived)).toBe(true);
    });
  }
});

describe('level 3 accepts every delivering sequence', () => {
  const orders: Array<[Unit, Unit]> = [
    ['plume', 'burr'],
    ['burr', 'plume'],
  ];
  const wrong: Array<[Unit, Carrier]> = [
    ['plume', 'fur'],
    ['burr', 'breeze'],
  ];
  const cases: Array<{
    name: string;
    stays: number;
    seedFirst: boolean;
    deliver: [Unit, Unit];
    unitOrder: Unit[];
  }> = [];
  for (const deliver of orders)
    for (const seedFirst of [true, false])
      for (const stays of [0, 1, 2, 3])
        for (const unitOrder of [
          ['plume', 'burr'],
          ['burr', 'plume'],
        ] as Unit[][])
          cases.push({
            name: `${deliver} seedFirst=${seedFirst} stays=${stays} on ${unitOrder}`,
            stays,
            seedFirst,
            deliver,
            unitOrder,
          });

  const pair = (s: SeedState, u: Unit, c: Carrier, seedFirst: boolean) => {
    if (seedFirst) {
      s.tapUnit(u);
      s.tapCarrier(c);
    } else {
      s.tapCarrier(c);
      s.tapUnit(u);
    }
    expect(s.trip).not.toBeNull();
    return s.land()!;
  };

  for (const c of cases) {
    it(c.name, () => {
      const s = new SeedState(3, c.unitOrder);
      for (let i = 0; i < c.stays; i++) {
        const [u, car] = wrong[i % 2];
        expect(pair(s, u, car, c.seedFirst).arrived).toBe(false);
        expect(s.place[u]).toBe('patch');
      }
      expect(s.done).toBe(false);
      for (const u of c.deliver) {
        expect(s.done).toBe(false);
        expect(pair(s, u, u === 'plume' ? 'breeze' : 'fur', c.seedFirst).arrived).toBe(true);
        expect(s.place[u]).toBe('tray');
      }
      expect(s.done).toBe(true);
    });
  }
});

describe('stays', () => {
  it('leave the unit on the patch and record each pairing once', () => {
    const s = new SeedState(3);
    s.tapUnit('plume');
    s.tapCarrier('fur');
    const t = s.land()!;
    expect(t).toEqual({ unit: 'plume', carrier: 'fur', arrived: false });
    expect(s.place.plume).toBe('patch');
    expect(s.trials).toHaveLength(1);
    s.tapUnit('plume');
    s.tapCarrier('fur');
    s.land();
    expect(s.trials).toHaveLength(1);
    expect(s.place.plume).toBe('patch');
    s.tapCarrier('breeze');
    s.tapUnit('burr');
    s.land();
    expect(s.trials).toHaveLength(2);
  });
});

describe('level 1', () => {
  it('replays from the tray and delivers again; Finish needs an arrival', () => {
    const s = new SeedState(1);
    expect(s.tapFinish().kind).toBe('none');
    expect(s.finished).toBe(false);
    const first = s.tapCarrier('breeze');
    expect(first.kind === 'trip' && first.trip.replay).toBe(false);
    expect(s.tapFinish().kind).toBe('none');
    s.land();
    expect(s.place.plume).toBe('tray');
    expect(s.done).toBe(false);
    const again = s.tapCarrier('breeze');
    expect(again.kind).toBe('trip');
    if (again.kind === 'trip') {
      expect(again.trip.replay).toBe(true);
      expect(again.trip.arrived).toBe(true);
    }
    expect(s.place.plume).toBe('patch');
    s.land();
    expect(s.place.plume).toBe('tray');
    expect(s.trials).toHaveLength(1);
    expect(s.tapFinish().kind).toBe('finish');
    expect(s.done).toBe(true);
  });
});

describe('level 2', () => {
  it('the critter before loading changes nothing; loading then the critter delivers', () => {
    const s = new SeedState(2);
    expect(s.tapCarrier('fur').kind).toBe('load-first');
    expect(s.place.burr).toBe('patch');
    expect(s.trip).toBeNull();
    expect(s.tapUnit('burr').kind).toBe('load');
    expect(s.place.burr).toBe('fur');
    expect(s.tapCarrier('fur').kind).toBe('trip');
    s.land();
    expect(s.place.burr).toBe('tray');
    expect(s.done).toBe(true);
  });
  it('tapping the loaded burr also starts the trip', () => {
    const s = new SeedState(2);
    s.tapUnit('burr');
    const out = s.tapUnit('burr');
    expect(out.kind).toBe('trip');
    s.land();
    expect(s.done).toBe(true);
  });
});

describe('accounting', () => {
  it('level 1 counts one hint per round and none while a glow is up', () => {
    const s = new SeedState(1);
    expect(s.askHint()).toEqual({ carrier: 'breeze' });
    expect(s.hints).toBe(1);
    expect(s.glow).toBe(true);
    s.askHint();
    expect(s.hints).toBe(1);
    s.tapCarrier('breeze');
    s.land();
    expect(s.glow).toBe(false);
    expect(s.askHint()).toEqual({ finish: true });
    expect(s.hints).toBe(1);
  });
  it('level 2 counts once', () => {
    const s = new SeedState(2);
    s.askHint();
    s.tapUnit('burr');
    s.glow = false;
    expect(s.askHint()).toEqual({ carrier: 'fur' });
    expect(s.hints).toBe(1);
  });
  it('level 3 counts once per seed; restart keeps hints', () => {
    const s = new SeedState(3, ['plume', 'burr']);
    expect(s.askHint()).toEqual({ unit: 'plume' });
    expect(s.hints).toBe(1);
    tap(s, { unit: 'plume' });
    s.glow = false;
    expect(s.askHint()).toEqual({ carrier: 'breeze' });
    expect(s.hints).toBe(1);
    tap(s, { carrier: 'breeze' });
    expect(s.glow).toBe(false);
    expect(s.askHint()).toEqual({ unit: 'burr' });
    expect(s.hints).toBe(2);
    s.restart();
    expect(s.hints).toBe(2);
    expect(s.place).toEqual({ plume: 'patch', burr: 'patch' });
    expect(s.trials).toHaveLength(0);
    expect(s.glow).toBe(false);
  });
  it('two stays in a row set the glow without a hint; an arrival clears it', () => {
    const s = new SeedState(3, ['plume', 'burr']);
    s.tapUnit('plume');
    s.tapCarrier('fur');
    s.land();
    expect(s.glow).toBe(false);
    s.tapUnit('burr');
    s.tapCarrier('breeze');
    s.land();
    expect(s.glow).toBe(true);
    expect(s.hints).toBe(0);
    s.tapUnit('plume');
    s.tapCarrier('breeze');
    s.land();
    expect(s.glow).toBe(false);
    expect(s.hints).toBe(0);
  });
});

describe('seeded rounds', () => {
  for (const level of [1, 2, 3]) {
    it(`level ${level}: valid and repeatable over seeds 0-199`, () => {
      for (let seed = 0; seed < 200; seed++) {
        const r = roundFor(new Rng(seed), level);
        expect([...r.order].sort()).toEqual([...planFor(level).units].sort());
        expect(FURRY).toContain(r.critter);
        expect(roundFor(new Rng(seed), level)).toEqual(r);
        const s = new SeedState(level, r.order);
        followHints(s);
        expect(s.done).toBe(true);
      }
    });
  }
  it('level 3 varies the order across seeds', () => {
    const firsts = new Set<Unit>();
    for (let seed = 0; seed < 200; seed++) firsts.add(roundFor(new Rng(seed), 3).order[0]);
    expect(firsts.size).toBe(2);
  });
  it('plans are ordered 1..7', () => {
    expect(PLANS.map((p) => p.level)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('voice lines', () => {
  const ids = [
    'game.seed-travelers',
    'seeds.ask.breeze',
    'seeds.ask.fur',
    'seeds.ask.both',
    'seeds.name.plume',
    'seeds.name.burr',
    'seeds.which.seed',
    'seeds.which.helper',
    'seeds.arrived.breeze',
    'seeds.arrived.fur',
    'seeds.stayed.breeze',
    'seeds.stayed.fur',
    'seeds.load.first',
    'seeds.finish',
    'seeds.again',
    'seeds.hint',
    'seeds.done',
  ];
  it('every id exists in SCRIPT', () => {
    const missing = ids.filter((id) => !(id in (SCRIPT as Record<string, unknown>)));
    expect(missing).toEqual([]);
  });
});

describe('layout', () => {
  const views = { landscape: computeView(1024, 768), portrait: computeView(768, 1365 * 0 + 1024) };
  const explicit = [
    { name: '1024x768', v: { ...views.landscape, w: 1024, h: 768 } },
    { name: '1024x1365', v: { ...views.portrait, w: 1024, h: 1365 } },
  ];
  const square = (p: { x: number; y: number }) => ({
    l: p.x - SEED_HIT / 2,
    r: p.x + SEED_HIT / 2,
    t: p.y - SEED_HIT / 2,
    b: p.y + SEED_HIT / 2,
  });
  const overlapSq = (a: ReturnType<typeof square>, b: ReturnType<typeof square>) =>
    a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  const hitsCircle = (a: ReturnType<typeof square>, c: { x: number; y: number }, r: number) => {
    const dx = Math.max(a.l - c.x, 0, c.x - a.r);
    const dy = Math.max(a.t - c.y, 0, c.y - a.b);
    return dx * dx + dy * dy < r * r;
  };
  for (const { name, v } of explicit) {
    it(`level 3 targets do not overlap at ${name}`, () => {
      const l = seedLayout(v, ['plume', 'burr']);
      const a = square(l.patch.plume);
      const b = square(l.patch.burr);
      expect(overlapSq(a, b)).toBe(false);
      const c = { x: l.critter.x, y: l.critter.y - 125 };
      expect(hitsCircle(a, c, CRITTER_R)).toBe(false);
      expect(hitsCircle(b, c, CRITTER_R)).toBe(false);
      expect(hitsCircle(square(l.tray), c, CRITTER_R)).toBe(false);
      expect(c.x - CRITTER_R).toBeGreaterThanOrEqual(490);
      expect(c.x + CRITTER_R).toBeLessThanOrEqual(710);
    });
  }
});

// ----- level 4: Change one thing -----

describe('level 4: the cards', () => {
  for (const q of CARRIERS) {
    it(`${q}: one fair card, one changing only the seed, one changing both`, () => {
      const cards = testCards(q);
      const known = knownTrip(q);
      expect(cards).toHaveLength(3);
      expect(known.helper).toBe(q);
      const sets = cards.map((c) => changed(known, c).join(','));
      expect(sets.sort()).toEqual(['helper', 'seed', 'seed,helper']);
      expect(cards.filter((c) => isFair(q, c))).toHaveLength(1);
      expect(cards.filter((c) => c.helper === 'none')).toHaveLength(2);
      const fair = cards.find((c) => isFair(q, c))!;
      expect(fair.unit).toBe(known.unit);
      expect(fair.helper).toBe('none');
      for (const c of cards) {
        expect(changed(known, c)).not.toEqual([]);
        expect([...changed(c, known)].sort()).toEqual([...changed(known, c)].sort());
      }
      expect(isFair(q, known)).toBe(false);
    });
  }
});

describe('level 4: results never single out a card', () => {
  for (const q of CARRIERS) {
    it(`${q}: the known trip arrives, every card stays on the hill`, () => {
      expect(arrives(knownTrip(q))).toBe(true);
      for (const c of testCards(q)) expect(arrives(c)).toBe(false);
      const s = new TestState(q);
      for (let i = 0; i < 3; i++) {
        s.pick(i);
        const r = s.land()!;
        expect(r.arrived).toBe(false);
        expect(r.changed).toEqual(changed(s.known, s.cards[i]));
      }
    });
  }
});

describe('level 4: repeatable results', () => {
  for (const q of CARRIERS) {
    it(`${q}: repeating a card gives the same comparison and never duplicates the record`, () => {
      const s = new TestState(q);
      for (let i = 0; i < 3; i++) {
        s.pick(i);
        const a = s.land()!;
        s.pick(i);
        const b = s.land()!;
        expect(b).toEqual(a);
        s.pick(i);
        s.land();
      }
      expect(s.ran).toHaveLength(3);
      expect(s.misses).toBe(0);
      expect(s.hints).toBe(0);
    });
  }
});

describe('level 4: claim', () => {
  for (const q of CARRIERS) {
    it(`${q}: unavailable before a landing and while a comparison runs`, () => {
      const s = new TestState(q);
      expect(s.claim().kind).toBe('none');
      expect(s.canClaim).toBe(false);
      s.pick(s.fairCard);
      expect(s.claim().kind).toBe('none');
      expect(s.finished).toBe(false);
      s.land();
      expect(s.canClaim).toBe(true);
      s.pick(0);
      expect(s.canClaim).toBe(false);
      expect(s.claim().kind).toBe('none');
      expect(s.misses).toBe(0);
    });
    it(`${q}: the fair test finishes; each unfair claim is exactly one miss`, () => {
      const s = new TestState(q);
      s.cards.forEach((c, i) => {
        if (isFair(q, c)) return;
        s.pick(i);
        s.land();
        const before = s.misses;
        const out = s.claim();
        expect(out.kind).toBe('not');
        if (out.kind === 'not') expect(out.changed).toEqual(changed(s.known, c));
        expect(s.misses).toBe(before + 1);
        expect(s.finished).toBe(false);
      });
      s.pick(s.fairCard);
      s.land();
      expect(s.claim()).toEqual({ kind: 'yes' });
      expect(s.finished).toBe(true);
      expect(s.pick(0)).toBeNull();
      expect(s.claim().kind).toBe('none');
      expect(s.hintAction()).toBeNull();
    });
  }
});

describe('level 4: hints lead to the end', () => {
  type A = 'p0' | 'p1' | 'p2' | 'land' | 'claim' | 'hint' | 'restart';
  const ALL: A[] = ['p0', 'p1', 'p2', 'land', 'claim', 'hint', 'restart'];
  const run = (s: TestState, a: A) => {
    if (a === 'land') s.land();
    else if (a === 'claim') s.claim();
    else if (a === 'hint') s.askHint();
    else if (a === 'restart') s.restart();
    else s.pick(Number(a[1]));
  };
  for (const q of CARRIERS) {
    it(`${q}: from every reachable state, at most one pick and one claim, no miss`, () => {
      let states = 0;
      const walk = (path: A[], depth: number) => {
        const s = new TestState(q);
        for (const a of path) run(s, a);
        states++;
        if (!s.finished) {
          if (s.running) s.land();
          const misses = s.misses;
          let picks = 0;
          let claims = 0;
          for (let i = 0; i < 4 && !s.finished; i++) {
            const h = s.hintAction();
            expect(h).not.toBeNull();
            if ('card' in h!) {
              expect(isFair(q, s.cards[h.card])).toBe(true);
              s.pick(h.card);
              s.land();
              picks++;
            } else {
              expect(s.canClaim).toBe(true);
              expect(s.claim().kind).toBe('yes');
              claims++;
            }
          }
          expect(s.finished).toBe(true);
          expect(picks).toBeLessThanOrEqual(1);
          expect(claims).toBe(1);
          expect(s.misses).toBe(misses);
        }
        if (depth === 0) return;
        for (const a of ALL) walk([...path, a], depth - 1);
      };
      walk([], 4);
      expect(states).toBeGreaterThan(1000);
    });
  }
  it('the hint target is the fair card, then the looking glass', () => {
    const s = new TestState('fur');
    expect(s.hintAction()).toEqual({ card: s.fairCard });
    s.pick(0 === s.fairCard ? 1 : 0);
    s.land();
    expect(s.hintAction()).toEqual({ card: s.fairCard });
    s.pick(s.fairCard);
    expect(s.hintAction()).toBeNull();
    s.land();
    expect(s.hintAction()).toEqual({ glass: true });
  });
});

describe('level 4: accounting', () => {
  const unfair = (s: TestState) => s.cards.findIndex((c) => !isFair(s.question, c));
  const miss = (s: TestState) => {
    s.pick(unfair(s));
    s.land();
    return s.claim();
  };
  it('picking and running any card counts nothing', () => {
    const s = new TestState('breeze');
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 3; i++) {
        s.pick(i);
        s.land();
      }
    expect([s.misses, s.hints, s.glow]).toEqual([0, 0, false]);
  });
  it('the second unsupported claim starts the glow and counts one hint, and no more', () => {
    const s = new TestState('breeze');
    miss(s);
    expect([s.misses, s.hints, s.glow]).toEqual([1, 0, false]);
    miss(s);
    expect([s.misses, s.hints, s.glow]).toEqual([2, 1, true]);
    miss(s);
    miss(s);
    expect([s.misses, s.hints, s.glow]).toEqual([4, 1, true]);
    s.askHint();
    expect(s.hints).toBe(1);
  });
  it('a requested hint counts once a round and nothing while the glow is up', () => {
    const s = new TestState('fur');
    expect(s.askHint()).toEqual({ card: s.fairCard });
    expect([s.hints, s.glow]).toEqual([1, true]);
    s.askHint();
    expect(s.hints).toBe(1);
    miss(s);
    miss(s);
    expect(s.hints).toBe(1);
    s.restart();
    expect(s.glow).toBe(false);
    s.askHint();
    expect(s.hints).toBe(1);
    miss(s);
    miss(s);
    expect(s.hints).toBe(1);
  });
  it('the glow stays up until the round ends', () => {
    const s = new TestState('fur');
    s.askHint();
    s.pick(s.fairCard);
    s.land();
    expect(s.glow).toBe(true);
    s.claim();
    expect(s.glow).toBe(false);
  });
  it('misses and hints survive Restart; the table and record clear', () => {
    const s = new TestState('breeze');
    miss(s);
    miss(s);
    s.restart();
    expect([s.misses, s.hints]).toEqual([2, 1]);
    expect(s.bottom).toBeNull();
    expect(s.ran).toHaveLength(0);
    expect(s.canClaim).toBe(false);
    expect(s.glow).toBe(false);
  });
});

describe('level 4: seeded rounds', () => {
  it('seeds 0-199 give a valid question, a permutation of its cards and a furry critter', () => {
    const seen = new Set<string>();
    const key = (t: Test) => `${t.unit}/${t.helper}`;
    for (let seed = 0; seed < 200; seed++) {
      const r = roundFor(new Rng(seed), 4);
      expect(CARRIERS).toContain(r.question);
      seen.add(r.question!);
      expect(r.cards!.map(key).sort()).toEqual(testCards(r.question!).map(key).sort());
      expect(FURRY).toContain(r.critter);
      expect(roundFor(new Rng(seed), 4)).toEqual(r);
      const s = new TestState(r.question!, r.cards);
      expect(s.cards.filter((c) => isFair(s.question, c))).toHaveLength(1);
    }
    expect([...seen].sort()).toEqual(['breeze', 'fur']);
  });
  it('the fair card is not always in the same place', () => {
    const spots = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const r = roundFor(new Rng(seed), 4);
      spots.add(new TestState(r.question!, r.cards).fairCard);
    }
    expect(spots.size).toBe(3);
  });
});

describe('level 4: plan and levels 1-3', () => {
  it('level 4 is Change one thing and claims; planFor clamps and leaves 1-3 alone', () => {
    expect(planFor(4)).toMatchObject({ level: 4, name: 'Change one thing', finish: 'claim' });
    expect(planFor(8).level).toBe(7);
    expect(planFor(1)).toMatchObject({ level: 1, finish: 'button', units: ['plume'], carriers: ['breeze'] });
    expect(planFor(2)).toMatchObject({ level: 2, finish: 'all', units: ['burr'], carriers: ['fur'] });
    expect(planFor(3)).toMatchObject({ level: 3, finish: 'all', units: ['plume', 'burr'] });
  });
  it('the band windows match the definition', () => {
    expect(LEVELS).toEqual({
      toddler: { min: 1, max: 2 },
      preschool: { min: 1, max: 3 },
      prek: { min: 2, max: 4 },
      school: { min: 3, max: 7 },
    });
  });
  it('levels 1-3 rounds do not carry a question', () => {
    for (const level of [1, 2, 3]) expect(roundFor(new Rng(7), level).question).toBeUndefined();
  });
});

const RAW = import.meta.glob<string>('./{voice,test-scene,index,game}.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const raw = (f: string) => RAW[`./${f}.ts`];

describe('level 4: voice lines', () => {
  it('every seedtest line the level uses exists in voice.ts', () => {
    const lines = raw('voice');
    const defined = new Set([...lines.matchAll(/'(seedtest\.[\w.]+)'/g)].map((m) => m[1]));
    const used = new Set<string>();
    for (const f of ['test-scene', 'index']) {
      const src = raw(f);
      for (const m of src.matchAll(/'(seedtest\.[\w.]+)'/g)) used.add(m[1]);
    }
    // The spec's whole list, so a line cannot be dropped silently.
    for (const id of [
      'ask.breeze',
      'ask.fur',
      'none',
      'changed.helper',
      'changed.seed',
      'changed.both',
      'glass',
      'yes.breeze',
      'yes.fur',
      'not.both',
      'not.seed',
      'try',
      'look',
      'hint',
    ])
      used.add(`seedtest.${id}`);
    expect([...used].filter((id) => !defined.has(id))).toEqual([]);
  });
});

describe('level 4: layout numbers', () => {
  it('match the definition at 1024x768', () => {
    const l = testLayout({ w: 1024, h: 768, scale: 1 });
    expect(l.cards).toEqual([372, 572, 772].map((x) => ({ x, y: 650 })));
    expect(l.glass).toEqual({ x: 929, y: 440 });
    expect(l.top).toMatchObject({ x: 200, y: 120, w: 634 });
    expect(l.bottom).toMatchObject({ x: 200, y: 340, w: 634 });
    expect(CARD).toBe(170);
    expect(GLASS).toBe(150);
  });
});

// ----- level 5: A new way to travel (docs/definitions/seed-travelers-5.md) -----

type Act5 = { t: 'unit'; u: Unit } | { t: 'carrier'; c: Carrier } | { t: 'land' };
const ACTS5: Act5[] = [
  ...ALL_UNITS.map((u) => ({ t: 'unit', u }) as Act5),
  ...ALL_CARRIERS.map((c) => ({ t: 'carrier', c }) as Act5),
  { t: 'land' },
];
const apply5 = (s: SeedState, a: Act5) =>
  a.t === 'unit' ? s.tapUnit(a.u) : a.t === 'carrier' ? s.tapCarrier(a.c) : s.land();
const ORDERS5: Unit[][] = [
  ['plume', 'burr', 'corky'],
  ['corky', 'plume', 'burr'],
  ['burr', 'corky', 'plume'],
];
const MEADOWS = ['plume', 'burr'] as const;
/** Every distinct state reachable at level 5 within `depth` actions, by its action path. */
function reachable5(order: Unit[], meadow: 'plume' | 'burr', depth: number): Act5[][] {
  const seen = new Map<string, Act5[]>();
  let frontier: Act5[][] = [[]];
  for (let d = 0; d <= depth; d++) {
    const next: Act5[][] = [];
    for (const path of frontier) {
      const s = new SeedState(5, order, meadow);
      for (const a of path) apply5(s, a);
      const key = JSON.stringify([s.place, s.chosen, s.trip, s.trials.length, s.glow, s.staysInRow > 1]);
      if (seen.has(key)) continue;
      seen.set(key, path);
      if (d < depth) for (const a of ACTS5) next.push([...path, a]);
    }
    frontier = next;
  }
  return [...seen.values()];
}
const replay5 = (order: Unit[], meadow: 'plume' | 'burr', path: Act5[]) => {
  const s = new SeedState(5, order, meadow);
  for (const a of path) apply5(s, a);
  return s;
};

describe('level 5: the table', () => {
  it('exactly plume+breeze, burr+fur and corky+stream travel', () => {
    const yes = ALL_UNITS.flatMap((u) => ALL_CARRIERS.filter((c) => travels(u, c)).map((c) => `${u}+${c}`));
    expect(yes).toEqual(['plume+breeze', 'burr+fur', 'corky+stream']);
  });
  it('levels 1-4 keep their four answers over the original seeds and helpers', () => {
    const got = UNITS.flatMap((u) => CARRIERS.map((c) => travels(u, c)));
    expect(got).toEqual([true, false, false, true]);
  });
  it('the stream goes to the island, the others to the meadow tray', () => {
    expect(ALL_CARRIERS.map(destination)).toEqual(['tray', 'tray', 'island']);
  });
  it('every pairing ends where the table says: the island, the meadow tray or the hill', () => {
    for (const u of ALL_UNITS)
      for (const c of ALL_CARRIERS) {
        const s = new SeedState(5, ['plume', 'burr', 'corky'], 'plume');
        s.tapUnit(u);
        expect(s.tapCarrier(c).kind).toBe('trip');
        s.land();
        expect(s.place[u]).toBe(travels(u, c) ? destination(c) : 'patch');
        expect(s.tried(u, c)).toBeTruthy();
      }
  });
});

describe('level 5: conservation', () => {
  for (const meadow of MEADOWS)
    it(`asking for ${meadow}: every reachable state keeps each seed in one place; the island only holds the corky seed`, () => {
      const order = ORDERS5[0];
      const paths = reachable5(order, meadow, 7);
      expect(paths.length).toBeGreaterThan(50);
      for (const p of paths) {
        const s = replay5(order, meadow, p);
        expect(Object.keys(s.place).sort()).toEqual([...order].sort());
        for (const u of order) expect(['patch', 'tray', 'island']).toContain(s.place[u]);
        for (const u of order) if (s.place[u] === 'island') expect(u).toBe('corky');
        expect(s.trials.length).toBeLessThanOrEqual(9);
      }
    });
});

describe('level 5: finishing', () => {
  const send = (s: SeedState, u: Unit, c: Carrier, seedFirst = true) => {
    if (seedFirst) {
      s.tapUnit(u);
      s.tapCarrier(c);
    } else {
      s.tapCarrier(c);
      s.tapUnit(u);
    }
    s.land();
  };
  for (const meadow of MEADOWS)
    for (const corkyFirst of [true, false])
      it(`asking for ${meadow}, ${corkyFirst ? 'corky' : 'meadow seed'} first: done exactly when both are in place`, () => {
        const s = new SeedState(5, ['plume', 'burr', 'corky'], meadow);
        const steps: Array<[Unit, Carrier]> = [
          ['corky', 'stream'],
          [meadow, carrier(meadow)],
        ];
        if (!corkyFirst) steps.reverse();
        send(s, steps[0][0], steps[0][1], corkyFirst);
        expect(s.done).toBe(false);
        send(s, steps[1][0], steps[1][1], !corkyFirst);
        expect(s.done).toBe(true);
      });
  it('the contrast seed in the meadow tray counts nothing and can be sent back', () => {
    const s = new SeedState(5, ['plume', 'burr', 'corky'], 'plume');
    send(s, 'burr', 'fur');
    expect(s.place.burr).toBe('tray');
    send(s, 'corky', 'stream');
    expect(s.done).toBe(false);
    // Choosing it again puts it back on the hill first.
    expect(s.tapUnit('burr').kind).toBe('which');
    expect(s.place.burr).toBe('patch');
    expect(s.chosen.unit).toBe('burr');
    s.tapUnit('burr');
    send(s, 'plume', 'breeze');
    expect(s.done).toBe(true);
  });
  it('an asked-for seed in its place does not lift', () => {
    const s = new SeedState(5, ['plume', 'burr', 'corky'], 'burr');
    send(s, 'corky', 'stream');
    expect(s.tapUnit('corky').kind).toBe('none');
    expect(s.place.corky).toBe('island');
    expect(s.chosen.unit).toBeNull();
  });
});
const carrier = (u: Unit): Carrier => ({ plume: 'breeze', burr: 'fur', corky: 'stream' })[u] as Carrier;

describe('level 5: hints lead to the end', () => {
  for (const meadow of MEADOWS)
    it(`asking for ${meadow}: from every reachable state, at most four choices and no pairing that stays`, () => {
      const order = ORDERS5[1];
      for (const p of reachable5(order, meadow, 6)) {
        const s = replay5(order, meadow, p);
        if (s.trip) s.land();
        let choices = 0;
        while (!s.done) {
          const h = s.hintAction();
          expect(h).not.toBeNull();
          const out = 'unit' in h! ? s.tapUnit(h.unit) : 'carrier' in h! ? s.tapCarrier(h.carrier) : null;
          choices++;
          if (out?.kind === 'trip') {
            expect(out.trip.arrived).toBe(true);
            s.land();
          }
          expect(choices).toBeLessThanOrEqual(4);
        }
      }
    });
  it('targets the corky seed, then the stream, then the meadow seed, then its helper', () => {
    const s = new SeedState(5, ['plume', 'burr', 'corky'], 'burr');
    expect(s.hintAction()).toEqual({ unit: 'corky' });
    s.tapUnit('corky');
    expect(s.hintAction()).toEqual({ carrier: 'stream' });
    s.tapCarrier('stream');
    s.land();
    expect(s.hintAction()).toEqual({ unit: 'burr' });
    s.tapUnit('burr');
    expect(s.hintAction()).toEqual({ carrier: 'fur' });
  });
});

describe('level 5: accounting', () => {
  it('stays never miss; two in a row glow for free', () => {
    const s = new SeedState(5, ['plume', 'burr', 'corky'], 'plume');
    s.tapUnit('corky');
    s.tapCarrier('breeze');
    s.land();
    expect(s.glow).toBe(false);
    s.tapUnit('plume');
    s.tapCarrier('stream');
    s.land();
    expect(s.glow).toBe(true);
    expect(s.hints).toBe(0);
    s.askHint();
    expect(s.hints).toBe(0);
  });
  it('a requested hint counts once per delivery, survives Restart, and Restart clears the hill and board', () => {
    const s = new SeedState(5, ['plume', 'burr', 'corky'], 'plume');
    s.askHint();
    s.askHint();
    expect(s.hints).toBe(1);
    s.tapUnit('corky');
    s.tapCarrier('stream');
    s.land();
    s.askHint();
    expect(s.hints).toBe(2);
    s.restart();
    expect(s.hints).toBe(2);
    expect(s.trials).toEqual([]);
    for (const u of ALL_UNITS) expect(s.place[u]).toBe('patch');
    s.glow = false;
    s.askHint(); // the corky delivery was already counted
    expect(s.hints).toBe(2);
  });
});

describe('level 5: seeded rounds', () => {
  it('seeds 0-199 reach every order of the three seeds and both meadow seeds', () => {
    const orders = new Set<string>();
    const meadows = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const r = roundFor(new Rng(seed), 5);
      expect([...r.order].sort()).toEqual(['burr', 'corky', 'plume']);
      expect(MEADOWS).toContain(r.meadow);
      expect(FURRY).toContain(r.critter);
      orders.add(r.order.join());
      meadows.add(r.meadow!);
    }
    expect(orders.size).toBe(6);
    expect(meadows.size).toBe(2);
  });
  it('the same seed gives the same round', () => {
    expect(roundFor(new Rng(11), 5)).toEqual(roundFor(new Rng(11), 5));
  });
  it('planFor(5) leaves levels 1-4 alone; level 4 still asks only about the breeze or the fur', () => {
    expect(planFor(5)).toMatchObject({ level: 5, name: 'A new way to travel', finish: 'all' });
    expect(planFor(5).units).toEqual(ALL_UNITS);
    expect(planFor(5).carriers).toEqual(ALL_CARRIERS);
    for (const l of [1, 2, 3, 4]) expect(planFor(l).units).not.toContain('corky');
    for (let seed = 0; seed < 50; seed++) expect(CARRIERS).toContain(roundFor(new Rng(seed), 4).question);
  });
});

describe('level 5: voice lines', () => {
  it('every seedfloat line the definition lists exists and the scene uses them', () => {
    const lines = raw('voice');
    const defined = new Set([...lines.matchAll(/'(seedfloat\.[\w.]+)'/g)].map((m) => m[1]));
    const want = [
      'ask.plume',
      'ask.burr',
      'name.corky',
      'arrived',
      'stayed.heavy',
      'stayed.water',
      'done',
    ].map((id) => `seedfloat.${id}`);
    expect(want.filter((id) => !defined.has(id))).toEqual([]);
    const used = new Set([...raw('game').matchAll(/'(seedfloat\.[\w.]+)'/g)].map((m) => m[1]));
    expect([...used].filter((id) => !defined.has(id))).toEqual([]);
    expect(want.filter((id) => !used.has(id))).toEqual([]);
  });
});
