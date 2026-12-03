import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  AUTHORED,
  DELIVERED,
  RIDING,
  WAITING,
  allowed,
  apply,
  canGetOn,
  choiceSpread,
  cost,
  crowded,
  crossesWater,
  eventStops,
  fewest,
  fewestRoomy,
  finished,
  generate,
  getsOff,
  hintFor,
  hintWords,
  nearestFirst,
  planFor,
  solve,
  start,
  valid,
  type Action,
  type Case,
  type Position,
} from './logic';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

/** Random allowed actions from the start, up to `steps` of them. */
function randomPosition(c: Case, rng: Rng, steps: number): Position {
  let p = start(c);
  for (let i = 0; i < steps; i++) {
    if (finished(p)) break;
    const options: Action[] = [];
    for (let s = -5; s <= 5; s++)
      if (allowed(c, p, { kind: 'ride', stop: s })) options.push({ kind: 'ride', stop: s });
    c.riders.forEach((_, r) => {
      if (canGetOn(c, p, r)) options.push({ kind: 'on', rider: r });
    });
    p = apply(c, p, options[rng.int(0, options.length - 1)]);
  }
  return p;
}

describe('rides and get-ons', () => {
  const c = AUTHORED[1]; // 0: 4>-1, 1: 4>2, 2: 3>-2, two seats
  const at4 = (riders: Position['riders']): Position => ({ lift: 4, riders });

  it('costs the distance across the water', () => {
    expect(cost({ lift: 3, riders: [] }, { kind: 'ride', stop: -2 })).toBe(5);
    expect(cost({ lift: -2, riders: [] }, { kind: 'ride', stop: 3 })).toBe(5);
    expect(cost({ lift: 0, riders: [] }, { kind: 'on', rider: 0 })).toBe(0);
  });

  it('lets a rider off on the way and at the landing', () => {
    const p = at4([RIDING, RIDING, WAITING]);
    expect(getsOff(c, p, 3)).toEqual([]);
    expect(getsOff(c, p, 2)).toEqual([1]);
    expect(getsOff(c, p, -1)).toEqual([0, 1]);
    const q = apply(c, p, { kind: 'ride', stop: 2 });
    expect(q).toEqual({ lift: 2, riders: [RIDING, DELIVERED, WAITING] });
    const r = apply(c, q, { kind: 'ride', stop: -2 });
    expect(r.riders).toEqual([DELIVERED, DELIVERED, WAITING]);
    expect(apply(c, at4([RIDING, WAITING, WAITING]), { kind: 'ride', stop: -1 }).riders[0]).toBe(DELIVERED);
  });

  it('does not drop riders going the other way or beyond', () => {
    const p = at4([RIDING, WAITING, WAITING]);
    expect(getsOff(c, p, 5)).toEqual([]);
    expect(getsOff(c, p, -2)).toEqual([0]);
    expect(getsOff(c, p, 0)).toEqual([]);
  });

  it('refuses a get-on with a full car', () => {
    const full = at4([RIDING, RIDING, WAITING]);
    expect(canGetOn(c, full, 2)).toBe(false);
    expect(allowed(c, full, { kind: 'on', rider: 2 })).toBe(false);
    const room = { lift: 3, riders: [RIDING, DELIVERED, WAITING] as Position['riders'] };
    expect(canGetOn(c, room, 2)).toBe(true);
  });

  it('gets on only at the lift own landing, once', () => {
    const p = at4([WAITING, WAITING, WAITING]);
    expect(canGetOn(c, p, 0)).toBe(true);
    expect(canGetOn(c, p, 1)).toBe(true);
    expect(canGetOn(c, p, 2)).toBe(false);
    expect(allowed(c, p, { kind: 'on', rider: 2 })).toBe(false);
    expect(canGetOn(c, at4([RIDING, WAITING, WAITING]), 0)).toBe(false);
    expect(canGetOn(c, at4([DELIVERED, WAITING, WAITING]), 0)).toBe(false);
    expect(apply(c, p, { kind: 'on', rider: 0 })).toEqual({ lift: 4, riders: [RIDING, WAITING, WAITING] });
  });

  it('does not allow a ride to the lift own stop or off the shaft', () => {
    const p = at4([WAITING, WAITING, WAITING]);
    expect(allowed(c, p, { kind: 'ride', stop: 4 })).toBe(false);
    expect(allowed(c, p, { kind: 'ride', stop: 6 })).toBe(false);
    expect(allowed(c, p, { kind: 'ride', stop: -5 })).toBe(true);
    expect(allowed(c, p, { kind: 'ride', stop: 0 })).toBe(true);
  });

  it('starts at the water with everyone waiting; nobody waits at 0', () => {
    expect(start(c)).toEqual({ lift: 0, riders: [WAITING, WAITING, WAITING] });
    expect(crossesWater({ from: 3, to: -2 })).toBe(true);
    expect(crossesWater({ from: 3, to: 0 })).toBe(false);
  });
});

