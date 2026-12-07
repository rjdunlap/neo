import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { journeyLayout, type Box } from './layout';
import {
  HEIGHT,
  LEVELS,
  MOVES,
  PLACES,
  TREE_MOVES,
  TREE_PLACES,
  TREE_STARTS,
  canFinish,
  enough,
  here,
  hintFor,
  lawful,
  makeRound,
  maxCards,
  movesAt,
  offer,
  planFor,
  step,
  throughTree,
  treeDistance,
  type Choice,
  type Journey,
  type Place,
} from './logic';

/** Level 6, Through a tree (docs/definitions/drops-journey-6.md): the definition's rule tests 1–7. */

const go = (j: Journey, to: Place | 'stay'): Journey => {
  const c: Choice =
    to === 'stay' ? { kind: 'stay' } : { kind: 'move', ...movesAt(here(j), 6).find((m) => m.to === to)! };
  const r = step(j, c);
  if ('wrong' in r) throw new Error('wrong');
  return r.journey;
};
const trip = (start: Place, ...to: (Place | 'stay')[]): Journey =>
  to.reduce((j, p) => go(j, p), { start, stops: [] } as Journey);

describe('level 6: the tree only at level 6', () => {
  it('levels 1–5 offer no tree card and no tree move, over 300 seeds per level', () => {
    for (const level of [1, 2, 3, 4, 5])
      for (const from of PLACES)
        for (let seed = 1; seed <= 300; seed++)
          for (const c of offer(level, from, new Rng(seed), seed === 1)) {
            if (c.kind !== 'stay') expect(c.to).not.toBe('tree');
            if (c.kind === 'move') expect(['uptake', 'transpire']).not.toContain(c.process);
          }
    for (const from of TREE_PLACES) expect(MOVES[from].some((m) => m.to === 'tree')).toBe(false);
    expect(MOVES.tree).toEqual([]);
  });

  it('the tree moves are exactly the two; the extended gravity rule holds with ground → tree its only plant move', () => {
    expect(TREE_MOVES).toEqual({
      ground: [{ to: 'tree', process: 'uptake', driver: 'plant' }],
      tree: [{ to: 'cloud', process: 'transpire', driver: 'warm' }],
    });
    const plant: string[] = [];
    for (const from of TREE_PLACES)
      for (const m of movesAt(from, 6)) {
        if (m.driver === 'down') expect(HEIGHT[m.to], `${from}→${m.to}`).toBeLessThan(HEIGHT[from]);
        if (HEIGHT[m.to] > HEIGHT[from]) {
          if (m.driver === 'plant') plant.push(`${from}→${m.to}`);
          else {
            expect(m.driver, `${from}→${m.to}`).toBe('warm');
            expect(m.to).toBe('cloud');
          }
        }
        if (m.driver === 'plant') expect(`${from}→${m.to}`).toBe('ground→tree');
      }
    expect(plant).toEqual(['ground→tree']);
  });
});

