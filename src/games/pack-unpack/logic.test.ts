import { describe, expect, it } from 'vitest';
import {
  LEVEL_BOARDS,
  PackRound,
  delivers,
  planRound,
  runTrip,
  solve,
  stampOn,
  type Card,
  type Plan,
  type Stop,
} from './logic';

const boards = Object.entries(LEVEL_BOARDS).flatMap(([lv, l]) =>
  l.boards.map((b, k) => ({ level: Number(lv), k, stops: b.stops, stamps: l.stamps })),
);
const plan = (level: number, k: number): Plan => ({
  level,
  stops: LEVEL_BOARDS[level].boards[k].stops,
  stamps: LEVEL_BOARDS[level].stamps,
});

/** Every plan of cards a stop row could hold. */
function* allPlans(n: number): Generator<(Card | null)[]> {
  const opts: (Card | null)[] = [null, 'PACK', 'UNPACK', 'REPACK'];
  const idx = new Array(n).fill(0);
  for (;;) {
    yield idx.map((i) => opts[i]);
    let k = 0;
    while (k < n && ++idx[k] === opts.length) idx[k++] = 0;
    if (k === n) return;
  }
}

/** Follows the round's own next moves (as the hint and the ghost finger would) until Go delivers. */
function playOut(r: PackRound) {
  for (let k = 0; k < 60 && !r.done; k++) {
    const m = r.nextMove();
    expect(m).not.toBeNull();
    if ('stamp' in m!) r.tapStamp(m.stamp);
    else if ('slot' in m!) r.tapSlot(m.slot);
    else expect(r.go()).toMatchObject({ delivered: true });
  }
  expect(r.done).toBe(true);
}

describe('Pack & Unpack boards', () => {
  it.each(boards)(
    'level $level board $k: the careful plan delivers, using only its stamps',
    ({ stops, stamps }) => {
      const answer = solve(stops);
      expect(delivers(stops, answer)).toBe(true);
      for (const c of answer) {
        if (c === 'UNPACK') expect(stamps).toContain('UN');
        if (c === 'REPACK') expect(stamps).toContain('RE');
      }
    },
  );

  it.each(boards)('level $level board $k: the careful plan is the only one that delivers', ({ stops }) => {
    const good = [...allPlans(stops.length)].filter((p) => delivers(stops, p));
    expect(good).toEqual([solve(stops)]);
  });

  it('level 1 is two stops with PACK and UN; level 2 is three or four; level 3 adds RE and the bridge', () => {
    for (const b of LEVEL_BOARDS[1].boards) expect(b.stops).toHaveLength(2);
    expect(LEVEL_BOARDS[1].stamps).toEqual(['PACK', 'UN']);
    for (const b of LEVEL_BOARDS[2].boards) expect([3, 4]).toContain(b.stops.length);
    expect(LEVEL_BOARDS[2].stamps).toEqual(['PACK', 'UN']);
    expect(LEVEL_BOARDS[3].stamps).toEqual(['PACK', 'UN', 'RE']);
    for (const b of LEVEL_BOARDS[3].boards) {
      expect(b.stops.some((s) => s.kind === 'bridge')).toBe(true);
      expect(solve(b.stops)).toContain('REPACK');
    }
  });

  it('level 3: without REPACK the loose goods fall off at the bridge', () => {
    for (const b of LEVEL_BOARDS[3].boards) {
      const answer = solve(b.stops);
      const without = answer.map((c) => (c === 'REPACK' ? null : c));
      const steps = runTrip(b.stops, without);
      expect(steps.at(-1)!.result.kind).toBe('spilled');
    }
  });

  it('every friend wants goods packed earlier on its road', () => {
    for (const { stops } of boards) {
      const seen = new Set<string>();
      for (const s of stops) {
        if (s.kind === 'give') s.goods.forEach((g) => seen.add(g));
        if (s.kind === 'want') for (const g of s.goods) expect(seen.has(g)).toBe(true);
      }
    }
  });

  it('a seeded round picks one of the level’s boards, and a bad level falls back to 1', () => {
    for (const level of [1, 2, 3]) {
      for (const v of [0, 0.49, 0.5, 0.99]) {
        const p = planRound(level, () => v);
        expect(LEVEL_BOARDS[level].boards.map((b) => b.stops)).toContain(p.stops);
      }
    }
    expect(planRound(9, () => 0).level).toBe(1);
  });
});

