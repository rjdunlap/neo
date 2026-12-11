import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  apply,
  describeLevel,
  doubleMove,
  fewest,
  finished,
  generate,
  hintFor,
  hintWords,
  LEVEL_6_GRAPH,
  maxReachablePiles,
  moves,
  needsPut,
  optionsFor,
  positionKey,
  putMoves,
  ROWS,
  searchStops,
  shapeProblems,
  shareBy,
  solve,
  solvedBy,
  start,
  swapTargets,
  takeSame,
  trayWeight,
  type Case,
  type Hint,
  type Position,
  type Tray,
} from './logic';
import { LEVEL_4_POOL, LEVEL_5_POOL, LEVEL_6_POOL, LEVEL_7_POOL } from './pool';
import { VOICE } from './voice';

const T = (blocks: number, ...boxes: number[]): Tray => ({ blocks, boxes });
const at = (c: Case): Position => start(c);
const level = (c: Case, pos: Position) =>
  pos.seesaws.every((s) => trayWeight(s[0], c.weights) === trayWeight(s[1], c.weights));

/** The definition's worked examples. */
const EXAMPLE_1: Case = { weights: [3], seesaws: [[T(4, 3), T(10, 1)]] };
const EXAMPLE_2: Case = {
  weights: [6, 5],
  seesaws: [
    [T(1, 2, 0), T(13, 0, 0)],
    [T(12, 1, 0), T(3, 0, 3)],
  ],
};
const CLASSIC: Case = {
  weights: [4, 3],
  seesaws: [
    [T(0, 1, 1), T(10, 0, 0)],
    [T(0, 1, 2), T(14, 0, 0)],
  ],
};
const EXAMPLE_3: Case = {
  weights: [7, 4],
  seesaws: [
    [T(3, 3, 0), T(6, 2, 1)],
    [T(18, 0, 1), T(1, 3, 0)],
  ],
};
const EXAMPLE_4: Case = {
  weights: [9, 4, 5],
  seesaws: [
    [T(4, 0, 0, 2), T(14, 0, 0, 0)],
    [T(0, 1, 0, 1), T(10, 0, 1, 0)],
    [T(0, 3, 0, 0), T(4, 1, 1, 2)],
  ],
};

describe('the moves', () => {
  it('takes as many of a pile as both trays hold off both', () => {
    const c: Case = { weights: [3], seesaws: [[T(0, 3), T(6, 1)]] };
    expect(takeSame(at(c), 0, 0)).toEqual({ kind: 'same', seesaw: 0, pile: 0, count: 1 });
    expect(apply(at(c), takeSame(at(c), 0, 0)!).seesaws[0]).toEqual([T(0, 2), T(6, 0)]);
    expect(takeSame(at(c), 0, 'blocks')).toBeNull();
  });

  it('never takes a pile off when it would empty a tray', () => {
    // Not a level seesaw, only a shape check: 4 blocks against A and 4 blocks would leave one tray empty.
    const pos: Position = { seesaws: [[T(4, 0), T(4, 1)]], found: [false] };
    expect(takeSame(pos, 0, 'blocks')).toBeNull();
  });

  it('shares by the greatest common divisor, and not at all without one', () => {
    expect(shareBy([T(6, 4, 0), T(0, 0, 2)])).toBe(2);
    expect(shareBy([T(12, 0), T(0, 3)])).toBe(3);
    expect(shareBy([T(6, 2), T(9, 1)])).toBe(0);
    const pos: Position = { seesaws: [[T(6, 4, 0), T(0, 0, 2)]], found: [false, false] };
    expect(apply(pos, { kind: 'share', seesaw: 0, by: 2 }).seesaws[0]).toEqual([T(3, 2, 0), T(0, 0, 1)]);
  });

  it('swaps a group as many times as it fits, and only into another seesaw within the limits', () => {
    const c: Case = {
      weights: [6, 4],
      seesaws: [
        [T(0, 1, 0), T(6, 0, 0)],
        [T(1, 2, 0), T(1, 0, 3)],
      ],
    };
    const targets = swapTargets(at(c), 0, 0);
    expect(targets).toEqual([{ kind: 'swap', from: 0, side: 0, into: 1, intoSide: 0, times: 2 }]);
    expect(apply(at(c), targets[0]).seesaws[1]).toEqual([T(13, 0, 0), T(1, 0, 3)]);
    // A tray of blocks alone starts no swap, and nothing swaps into its own seesaw.
    expect(swapTargets(at(c), 0, 1)).toEqual([]);
    expect(swapTargets(at(c), 1, 1)).toEqual([]);
    // Past 24 blocks it is not offered.
    const full: Position = {
      seesaws: [
        [T(0, 1, 0), T(9, 0, 0)],
        [T(20, 1, 0), T(0, 0, 5)],
      ],
      found: [true, false],
    };
    expect(swapTargets(full, 0, 0)).toEqual([]);
  });

  it('keeps every seesaw level for the hidden weights, whatever move is made', () => {
    const rng = new Rng(11);
    for (let n = 0; n < 40; n++) {
      const c = generate(1 + (n % 4), rng);
      let pos = at(c);
      for (let step = 0; step < 6; step++) {
        const options = moves(pos);
        if (!options.length) break;
        pos = apply(pos, rng.pick(options));
        expect(level(c, pos)).toBe(true);
      }
    }
  });
});

