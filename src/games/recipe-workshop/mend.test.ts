import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  act,
  check,
  doAction,
  emptyBowl,
  FRUITS,
  hintFor,
  INGREDIENTS,
  keyOf,
  makeRound,
  MEND_CASES,
  mendSteps,
  newSlot,
  replayInto,
  restartState,
  roundState,
  serve,
  stepsOf,
  stripFits,
  STRIP_STEP,
  targets,
  TOPPERS,
  undo,
  workshopLayout,
  type Action,
  type MendCase,
  type Request,
  type Slot,
  type Verdict,
} from './logic';

/** Level 4, Mend the bowl (docs/definitions/recipe-workshop-school.md): the five friend's bowls and the history strip. */

const ALL: Action[] = [
  ...INGREDIENTS.map((ing): Action => ({ kind: 'add', ing })),
  { kind: 'mix' },
  ...TOPPERS.map((topper): Action => ({ kind: 'topper', topper })),
];
const clone = (s: Slot): Slot => ({ ...s, bowl: s.bowl, stack: [...s.stack] });

function friendSlot(c: MendCase, r: Request): Slot {
  const s = newSlot(r);
  replayInto(s, mendSteps(c, r.fruit, r.topper!));
  return s;
}

/** The definition's table: what is wrong, the fewest repair (actions and Undo), and the hint walk's length. */
const TABLE: Record<MendCase, { verdict: Verdict['kind']; fewest: number; walk: number }> = {
  A: { verdict: 'missing', fewest: 3, walk: 3 },
  B: { verdict: 'notMixed', fewest: 2, walk: 2 },
  C: { verdict: 'notMixed', fewest: 2, walk: 2 },
  D: { verdict: 'extra', fewest: 5, walk: 5 },
  E: { verdict: 'extra', fewest: 6, walk: 6 },
};

/** Fewest moves (an action or Undo) from a slot to a bowl that passes, by breadth-first search over (bowl, stack). */
function fewest(start: Slot, r: Request): number {
  const key = (s: Slot) => [...s.stack, s.bowl].map(keyOf).join('/');
  let layer = [start];
  const seen = new Set([key(start)]);
  for (let d = 0; d <= 8; d++) {
    if (layer.some((s) => check(s.bowl, r).kind === 'ok')) return d;
    const next: Slot[] = [];
    for (const s of layer) {
      const moves: Slot[] = [];
      for (const a of ALL) {
        const n = clone(s);
        if (doAction(n, a)) moves.push(n);
      }
      const u = clone(s);
      if (undo(u)) moves.push(u);
      for (const n of moves)
        if (!seen.has(key(n))) {
          seen.add(key(n));
          next.push(n);
        }
    }
    layer = next;
  }
  return Infinity;
}

/** Follow the level-3 hint from the bowl's current state; returns the steps taken to a passing bowl. */
function walk(s: Slot, r: Request): number {
  for (let n = 0; n < 30; n++) {
    const h = hintFor(s.bowl, r);
    if (h.kind === 'serve') {
      expect(check(s.bowl, r).kind).toBe('ok');
      return n;
    }
    if (h.kind === 'undo') expect(undo(s)).toBe(true);
    else
      expect(
        doAction(
          s,
          h.kind === 'add'
            ? { kind: 'add', ing: h.ing }
            : h.kind === 'mix'
              ? { kind: 'mix' }
              : { kind: 'topper', topper: h.topper },
        ),
      ).toBe(true);
  }
  throw new Error('the hint walk did not finish');
}

const requests: Request[] = FRUITS.flatMap((fruit) => TOPPERS.map((topper) => ({ fruit, topper })));

