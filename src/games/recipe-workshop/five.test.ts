import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  act,
  bandsOf,
  check,
  doAction,
  emptyBowl,
  fivePairs,
  hintFor,
  keyOf,
  makeRound,
  newSlot,
  pairKey,
  picturePots,
  roundState,
  serve,
  undo,
  type Action,
  type Bowl,
  type Ingredient,
  type Picture,
  type Request,
  type Slot,
} from './logic';

/** Level 5, Same ingredients, different result (docs/definitions/recipe-workshop-school.md): judging, hints and rounds. */

const PAIRS = fivePairs();
const PICTURES: Picture[] = [...new Map(PAIRS.flat().map((p) => [JSON.stringify(p.bands), p])).values()];
const pick = (key: string) => PICTURES.find((p) => pairKey([p]) === key)!;
const S = pick('base+berries+orange'),
  Y = pick('berries|base|orange'),
  H = pick('berries+orange|base');
const add = (ing: Ingredient): Action => ({ kind: 'add', ing });
const MIX: Action = { kind: 'mix' };
const req = (picture: Picture): Request => ({ fruit: 'berries', picture });
function bowlOf(actions: Action[]): Bowl {
  let b = emptyBowl();
  for (const a of actions) b = act(b, a) ?? b;
  return b;
}

/** Every bowl reachable from empty with the three pots and the spoon (the level has no topper tray). */
function reachable(pots: Ingredient[]): Bowl[] {
  const moves: Action[] = [...pots.map(add), MIX];
  const seen = new Map([[keyOf(emptyBowl()), emptyBowl()]]);
  let frontier = [emptyBowl()];
  while (frontier.length) {
    const next: Bowl[] = [];
    for (const b of frontier)
      for (const a of moves) {
        const n = act(b, a);
        if (n && !seen.has(keyOf(n))) {
          seen.set(keyOf(n), n);
          next.push(n);
        }
      }
    frontier = next;
  }
  return [...seen.values()];
}

describe('level 5 rounds', () => {
  it('pairs two different shapes over the same three pots, 81 in all', () => {
    expect(PAIRS).toHaveLength(81);
    expect(new Set(PAIRS.map(pairKey)).size).toBe(81);
    for (const [a, b] of PAIRS) {
      expect(a.shape).not.toBe(b.shape);
      expect([...picturePots(a)].sort()).toEqual([...picturePots(b)].sort());
      for (const p of [a, b]) {
        expect(new Set(picturePots(p)).size).toBe(3);
        expect(picturePots(p)).toContain('base');
        p.bands.slice(1).forEach((band) => expect(band).toHaveLength(1));
      }
    }
    const count = (x: string, y: string) => PAIRS.filter(([a, b]) => a.shape === x && b.shape === y).length;
    expect([count('S', 'Y'), count('S', 'H'), count('Y', 'H')]).toEqual([18, 9, 54]);
  });

  it('opens on the authored round: berries, base and orange, stirred on the left and striped on the right', () => {
    const { round, requests } = makeRound(5, new Rng(1), true);
    expect(round.pots).toEqual(['berries', 'base', 'orange']);
    expect(round.toppers).toEqual([]);
    expect(requests.map((r) => r!.picture!.bands)).toEqual([S.bands, Y.bands]);
  });

  it('seeds rounds from the 81, with the counter holding exactly their pots, and never repeats the last pair', () => {
    const rng = new Rng(7);
    let last: string | null = null;
    for (let t = 0; t < 300; t++) {
      const { round, requests } = makeRound(5, rng, false, null, last);
      const pics = requests.map((r) => r!.picture!);
      const key = pairKey(pics),
        back = pairKey([...pics].reverse());
      expect(PAIRS.some((p) => pairKey(p) === key || pairKey(p) === back)).toBe(true);
      expect(key === last || back === last).toBe(false);
      expect([...round.pots].sort()).toEqual([...picturePots(pics[0])].sort());
      expect(round.friend).not.toBeNull();
      last = key;
    }
  });
});

