import { describe, expect, it } from 'vitest';
import { firstLevel, rangeFor, stepLevel } from '../../progress/difficulty';
import {
  CARDS5,
  LEVELS,
  LOCKED5,
  Round,
  SHELF5,
  TARGET5,
  accepted,
  actions,
  apply,
  disagreements,
  fit,
  requested,
  routes5,
  seed,
  shelfIds,
  solution,
  telling5,
  tray,
  valid,
  type Board,
  type Dock,
} from './logic';

/** Run a whole Test or Check, showing each parcel as the screen does. */
function run(r: Round, kind: 'test' | 'check', id?: number) {
  const traces = r.begin(kind, id)!;
  // As on screen, a Check with no routes shows only its first parcel.
  for (const t of kind === 'check' && traces[0].actual === null ? traces.slice(0, 1) : traces) r.shown(t.id);
  return { traces, result: r.complete()! };
}
const add = (r: Round, id: number, dock: Dock) => r.edit({ slot: 2, example: { id, dock } });

describe('Example Express level 5, Sorter Inspector', () => {
  it('keeps the shape request, all eight parcels in the Check and the six untrained parcels on the shelf', () => {
    expect(tray(5)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(shelfIds(5)).toEqual([1, 2, 3, 4, 5, 7]);
    for (let id = 0; id < 8; id++) expect(requested(id, 5)).toBe(requested(id, 1));
    expect(seed(5)).toEqual([...LOCKED5, null]);
  });

  it('fits the locked examples with disagreements 0, 2, 0, 2, 1, 1, blue selected and blue and circle tied', () => {
    expect(disagreements(seed(5))).toEqual([0, 2, 0, 2, 1, 1]);
    expect(fit(seed(5))).toBe(0);
    expect(CARDS5).toEqual([0, TARGET5]);
  });

  it('matches the six-row Test table', () => {
    const table: Record<number, [Dock, Dock, Dock, boolean]> = {
      1: ['tree', 'tree', 'tree', false],
      2: ['tree', 'house', 'house', true],
      3: ['tree', 'house', 'house', true],
      4: ['house', 'tree', 'tree', true],
      5: ['house', 'tree', 'tree', true],
      7: ['house', 'house', 'house', false],
    };
    for (const id of SHELF5) {
      const [blue, circle, req, tells] = table[id];
      expect([...routes5(id), requested(id, 5), telling5(id)]).toEqual([blue, circle, req, tells]);
    }
  });

  it('accepts exactly the four telling parcels on their requested docks out of all twelve additions', () => {
    const ok: string[] = [];
    for (const id of SHELF5)
      for (const dock of ['tree', 'house'] as const) {
        const b: Board = [...seed(5).slice(0, 2), { id, dock }];
        expect(valid(5, b)).toBe(true);
        const counts = disagreements(b);
        if (accepted(5, b)) {
          ok.push(`${id}${dock}`);
          expect([counts[0], counts[2]]).toEqual([1, 0]);
        } else expect(fit(b)).toBe(0);
      }
    expect(ok).toEqual(['2house', '3house', '4tree', '5tree']);
    // 1 → House ties blue, circle and leaf at one each; blue stays first.
    const one = disagreements([...seed(5).slice(0, 2), { id: 1, dock: 'house' }]);
    expect([one[0], one[2], one[4]]).toEqual([1, 1, 1]);
  });

  it('rejects boards that move the locked examples, repeat a parcel or use one off the shelf', () => {
    expect(valid(5, [{ id: 0, dock: 'house' }, LOCKED5[1], null])).toBe(false);
    expect(valid(5, [...LOCKED5, { id: 0, dock: 'tree' }])).toBe(false);
    expect(valid(5, [...LOCKED5, { id: 6, dock: 'house' }])).toBe(false);
    expect(valid(5, [...LOCKED5, null, null])).toBe(false);
    expect(valid(5, [...LOCKED5, { id: 3, dock: null }])).toBe(true);
    for (const a of actions(5, [...LOCKED5, { id: 3, dock: null }])) expect(a.slot).toBe(2);
  });

  it('solves every legal board in one change of the third slot', () => {
    const boards: Board[] = [seed(5)];
    for (const id of SHELF5)
      for (const dock of ['tree', 'house', null] as const)
        boards.push([...seed(5).slice(0, 2), { id, dock }]);
    for (const b of boards) {
      const path = solution(5, b);
      expect(path.length).toBe(accepted(5, b) ? 0 : 1);
      if (path.length) expect(accepted(5, apply(b, path[0]))).toBe(true);
    }
  });

  it('runs a Test as both cards side by side; only a telling parcel opens the third slot; Tests are free', () => {
    const r = new Round(5);
    expect(add(r, 2, 'house')).toBe(false);
    const [t] = run(r, 'test', 1).traces;
    expect(t.routes).toEqual(['tree', 'tree']);
    expect(r.stepTwo).toBe(false);
    expect(run(r, 'test', 7).result).toMatchObject({ opened: false, telling: false });
    expect(run(r, 'test', 4).result).toMatchObject({ opened: true, telling: true });
    expect(run(r, 'test', 4).result).toMatchObject({ opened: false });
    expect(r.tested.map((x) => x.id)).toEqual([1, 7, 4]);
    expect([r.misses, r.hints, r.tests]).toEqual([0, 0, 4]);
    expect(r.begin('test', 0)).toBeNull();
  });

  it('marks fresh parcels on both definition paths, then "all checked" after a completed Check', () => {
    const short = new Round(5);
    run(short, 'test', 2);
    add(short, 2, 'house');
    let { traces, result } = run(short, 'check');
    expect(traces.filter((t) => t.fresh).map((t) => t.id)).toEqual([1, 3, 4, 5, 7]);
    expect(result).toMatchObject({ ok: true, fresh: 5 });
    ({ traces, result } = run(short, 'check'));
    expect(result).toMatchObject({ ok: true, fresh: 0 });

    const other = new Round(5);
    run(other, 'test', 2);
    add(other, 3, 'house');
    expect(
      run(other, 'check')
        .traces.filter((t) => t.fresh)
        .map((t) => t.id),
    ).toEqual([1, 4, 5, 7]);

    const ghost = new Round(5);
    run(ghost, 'test', 1);
    run(ghost, 'test', 4);
    add(ghost, 4, 'tree');
    expect(
      run(ghost, 'check')
        .traces.filter((t) => t.fresh)
        .map((t) => t.id),
    ).toEqual([2, 3, 5, 7]);
  });

  it('a cancelled Check keeps only the parcels it showed as practice', () => {
    const r = new Round(5);
    const traces = r.begin('check')!;
    r.shown(traces[0].id);
    r.shown(traces[1].id);
    r.stop();
    expect([...r.practice].sort()).toEqual([0, 1, 6]);
    expect(r.misses).toBe(0);
  });

  it('counts each failed Check once, points at the blue square with a leaf, then glows and helps', () => {
    const r = new Round(5);
    const first = run(r, 'check').result;
    expect(first).toMatchObject({ ok: false, rule: 0, first: { id: 2, actual: 'tree', required: 'house' } });
    expect(r.glow5).toBeNull();
    run(r, 'check');
    expect(r.misses).toBe(2);
    expect(r.glow5).toEqual({ kind: 'test', id: 2 });
    // Step 1's Show me is a Test of the blue square, which the screen runs and charges.
    expect(r.help()).toBeNull();
    run(r, 'test', 2);
    r.helped();
    expect(r.glow5).toEqual({ kind: 'card', id: 2 });
    add(r, 7, 'tree');
    expect(r.glow5).toEqual({ kind: 'slot' });
    add(r, 3, 'tree');
    expect(r.glow5).toEqual({ kind: 'dock', dock: 'house' });
    expect(r.help()).toEqual(Round.HELP5);
    expect(r.board[2]).toEqual({ id: 2, dock: 'house' });
    expect(r.glow5).toEqual({ kind: 'check' });
    expect(r.help()).toBeNull();
    expect(r.hints).toBe(2);
    expect(r.finish()).toBeNull();
    expect(run(r, 'check').result.ok).toBe(true);
    expect(r.finish()).toEqual({ misses: 2, hints: 2 });
    expect(r.finish()).toBeNull();
  });

  it('reaches a passing state within two help actions from every legal state', () => {
    const states: Round[] = [];
    const fresh = new Round(5);
    states.push(fresh);
    for (const id of SHELF5)
      for (const dock of ['tree', 'house', null] as const) {
        const r = new Round(5);
        run(r, 'test', 2);
        r.edit({ slot: 2, example: { id, dock } });
        states.push(r);
      }
    for (const r of states) {
      let steps = 0;
      while (r.next5?.kind !== 'check' && steps < 3) {
        if (!r.stepTwo) {
          run(r, 'test', (r.next5 as { id: number }).id);
          r.helped();
        } else expect(r.help()).not.toBeNull();
        steps++;
      }
      expect(steps).toBeLessThanOrEqual(2);
      expect(accepted(5, r.board)).toBe(true);
    }
  });

  it('Reset restores the locked examples and keeps step 2, practice marks and counters; edits withdraw a pass', () => {
    const r = new Round(5);
    run(r, 'check');
    run(r, 'test', 5);
    add(r, 5, 'tree');
    run(r, 'check');
    expect(r.qualified).toBe(true);
    add(r, 5, 'house');
    expect(r.qualified).toBe(false);
    expect(r.reset()).toBe(true);
    expect(r.board).toEqual(seed(5));
    expect([r.stepTwo, r.misses, r.practice.size]).toEqual([true, 1, 8]);
  });

  it('a Check with the third example still waiting for its dock fails with no routes', () => {
    const r = new Round(5);
    run(r, 'test', 3);
    r.edit({ slot: 2, example: { id: 3, dock: null } });
    const { traces, result } = run(r, 'check');
    expect(traces.every((t) => t.actual === null)).toBe(true);
    expect(result).toMatchObject({ ok: false, first: null });
    expect(r.misses).toBe(1);
    // The screen shows only the waiting example's line, so the tray stays fresh for the next Check.
    r.edit({ slot: 2, example: { id: 3, dock: 'house' } });
    expect(run(r, 'check').result).toMatchObject({ ok: true, fresh: 5 });
  });

  it('ladders school 1, 2, 3, 5 and grown-up 4–5; a saved school 4 lands on 3', () => {
    const school = rangeFor(LEVELS, 'school'),
      grownup = rangeFor(LEVELS, 'grownup');
    expect(stepLevel(3, 1, school)).toBe(5);
    expect(stepLevel(5, -1, school)).toBe(3);
    expect(stepLevel(4, 0, school)).toBe(3);
    expect(firstLevel(grownup)).toBe(4);
    expect(stepLevel(4, 1, grownup)).toBe(5);
  });
});