describe('found letters', () => {
  it('needs one box alone across from blocks alone', () => {
    expect(solvedBy([T(0, 1), T(6, 0)])).toEqual({ letter: 0, weight: 6 });
    expect(solvedBy([T(6, 0, 0), T(0, 0, 1)])).toEqual({ letter: 1, weight: 6 });
    expect(solvedBy([T(0, 2), T(6, 0)])).toBeNull();
    expect(solvedBy([T(0, 1, 0), T(2, 0, 1)])).toBeNull();
    expect(solvedBy([T(1, 1), T(7, 0)])).toBeNull();
  });

  it('tags a letter after the move that leaves it alone', () => {
    let pos = at(EXAMPLE_1);
    expect(pos.found).toEqual([false]);
    pos = apply(pos, takeSame(pos, 0, 'blocks')!);
    pos = apply(pos, takeSame(pos, 0, 0)!);
    expect(pos.found).toEqual([false]);
    pos = apply(pos, { kind: 'share', seesaw: 0, by: shareBy(pos.seesaws[0]) });
    expect(pos.seesaws[0]).toEqual([T(0, 1), T(3, 0)]);
    expect(finished(pos)).toBe(true);
  });
});

describe('the fewest moves', () => {
  it('matches the worked examples', () => {
    expect(fewest(EXAMPLE_1)).toBe(3);
    expect(fewest(EXAMPLE_2)).toBe(5);
    expect(fewest(CLASSIC)).toBe(4);
    expect(fewest(EXAMPLE_3)).toBe(6);
    expect(fewest(EXAMPLE_4)).toBe(8);
  });
});