describe('a trip', () => {
  const road: Stop[] = [
    { kind: 'give', place: 'orchard', goods: ['APPLES'] },
    { kind: 'want', friend: 'bear', goods: ['APPLES'] },
  ];
  it('stops at the first card with nothing to act on, or the first stop with no card', () => {
    expect(runTrip(road, ['UNPACK', 'UNPACK']).at(-1)!.result).toEqual({ kind: 'idle', card: 'UNPACK' });
    expect(runTrip(road, ['PACK', 'PACK']).at(-1)!.result).toEqual({ kind: 'idle', card: 'PACK' });
    expect(runTrip(road, ['PACK', null]).at(-1)!.result).toEqual({ kind: 'empty' });
    expect(runTrip(road, ['PACK', 'REPACK']).at(-1)!.result).toEqual({ kind: 'idle', card: 'REPACK' });
  });
  it('a friend takes what it wants from an unpack; the rest lies loose', () => {
    const steps = runTrip(LEVEL_BOARDS[3].boards[0].stops, ['PACK', 'UNPACK', 'REPACK', 'UNPACK']);
    expect(steps[1].result).toEqual({ kind: 'unpacked', taken: ['BUN'], loose: ['APPLES'] });
    expect(steps[2].result).toEqual({ kind: 'repacked', goods: ['APPLES'] });
    expect(steps.at(-1)!.load).toEqual({ crate: [], loose: [] });
  });
  it('stamps: PACK sets the card, a word part needs a card there', () => {
    expect(stampOn(null, 'PACK')).toBe('PACK');
    expect(stampOn(null, 'UN')).toBeNull();
    expect(stampOn('PACK', 'UN')).toBe('UNPACK');
    expect(stampOn('UNPACK', 'RE')).toBe('REPACK');
    expect(stampOn('REPACK', 'PACK')).toBe('PACK');
  });
});

describe('a round', () => {
  it.each(boards)(
    'level $level board $k: the next moves deliver with no miss and no hint',
    ({ level, k }) => {
      const r = new PackRound(plan(level, k));
      playOut(r);
      expect([r.misses, r.hints]).toEqual([0, 0]);
    },
  );

  it('a trip that ends on a card is one miss; every second lights the next step and counts a hint', () => {
    const r = new PackRound(plan(1, 0));
    r.tapStamp('PACK');
    r.tapSlot(0);
    r.tapSlot(1); // PACK at the bear: nothing to pack
    expect(r.go()).toMatchObject({ delivered: false, miss: true, glow: false });
    expect([r.misses, r.hints]).toEqual([1, 0]);
    expect(r.go()).toMatchObject({ miss: true, glow: true });
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    // The glow points at the fix: UN onto the bear's PACK.
    expect(r.nextMove()).toEqual({ stamp: 'UN' });
    playOut(r);
    expect([r.misses, r.hints]).toEqual([2, 1]);
  });

  it('a trip that ends at a stop with no card, a word part on an empty stop and taking cards off are free', () => {
    const r = new PackRound(plan(1, 0));
    expect(r.go()).toMatchObject({ miss: false, delivered: false });
    r.tapStamp('UN');
    expect(r.tapSlot(0)).toEqual({ kind: 'needs-pack', stamp: 'UN' });
    r.tapStamp('PACK');
    r.tapSlot(0);
    r.tapStamp('UN');
    r.tapSlot(0);
    expect(r.cards[0]).toBe('UNPACK');
    r.tapStamp('UN'); // put the stamp down
    expect(r.stamp).toBeNull();
    expect(r.tapSlot(0)).toEqual({ kind: 'say', card: 'UNPACK' });
    expect(r.tapSlot(0)).toEqual({ kind: 'off', was: 'UNPACK' });
    expect(r.cards[0]).toBe('PACK');
    expect(r.tapSlot(0)).toEqual({ kind: 'off', was: 'PACK' });
    expect(r.cards[0]).toBeNull();
    expect(r.go()).toMatchObject({ miss: false });
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('a spill at a bridge with no card is free; with a card on it, one miss', () => {
    const r = new PackRound(plan(3, 0));
    r.cards = ['PACK', 'UNPACK', null, 'UNPACK'];
    expect(r.go()).toMatchObject({ miss: false });
    r.cards = ['PACK', 'UNPACK', 'UNPACK', 'UNPACK'];
    expect(r.go()).toMatchObject({ miss: true });
    expect(r.misses).toBe(1);
  });

  it('Show a hint counts one and lights a move that leads to delivery', () => {
    const r = new PackRound(plan(3, 1));
    expect(r.takeHint()).toEqual({ stamp: 'PACK' });
    expect([r.hints, r.glowing]).toEqual([1, true]);
    playOut(r);
    expect(r.hints).toBe(1);
  });

  it('the scripted wrong card is a PACK where there is nothing to pack', () => {
    for (const { level, k } of boards) {
      const r = new PackRound(plan(level, k));
      const i = r.wrongSlot()!;
      r.cards = r.answer.map((c, j) => (j === i ? 'PACK' : c));
      expect(r.go()).toMatchObject({ miss: true });
    }
  });
});
