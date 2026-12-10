import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { STOPS } from '../sea-lift/logic';
import {
  AUTHORED,
  DELIVERED,
  LEVELS,
  RIDING,
  RIGHT_RIDING,
  WAITING,
  allowed,
  apply,
  canGetOn,
  canWait,
  choiceSpread,
  cost,
  crowded,
  crossesWater,
  eventStops,
  fewest,
  fewestRoomy,
  fewestSingleFrom,
  finished,
  drawCase,
  generate,
  getsOff,
  hintFor,
  hintWords,
  liftStop,
  nearestFirst,
  nearestFirstTwo,
  onBoard,
  planFor,
  positionKey,
  solve,
  start,
  valid,
  waitingAt,
  type Action,
  type Case,
  type Lift,
  type Position,
} from './logic';
import { LEVEL_3_POOL, LEVEL_5_POOL, LEVEL_6_POOL } from './pool';
import { VOICE } from './voice';

const BOARD_STOPS: readonly number[] = STOPS;
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

/** Random allowed actions from the start, up to `steps` of them. */
function randomPosition(c: Case, rng: Rng, steps: number): Position {
  let p = start(c);
  for (let i = 0; i < steps; i++) {
    if (finished(p)) break;
    p = apply(c, p, randomAction(c, p, rng));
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
    for (const level of [1, 2, 3, 4]) {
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
    for (const level of [1, 2, 3, 4]) {
      for (const seed of [1, 2, 3, 50]) {
        expect(generate(level, new Rng(seed))).toEqual(generate(level, new Rng(seed)));
      }
      const keys = new Set(SEEDS.map((s) => JSON.stringify(generate(level, new Rng(s)))));
      expect(keys.size).toBeGreaterThan(level === 3 ? LEVEL_3_POOL.length / 2 : 50);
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
  for (const level of [1, 2, 3, 4]) {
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
      const g = generate(1 + (seed % 4), new Rng(seed));
      const p = randomPosition(g, new Rng(seed), 4);
      const h = hintFor(g, p);
      if (!h) continue;
      const w = hintWords(g, h);
      expect(VOICE[w.line][0]).toContain('{stop}');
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

function playerActions(c: Case, p: Position): Action[] {
  if (c.starts) {
    const lifts = ['left', 'right'] as const;
    return lifts
      .flatMap((lift) => [
        ...STOPS.map((stop): Action => ({ kind: 'ride', lift, stop })),
        ...c.riders.map((_, rider): Action => ({ kind: 'on', lift, rider })),
      ])
      .filter((action) => allowed(c, p, action));
  }
  return [
    ...STOPS.map((stop): Action => ({ kind: 'ride', stop })),
    ...c.riders.map((_, rider): Action => ({ kind: 'on', rider })),
    ...c.riders.map((_, rider): Action => ({ kind: 'wait', rider })),
  ].filter((action) => allowed(c, p, action));
}

function randomAction(c: Case, p: Position, rng: Rng): Action {
  return rng.pick(playerActions(c, p));
}

const rideTo = (stop: number): Action => ({ kind: 'ride', stop });
const board = (rider: number): Action => ({ kind: 'on', rider });

const THREE_SEAT_EXAMPLE: Case = {
  seats: 3,
  riders: [
    { from: -5, to: 1 },
    { from: -5, to: 5 },
    { from: 1, to: -2 },
    { from: 4, to: 5 },
    { from: -1, to: 1 },
    { from: -1, to: 2 },
  ],
};
const DIRECTIONAL_EXAMPLE: Case = {
  seats: 2,
  directional: true,
  riders: [
    { from: -2, to: 2 },
    { from: -1, to: 4 },
    { from: 1, to: 5 },
    { from: 1, to: 0 },
    { from: 5, to: 3 },
  ],
};

describe('Three seats', () => {
  it('can carry three riders at once and refuses a fourth until a rider gets off', () => {
    const c: Case = {
      seats: 3,
      riders: Array.from({ length: 4 }, (_, i) => ({ from: -1, to: i + 1 })),
    };
    let p = apply(c, start(c), rideTo(-1));
    for (const i of [0, 1, 2]) {
      expect(allowed(c, p, board(i))).toBe(true);
      p = apply(c, p, board(i));
    }
    expect(p.riders).toEqual([RIDING, RIDING, RIDING, WAITING]);
    expect(allowed(c, p, board(3))).toBe(false);
    p = apply(c, apply(c, p, rideTo(1)), rideTo(-1));
    expect(p.riders).toEqual([DELIVERED, RIDING, RIDING, WAITING]);
    expect(allowed(c, p, board(3))).toBe(true);
  });

  it('matches the worked example, and every distinct pooled case meets the full row', () => {
    expect(LEVEL_3_POOL.length).toBeGreaterThanOrEqual(40);
    const keys = new Set(
      LEVEL_3_POOL.map((c) =>
        c.riders
          .map((r) => `${r.from}>${r.to}`)
          .sort()
          .join(),
      ),
    );
    expect(keys.size).toBe(LEVEL_3_POOL.length);
    expect(fewest(THREE_SEAT_EXAMPLE)).toBe(19);
    expect(nearestFirst(THREE_SEAT_EXAMPLE)).toBe(31);
    for (const c of LEVEL_3_POOL) {
      expect(valid(3, c)).toBe(true);
      expect(c.riders).toHaveLength(6);
      expect(c.seats).toBe(3);
      expect(c.directional).toBeFalsy();
      const best = fewest(c);
      expect(best).toBeGreaterThanOrEqual(16);
      expect(best).toBeLessThanOrEqual(30);
      expect(fewestRoomy(c)).toBeLessThan(best);
      expect(nearestFirst(c)).toBeGreaterThan(best);
      expect(c.riders.filter(crossesWater).length).toBeGreaterThanOrEqual(2);
      expect(c.riders.every((r) => BOARD_STOPS.includes(r.from) && BOARD_STOPS.includes(r.to))).toBe(true);
      for (const stop of STOPS) expect(c.riders.filter((r) => r.from === stop).length).toBeLessThanOrEqual(3);
    }
    for (const seed of SEEDS) expect(LEVEL_3_POOL).toContainEqual(generate(3, new Rng(seed)));
  });
});

describe('Going my way', () => {
  it('boards riders going the same way and stops between the lift and the nearest destination', () => {
    const c = DIRECTIONAL_EXAMPLE;
    let p = apply(c, start(c), rideTo(-2));
    p = apply(c, p, board(0));
    expect(allowed(c, p, rideTo(-3))).toBe(false);
    expect(allowed(c, p, rideTo(3))).toBe(false);
    expect(allowed(c, p, rideTo(1))).toBe(true);
    p = apply(c, p, rideTo(1));
    expect(allowed(c, p, board(2))).toBe(true);
    expect(allowed(c, p, board(3))).toBe(false);
    p = apply(c, p, board(2));
    expect(allowed(c, p, rideTo(5))).toBe(false);
    expect(allowed(c, p, rideTo(2))).toBe(true);
    p = apply(c, p, rideTo(2));
    expect(p.riders).toEqual([DELIVERED, WAITING, RIDING, WAITING, WAITING]);
    expect(allowed(c, p, rideTo(5))).toBe(true);
  });

  it('also accepts downward riders and either direction once the car empties', () => {
    const c = DIRECTIONAL_EXAMPLE;
    let p = apply(c, start(c), rideTo(1));
    expect(allowed(c, p, board(3))).toBe(true);
    p = apply(c, p, board(3));
    expect(allowed(c, p, board(2))).toBe(false);
    expect(allowed(c, p, rideTo(2))).toBe(false);
    expect(allowed(c, p, rideTo(-1))).toBe(false);
    expect(allowed(c, p, rideTo(0))).toBe(true);
    p = apply(c, p, rideTo(0));
    expect(allowed(c, p, rideTo(-1))).toBe(true);
    expect(allowed(c, p, rideTo(1))).toBe(true);
  });

  it('matches the worked example with and without the rule', () => {
    expect(fewest(DIRECTIONAL_EXAMPLE)).toBe(17);
    expect(fewest({ ...DIRECTIONAL_EXAMPLE, directional: false })).toBe(15);
  });

  it('finds cases in 500 seeded draws where seat count, route planning and direction matter', () => {
    for (const seed of SEEDS.slice(0, 32)) {
      const rng = new Rng(seed);
      let candidate = drawCase(4, rng);
      for (let draws = 1; draws < 500 && !valid(4, candidate); draws++) candidate = drawCase(4, rng);
      expect(valid(4, candidate)).toBe(true);
      const c = generate(4, new Rng(seed));
      expect(valid(4, c)).toBe(true);
      expect(c.riders).toHaveLength(5);
      expect(c.seats).toBe(2);
      expect(c.directional).toBe(true);
      expect(c.riders.filter(crossesWater).length).toBeGreaterThanOrEqual(2);
      expect(c.riders.every((r) => BOARD_STOPS.includes(r.from) && BOARD_STOPS.includes(r.to))).toBe(true);
      for (const stop of STOPS) expect(c.riders.filter((r) => r.from === stop).length).toBeLessThanOrEqual(3);
      const best = fewest(c);
      expect(best).toBeGreaterThanOrEqual(14);
      expect(best).toBeLessThanOrEqual(26);
      expect(fewestRoomy(c)).toBeLessThan(best);
      expect(nearestFirst(c)).toBeGreaterThan(best);
      const unrestricted = { ...c, directional: false };
      expect(fewest(unrestricted)).toBeLessThan(best);
    }
  });

  it('can finish from every reachable position in sampled cases, including detours to non-event stops', () => {
    for (const c of [DIRECTIONAL_EXAMPLE, ...[17, 201, 670, 7040].map((s) => generate(4, new Rng(s)))]) {
      const positions = [start(c)];
      const seen = new Set([positionKey(positions[0])]);
      const predecessors = new Map<string, string[]>();
      const finishes: string[] = [];
      for (const p of positions) {
        const key = positionKey(p);
        if (finished(p)) {
          finishes.push(key);
          continue;
        }
        for (const action of playerActions(c, p)) {
          const next = apply(c, p, action);
          const nextKey = positionKey(next);
          const prior = predecessors.get(nextKey) ?? [];
          prior.push(key);
          predecessors.set(nextKey, prior);
          if (!seen.has(nextKey)) {
            seen.add(nextKey);
            positions.push(next);
          }
        }
      }

      // Traverse backwards from every finish to verify the entire reachable graph in one pass.
      const canFinish = new Set(finishes);
      for (const key of finishes) {
        for (const prior of predecessors.get(key) ?? []) {
          if (!canFinish.has(prior)) {
            canFinish.add(prior);
            finishes.push(prior);
          }
        }
      }
      expect(canFinish.size).toBeGreaterThan(c.riders.length * 10);
      expect(canFinish).toEqual(seen);
    }
  });
});

describe('level 5, Step off to wait', () => {
  const c = AUTHORED[5]; // 0: 1>2, 1: -3>4, 2: -3>3, two seats
  const plain = (k: Case): Case => ({ riders: k.riders, seats: k.seats });
  const step = (rider: number): Action => ({ kind: 'wait', rider });

  it('a rider in the car steps off at a landing, waits there and gets back on', () => {
    let p = apply(c, start(c), rideTo(-3));
    p = apply(c, apply(c, p, board(1)), board(2));
    p = apply(c, p, rideTo(1));
    expect(canWait(c, p, 1)).toBe(true);
    expect(canWait(c, p, 0)).toBe(false); // waiting, not on board
    const waited = apply(c, p, step(1));
    expect(cost(p, step(1))).toBe(0);
    expect(waited.riders).toEqual([WAITING, WAITING, RIDING]);
    expect(waitingAt(c, waited, 1)).toBe(1);
    expect(canGetOn(c, waited, 1)).toBe(true);
    expect(apply(c, waited, board(1))).toEqual(p);
    // Two positions that differ only by where a rider waits are told apart.
    const elsewhere = { ...waited, at: [1, -3, -3] };
    expect(positionKey(elsewhere)).not.toBe(positionKey(waited));
  });

  it('refuses stepping off at the water and on levels 1–4', () => {
    let p = apply(c, start(c), rideTo(-3));
    p = apply(c, p, board(1));
    const atWater = apply(c, p, rideTo(0));
    expect(atWater.riders[1]).toBe(RIDING);
    expect(canWait(c, atWater, 1)).toBe(false);
    expect(allowed(c, atWater, step(1))).toBe(false);
    expect(
      canWait(plain(c), apply(plain(c), apply(plain(c), start(plain(c)), rideTo(-3)), board(1)), 1),
    ).toBe(false);
  });

  it('matches the worked example: 12 with stepping off, 14 without, 10 with a seat for everyone', () => {
    expect(fewest(c)).toBe(12);
    expect(fewest(plain(c))).toBe(14);
    expect(fewestRoomy(c)).toBe(10);
    expect(valid(5, c)).toBe(true);
    expect(valid(1, c)).toBe(false);
    expect(valid(5, plain(c))).toBe(false);
  });

  it('every pooled case meets its row, and event-stop and every-stop search agree', () => {
    expect(LEVEL_5_POOL.length).toBeGreaterThanOrEqual(40);
    expect(new Set(LEVEL_5_POOL.map((k) => JSON.stringify(k.riders))).size).toBe(LEVEL_5_POOL.length);
    for (const k of LEVEL_5_POOL) {
      expect(k.stepOff).toBe(true);
      expect(valid(5, k)).toBe(true);
      expect(valid(1, plain(k))).toBe(true);
      const best = fewest(k);
      expect(best).toBeGreaterThanOrEqual(11);
      expect(best).toBeLessThanOrEqual(20);
      expect(fewest(plain(k)) - best).toBeGreaterThanOrEqual(2);
      expect(solve(k, start(k), true).stops).toBe(best);
    }
    for (const seed of SEEDS.slice(0, 20)) expect(LEVEL_5_POOL).toContain(generate(5, new Rng(seed)));
  });

  it('following hints from sampled positions finishes in exactly fewest, stepping riders off on the way', () => {
    let waits = 0;
    LEVEL_5_POOL.forEach((k, n) => {
      const rng = new Rng(n + 7000);
      for (let sample = 0; sample < 4; sample++) {
        let p = randomPosition(k, rng, rng.int(0, 8));
        const expected = fewest(k, p);
        expect(solve(k, p, true).stops).toBe(expected);
        let total = 0;
        for (let guard = 0; guard < 60 && !finished(p); guard++) {
          const hint = hintFor(k, p)!;
          expect(allowed(k, p, hint)).toBe(true);
          if (hint.kind === 'wait') {
            waits++;
            const words = hintWords(k, hint);
            expect(words.line).toBe('lift-rounds.hint.wait');
            expect(VOICE[words.line][0]).toContain('{stop}');
          }
          total += cost(p, hint);
          p = apply(k, p, hint);
        }
        expect(finished(p)).toBe(true);
        expect(total).toBe(expected);
      }
    });
    expect(waits).toBeGreaterThan(0);
  });

  it('nearest-first never steps off and is never shorter than the fewest', () => {
    for (const k of LEVEL_5_POOL) expect(nearestFirst(k)).toBeGreaterThanOrEqual(fewest(k));
  });
});

describe('level 6, Two lifts', () => {
  const c = AUTHORED[6];
  const send = (lift: Lift, stop: number): Action => ({ kind: 'ride', lift, stop });
  const getOn = (lift: Lift, rider: number): Action => ({ kind: 'on', lift, rider });

  it('starts at opposite sides of the water and moves only the named lift and its riders', () => {
    const opening = start(c);
    expect(liftStop(opening, 'left')).toBe(4);
    expect(liftStop(opening, 'right')).toBe(-3);
    expect(opening.riders).toEqual([WAITING, WAITING, WAITING, WAITING]);
    const p: Position = { lift: 2, right: 2, riders: [RIDING, RIGHT_RIDING, WAITING, DELIVERED] };
    const ride = send('right', -5);
    expect(cost(p, ride)).toBe(7);
    expect(getsOff(c, p, -5, 'right')).toEqual([1]);
    expect(apply(c, p, ride)).toEqual({ ...p, right: -5, riders: [RIDING, DELIVERED, WAITING, DELIVERED] });
    const returnRide = send('left', 5);
    expect(getsOff(c, p, 5, 'left')).toEqual([0]);
    expect(apply(c, p, returnRide)).toEqual({
      ...p,
      lift: 5,
      riders: [DELIVERED, RIGHT_RIDING, WAITING, DELIVERED],
    });
    expect(allowed(c, p, send('right', 2))).toBe(false);
    expect(allowed(c, p, send('left', 6))).toBe(false);
    expect(allowed(c, p, { kind: 'wait', rider: 0 })).toBe(false);
  });

  it('boards the requested lift when both are present, with independent seat counts', () => {
    const p: Position = { lift: -1, right: -1, riders: [WAITING, WAITING, WAITING, WAITING] };
    const left = getOn('left', 0);
    const right = getOn('right', 0);
    expect(allowed(c, p, left)).toBe(true);
    expect(allowed(c, p, right)).toBe(true);
    expect(allowed(c, p, getOn('right', 1))).toBe(false);
    expect(cost(p, right)).toBe(0);
    const inLeft = apply(c, p, left);
    const inRight = apply(c, p, right);
    expect(inLeft.riders[0]).toBe(RIDING);
    expect(inRight.riders[0]).toBe(RIGHT_RIDING);
    expect(positionKey(inLeft)).not.toBe(positionKey(inRight));
    expect(positionKey(p)).not.toBe(positionKey({ ...p, right: 0 }));
    expect(allowed(c, inRight, left)).toBe(false);

    const full: Position = { ...p, riders: [WAITING, RIGHT_RIDING, RIGHT_RIDING, WAITING] };
    expect(onBoard(full, 'left')).toBe(0);
    expect(onBoard(full, 'right')).toBe(2);
    expect(canGetOn(c, full, 0, 'left')).toBe(true);
    expect(canGetOn(c, full, 0, 'right')).toBe(false);
  });

  it('matches the worked counts and accepts either order for the two independent routes', () => {
    const left = [send('left', 2), getOn('left', 3), send('left', -1), getOn('left', 0), send('left', 4)];
    const right = [
      send('right', -2),
      getOn('right', 1),
      send('right', -4),
      getOn('right', 2),
      send('right', -5),
    ];
    expect(fewest(c)).toBe(14);
    expect(fewestSingleFrom(c, 4)).toBe(18);
    expect(fewestSingleFrom(c, -3)).toBe(16);
    expect(nearestFirstTwo(c)).toBe(24);
    expect(valid(6, c)).toBe(true);
    for (const route of [
      [...left, ...right],
      [...right, ...left],
    ]) {
      let p = start(c);
      let total = 0;
      for (const action of route) {
        expect(allowed(c, p, action)).toBe(true);
        total += cost(p, action);
        p = apply(c, p, action);
      }
      expect(finished(p)).toBe(true);
      expect(total).toBe(14);
      expect(hintFor(c, p)).toBeNull();
    }
  });

  it('uses a reproducible pool of distinct cases which all satisfy the grown-up row and both searches', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 6 } });
    expect(LEVEL_6_POOL.length).toBeGreaterThanOrEqual(40);
    const keys = LEVEL_6_POOL.map(
      (k) =>
        `${k.starts}:${k.riders
          .map((r) => `${r.from}>${r.to}`)
          .sort()
          .join()}`,
    );
    expect(new Set(keys).size).toBe(LEVEL_6_POOL.length);
    for (const k of LEVEL_6_POOL) {
      expect(valid(6, k)).toBe(true);
      expect(k.riders).toHaveLength(4);
      expect(k.seats).toBe(2);
      expect(k.directional).toBeFalsy();
      expect(k.stepOff).toBeFalsy();
      const [left, right] = k.starts!;
      expect([1, 2, 3, 4, 5]).toContain(left);
      expect([-1, -2, -3, -4, -5]).toContain(right);
      expect(new Set(k.riders.map((r) => `${r.from}>${r.to}`)).size).toBe(4);
      expect(k.riders.filter(crossesWater).length).toBeGreaterThanOrEqual(2);
      for (const rider of k.riders) {
        expect(BOARD_STOPS).toContain(rider.from);
        expect(BOARD_STOPS).toContain(rider.to);
        expect([0, left, right, rider.to]).not.toContain(rider.from);
      }
      for (const stop of STOPS) expect(k.riders.filter((r) => r.from === stop).length).toBeLessThanOrEqual(3);
      const best = fewest(k);
      expect(best).toBeGreaterThanOrEqual(11);
      expect(best).toBeLessThanOrEqual(20);
      expect(fewestSingleFrom(k, left) - best).toBeGreaterThanOrEqual(2);
      expect(fewestSingleFrom(k, right) - best).toBeGreaterThanOrEqual(2);
      expect(nearestFirstTwo(k)).toBeGreaterThan(best);
      expect(solve(k, start(k), true).stops).toBe(best);
    }
    const sampled = new Set<Case>();
    for (const seed of SEEDS) {
      const k = generate(6, new Rng(seed));
      expect(k).toEqual(generate(6, new Rng(seed)));
      expect(LEVEL_6_POOL).toContain(k);
      sampled.add(k);
    }
    expect(sampled.size).toBeGreaterThan(LEVEL_6_POOL.length / 2);
  });

  it('rejects cases which fail the two-lift prerequisites', () => {
    expect(valid(6, { ...c, starts: undefined })).toBe(false);
    expect(valid(6, { ...c, starts: [-3, 4] })).toBe(false);
    expect(valid(6, { ...c, starts: [2, -3] })).toBe(false);
    expect(valid(6, { ...c, seats: 3 })).toBe(false);
    expect(valid(6, { ...c, riders: [c.riders[0], c.riders[0], ...c.riders.slice(2)] })).toBe(false);
    expect(valid(2, { ...AUTHORED[2], starts: c.starts })).toBe(false);
  });

  it('follows hints for both lifts to optimal finishes from arbitrary sampled positions', () => {
    const lifts = new Set<Lift>();
    LEVEL_6_POOL.forEach((k, index) => {
      const rng = new Rng(index + 6000);
      for (const steps of [4, 8]) {
        let p = randomPosition(k, rng, steps);
        const best = fewest(k, p);
        expect(solve(k, p, true).stops).toBe(best);
        let total = 0;
        for (let guard = 0; guard < 40 && !finished(p); guard++) {
          const hint = hintFor(k, p);
          expect(hint).not.toBeNull();
          if (!hint || hint.kind === 'wait' || !hint.lift) throw new Error('Expected a two-lift hint');
          expect(allowed(k, p, hint)).toBe(true);
          if (hint.kind === 'ride') expect(eventStops(k, p, hint.lift)).toContain(hint.stop);
          lifts.add(hint.lift);
          total += cost(p, hint);
          p = apply(k, p, hint);
        }
        expect(finished(p)).toBe(true);
        expect(total).toBe(best);
      }
    });
    expect(lifts.size).toBe(2);
  });

  it('speaks both lift sides and fills in the destination in each hint', () => {
    const examples = [
      { action: send('left', -2), line: 'lift-rounds.hint.send', lift: 'left lift' },
      { action: getOn('right', 0), line: 'lift-rounds.hint.board', lift: 'right lift' },
    ];
    for (const { action, line, lift } of examples) {
      const words = hintWords(c, action);
      expect(words.line).toBe(line);
      expect(words.slots.lift).toBe(lift);
      expect(words.slots.stop.length).toBeGreaterThan(0);
      expect(words.text).toContain(lift);
      expect(VOICE[words.line][0]).toContain('{lift}');
      expect(VOICE[words.line][0]).toContain('{stop}');
    }
  });
});

it('preserves seeded puzzles, shortest counts and first hints on levels 1–5', () => {
  // Reference outputs from the level 5 implementation, all at seed 193.
  const examples = [
    {
      pairs: [
        [-1, 5],
        [-3, 3],
        [-2, 2],
      ],
      seats: 2,
      total: 17,
      stop: -2,
      rider: 2,
    },
    {
      pairs: [
        [5, -4],
        [5, 1],
        [5, -2],
        [4, 3],
      ],
      seats: 2,
      total: 22,
      stop: 4,
      rider: 3,
    },
    {
      pairs: [
        [1, 0],
        [-4, 1],
        [5, -2],
        [4, -1],
        [1, -3],
        [3, -5],
      ],
      seats: 3,
      total: 25,
      stop: 1,
      rider: 0,
    },
    {
      pairs: [
        [-4, 2],
        [-3, -5],
        [-3, 5],
        [-5, -1],
        [2, 5],
      ],
      seats: 2,
      total: 21,
      stop: -3,
      rider: 1,
    },
    {
      pairs: [
        [-2, -3],
        [3, -5],
        [2, -4],
      ],
      seats: 2,
      total: 13,
      stop: 2,
      rider: 2,
    },
  ];
  examples.forEach(({ pairs, seats, total, stop, rider }, index) => {
    const level = index + 1;
    const c = generate(level, new Rng(193));
    expect(c).toEqual({
      riders: pairs.map(([from, to]) => ({ from, to })),
      seats,
      ...(level === 4 && { directional: true }),
      ...(level === 5 && { stepOff: true }),
    });
    const p = start(c);
    const first = rideTo(stop);
    expect(solve(c, p)).toEqual({ stops: total, first });
    expect(solve(c, apply(c, p, first))).toEqual({ stops: total - Math.abs(stop), first: board(rider) });
  });
});