describe('fewest', () => {
  it('matches the worked examples', () => {
    expect(fewest(AUTHORED[1])).toBe(12);
    expect(fewestRoomy(AUTHORED[1])).toBe(10);
    expect(nearestFirst(AUTHORED[1])).toBe(18);
    expect(fewest(AUTHORED[2])).toBe(17);
    expect(nearestFirst(AUTHORED[2])).toBe(30);
    expect(valid(1, AUTHORED[1])).toBe(true);
    expect(valid(2, AUTHORED[2])).toBe(true);
    expect(crowded(AUTHORED[2])).toBe(3);
  });

  it('is 0 and hintless when finished', () => {
    const p: Position = { lift: 1, riders: AUTHORED[1].riders.map(() => DELIVERED) };
    expect(solve(AUTHORED[1], p)).toEqual({ stops: 0, first: null });
  });

  it('gives the same count searching every stop as event stops only', () => {
    for (const level of [1, 2]) {
      for (const seed of SEEDS.slice(0, 20)) {
        const c = generate(level, new Rng(seed));
        const rng = new Rng(seed * 7 + level);
        for (let k = 0; k < 4; k++) {
          const p = randomPosition(c, rng, rng.int(0, 8));
          expect(solve(c, p, true).stops).toBe(solve(c, p, false).stops);
        }
      }
    }
  });
});

describe('generate', () => {
  for (const level of [1, 2]) {
    it(`level ${level}: every sampled case meets its row`, () => {
      const plan = planFor(level);
      for (const seed of SEEDS) {
        const c = generate(level, new Rng(seed));
        expect(c).not.toBe(AUTHORED[level as 1 | 2]);
        expect(valid(level, c)).toBe(true);
        expect(c.riders).toHaveLength(plan.riders);
        expect(c.seats).toBe(plan.seats);
        const best = fewest(c);
        expect(best).toBeGreaterThanOrEqual(plan.min);
        expect(best).toBeLessThanOrEqual(plan.max);
        expect(c.riders.filter(crossesWater).length).toBeGreaterThanOrEqual(2);
        expect(fewestRoomy(c)).toBeLessThan(best);
        for (const r of c.riders) {
          expect(r.from).not.toBe(0);
          expect(r.from).not.toBe(r.to);
          expect(Math.abs(r.from)).toBeLessThanOrEqual(5);
          expect(Math.abs(r.to)).toBeLessThanOrEqual(5);
        }
        expect(new Set(c.riders.map((r) => `${r.from}>${r.to}`)).size).toBe(plan.riders);
        if (level === 2) {
          const at = crowded(c);
          expect(at).not.toBeNull();
          expect(c.riders.filter((r) => r.from === at)).toHaveLength(3);
          const spread = choiceSpread(c);
          expect(spread.most).toBeGreaterThan(spread.least);
          expect(nearestFirst(c)).toBeGreaterThan(best);
        }
      }
    });
  }

  it('is deterministic per seed and varies across seeds', () => {
    for (const level of [1, 2]) {
      for (const seed of [1, 2, 3, 50]) {
        expect(generate(level, new Rng(seed))).toEqual(generate(level, new Rng(seed)));
      }
      const keys = new Set(SEEDS.map((s) => JSON.stringify(generate(level, new Rng(s)))));
      expect(keys.size).toBeGreaterThan(50);
    }
  });

  it('valid rejects broken cases', () => {
    const c1 = AUTHORED[1];
    expect(valid(1, { ...c1, seats: 3 })).toBe(false);
    expect(valid(1, { ...c1, riders: c1.riders.slice(0, 2) })).toBe(false);
    expect(valid(1, { ...c1, riders: [{ from: 0, to: 2 }, ...c1.riders.slice(1)] })).toBe(false);
    expect(valid(1, { ...c1, riders: [c1.riders[0], c1.riders[0], c1.riders[2]] })).toBe(false);
    expect(valid(2, c1)).toBe(false);
  });
});