describe('level 6: cards, starts and the hint', () => {
  it('from every place at least two lawful cards, never a can’t-go card, at most five, and a finish reachable', () => {
    for (const from of TREE_PLACES) {
      const cards = offer(6, from, new Rng(1));
      expect(cards).toEqual(lawful(6, from));
      expect(cards.length).toBeGreaterThanOrEqual(2);
      expect(cards.length).toBeLessThanOrEqual(maxCards(6));
      expect(cards.some((c) => c.kind === 'cant')).toBe(false);
      expect(treeDistance(from, false)).toBeLessThan(Infinity);
    }
    expect(offer(6, 'ground', new Rng(1)).map((c) => (c.kind === 'move' ? c.to : c.kind))).toEqual([
      'river',
      'tree',
      'stay',
    ]);
    expect(offer(6, 'tree', new Rng(1)).map((c) => (c.kind === 'move' ? c.to : c.kind))).toEqual([
      'cloud',
      'stay',
    ]);
  });

  it('the first round starts in the sea, seeded starts come from the list, each four moves from a finish', () => {
    expect(makeRound(6, new Rng(5), true)).toEqual({ level: 6, start: 'sea', goal: 'tree' });
    const seen = new Set<Place>();
    for (let s = 1; s <= 200; s++) {
      const r = makeRound(6, new Rng(s), false);
      expect(TREE_STARTS).toContain(r.start);
      seen.add(r.start);
    }
    expect([...seen].sort()).toEqual([...TREE_STARTS].sort());
    for (const start of TREE_STARTS) expect(treeDistance(start, false)).toBe(4);
  });

  it('following the hint from every (place, been through) state finishes in the shortest number of moves', () => {
    const round = makeRound(6, new Rng(1), true);
    for (const start of TREE_PLACES) {
      let j: Journey = { start, stops: [] };
      const want = treeDistance(start, false);
      for (let k = 0; k < want; k++) {
        const cards = offer(6, here(j), new Rng(k));
        const c = cards[hintFor(round, here(j), cards, new Set(), throughTree(j))];
        expect(c.kind).toBe('move');
        const r = step(j, c);
        if ('wrong' in r) throw new Error('wrong');
        j = r.journey;
      }
      expect(throughTree(j), start).toBe(true);
      expect(canFinish(round, j)).toBe(true);
    }
  });

  it('finishes only once the drop has left the tree through its leaves; staying in the tree does not', () => {
    const round = makeRound(6, new Rng(1), true);
    let j = trip('sea', 'cloud', 'ground', 'tree');
    expect(canFinish(round, j)).toBe(false);
    j = go(j, 'stay');
    expect(canFinish(round, j)).toBe(false);
    j = go(j, 'cloud');
    expect(j.stops[j.stops.length - 1].via).toBe('transpire');
    expect(canFinish(round, j)).toBe(true);
    // A detour later is never a mistake and never undoes the finish.
    j = go(go(j, 'sea'), 'cloud');
    expect(canFinish(round, j)).toBe(true);
    // A trip that never enters the tree never finishes, however long.
    expect(canFinish(round, trip('sea', 'cloud', 'ground', 'river', 'cloud', 'snow', 'cloud', 'sea'))).toBe(
      false,
    );
  });

  it('the leaf glows six moves after the finish, not before', () => {
    const round = makeRound(6, new Rng(1), true);
    let j = trip('sea', 'cloud', 'ground', 'tree', 'cloud');
    for (const p of ['sea', 'cloud', 'river', 'cloud', 'snow'] as const) {
      j = go(j, p);
      expect(enough(round, j)).toBe(false);
    }
    expect(enough(round, go(j, 'stay'))).toBe(false);
    expect(enough(round, go(j, 'cloud'))).toBe(true);
  });

  it('school reaches level 6 after level 5; nothing else moves', () => {
    expect(LEVELS).toEqual({
      preschool: { min: 1, max: 1 },
      prek: { min: 1, max: 2 },
      school: { min: 2, max: 6 },
    });
    expect(planFor(6).level).toBe(6);
    expect(planFor(5).level).toBe(4);
    expect(planFor(4).level).toBe(4);
  });
});

describe('level 6 layout', () => {
  const overlap = (a: Box, b: Box) =>
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
  const inside = (b: Box, v: { w: number; h: number }) =>
    b.x - b.w / 2 >= 0 && b.y - b.h / 2 >= 0 && b.x + b.w / 2 <= v.w && b.y + b.h / 2 <= v.h;
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
    upright390: computeView(390, 844, NO_INSETS, true),
    ...UPRIGHT_VIEWS,
    short: computeView(375, 601, NO_INSETS, true),
  };
  for (const [name, v] of Object.entries(views))
    it(`${name}: six rings apart and inside, clear of every target, which stay big`, () => {
      const l = journeyLayout(v, maxCards(6), false, true)!;
      expect(l).not.toBeNull();
      expect(l.withTree).toBe(true);
      for (const n of [2, 3]) {
        const cards = journeyLayout(v, n)!.cards;
        for (const c of cards) {
          expect(c.w).toBeGreaterThanOrEqual(150);
          expect(c.h).toBeGreaterThanOrEqual(130);
        }
      }
      const targets = [...l.cards, l.book, l.leaf];
      if (v.upright)
        expect(
          uprightProblems(v, [
            ...l.cards.map((c, i): Target => ({ what: `card ${i}`, ...c })),
            { what: 'book', ...l.book },
            { what: 'leaf', ...l.leaf },
          ]),
        ).toEqual([]);
      for (const p of TREE_PLACES) {
        const ring = l.places[p];
        expect(ring.w).toBeGreaterThanOrEqual(100);
        expect(inside(ring, v), p).toBe(true);
        for (const t of targets) expect(overlap(ring, t), p).toBe(false);
        for (const q of TREE_PLACES) if (q !== p) expect(overlap(ring, l.places[q]), `${p}/${q}`).toBe(false);
        if (v.upright)
          expect(
            uprightProblems(v, [{ what: p, ...ring }]).filter((x) => x.includes('Home')),
            p,
          ).toEqual([]);
      }
      // The tree's roots and soil stay on the land, above the cards and the row.
      const t = l.places.tree;
      expect(t.y + 112 + 62).toBeLessThanOrEqual(l.land.y + l.land.h / 2 + 1e-6);
    });
});