describe('the generator', () => {
  it.each([1, 2, 3])('finds a valid level %i case within 500 draws that meets its row', (lvl) => {
    const rng = new Rng(2026 + lvl);
    for (let n = 0; n < 60; n++) {
      const stats = { draws: 0 };
      const c = generate(lvl, rng, stats);
      expect(stats.draws).toBeLessThanOrEqual(500);
      expect(shapeProblems(lvl, c)).toEqual([]);
      const f = fewest(c)!;
      expect(f).toBeGreaterThanOrEqual(ROWS[lvl].min);
      expect(f).toBeLessThanOrEqual(ROWS[lvl].max);
      if (lvl === 3) {
        // Neither seesaw solves alone, so a group swap precedes any found letter on a shortest finish.
        let pos = at(c);
        let swappedBeforeFound = false;
        while (!finished(pos)) {
          const h = hintFor(pos)!;
          if (h.kind === 'back') break;
          if (h.kind === 'swap' && pos.found.every((x) => !x)) swappedBeforeFound = true;
          pos = apply(pos, h);
        }
        expect(swappedBeforeFound).toBe(true);
      }
    }
  });

  it('keeps at least 40 valid level 4 cases in the pool, each within its row and at most three piles a tray', () => {
    searchStops.count = 0;
    expect(LEVEL_4_POOL.length).toBeGreaterThanOrEqual(40);
    for (const c of LEVEL_4_POOL) {
      expect(shapeProblems(4, c)).toEqual([]);
      const f = fewest(c);
      expect(f).not.toBeNull();
      expect(f!).toBeGreaterThanOrEqual(ROWS[4].min);
      expect(f!).toBeLessThanOrEqual(ROWS[4].max);
      const most = maxReachablePiles(c);
      expect(most).not.toBeNull();
      expect(most!).toBeLessThanOrEqual(3);
    }
    expect(searchStops.count).toBe(0);
  });

  it('draws the same case from the same seed', () => {
    expect(generate(2, new Rng(5))).toEqual(generate(2, new Rng(5)));
    expect(generate(3, new Rng(5))).toEqual(generate(3, new Rng(5)));
    expect(generate(4, new Rng(5))).toEqual(generate(4, new Rng(5)));
  });
});

describe('hints', () => {
  /** Follow hints from `pos`, with the history that led to it, and count the steps (Back included) to a finish. */
  function follow(pos: Position, history: Position[]): number {
    for (let steps = 0; steps < 40; steps++) {
      const before = positionKey(pos);
      const hint = hintFor(pos);
      // A hint never makes the move itself.
      expect(positionKey(pos)).toBe(before);
      if (!hint) return steps;
      if (hint.kind === 'back') pos = history.pop()!;
      else {
        history.push(pos);
        pos = apply(pos, hint);
      }
    }
    throw new Error('hints did not finish');
  }

  it.each([1, 2, 3, 4])('lead to a finish from sampled positions and dead ends at level %i', (lvl) => {
    searchStops.count = 0;
    const rng = new Rng(77 + lvl);
    let deadEnds = 0;
    const samples = lvl === 4 ? 200 : 400;
    for (let n = 0; n < samples; n++) {
      const c = lvl === 4 ? LEVEL_4_POOL[n % LEVEL_4_POOL.length] : generate(lvl, rng);
      const history: Position[] = [];
      let pos = at(c);
      let sinceFinish = 0;
      let lastFewest = solve(pos)!.depth;
      for (let step = rng.int(0, 6); step > 0 && !finished(pos) && moves(pos).length; step--) {
        history.push(pos);
        pos = apply(pos, rng.pick(moves(pos)));
        const here = solve(pos);
        if (here) {
          lastFewest = here.depth;
          sinceFinish = 0;
        } else sinceFinish++;
      }
      if (!solve(pos)) deadEnds++;
      const taken = follow(pos, [...history]);
      expect(taken).toBeLessThanOrEqual(lastFewest + sinceFinish);
    }
    expect(searchStops.count).toBe(0);
    if (lvl >= 2) expect(deadEnds).toBeGreaterThan(0);
  });

  it('take a move back from a dead end', () => {
    // Two A against two A: Share leaves A against A, and nothing more can come off.
    const dead: Position = { seesaws: [[T(0, 2), T(0, 2)]], found: [false] };
    expect(hintFor(dead)).toEqual({ kind: 'back' });
    expect(hintFor(apply(at(EXAMPLE_1), takeSame(at(EXAMPLE_1), 0, 'blocks')!))?.kind).not.toBe('back');
  });

  it('every kind a hint can be has a voice line and words', () => {
    const kinds: Hint['kind'][] = ['same', 'share', 'swap', 'double', 'put', 'back'];
    for (const kind of kinds) expect(VOICE).toHaveProperty([`box-balance.hint.${kind}`]);
    const pos = at(EXAMPLE_2);
    const words = hintWords(pos, { kind: 'swap', from: 0, side: 0, into: 1, intoSide: 0, times: 1 });
    expect(words.text).toBe('This tray balances 13 blocks. Swap it in here.');
    expect(hintWords(pos, { kind: 'same', seesaw: 0, pile: 'blocks', count: 1 }).text).toBe(
      'Take 1 block off both trays.',
    );
    for (const line of Object.values(VOICE).flat())
      for (const slot of line.match(/\{(\w+)\}/g) ?? [])
        expect(['{letter}', '{n}', '{weights}', '{fewest}', '{thing}', '{what}']).toContain(slot);
  });
});