describe('hints', () => {
  for (const level of [1, 2]) {
    it(`level ${level}: following hints from sampled positions finishes in exactly fewest`, () => {
      for (const seed of SEEDS.slice(0, 40)) {
        const c = generate(level, new Rng(seed));
        const rng = new Rng(seed + 1000);
        for (let k = 0; k < 3; k++) {
          let p = randomPosition(c, rng, rng.int(0, 8));
          const expected = fewest(c, p);
          let total = 0;
          for (let guard = 0; guard < 60 && !finished(p); guard++) {
            const hint = hintFor(c, p);
            expect(hint).not.toBeNull();
            expect(allowed(c, p, hint!)).toBe(true);
            if (hint!.kind === 'ride') expect(eventStops(c, p)).toContain(hint!.stop);
            total += cost(p, hint!);
            p = apply(c, p, hint!);
          }
          expect(finished(p)).toBe(true);
          expect(total).toBe(expected);
        }
      }
    });
  }

  it('hintFor is null at a finish', () => {
    expect(hintFor(AUTHORED[1], { lift: 0, riders: [DELIVERED, DELIVERED, DELIVERED] })).toBeNull();
  });

  it('hintWords uses the two lines with a stop slot', () => {
    const c = AUTHORED[1];
    const ride = hintWords(c, { kind: 'ride', stop: -2 });
    expect(ride.line).toBe('lift-rounds.hint.ride');
    expect(ride.slots.stop).toBeTruthy();
    const on = hintWords(c, { kind: 'on', rider: 0 });
    expect(on.line).toBe('lift-rounds.hint.on');
    expect(on.slots.stop).toBeTruthy();
    for (const seed of SEEDS.slice(0, 20)) {
      const g = generate(2, new Rng(seed));
      const p = randomPosition(g, new Rng(seed), 4);
      const h = hintFor(g, p);
      if (!h) continue;
      const w = hintWords(g, h);
      expect(['lift-rounds.hint.ride', 'lift-rounds.hint.on']).toContain(w.line);
      expect(w.slots.stop.length).toBeGreaterThan(0);
      expect(w.text.length).toBeGreaterThan(0);
    }
  });
});

describe('no dead ends', () => {
  it('random walks never reach a position without a finish', () => {
    for (const level of [1, 2]) {
      for (const seed of SEEDS.slice(0, 30)) {
        const c = generate(level, new Rng(seed));
        const rng = new Rng(seed + 5000);
        for (let k = 0; k < 5; k++) {
          let p = start(c);
          for (let step = 0; step < 14 && !finished(p); step++) {
            p = apply(c, p, randomAction(c, p, rng));
            expect(() => solve(c, p)).not.toThrow();
          }
        }
      }
    }
  });
});

function randomAction(c: Case, p: Position, rng: Rng): Action {
  const options: Action[] = [];
  for (let s = -5; s <= 5; s++)
    if (allowed(c, p, { kind: 'ride', stop: s })) options.push({ kind: 'ride', stop: s });
  c.riders.forEach((_, r) => {
    if (canGetOn(c, p, r)) options.push({ kind: 'on', rider: r });
  });
  return options[rng.int(0, options.length - 1)];
}
