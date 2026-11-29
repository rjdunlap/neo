import { describe, it, expect } from 'vitest';
import {
  PARCELS,
  RULES,
  fit,
  predict,
  seed,
  accepted,
  valid,
  solution,
  apply,
  actions,
  Round,
  SHELF,
  tray,
  shelfIds,
  consistent,
  requested,
  LEVELS,
  LESSONS4,
  scoreTray,
  maxTrayScore,
  bestLesson4,
  acceptedLesson4,
  type Board,
  type Dock,
} from './logic';
const dock = (n: number): Dock => (n ? 'house' : 'tree');
const expected = [
  ['tree', 'tree', 'tree', 'tree', 'house', 'house', 'house', 'house'],
  ['house', 'house', 'house', 'house', 'tree', 'tree', 'tree', 'tree'],
  ['tree', 'tree', 'house', 'house', 'tree', 'tree', 'house', 'house'],
  ['house', 'house', 'tree', 'tree', 'house', 'house', 'tree', 'tree'],
  ['tree', 'house', 'tree', 'house', 'tree', 'house', 'tree', 'house'],
  ['house', 'tree', 'house', 'tree', 'house', 'tree', 'house', 'tree'],
];
function allStates(level: number) {
  const result = [seed(level)],
    seen = new Set([JSON.stringify(result[0])]);
  for (let i = 0; i < result.length; i++)
    for (const a of actions(level, result[i])) {
      const next = apply(result[i], a),
        k = JSON.stringify(next);
      if (!seen.has(k)) {
        result.push(next);
        seen.add(k);
      }
    }
  return result;
}
describe('finite Example Express D2 model', () => {
  it('has the exact eight parcels and all six predicates in permanent order', () => {
    expect(PARCELS.map((p) => [p.color, p.shape, p.stamp])).toEqual([
      ['blue', 'circle', 'leaf'],
      ['blue', 'circle', 'star'],
      ['blue', 'square', 'leaf'],
      ['blue', 'square', 'star'],
      ['yellow', 'circle', 'leaf'],
      ['yellow', 'circle', 'star'],
      ['yellow', 'square', 'leaf'],
      ['yellow', 'square', 'star'],
    ]);
    expect(RULES).toHaveLength(6);
    for (let r = 0; r < 6; r++) expect(PARCELS.map((p) => predict(r, p.id))).toEqual(expected[r]);
  });
  it('minimizes disagreement and breaks ties by index, ignoring empty/unlabelled slots and order', () => {
    expect(fit([null, { id: 0, dock: null }])).toBeNull();
    // Independent truth table is the oracle for every 1–4-card dataset, including noise.
    for (let mask = 1; mask < 256; mask++) {
      const ids = PARCELS.filter((p) => (mask >> p.id) & 1).map((p) => p.id);
      if (ids.length > 4) continue;
      for (let labels = 0; labels < 1 << ids.length; labels++) {
        const b = ids.map((id, i) => ({ id, dock: dock((labels >> i) & 1) }));
        const errors = expected.map((row) => b.reduce((n, e) => n + Number(row[e.id] !== e.dock), 0));
        expect(fit(b)).toBe(errors.indexOf(Math.min(...errors)));
        expect(fit([...b].reverse())).toBe(fit(b));
      }
    }
  });
  it('accepts only the correct L1 pair and all ten L2 repairs in either slot order', () => {
    for (const [a, b, r] of [
      [0, 0, 1],
      [0, 1, 2],
      [1, 0, 0],
      [1, 1, 0],
    ]) {
      const board = seed(1);
      board[2]!.dock = dock(a);
      board[3]!.dock = dock(b);
      expect(fit(board)).toBe(r);
      expect(accepted(1, board)).toBe(a === 0 && b === 1);
    }
    let count = 0;
    for (let mask = 0; mask < 16; mask++) {
      const ids = SHELF.filter((_, i) => (mask >> i) & 1);
      if (ids.length > 2) continue;
      const b = seed(2);
      ids.forEach((id, i) => (b[i + 2] = { id, dock: id === 4 || id === 5 ? 'tree' : 'house' }));
      expect(accepted(2, b)).toBe(ids.length > 0);
      if (ids.length) {
        count++;
        expect(fit(b)).toBe(2);
      }
      expect(accepted(2, [b[0], b[1], b[3], b[2]])).toBe(ids.length > 0);
    }
    expect(count).toBe(10);
    expect(predict(fit(seed(2))!, 4)).toBe('house');
  });
  it('enforces locked examples, uniqueness, fixed L1 identities, capacity and prelabelled shelf', () => {
    for (const level of [1, 2]) {
      const b = seed(level);
      expect(valid(level, b)).toBe(true);
      expect(valid(level, [...b, null])).toBe(false);
      const locked = structuredClone(b);
      locked[0]!.dock = 'house';
      expect(valid(level, locked)).toBe(false);
      const duplicate = structuredClone(b);
      duplicate[2] = { id: 0, dock: 'tree' };
      expect(valid(level, duplicate)).toBe(false);
    }
    const b = seed(1);
    b[2] = { id: 4, dock: 'tree' };
    expect(valid(1, b)).toBe(false);
    const c = seed(2);
    c[2] = { id: 4, dock: 'house' };
    expect(valid(2, c)).toBe(false);
    c[2] = { id: 1, dock: 'tree' };
    expect(valid(2, c)).toBe(false);
  });
  it('shortest help decreases remaining distance from every legal physical D2 state, without replacing fit', () => {
    const l1 = allStates(1),
      l2 = allStates(2);
    expect(l1).toHaveLength(9);
    expect(l2).toHaveLength(21);
    for (const [level, states] of [
      [1, l1],
      [2, l2],
    ] as const)
      for (const board of states) {
        const path = solution(level, board);
        expect(path.length).toBeLessThanOrEqual(2);
        if (!accepted(level, board)) {
          expect(path.length).toBeGreaterThan(0);
          const next = apply(board, path[0]);
          expect(solution(level, next)).toHaveLength(path.length - 1);
          expect(valid(level, next)).toBe(true);
          // BFS depth 1 oracle ensures no extra step where one change suffices.
          if (actions(level, board).some((a) => accepted(level, apply(board, a))))
            expect(path).toHaveLength(1);
        }
        let b = board;
        for (const a of path) b = apply(b, a);
        expect(accepted(level, b)).toBe(true);
      }
  });
});
describe('round accounting and cancellation', () => {
  function intro(r: Round) {
    r.begin('intro');
    r.complete();
  }
  it('free surprise, Test, edits, Undo, Reset and cancelled Check never count; a completed failed Check counts once', () => {
    const r = new Round(2);
    expect(r.edit({ slot: 2, example: { id: 4, dock: 'tree' } })).toBe(false);
    const trace = r.begin('intro');
    expect(trace).toEqual([{ id: 4, actual: 'house', required: 'tree' }]);
    r.stop();
    expect(r.surpriseSeen).toBe(false);
    intro(r);
    for (let i = 0; i < 3; i++) {
      r.begin('test', 4);
      r.complete();
    }
    expect([r.misses, r.hints, r.tests]).toEqual([0, 0, 3]);
    expect(r.rule).toBe(0);
    r.begin('check');
    expect(r.begin('check')).toBeNull();
    expect(r.edit({ slot: 2, example: { id: 4, dock: 'tree' } })).toBe(false);
    r.stop();
    expect(r.complete()).toBeNull();
    expect(r.misses).toBe(0);
    r.begin('check');
    const result = r.complete();
    expect(result?.first).toEqual({ id: 4, actual: 'house', required: 'tree' });
    expect(r.misses).toBe(1);
    expect(r.complete()).toBeNull();
    expect(r.glow).toBeUndefined();
    r.begin('check');
    r.complete();
    expect([r.misses, r.hints]).toEqual([2, 0]);
    expect(r.glow).toBeDefined();
    const useful = r.glow;
    expect(useful).toEqual(solution(2, r.board)[0]);
    r.help();
    expect([r.misses, r.hints, r.rule]).toEqual([2, 1, 2]);
    expect(r.glow).toBeUndefined();
    r.help();
    expect(r.hints).toBe(1);
    r.undo();
    expect(r.rule).toBe(0);
    expect(r.surpriseSeen).toBe(true);
    r.reset();
    expect([r.misses, r.hints, r.failures]).toEqual([2, 1, 2]);
  });
  it('incomplete deliberate checks have no invented route and count once; support terminates and finish is once only', () => {
    const r = new Round(1);
    expect(r.begin('check')?.every((t) => t.actual === null)).toBe(true);
    r.complete();
    expect(r.misses).toBe(1);
    r.help();
    r.help();
    expect([r.hints, r.rule]).toEqual([2, 2]);
    expect(r.finish()).toBeNull();
    r.begin('check');
    r.complete();
    expect(r.qualified).toBe(true);
    r.edit({ slot: 2, example: { id: 5, dock: 'house' } });
    expect(r.qualified).toBe(false);
    r.undo();
    expect(r.qualified).toBe(false);
    r.begin('check');
    r.complete();
    expect(r.finish()).toEqual({ misses: 1, hints: 2 });
    expect(r.finish()).toBeNull();
    expect(r.begin('check')).toBeNull();
  });
  it('destroy abandons pending verdict and rejects further actions', () => {
    const r = new Round(1);
    r.begin('check');
    r.destroy();
    expect(r.complete()).toBeNull();
    expect(r.misses).toBe(0);
    expect(r.reset()).toBe(false);
    expect(r.help()).toBeNull();
  });
});