describe('level 5 Double', () => {
  const L5 = optionsFor(5);
  const base: Case = {
    weights: [4, 3],
    seesaws: [
      [T(0, 1, 1), T(10, 0, 0)],
      [T(3, 2, 0), T(0, 0, 3)],
    ],
  };
  // Weights A 3, B 2: A and B against 5 blocks; 2 A against 3 B.
  const lvl: Case = {
    weights: [3, 2],
    seesaws: [
      [T(0, 1, 1), T(5, 0, 0)],
      [T(0, 2, 0), T(0, 0, 3)],
    ],
  };

  it('is on at level 5 only', () => {
    for (const l of [1, 2, 3, 4]) expect(optionsFor(l).double).toBeFalsy();
    expect(optionsFor(5).double).toBe(true);
  });

  it('doubles every pile on both trays of the seesaw and nothing else', () => {
    const pos = at(lvl);
    const next = apply(pos, { kind: 'double', seesaw: 0 });
    expect(next.seesaws[0]).toEqual([T(0, 2, 2), T(10, 0, 0)]);
    expect(next.seesaws[1]).toEqual(pos.seesaws[1]);
    const mixed: Position = { seesaws: [[T(2, 1, 0), T(5, 0, 0)]], found: [false, false] };
    expect(apply(mixed, { kind: 'double', seesaw: 0 }).seesaws[0]).toEqual([T(4, 2, 0), T(10, 0, 0)]);
  });

  it('keeps every seesaw level for the weights', () => {
    const pos = at(lvl);
    expect(level(lvl, pos)).toBe(true);
    for (const i of [0, 1]) expect(level(lvl, apply(pos, { kind: 'double', seesaw: i }))).toBe(true);
  });

  it('is offered by moves only with the option, once per seesaw', () => {
    const pos = at(lvl);
    expect(moves(pos).some((m) => m.kind === 'double')).toBe(false);
    expect(moves(pos, {}).some((m) => m.kind === 'double')).toBe(false);
    // Seesaw 1 holds 3 B, which would double past 5 boxes.
    expect(moves(pos, L5).filter((m) => m.kind === 'double')).toEqual([{ kind: 'double', seesaw: 0 }]);
    const small: Position = {
      seesaws: [
        [T(0, 1), T(3, 0)],
        [T(0, 2), T(6, 0)],
      ],
      found: [false],
    };
    expect(moves(small, L5).filter((m) => m.kind === 'double')).toHaveLength(2);
    expect(doubleMove(pos, 0, {})).toBeNull();
    expect(doubleMove(pos, 0)).toEqual({ kind: 'double', seesaw: 0 });
  });

  it('is not offered past 24 blocks or 5 boxes on a tray, unless limits are lifted', () => {
    const blocks: Position = {
      seesaws: [
        [T(0, 1), T(13, 0)],
        [T(0, 1), T(12, 0)],
      ],
      found: [false],
    };
    expect(doubleMove(blocks, 0, L5)).toBeNull();
    expect(doubleMove(blocks, 1, L5)).toEqual({ kind: 'double', seesaw: 1 });
    expect(doubleMove(blocks, 0, { double: true, unlimited: true })).not.toBeNull();
    const boxes: Position = {
      seesaws: [
        [T(0, 3), T(9, 0)],
        [T(0, 2), T(6, 0)],
      ],
      found: [false],
    };
    expect(doubleMove(boxes, 0, L5)).toBeNull();
    expect(doubleMove(boxes, 1, L5)).not.toBeNull();
    expect(moves(boxes, L5).filter((m) => m.kind === 'double')).toEqual([{ kind: 'double', seesaw: 1 }]);
  });

  it('never finds a letter, and Share by 2 undoes it', () => {
    const rng = new Rng(55);
    for (const c of [lvl, base, ...LEVEL_5_POOL.slice(0, 20)]) {
      let pos = at(c);
      for (let step = 0; step < 5; step++) {
        for (const m of moves(pos, L5)) {
          if (m.kind !== 'double') continue;
          const after = apply(pos, m);
          expect(after.found).toEqual(pos.found);
          expect(shareBy(after.seesaws[m.seesaw]) % 2).toBe(0);
          const back = apply(after, { kind: 'share', seesaw: m.seesaw, by: 2 });
          expect(positionKey(back)).toBe(positionKey(pos));
        }
        const options = moves(pos, L5);
        if (!options.length || finished(pos)) break;
        pos = apply(pos, rng.pick(options));
      }
    }
  });

  it('has words and a voice line for its hint', () => {
    const w = hintWords(at(lvl), { kind: 'double', seesaw: 0 });
    expect(w.line).toBe('box-balance.hint.double');
    expect(w.text).toBe('Double this seesaw.');
    expect(VOICE).toHaveProperty(['box-balance.hint.double']);
  });

  it('keeps levels 1 to 4 unchanged by default options', () => {
    for (const c of [EXAMPLE_1, EXAMPLE_2, CLASSIC, EXAMPLE_3, EXAMPLE_4]) {
      expect(fewest(c, Infinity, optionsFor(4))).toBe(fewest(c));
    }
  });

  describe('the pool', () => {
    it('has cases', () => {
      expect(LEVEL_5_POOL.length).toBeGreaterThanOrEqual(20);
    });

    it('holds only level 3 shaped cases that need Double and finish in 6 to 9', () => {
      searchStops.count = 0;
      for (const c of LEVEL_5_POOL) {
        expect(shapeProblems(3, c)).toEqual([]);
        const stops = searchStops.count;
        expect(solve(at(c), 14, { unlimited: true })).toBeNull();
        expect(searchStops.count).toBe(stops);
        const f = fewest(c, Infinity, L5);
        expect(f).not.toBeNull();
        expect(f!).toBeGreaterThanOrEqual(ROWS[5].min);
        expect(f!).toBeLessThanOrEqual(ROWS[5].max);
        expect(f!).toBeGreaterThanOrEqual(6);
        expect(f!).toBeLessThanOrEqual(9);
      }
      expect(searchStops.count).toBe(0);
    });

    it('draws from the pool, the same case from the same seed', () => {
      for (let seed = 1; seed <= 30; seed++) {
        const c = generate(5, new Rng(seed));
        expect(LEVEL_5_POOL).toContainEqual(c);
        expect(generate(5, new Rng(seed))).toEqual(c);
      }
    });

    it('stays within the search cap and the piles stay few', () => {
      searchStops.count = 0;
      for (const c of LEVEL_5_POOL.filter((_, i) => i % 3 === 0)) {
        expect(maxReachablePiles(c, undefined, L5)).not.toBeNull();
      }
      expect(searchStops.count).toBe(0);
    });
  });

  describe('hints', () => {
    it('are legal moves or back, and following them finishes, including from dead ends', () => {
      searchStops.count = 0;
      const rng = new Rng(2026);
      let deadEnds = 0;
      for (let n = 0; n < 60; n++) {
        const c = LEVEL_5_POOL[(n * 7) % LEVEL_5_POOL.length];
        const history: Position[] = [];
        let pos = at(c);
        for (let step = rng.int(0, 6); step > 0 && !finished(pos) && moves(pos, L5).length; step--) {
          history.push(pos);
          pos = apply(pos, rng.pick(moves(pos, L5)));
        }
        if (!solve(pos, Infinity, L5)) deadEnds++;
        let steps = 0;
        while (!finished(pos)) {
          expect(steps++).toBeLessThan(40);
          const hint = hintFor(pos, L5)!;
          expect(hint).not.toBeNull();
          if (hint.kind === 'back') {
            expect(history.length).toBeGreaterThan(0);
            pos = history.pop()!;
          } else {
            expect(moves(pos, L5)).toContainEqual(hint);
            history.push(pos);
            pos = apply(pos, hint);
          }
        }
        expect(hintFor(pos, L5)).toBeNull();
      }
      expect(searchStops.count).toBe(0);
      expect(deadEnds).toBeGreaterThan(0);
    });

    it('from a start take exactly the fewest moves, and use Double', () => {
      for (const c of LEVEL_5_POOL.filter((_, i) => i % 4 === 0)) {
        let pos = at(c);
        let taken = 0;
        let doubled = false;
        while (!finished(pos)) {
          const hint = hintFor(pos, L5)!;
          expect(hint.kind).not.toBe('back');
          if (hint.kind === 'double') doubled = true;
          pos = apply(pos, hint as never);
          taken++;
        }
        expect(taken).toBe(fewest(c, Infinity, L5));
        expect(doubled).toBe(true);
      }
    });
  });
});