describe('level 5 judging', () => {
  it('matches the probe: 359 bowls within five actions, 18 sequences make S, 2 make Y and 4 make H', () => {
    const pots: Ingredient[] = ['berries', 'base', 'orange'];
    const moves: Action[] = [...pots.map(add), MIX];
    const states = new Set<string>();
    const making = { S: 0, Y: 0, H: 0 };
    const walk = (b: Bowl, depth: number, last: boolean) => {
      states.add(keyOf(b));
      // A sequence counts once, where it first makes the picture (harmless mixes after it are the same bowl).
      if (last) {
        if (check(b, req(S)).kind === 'ok') making.S++;
        if (check(b, req(Y)).kind === 'ok') making.Y++;
        if (check(b, req(H)).kind === 'ok') making.H++;
      }
      if (depth === 5) return;
      for (const a of moves) {
        const n = act(b, a);
        if (n) walk(n, depth + 1, true);
      }
    };
    walk(emptyBowl(), 0, false);
    expect(states.size).toBe(359);
    expect(making).toEqual({ S: 18, Y: 2, H: 4 });
  });

  it('gives every reachable bowl one verdict, ok exactly when its bands are the picture', () => {
    for (const p of PICTURES) {
      const pots = picturePots(p);
      for (const b of reachable(pots)) {
        const v = check(b, req(p));
        const same =
          bandsOf(b)
            .map((x) => [...x].sort().join('+'))
            .join('|') === p.bands.map((x) => [...x].sort().join('+')).join('|');
        expect(v.kind === 'ok').toBe(same && b.top === null);
      }
    }
  });

  it('counts a one-portion blend as a layer, takes S in any order, Y only in its order and H either way at the bottom', () => {
    expect(check(bowlOf([add('berries'), MIX, add('base'), add('orange')]), req(Y)).kind).toBe('ok');
    const orders: Ingredient[][] = [
      ['berries', 'base', 'orange'],
      ['berries', 'orange', 'base'],
      ['base', 'berries', 'orange'],
      ['base', 'orange', 'berries'],
      ['orange', 'berries', 'base'],
      ['orange', 'base', 'berries'],
    ];
    for (const o of orders) {
      expect(check(bowlOf([...o.map(add), MIX]), req(S)).kind).toBe('ok');
      expect(check(bowlOf(o.map(add)), req(Y)).kind).toBe(
        o.join() === 'berries,base,orange' ? 'ok' : 'order',
      );
    }
    expect(check(bowlOf([add('berries'), add('orange'), MIX, add('base')]), req(H)).kind).toBe('ok');
    expect(check(bowlOf([add('orange'), add('berries'), MIX, add('base')]), req(H)).kind).toBe('ok');
  });

  it('names what differs: stirred, not mixed yet, mix first, order', () => {
    expect(check(bowlOf([add('berries'), add('base'), add('orange'), MIX]), req(Y)).kind).toBe('stirred');
    expect(check(bowlOf([add('berries'), add('base'), add('orange'), MIX]), req(H)).kind).toBe('stirred');
    expect(check(bowlOf([add('berries'), add('base'), add('orange')]), req(S)).kind).toBe('notMixed');
    expect(check(bowlOf([add('berries'), add('orange'), add('base')]), req(H)).kind).toBe('mixFirst');
    expect(check(bowlOf([add('base'), add('berries'), add('orange')]), req(Y)).kind).toBe('order');
    expect(check(bowlOf([add('berries'), add('berries')]), req(Y))).toEqual({
      kind: 'extra',
      ing: 'berries',
    });
    expect(check(bowlOf([add('berries'), add('base')]), req(S))).toEqual({ kind: 'missing', ing: 'orange' });
  });
});

describe('level 5 hints', () => {
  it('lead from every reachable bowl, Undo included, to the picture; from empty in at most four steps', () => {
    for (const p of PICTURES) {
      const r = req(p);
      for (const start of reachable(picturePots(p))) {
        // The slot's stack is a real path to the start (Undo walks back along it).
        const s: Slot = newSlot(r);
        const path = pathTo(start, picturePots(p));
        for (const a of path) doAction(s, a);
        expect(keyOf(s.bowl)).toBe(keyOf(start));
        let steps = 0;
        for (; steps < 12; steps++) {
          const h = hintFor(s.bowl, r);
          if (h.kind === 'serve') break;
          if (h.kind === 'undo') expect(undo(s)).toBe(true);
          else expect(doAction(s, h.kind === 'mix' ? MIX : add((h as { ing: Ingredient }).ing))).toBe(true);
        }
        expect(check(s.bowl, r).kind, `${pairKey([p])} from ${keyOf(start)}`).toBe('ok');
        if (path.length === 0) expect(steps).toBeLessThanOrEqual(4);
      }
    }
  });

  it('hints Undo on a stirred, mix-first or out-of-order bowl', () => {
    for (const [acts, p] of [
      [[add('berries'), add('base'), add('orange'), MIX], Y],
      [[add('berries'), add('orange'), add('base')], H],
      [[add('base'), add('berries'), add('orange')], Y],
    ] as const)
      expect(hintFor(bowlOf([...acts]), req(p)).kind).toBe('undo');
  });
});

describe('level 5 accounting', () => {
  it('serves each bowl on its own, counting only a failed Serve, and finishes when both are served', () => {
    const { requests } = makeRound(5, new Rng(1), true);
    const s = roundState(5, requests);
    for (const a of [add('berries'), add('base'), add('orange')]) doAction(s.slots[1], a);
    expect(serve(s, 0).kind).toBe('empty');
    for (const a of [add('base'), add('orange')]) doAction(s.slots[0], a);
    expect(serve(s, 0)).toMatchObject({ kind: 'miss', verdict: { kind: 'missing', ing: 'berries' } });
    expect(serve(s, 1).kind).toBe('served');
    expect(s.done).toBe(false);
    for (const a of [add('berries'), MIX]) doAction(s.slots[0], a);
    expect(serve(s, 0).kind).toBe('served');
    expect(s.done).toBe(true);
    expect([s.misses, s.hints]).toEqual([1, 0]);
  });
});

/** Shortest add/mix path from empty to a bowl. */
function pathTo(target: Bowl, pots: Ingredient[]): Action[] {
  const moves: Action[] = [...pots.map(add), MIX];
  const k = keyOf(target);
  let frontier: [Bowl, Action[]][] = [[emptyBowl(), []]];
  const seen = new Set([keyOf(emptyBowl())]);
  while (frontier.length) {
    const next: [Bowl, Action[]][] = [];
    for (const [b, path] of frontier) {
      if (keyOf(b) === k) return path;
      for (const a of moves) {
        const n = act(b, a);
        if (n && !seen.has(keyOf(n))) {
          seen.add(keyOf(n));
          next.push([n, [...path, a]]);
        }
      }
    }
    frontier = next;
  }
  throw new Error('unreachable');
}