describe('level 3, Choose the lesson', () => {
  type Card = { id: number; dock: Dock };
  // Independent oracle: the truth table above picks the rule, never the game's own fit().
  const rule = (cards: Card[]) => {
    const errors = expected.map((row) => cards.reduce((n, e) => n + Number(row[e.id] !== e.dock), 0));
    return errors.indexOf(Math.min(...errors));
  };
  const passes = (cards: Card[]) => cards.length > 0 && rule(cards) === 2;
  const sets: Card[][] = [];
  for (let mask = 0; mask < 256; mask++) {
    const ids = PARCELS.filter((p) => (mask >> p.id) & 1).map((p) => p.id);
    if (ids.length > 4) continue;
    for (let labels = 0; labels < 1 << ids.length; labels++)
      sets.push(ids.map((id, i) => ({ id, dock: dock((labels >> i) & 1) })));
  }
  const name = (cards: Card[]) =>
    [...cards]
      .sort((a, b) => a.id - b.id)
      .map((e) => `${e.id}${e.dock[0]}`)
      .join(' ');
  const board = (cards: Card[]): Board => [0, 1, 2, 3].map((i) => (cards[i] ? { ...cards[i] } : null));
  const clean = (cards: Card[]) => cards.every((e) => e.dock === requested(e.id));
  // Distance to the nearest passing lesson over unordered sets: remove, relabel, or insert below four.
  const far = new Map<string, number>(),
    cleanFar = new Map<string, number>();
  for (const [table, goal] of [
    [far, passes],
    [cleanFar, (c: Card[]) => passes(c) && clean(c)],
  ] as const) {
    const byName = new Map(sets.map((c) => [name(c), c]));
    const queue = sets.filter(goal);
    for (const c of queue) table.set(name(c), 0);
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i],
        d = table.get(name(c))!;
      const near: Card[][] = [];
      c.forEach((e, j) => {
        near.push(c.filter((_, k) => k !== j));
        near.push(c.map((o, k) => (k === j ? { id: e.id, dock: e.dock === 'tree' ? 'house' : 'tree' } : o)));
      });
      if (c.length < 4)
        for (const p of PARCELS)
          if (!c.some((e) => e.id === p.id))
            for (const k of [0, 1]) near.push([...c, { id: p.id, dock: dock(k) }]);
      for (const n of near) {
        const key = name(n);
        if (!table.has(key)) {
          table.set(key, d + 1);
          queue.push(byName.get(key)!);
        }
      }
    }
  }
  it('opens school level 3 with four empty slots, the whole shelf and the practice tray', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 5, order: [1, 2, 3, 5] });
    expect(seed(3)).toEqual([null, null, null, null]);
    expect(tray(3)).toEqual([0, 3, 5, 6]);
    expect(tray(3).map(requested)).toEqual(['tree', 'house', 'tree', 'house']);
    expect(shelfIds(3)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(shelfIds(2)).toEqual(SHELF);
    expect(new Round(3).surpriseSeen).toBe(true);
    expect(new Round(7).level).toBe(5);
  });
  it('accepts exactly the 212 lessons that fit the shape rule, in any slots, noisy labels included', () => {
    const counts = [0, 0, 0, 0, 0],
      cleanCounts = [0, 0, 0, 0, 0];
    for (const cards of sets) {
      const b = board(cards);
      expect(accepted(3, b)).toBe(passes(cards));
      // Passing the visible tray and fitting the shape rule are the same thing.
      const r = fit(b);
      expect(accepted(3, b)).toBe(r !== null && tray(3).every((id) => expected[r][id] === requested(id)));
      expect(accepted(3, [...b].reverse())).toBe(passes(cards));
      expect(consistent(b)).toBe(clean(cards));
      if (passes(cards)) {
        counts[cards.length]++;
        if (clean(cards)) cleanCounts[cards.length]++;
      }
    }
    expect(counts).toEqual([0, 0, 16, 48, 148]);
    expect(cleanCounts).toEqual([0, 0, 16, 48, 68]);
    // A lesson with one label against the request still passes: the sorter used shape.
    const noisy: Board = [
      { id: 0, dock: 'tree' },
      { id: 1, dock: 'tree' },
      { id: 2, dock: 'house' },
      { id: 7, dock: 'tree' },
    ];
    expect([fit(noisy), accepted(3, noisy), consistent(noisy)]).toEqual([2, true, false]);
  });
  it('keeps parcels unique within four slots, lets any slot change, and holds a waiting card out of the fit', () => {
    expect(valid(3, [{ id: 0, dock: 'tree' }, { id: 0, dock: 'house' }, null, null])).toBe(false);
    expect(valid(3, [null, null, null, null, null])).toBe(false);
    expect(valid(3, [{ id: 8, dock: 'tree' }, null, null, null])).toBe(false);
    const waiting: Board = [{ id: 0, dock: 'tree' }, { id: 2, dock: 'house' }, { id: 5, dock: null }, null];
    expect(valid(3, waiting)).toBe(true);
    expect(fit(waiting)).toBe(2);
    expect(accepted(3, waiting)).toBe(false);
    expect(solution(3, waiting)).toEqual([{ slot: 2, example: null }]);
    const full: Board = [0, 1, 2, 3].map((id) => ({ id, dock: 'tree' as Dock }));
    expect(actions(3, full).every((a) => a.example === null || a.example.id === full[a.slot]!.id)).toBe(true);
    expect(actions(3, seed(3))).toHaveLength(4 * 16);
    const r = new Round(3);
    expect(r.edit({ slot: 0, example: { id: 0, dock: null } })).toBe(true);
    expect(r.rule).toBeNull();
    expect(r.edit({ slot: 1, example: { id: 0, dock: 'tree' } })).toBe(false);
    expect(r.edit({ slot: 0, example: { id: 0, dock: 'tree' } })).toBe(true);
    expect(r.edit({ slot: 0, example: { id: 0, dock: 'house' } })).toBe(true);
    expect(r.edit({ slot: 0, example: null })).toBe(true);
    expect(r.board).toEqual(seed(3));
  });
  it('Show me takes a shortest path from every lesson, to a request-labelled lesson when one is as near', () => {
    expect(solution(3, seed(3))).toEqual([
      { slot: 0, example: { id: 0, dock: 'tree' } },
      { slot: 1, example: { id: 2, dock: 'house' } },
    ]);
    let deepest = 0;
    for (const cards of sets) {
      const d = far.get(name(cards))!;
      deepest = Math.max(deepest, d);
      // Slot order must not change the distance: try the cards packed left and packed right.
      for (const b of [board(cards), board(cards).reverse()]) {
        const path = solution(3, b);
        expect(path).toHaveLength(d);
        let at = b;
        for (const [i, a] of path.entries()) {
          expect(actions(3, at)).toContainEqual(a);
          at = apply(at, a);
          expect(valid(3, at)).toBe(true);
          expect(solution(3, at)).toHaveLength(d - i - 1);
        }
        if (d) {
          expect(accepted(3, at)).toBe(true);
          if (cleanFar.get(name(cards)) === d) expect(consistent(at)).toBe(true);
        }
      }
    }
    expect(deepest).toBe(4);
  });
  it('counts an empty, a waiting and a failed Check once each, never a Test, and finishes once with help', () => {
    const r = new Round(3);
    expect(r.begin('test', 5)).toEqual([{ id: 5, actual: null, required: 'tree' }]);
    r.complete();
    expect(r.begin('check')?.every((t) => t.actual === null)).toBe(true);
    expect(r.complete()).toEqual({ kind: 'check', ok: false, first: null });
    expect([r.misses, r.hints, r.tests]).toEqual([1, 0, 1]);
    r.edit({ slot: 0, example: { id: 0, dock: 'tree' } });
    r.edit({ slot: 1, example: { id: 4, dock: 'house' } });
    expect(r.rule).toBe(0);
    r.begin('check');
    // Tray order 0, 3, 5, 6: the blue square is the first parcel the color rule sends wrong.
    expect(r.complete()?.first).toEqual({ id: 3, actual: 'tree', required: 'house' });
    expect([r.misses, r.failures]).toEqual([2, 2]);
    expect(r.glow).toEqual(solution(3, r.board)[0]);
    let steps = 0;
    while (r.help()) steps++;
    expect(steps).toBe(r.hints);
    expect(steps).toBeGreaterThan(0);
    expect(r.rule).toBe(2);
    expect(r.help()).toBeNull();
    expect(r.finish()).toBeNull();
    r.begin('check');
    expect(r.complete()?.ok).toBe(true);
    expect(r.finish()).toEqual({ misses: 2, hints: steps });
    expect(r.finish()).toBeNull();
  });
});