describe('level 6, a fourth letter', () => {
  const L6 = optionsFor(6);

  it('offers no Double and has its own line', () => {
    expect(L6.double).toBeFalsy();
    expect(describeLevel(6)).toBe(
      'A fourth letter: four seesaws and four letters—find one, then pass each tag along.',
    );
  });

  it('keeps a pool of distinct cases', () => {
    expect(LEVEL_6_POOL.length).toBeGreaterThanOrEqual(20);
    expect(new Set(LEVEL_6_POOL.map((c) => JSON.stringify(c))).size).toBe(LEVEL_6_POOL.length);
  });

  it('holds only shaped cases, in row, within the graph bound, with at most three piles a tray', () => {
    searchStops.count = 0;
    for (const c of LEVEL_6_POOL) {
      expect(shapeProblems(6, c)).toEqual([]);
      const f = fewest(c, Infinity, L6);
      expect(f).not.toBeNull();
      expect(f!).toBeGreaterThanOrEqual(ROWS[6].min);
      expect(f!).toBeLessThanOrEqual(ROWS[6].max);
      const stats = { size: 0 };
      const most = maxReachablePiles(c, LEVEL_6_GRAPH, L6, stats);
      expect(most).not.toBeNull();
      expect(most!).toBeLessThanOrEqual(3);
      expect(stats.size).toBeLessThanOrEqual(LEVEL_6_GRAPH);
    }
    expect(searchStops.count).toBe(0);
  });

  it('hint walks from sampled starts take exactly the fewest moves', () => {
    searchStops.count = 0;
    for (const c of LEVEL_6_POOL.filter((_, i) => i % 4 === 0)) {
      let pos = at(c);
      let taken = 0;
      while (!finished(pos)) {
        const hint = hintFor(pos, L6)!;
        expect(hint).not.toBeNull();
        expect(hint.kind).not.toBe('back');
        pos = apply(pos, hint as never);
        taken++;
        expect(taken).toBeLessThanOrEqual(ROWS[6].max);
      }
      expect(taken).toBe(fewest(c, Infinity, L6));
    }
    expect(searchStops.count).toBe(0);
  });

  it('generate picks from the right pool at levels 4 to 7, repeatably', () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const [lvl, pool] of [
        [4, LEVEL_4_POOL],
        [5, LEVEL_5_POOL],
        [6, LEVEL_6_POOL],
        [7, LEVEL_7_POOL],
      ] as const) {
        const c = generate(lvl, new Rng(seed));
        expect(pool).toContainEqual(c);
        expect(generate(lvl, new Rng(seed))).toEqual(c);
      }
    }
  });
});

