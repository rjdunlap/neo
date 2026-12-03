import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  apply,
  fewest,
  finished,
  generate,
  hintFor,
  hintWords,
  maxReachablePiles,
  moves,
  positionKey,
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
import { LEVEL_4_POOL } from './pool';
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
    const kinds: Hint['kind'][] = ['same', 'share', 'swap', 'back'];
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