describe('the five friend’s bowls', () => {
  it.each(MEND_CASES)('case %s replays to its verdict, fewest repair and hint walk, for all 6 fills', (c) => {
    for (const r of requests) {
      const s = friendSlot(c, r),
        steps = mendSteps(c, r.fruit, r.topper!);
      expect(s.stack.length, 'no repeat on the stack').toBe(steps.length);
      expect(check(s.bowl, r).kind).toBe(TABLE[c].verdict);
      expect(fewest(s, r)).toBe(TABLE[c].fewest);
      expect(walk(friendSlot(c, r), r)).toBe(TABLE[c].walk);
    }
  });

  it('C shows the other topper, and every case starts with a topper on except C', () => {
    const r = { fruit: 'apple' as const, topper: 'leaf' as const };
    expect(friendSlot('C', r).bowl.top).toBe('star');
    for (const c of ['A', 'B', 'D', 'E'] as const) expect(friendSlot(c, r).bowl.top).toBe('leaf');
  });

  it('from every state reachable from each case within six moves, the hint walk reaches a passing bowl', () => {
    for (const c of MEND_CASES) {
      const r: Request = { fruit: 'orange', topper: 'star' };
      let layer = [friendSlot(c, r)];
      const seen = new Set<string>();
      for (let d = 0; d <= 6; d++) {
        const next: Slot[] = [];
        for (const s of layer) {
          const k = [...s.stack, s.bowl].map(keyOf).join('/');
          if (seen.has(k)) continue;
          seen.add(k);
          walk(clone(s), r);
          if (d === 6) continue;
          for (const a of ALL) {
            const n = clone(s);
            if (doAction(n, a)) next.push(n);
          }
          const u = clone(s);
          if (undo(u)) next.push(u);
        }
        layer = next;
      }
      expect(seen.size).toBeGreaterThan(50);
    }
  });

  it('Undo steps back through the friend’s steps to an empty bowl', () => {
    const s = friendSlot('D', { fruit: 'berries', topper: 'star' });
    let n = 0;
    while (undo(s)) n++;
    expect(n).toBe(5);
    expect(keyOf(s.bowl)).toBe(keyOf(emptyBowl()));
  });
});

describe('the history strip', () => {
  it('matches the actions that rebuild the bowl along the stack, after every action and Undo', () => {
    const rng = new Rng(7);
    for (const c of MEND_CASES) {
      const r: Request = { fruit: 'apple', topper: 'star' },
        s = friendSlot(c, r);
      expect(stepsOf(s)).toEqual(mendSteps(c, r.fruit, r.topper!));
      for (let i = 0; i < 300; i++) {
        if (rng.next() < 0.25) undo(s);
        else doAction(s, rng.pick(ALL));
        const steps = stepsOf(s);
        expect(steps.length).toBe(s.stack.length);
        let b = emptyBowl();
        for (const a of steps) b = act(b, a)!;
        expect(keyOf(b)).toBe(keyOf(s.bowl));
      }
    }
  });

  it('fits at least five 56-unit pictures in every view, clear of every target', () => {
    for (const v of [
      computeView(1024, 768),
      computeView(768, 1024),
      computeView(844, 390),
      computeView(390, 844, undefined, true),
    ]) {
      const L = workshopLayout(v, 4)!;
      expect(L, `${v.w}x${v.h}`).not.toBeNull();
      expect(L.strip!.h).toBe(STRIP_STEP);
      expect(stripFits(L.strip!)).toBeGreaterThanOrEqual(5);
      expect(L.toppers).toHaveLength(2);
      expect(L.undo).not.toBeNull();
      for (const b of targets(L))
        expect(
          L.strip!.y >= b.y + b.h ||
            b.y >= L.strip!.y + L.strip!.h ||
            L.strip!.x >= b.x + b.w ||
            b.x >= L.strip!.x + L.strip!.w,
        ).toBe(true);
    }
    expect(workshopLayout(computeView(1024, 768), 2)!.strip).toBeNull();
  });
});

describe('level 4 rounds', () => {
  it('open on case A with berries, the star and the duck, then seed within the 30 and never repeat the last case', () => {
    const first = makeRound(4, new Rng(1), true);
    expect(first.round.mend).toBe('A');
    expect(first.round.friend).toBe('duck');
    expect(first.requests).toEqual([{ fruit: 'berries', topper: 'star' }]);
    expect(first.round.toppers).toEqual(['star', 'leaf']);
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed++) {
      const last = MEND_CASES[seed % 5];
      const m = makeRound(4, new Rng(seed), false, last);
      const r = m.requests[0]!;
      expect(m.round.mend).not.toBe(last);
      expect(m.round.pots).toEqual([r.fruit, 'base']);
      expect(m.round.history).toEqual(mendSteps(m.round.mend!, r.fruit, r.topper!));
      seen.add(`${m.round.mend}/${r.fruit}/${r.topper}`);
    }
    expect(seen.size).toBe(30);
  });

  it('start on the friend’s bowl; restarting puts it back and keeps the misses', () => {
    const { round, requests: rq } = makeRound(4, new Rng(3), true);
    const st = roundState(4, rq, round.history);
    expect(stepsOf(st.slots[0])).toEqual(round.history);
    expect(serve(st, 0)).toMatchObject({ kind: 'miss', verdict: { kind: 'missing', ing: 'berries' } });
    expect(serve(st, 0)).toMatchObject({ kind: 'miss', newHint: true });
    undo(st.slots[0]);
    restartState(st, round.history);
    expect(stepsOf(st.slots[0])).toEqual(round.history);
    expect(st.misses).toBe(2);
    expect(st.hints).toBe(1);
  });
});