describe('level 7, Same on both', () => {
  const L7 = optionsFor(7);
  // The definition's two worked cases: A 8, B 4 (Put 2), and A 4, B 9 (Put 3).
  const PUT_2: Case = {
    weights: [8, 4],
    seesaws: [
      [T(4, 3, 0), T(0, 2, 3)],
      [T(2, 1, 1), T(14, 0, 0)],
    ],
  };
  const PUT_3: Case = {
    weights: [4, 9],
    seesaws: [
      [T(0, 1, 1), T(13, 0, 0)],
      [T(3, 0, 3), T(0, 3, 2)],
    ],
  };

  it('is on at level 7 only, without Double, with its own line', () => {
    for (const l of [1, 2, 3, 4, 5, 6]) expect(optionsFor(l).put).toBeFalsy();
    expect(L7.put).toBe(true);
    expect(L7.double).toBe(false);
    expect(describeLevel(7)).toBe(
      'Same on both: put the same blocks on both trays so a group fits, then swap and share.',
    );
    expect(describeLevel(9)).toBe(describeLevel(7));
  });

  it('puts n blocks on both trays, keeps the seesaw level and never finds a letter', () => {
    const pos = at(PUT_2);
    const next = apply(pos, { kind: 'put', seesaw: 1, n: 2 });
    expect(next.seesaws[1]).toEqual([T(4, 1, 1), T(16, 0, 0)]);
    expect(next.seesaws[0]).toEqual(pos.seesaws[0]);
    expect(next.found).toEqual(pos.found);
    for (const c of [PUT_2, PUT_3, ...LEVEL_7_POOL.slice(0, 10)]) {
      const p = at(c);
      for (const m of moves(p, L7).filter((m) => m.kind === 'put')) {
        const after = apply(p, m);
        expect(level(c, after)).toBe(true);
        expect(after.found).toEqual(p.found);
      }
    }
  });

  it('is undone by taking the blocks back off when one tray had none before', () => {
    const pos = at(PUT_3);
    const after = apply(pos, { kind: 'put', seesaw: 0, n: 3 });
    const take = takeSame(after, 0, 'blocks')!;
    expect(take).toEqual({ kind: 'same', seesaw: 0, pile: 'blocks', count: 3 });
    expect(positionKey(apply(after, take))).toBe(positionKey(pos));
  });

  it('offers 1 to 9 blocks per seesaw, never past 24 on a tray, and only with the option', () => {
    const pos = at(PUT_2);
    expect(moves(pos).some((m) => m.kind === 'put')).toBe(false);
    expect(moves(pos, optionsFor(5)).some((m) => m.kind === 'put')).toBe(false);
    expect(putMoves(pos, 0, {})).toEqual([]);
    expect(putMoves(pos, 1, L7).map((m) => (m.kind === 'put' ? m.n : 0))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    expect(moves(pos, L7).filter((m) => m.kind === 'put')).toHaveLength(18);
    const full: Position = { seesaws: [[T(1, 2), T(20, 1)]], found: [false] };
    expect(putMoves(full, 0, L7)).toHaveLength(4);
    expect(putMoves(full, 0, { put: true, unlimited: true })).toHaveLength(9);
    const brim: Position = { seesaws: [[T(1, 2), T(24, 1)]], found: [false] };
    expect(putMoves(brim, 0, L7)).toEqual([]);
  });

  it('finishes the worked cases in 6, and they have no finish without Put', () => {
    for (const c of [PUT_2, PUT_3]) {
      expect(shapeProblems(3, c)).toEqual([]);
      expect(fewest(c, Infinity, L7)).toBe(6);
      expect(solve(at(c), 14, { double: true, unlimited: true })).toBeNull();
      expect(needsPut(c)).toBe(6);
    }
  });

  it('has words and a voice line for its hint', () => {
    const w = hintWords(at(PUT_2), { kind: 'put', seesaw: 1, n: 2 });
    expect(w).toEqual({
      text: 'Put 2 blocks on both trays.',
      line: 'box-balance.hint.put',
      slots: { thing: '2 blocks' },
    });
    // The spoken line carries the whole noun, so one block is never read aloud as "1 blocks".
    expect(hintWords(at(PUT_2), { kind: 'put', seesaw: 1, n: 1 })).toMatchObject({
      text: 'Put 1 block on both trays.',
      slots: { thing: '1 block' },
    });
    expect(VOICE['box-balance.hint.put']).toEqual(['Put {thing} on both trays.']);
  });

  describe('the pool', () => {
    it('keeps about 40 distinct cases', () => {
      expect(LEVEL_7_POOL.length).toBeGreaterThanOrEqual(40);
      expect(new Set(LEVEL_7_POOL.map((c) => JSON.stringify(c))).size).toBe(LEVEL_7_POOL.length);
    });

    it('holds only level 3 shaped cases with fewest 6 to 9 with Put, within the graph bound', () => {
      searchStops.count = 0;
      for (const c of LEVEL_7_POOL) {
        expect(shapeProblems(3, c)).toEqual([]);
        const f = fewest(c, Infinity, L7);
        expect(f).not.toBeNull();
        expect(f!).toBeGreaterThanOrEqual(ROWS[7].min);
        expect(f!).toBeLessThanOrEqual(ROWS[7].max);
        const stats = { size: 0 };
        const most = maxReachablePiles(c, LEVEL_6_GRAPH, L7, stats);
        expect(most).not.toBeNull();
        expect(most!).toBeLessThanOrEqual(3);
        expect(stats.size).toBeLessThanOrEqual(LEVEL_6_GRAPH);
      }
      expect(searchStops.count).toBe(0);
    }, 120_000);

    it('has no finish without Put, even with Double and the limits lifted', () => {
      searchStops.count = 0;
      for (const c of LEVEL_7_POOL) expect(solve(at(c), 14, { double: true, unlimited: true })).toBeNull();
      expect(searchStops.count).toBe(0);
    }, 120_000);
  });

  describe('hints', () => {
    it('from a start take exactly the fewest moves, and use a put', () => {
      for (const c of LEVEL_7_POOL.filter((_, i) => i % 4 === 0)) {
        let pos = at(c);
        let taken = 0;
        let put = false;
        while (!finished(pos)) {
          const hint = hintFor(pos, L7)!;
          expect(hint.kind).not.toBe('back');
          if (hint.kind === 'put') put = true;
          pos = apply(pos, hint as never);
          taken++;
        }
        expect(taken).toBe(fewest(c, Infinity, L7));
        expect(put).toBe(true);
      }
    }, 60_000);

    it('are legal moves or back from sampled positions, and following them finishes', () => {
      searchStops.count = 0;
      const rng = new Rng(2027);
      for (let n = 0; n < 24; n++) {
        const c = LEVEL_7_POOL[(n * 5) % LEVEL_7_POOL.length];
        const history: Position[] = [];
        let pos = at(c);
        for (let step = rng.int(1, 4); step > 0 && !finished(pos); step--) {
          history.push(pos);
          pos = apply(pos, rng.pick(moves(pos, L7)));
        }
        let steps = 0;
        while (!finished(pos)) {
          expect(steps++).toBeLessThan(40);
          const hint = hintFor(pos, L7)!;
          if (hint.kind === 'back') {
            expect(history.length).toBeGreaterThan(0);
            pos = history.pop()!;
          } else {
            expect(moves(pos, L7)).toContainEqual(hint);
            history.push(pos);
            pos = apply(pos, hint);
          }
        }
      }
      expect(searchStops.count).toBe(0);
    }, 120_000);
  });
});