describe('level 4, A request it cannot learn (grownup)', () => {
  it('verifies all three fits, all six tray scores, and the two equal best lessons with different misses', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 5, order: [1, 2, 3, 5] }, grownup: { min: 4, max: 5 } });
    expect(tray(4)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(tray(4).map((id) => requested(id, 4))).toEqual([
      'tree',
      'tree',
      'tree',
      'tree',
      'tree',
      'tree',
      'house',
      'house',
    ]);
    // All nine supplied labels agree with the either/or request.
    for (const lesson of LESSONS4) {
      expect(lesson.examples).toHaveLength(3);
      for (const e of lesson.examples) expect(e.dock).toBe(requested(e.id, 4));
    }
    expect(LESSONS4.map((l) => fit(l.examples))).toEqual([4, 0, 2]);
    // All six rules scored against the 8-parcel practice tray: max is 6 of 8.
    expect(RULES.map((_, r) => scoreTray(r, 4))).toEqual([6, 2, 6, 2, 4, 4]);
    expect(maxTrayScore(4)).toBe(6);
    expect(bestLesson4()).toBe(1);
    expect([acceptedLesson4(null), acceptedLesson4(0), acceptedLesson4(1), acceptedLesson4(2)]).toEqual([
      false,
      false,
      true,
      true,
    ]);
    // Divergent parcels per lesson: stamp misses 1,3,5,6; blue misses 4,5 (yellow circles); circle misses 2,3 (blue squares).
    expect(
      LESSONS4.map((l) => tray(4).filter((id) => predict(fit(l.examples)!, id) !== requested(id, 4))),
    ).toEqual([
      [1, 3, 5, 6],
      [4, 5],
      [2, 3],
    ]);
  });

  it('tracks free Tests, cancelled traces, blank/4-of-8 Checks, active glow, Show me, and lesson switching', () => {
    const r = new Round(4);
    expect(r.selectedLesson).toBeNull();
    expect(r.rule).toBeNull();
    expect(r.edit({ slot: 0, example: { id: 0, dock: 'tree' } })).toBe(false);

    // Blank Check counts one miss and prompts.
    expect(r.begin('check')?.[0].actual).toBeNull();
    expect(r.complete()).toEqual({ kind: 'check', ok: false, score: 0, rule: null, first: null });
    expect([r.misses, r.failures]).toEqual([1, 1]);

    // Select stamp lesson (0); cancelled Test discards unfinished count.
    expect(r.selectLesson(0)).toBe(true);
    expect(r.rule).toBe(4);
    r.begin('test');
    r.stop();
    expect(r.testedCounts[0]).toBeNull();
    expect(r.tests).toBe(0);

    // Completed Test records 4 of 8 for free.
    r.begin('test');
    const testRes = r.complete();
    expect(testRes).toEqual({
      kind: 'test',
      ok: false,
      score: 4,
      rule: 4,
      first: { id: 1, actual: 'house', required: 'tree' },
    });
    expect(r.testedCounts[0]).toBe(4);
    expect([r.misses, r.hints]).toEqual([1, 0]);

    // Second failed Check (4 of 8) triggers two-miss glow on lesson 1.
    r.begin('check');
    expect(r.complete()).toEqual({
      kind: 'check',
      ok: false,
      score: 4,
      rule: 4,
      first: { id: 1, actual: 'house', required: 'tree' },
    });
    expect([r.misses, r.failures]).toEqual([2, 2]);
    expect(r.glow4).toEqual({ lesson: 1, check: false });

    // Switching to a best lesson (lesson 2, index 2) moves glow to Check without charging a hint.
    expect(r.selectLesson(2)).toBe(true);
    expect(r.glow4).toEqual({ lesson: null, check: true });
    // Show me at a best lesson is free and points to Check.
    expect(r.help()).toBeNull();
    expect(r.hints).toBe(0);

    // Switching back to lesson 0 moves glow back to lesson 1; Show me selects lesson 1 for 1 hint.
    expect(r.selectLesson(0)).toBe(true);
    expect(r.glow4).toEqual({ lesson: 1, check: false });
    expect(r.help()).not.toBeNull();
    expect([r.selectedLesson, r.hints, r.rule]).toEqual([1, 1, 0]);

    // Check passes with 6 of 8 (first missed parcel is 4: yellow circle sent to house).
    r.begin('check');
    expect(r.complete()).toEqual({
      kind: 'check',
      ok: true,
      score: 6,
      rule: 0,
      first: { id: 4, actual: 'house', required: 'tree' },
    });
    expect(r.qualified).toBe(true);
    // Tapping same lesson keeps pass; changing lesson invalidates it.
    expect(r.selectLesson(1)).toBe(false);
    expect(r.qualified).toBe(true);
    expect(r.selectLesson(2)).toBe(true);
    expect(r.qualified).toBe(false);

    // Check lesson 2 (circle rule) passes with 6 of 8 (misses blue square 2).
    r.begin('check');
    expect(r.complete()).toEqual({
      kind: 'check',
      ok: true,
      score: 6,
      rule: 2,
      first: { id: 2, actual: 'house', required: 'tree' },
    });
    expect(r.finish()).toEqual({ misses: 2, hints: 1 });
    expect(r.finish()).toBeNull();
  });
});
