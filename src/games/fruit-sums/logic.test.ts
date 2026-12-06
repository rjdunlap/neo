import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, type View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { levelsInOrder } from '../../progress/difficulty';
import {
  BASKET_H,
  BASKET_SCALE,
  BASKET_W,
  DROP_GAP,
  DROP_TIME,
  CHAIN_TREES,
  LEVELS,
  LOOKS,
  canMake,
  chainGlow,
  chainStep,
  fairTree,
  joinOf,
  joined,
  joins,
  PLANS,
  PLUS3,
  SLOT,
  TILE,
  WAYS_PER_ROUND,
  basketSpot,
  choosesSign,
  dropStep,
  hintGlow,
  hintGlow3,
  keyOp,
  hintTriple,
  hintWay,
  judge,
  judge3,
  layoutFor,
  makeRound,
  made,
  planFor,
  shapeFor,
  solutions,
  stickerNumber,
  takenWays,
  tripleKey,
  triples,
  wayKey,
  waysNeeded,
  type HintGlow,
  type Op,
} from './logic';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);

describe('Fruit Sums rounds', () => {
  for (let level = 1; level <= PLANS.length; level++) {
    const plan = planFor(level);
    it(`level ${level}: every tray can be finished in two different ways, inside the level's numbers`, () => {
      for (const seed of SEEDS) {
        const { target, tray } = makeRound(level, new Rng(seed));
        expect(target).toBeGreaterThanOrEqual(plan.target[0]);
        expect(target).toBeLessThanOrEqual(plan.target[1]);
        expect(tray).toHaveLength(plan.tiles);
        for (const v of tray) {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(plan.maxTile);
        }
        if (plan.three || plan.chain) continue; // three-fruit and joining trees have their own tests below
        const ways = solutions(tray, plan.ops, target);
        expect(ways.length).toBeGreaterThanOrEqual(WAYS_PER_ROUND);
        expect(new Set(ways.map((w) => wayKey(tray[w.a], w.op, tray[w.b]))).size).toBe(ways.length);
        for (const w of ways) expect(made(tray[w.a], w.op, tray[w.b])).toBe(target);
      }
    });
  }

  it('level 3 trays can always be done with a plus and with a take away', () => {
    for (const seed of SEEDS) {
      const { target, tray } = makeRound(3, new Rng(seed));
      const ops = new Set(solutions(tray, planFor(3).ops, target).map((w) => w.op));
      expect(ops).toEqual(new Set(['plus', 'minus']));
    }
  });

  it('levels 1, 2, 4, 5 and 6 add only, and the sign is a choice only at level 3', () => {
    for (const level of [1, 2, 4, 5, 6]) expect(planFor(level).ops).toEqual(['plus']);
    expect([1, 2, 3, 4, 5, 6].map(choosesSign)).toEqual([false, false, true, false, false, false]);
  });

  it('level 4: the sign holds a sum of two fruit up to 9, and at least two other ways make the same', () => {
    const plan = planFor(4);
    expect(plan.signPair).toBe(true);
    for (const seed of SEEDS) {
      const round = makeRound(4, new Rng(seed));
      const { target, tray, sign } = round;
      expect(sign).toBeDefined();
      const [p, q] = sign!;
      expect(p + q).toBe(target);
      for (const v of [p, q]) {
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(9);
      }
      expect(target).toBeGreaterThanOrEqual(6);
      expect(target).toBeLessThanOrEqual(14);
      const signKey = wayKey(p, 'plus', q);
      const others = solutions(tray, plan.ops, target).filter(
        (w) => wayKey(tray[w.a], w.op, tray[w.b]) !== signKey,
      );
      expect(others.length).toBeGreaterThanOrEqual(WAYS_PER_ROUND);
      expect(takenWays(round, [])).toEqual([signKey]);
      expect(takenWays(round, ['+1,2'])).toEqual([signKey, '+1,2']);
    }
  });

  it('level 4: the sign’s own sum, either way round, is the same way and not a miss', () => {
    expect(judge(6, 'plus', 4, 10, [wayKey(6, 'plus', 4)])).toMatchObject({ kind: 'same' });
    expect(judge(4, 'plus', 6, 10, [wayKey(6, 'plus', 4)])).toMatchObject({ kind: 'same' });
    expect(judge(7, 'plus', 3, 10, [wayKey(6, 'plus', 4)])).toMatchObject({ kind: 'right' });
    expect(judge(5, 'plus', 3, 10, [wayKey(6, 'plus', 4)])).toMatchObject({ kind: 'wrong', made: 8 });
  });

  it('levels 1 to 3 have no sign sum, and nothing is taken before she starts', () => {
    for (const level of [1, 2, 3]) {
      const round = makeRound(level, new Rng(5));
      expect(round.sign).toBeUndefined();
      expect(takenWays(round, [])).toEqual([]);
    }
  });

  it('is the same round for the same seed', () => {
    expect(makeRound(2, new Rng(9))).toEqual(makeRound(2, new Rng(9)));
  });

  it('is a school ladder of seven levels with Clear the tree after level 1, then Three fruit and A times leaf last; grown-ups go on to level 8, and a level beyond the plans reads as the last', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 7, order: [1, 5, 2, 4, 3, 6, 7] });
    expect([...levelsInOrder(LEVELS.school!)].sort()).toEqual(PLANS.slice(0, 7).map((_, i) => i + 1));
    expect(planFor(0)).toBe(PLANS[0]);
    expect(planFor(9)).toBe(PLANS[7]);
    expect(LEVELS.grownup).toEqual({ min: 7, max: 8 });
    expect(waysNeeded(planFor(1))).toBe(WAYS_PER_ROUND);
    expect(waysNeeded(planFor(5))).toBe(3);
    expect(waysNeeded(planFor(6))).toBe(WAYS_PER_ROUND);
  });
});

/** Every order of right picks over the fruit still on the tree empties it: no pick ever strands a fruit without a partner. */
function clearsInAnyOrder(tray: readonly number[], target: number, gone: boolean[]): boolean {
  const left = tray.map((_, i) => i).filter((i) => !gone[i]);
  if (left.length === 0) return true;
  let any = false;
  for (const a of left)
    for (const b of left) {
      if (b <= a || tray[a] + tray[b] !== target) continue;
      any = true;
      gone[a] = gone[b] = true;
      const ok = clearsInAnyOrder(tray, target, gone);
      gone[a] = gone[b] = false;
      if (!ok) return false;
    }
  return any;
}

describe('Fruit Sums level 5, Clear the tree', () => {
  const plan = planFor(5);

  it('every tray is six fruit to 9 that make three pairs to a number from 6 to 10, with a wrong pair to try', () => {
    expect(plan.clearTree).toBe(true);
    for (const seed of SEEDS) {
      const round = makeRound(5, new Rng(seed));
      const { target, tray } = round;
      expect(round.clear).toBe(true);
      expect(round.sign).toBeUndefined();
      expect(target).toBeGreaterThanOrEqual(6);
      expect(target).toBeLessThanOrEqual(10);
      expect(tray).toHaveLength(6);
      for (const v of tray) expect(v >= 1 && v <= 9).toBe(true);
      // Not three of the same pair: some two fruit make another number.
      expect(tray.some((v, i) => tray.some((u, j) => j > i && u + v !== target))).toBe(true);
    }
  });

  it('the no-dead-end invariant: each number comes as often as its partner, and any order of right pairs empties the tree', () => {
    for (const seed of SEEDS) {
      const { target, tray } = makeRound(5, new Rng(seed));
      const count = (v: number) => tray.filter((u) => u === v).length;
      for (const v of tray) {
        if (2 * v === target) expect(count(v) % 2).toBe(0);
        else expect(count(v)).toBe(count(target - v));
      }
      expect(
        clearsInAnyOrder(
          tray,
          target,
          tray.map(() => false),
        ),
      ).toBe(true);
    }
  });

  it('counts by fruit, not by number: a second 3 + 7 from two other fruit is a new pair, never "the same way"', () => {
    const round = { target: 10, tray: [3, 7, 3, 7, 5, 5], clear: true as const };
    const taken = takenWays(round, [wayKey(3, 'plus', 7)]);
    expect(taken).toEqual([]);
    expect(judge(7, 'plus', 3, 10, taken).kind).toBe('right');
    expect(judge(3, 'plus', 5, 10, taken)).toEqual({ kind: 'wrong', made: 8 });
  });

  it('fruit in the basket are off the tree: no way, hint or glow uses them', () => {
    const tray = [3, 7, 3, 7, 5, 5];
    const gone = [true, true, false, false, false, false];
    for (const w of solutions(tray, ['plus'], 10, gone)) {
      expect(gone[w.a]).toBe(false);
      expect(gone[w.b]).toBe(false);
    }
    const way = hintWay(tray, ['plus'], 10, [], null, gone)!;
    expect([way.a, way.b].some((i) => gone[i])).toBe(false);
    expect(
      hintWay(
        tray,
        ['plus'],
        10,
        [],
        null,
        tray.map(() => true),
      ),
    ).toBeNull();
  });

  it('following the glow from any boxes, with any pairs already in the basket, builds a right pair from fruit on the tree', () => {
    for (const seed of SEEDS.slice(0, 120)) {
      const { target, tray } = makeRound(5, new Rng(seed));
      // Every state reached by taking right pairs, in some order, out of the tree.
      const states: boolean[][] = [tray.map(() => false)];
      for (let n = 0; n < states.length && n < 40; n++) {
        const g = states[n];
        for (let a = 0; a < 6; a++)
          for (let b = a + 1; b < 6; b++)
            if (!g[a] && !g[b] && tray[a] + tray[b] === target && g.filter(Boolean).length < 4) {
              const next = [...g];
              next[a] = next[b] = true;
              states.push(next);
            }
      }
      for (const gone of states) {
        const live = [-1, ...tray.map((_, i) => i).filter((i) => !gone[i])];
        for (const a of live)
          for (const b of live) {
            if (a === b && a >= 0) continue;
            const s = { a: a < 0 ? null : a, b: b < 0 ? null : b };
            let done = false;
            for (let step = 0; step < 6 && !done; step++) {
              const glow = hintGlow(tray, ['plus'], target, [], s.a, s.b, 'plus', gone)!;
              expect(glow).not.toBeNull();
              if ('check' in glow) done = true;
              else if ('tile' in glow) {
                expect(gone[glow.tile]).toBe(false);
                if (s.a === glow.tile) s.a = null;
                else if (s.b === glow.tile) s.b = null;
                else if (s.a === null) s.a = glow.tile;
                else s.b = glow.tile;
              }
            }
            expect(done).toBe(true);
            expect(tray[s.a!] + tray[s.b!]).toBe(target);
          }
      }
    }
  });
});

describe('Fruit Sums answers', () => {
  it('accepts any sum that reaches the number, the other way round counting as the same way', () => {
    expect(judge(7, 'plus', 5, 12, [])).toMatchObject({ kind: 'right', made: 12 });
    expect(judge(5, 'plus', 7, 12, [wayKey(7, 'plus', 5)])).toMatchObject({ kind: 'same' });
    expect(judge(8, 'plus', 4, 12, [wayKey(7, 'plus', 5)])).toMatchObject({ kind: 'right' });
  });

  it('says what a wrong try made, and that is a miss', () => {
    expect(judge(3, 'plus', 5, 12, [])).toEqual({ kind: 'wrong', made: 8 });
    expect(judge(9, 'minus', 2, 12, [])).toEqual({ kind: 'wrong', made: 7 });
  });

  it('treats taking more than she has as nothing made, not a miss, and taking away keeps its order', () => {
    expect(judge(2, 'minus', 9, 7, [])).toMatchObject({ kind: 'below' });
    expect(judge(9, 'minus', 2, 7, [])).toMatchObject({ kind: 'right' });
    expect(wayKey(9, 'minus', 2)).not.toBe(wayKey(2, 'minus', 9));
    expect(wayKey(2, 'plus', 9)).toBe(wayKey(9, 'plus', 2));
  });

  it('counts a take away and a plus to the same number as different ways', () => {
    expect(wayKey(9, 'minus', 4)).not.toBe(wayKey(4, 'plus', 5));
    expect(judge(4, 'plus', 5, 5 + 4, [wayKey(9, 'minus', 4)])).toMatchObject({ kind: 'right' });
  });

  it('never needs the same fruit twice', () => {
    expect(solutions([6, 3], ['plus'], 12)).toEqual([]);
    expect(solutions([6, 6], ['plus'], 12)).toHaveLength(1);
  });

  it('lights a fruit that starts a way she has not found, and nothing once all are found', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      const level = 1 + (seed % 3),
        plan = planFor(level);
      const { target, tray } = makeRound(level, new Rng(seed));
      const ways = solutions(tray, plan.ops, target);
      const firstKey = wayKey(tray[ways[0].a], ways[0].op, tray[ways[0].b]);
      const hint = hintWay(tray, plan.ops, target, [firstKey]);
      expect(hint).not.toBeNull();
      expect(wayKey(tray[hint!.a], hint!.op, tray[hint!.b])).not.toBe(firstKey);
      expect(made(tray[hint!.a], hint!.op, tray[hint!.b])).toBe(target);
      const all = ways.map((w) => wayKey(tray[w.a], w.op, tray[w.b]));
      expect(hintWay(tray, plan.ops, target, all)).toBeNull();
    }
  });
});

describe('Fruit Sums layout', () => {
  const views: View[] = [
    { w: 1024, h: 768, scale: 1 },
    { w: 1366, h: 1024, scale: 1 },
    { w: 1180, h: 820, scale: 1 },
    { w: 1024, h: 1366, scale: 1 },
    { w: 768, h: 1024, scale: 1 },
    { w: 768, h: 1024, scale: 1, upright: true },
    computeView(390, 844, undefined, true),
    computeView(390, 625, undefined, true),
    computeView(375, 667, undefined, true),
  ];
  for (const view of views) {
    const { game, mode, band } = captionPlace(view, !!view.upright && view.scale < 1);
    const { w, h } = game;
    for (const level of [...levelsInOrder(LEVELS.school!), 8]) {
      it(`${w.toFixed(0)}x${h.toFixed(0)} ${mode} level ${level}: keeps targets on screen, apart and clear of chrome`, () => {
        const plan = planFor(level);
        const signs = choosesSign(level);
        const l = layoutFor(game, plan);
        const boxes = [
          ...l.tiles.map((p) => ({ ...p, s: TILE })),
          ...(plan.three ? [l.a, l.b, l.c] : [l.a, l.b]).map((p) => ({ ...p, s: SLOT })),
          { ...l.check, s: SLOT },
          ...(signs ? [{ ...l.op, s: SLOT }] : []),
          ...l.leaves.map((p) => ({ ...p, s: TILE })),
          ...(plan.chain ? [{ ...l.regrow, s: TILE }] : []),
        ];
        for (const b of boxes) {
          expect(b.s).toBeGreaterThanOrEqual(100);
          expect(b.x - b.s / 2).toBeGreaterThanOrEqual(0);
          expect(b.x + b.s / 2).toBeLessThanOrEqual(w);
          expect(b.y - b.s / 2).toBeGreaterThanOrEqual(0);
          expect(b.y + b.s / 2).toBeLessThanOrEqual(h);
          expect(b.x - b.s / 2 >= 114 || b.y - b.s / 2 >= 224).toBe(true);
          if (mode === 'bubble' && band) expect(b.y + b.s / 2).toBeLessThanOrEqual(band.y);
          // The pet's corner: the bottom-left 170 by 170.
          expect(b.x - b.s / 2 < 170 && b.y + b.s / 2 > h - 170).toBe(false);
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const p = boxes[i],
              q = boxes[j],
              reach = (p.s + q.s) / 2;
            expect(Math.abs(p.x - q.x) >= reach || Math.abs(p.y - q.y) >= reach).toBe(true);
          }
        }
        expect(l.leaves).toHaveLength(signs ? plan.ops.length : 0);
        if (plan.three) {
          // Each plus sign sits in the gap between two boxes, clear of both.
          for (const [p, op, q] of [
            [l.a, l.op, l.b],
            [l.b, l.op2, l.c],
          ]) {
            expect(op.x - PLUS3 / 2).toBeGreaterThan(p.x + SLOT / 2);
            expect(op.x + PLUS3 / 2).toBeLessThan(q.x - SLOT / 2);
          }
          expect(l.equals.x - 22).toBeGreaterThan(l.c.x + SLOT / 2);
          expect(l.equals.x + 22).toBeLessThan(l.check.x - SLOT / 2);
        }
        if (plan.clearTree) {
          // The basket is on screen, clear of the pet corner, and covers no touch target; the six fruit in it stay inside it.
          const k = l.basket;
          if (mode === 'bubble' && band) expect(k.y + BASKET_H / 2).toBeLessThanOrEqual(band.y);
          expect(k.x - BASKET_W / 2).toBeGreaterThanOrEqual(170);
          expect(k.x + BASKET_W / 2).toBeLessThanOrEqual(w);
          expect(k.y + BASKET_H / 2).toBeLessThanOrEqual(h);
          for (const b of boxes)
            expect(
              Math.abs(b.x - k.x) >= (b.s + BASKET_W) / 2 || Math.abs(b.y - k.y) >= (b.s + BASKET_H) / 2,
            ).toBe(true);
          for (let i = 0; i < plan.tiles; i++) {
            const at = basketSpot(k, i);
            if (game.upright) expect(at.y - 33).toBeGreaterThan(l.tiles[i].y + TILE / 2);
            expect(Math.abs(at.x - k.x) + (TILE * BASKET_SCALE) / 2).toBeLessThanOrEqual(BASKET_W / 2);
          }
        }
        if (game.upright) {
          expect(new Set(l.tiles.map((p) => p.y)).size).toBe(1);
          expect(l.sign.y - 60).toBeGreaterThanOrEqual(0);
          expect(l.found.y - (l.sign.y + 60)).toBeGreaterThanOrEqual(20);
        }
        // Below the sign and the found list, not under the home button.
        expect(l.a.y - SLOT / 2).toBeGreaterThan(l.found.y);
      });
    }
  }
});

describe('Fruit Sums sticker', () => {
  it('shows a numeral from 2 to 9', () => {
    for (const seed of SEEDS) {
      const n = stickerNumber(seed);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(9);
    }
  });
});

describe('Fruit Sums hint that follows through', () => {
  it('given the fruit in the first box, the hinted way starts with it when one does', () => {
    for (const level of [1, 2, 3]) {
      const ops = planFor(level).ops;
      for (const seed of SEEDS) {
        const { target, tray } = makeRound(level, new Rng(seed));
        for (let first = 0; first < tray.length; first++) {
          const starts = solutions(tray, ops, target).some(
            (w) => tray[w.a] === tray[first] || (w.op === 'plus' && tray[w.b] === tray[first]),
          );
          const way = hintWay(tray, ops, target, [], first)!;
          expect(way).not.toBeNull();
          expect(made(tray[way.a], way.op, tray[way.b])).toBe(target);
          expect(way.a === first).toBe(starts);
          expect(way.b).not.toBe(way.a);
        }
      }
    }
  });

  it('skips ways already found, even when the first box holds their start', () => {
    const tray = [3, 9, 5, 7, 1];
    const way = hintWay(tray, ['plus'], 12, [wayKey(3, 'plus', 9)], 0)!;
    expect(wayKey(tray[way.a], way.op, tray[way.b])).toBe(wayKey(5, 'plus', 7));
  });

  /** Taps the way the game does: a fruit in a box goes home, else it fills the first empty box, else it swaps the second. */
  const tapTile = (s: { a: number | null; b: number | null }, i: number) => {
    if (s.a === i) s.a = null;
    else if (s.b === i) s.b = null;
    else if (s.a === null) s.a = i;
    else s.b = i;
  };

  it('following the glow from any boxes and sign builds an unfound way and lights the check', () => {
    for (const level of [1, 3, 4]) {
      const ops = planFor(level).ops,
        signs = choosesSign(level);
      for (const seed of SEEDS.slice(0, 80)) {
        const round = makeRound(level, new Rng(seed));
        const { target, tray } = round;
        const taken0 = takenWays(round, []);
        const firstWay = hintWay(tray, ops, target, taken0)!;
        const firstKey = wayKey(tray[firstWay.a], firstWay.op, tray[firstWay.b]);
        for (const found of [taken0, takenWays(round, [firstKey])]) {
          for (let a = -1; a < tray.length; a++)
            for (let b = -1; b < tray.length; b++) {
              if (a === b && a >= 0) continue;
              const s = { a: a < 0 ? null : a, b: b < 0 ? null : b };
              let op: Op | null = signs ? 'minus' : 'plus';
              let done = false;
              for (let step = 0; step < 8 && !done; step++) {
                const glow: HintGlow = hintGlow(tray, ops, target, found, s.a, s.b, op)!;
                expect(glow).not.toBeNull();
                if ('check' in glow) done = true;
                else if ('leaf' in glow) op = glow.leaf;
                else tapTile(s, glow.tile);
              }
              expect(done).toBe(true);
              expect(judge(tray[s.a!], op!, tray[s.b!], target, found).kind).toBe('right');
            }
        }
      }
    }
  });

  it('once the glowing start fruit is in the first box, its partner glows next', () => {
    const tray = [3, 9, 5, 8, 1];
    const start = hintGlow(tray, ['plus'], 12, [], null, null, 'plus');
    expect(start).toEqual({ tile: 0 });
    expect(hintGlow(tray, ['plus'], 12, [], 0, null, 'plus')).toEqual({ tile: 1 });
    expect(hintGlow(tray, ['plus'], 12, [], 0, 1, 'plus')).toEqual({ check: true });
  });
});

describe('Fruit Sums looks', () => {
  it('each tree grows its own fruit, and the autumn tree mixes pears and plums', () => {
    expect(LOOKS).toEqual(['orchard', 'cove', 'autumn']);
    expect([0, 1, 2].map((i) => shapeFor('orchard', i))).toEqual(['round', 'round', 'round']);
    expect(shapeFor('cove', 3)).toBe('coconut');
    expect([0, 1].map((i) => shapeFor('autumn', i))).toEqual(['pear', 'plum']);
  });

  it('the drop lands every fruit quickly on falling pentatonic steps', () => {
    expect(5 * DROP_GAP + DROP_TIME).toBeLessThan(1.2);
    const steps = [0, 1, 2, 3, 4, 5].map(dropStep);
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThan(steps[i - 1]);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(1);
  });
});

describe('Fruit Sums level 6, Three fruit', () => {
  const plan = planFor(6);

  /** Box or unbox a fruit as the scene does: tapping a boxed fruit sends it home, else it fills the first free box, else the last. */
  function tap3(boxes: (number | null)[], i: number) {
    const at = boxes.indexOf(i);
    if (at >= 0) boxes[at] = null;
    else {
      const free = boxes.indexOf(null);
      boxes[free >= 0 ? free : 2] = i;
    }
  }

  it('every tray is six fruit to 9 for a number from 11 to 18, with two different threes and one holding a pair that makes ten', () => {
    for (const seed of SEEDS) {
      const r = makeRound(6, new Rng(seed));
      expect(r.three).toBe(true);
      expect(r.tray).toHaveLength(6);
      expect(r.target).toBeGreaterThanOrEqual(11);
      expect(r.target).toBeLessThanOrEqual(18);
      for (const v of r.tray) expect(v >= 1 && v <= plan.maxTile).toBe(true);
      const ts = triples(r.tray, r.target);
      expect(new Set(ts.map((t) => tripleKey(t.map((i) => r.tray[i])))).size).toBeGreaterThanOrEqual(
        WAYS_PER_ROUND,
      );
      expect(
        ts.some(([i, j, k]) =>
          [r.tray[i] + r.tray[j], r.tray[i] + r.tray[k], r.tray[j] + r.tray[k]].includes(10),
        ),
      ).toBe(true);
    }
  });

  it('any order of the same three numbers is the same way, not a miss; a wrong total is a miss that says what it made', () => {
    expect(tripleKey([8, 2, 2])).toBe(tripleKey([2, 8, 2]));
    expect(judge3([2, 8, 2], 12, [])).toEqual({ kind: 'right', made: 12, key: '+2,2,8' });
    expect(judge3([8, 2, 2], 12, ['+2,2,8']).kind).toBe('same');
    expect(judge3([3, 5, 2], 12, [])).toEqual({ kind: 'wrong', made: 10 });
  });

  it('the hint shows a pair that makes ten first whenever an unfound three holds one', () => {
    for (const seed of SEEDS) {
      const { tray, target } = makeRound(6, new Rng(seed));
      const way = hintTriple(tray, target, [])!;
      expect(way[0] === undefined).toBe(false);
      expect(tray[way[0]] + tray[way[1]]).toBe(10);
      expect(way.reduce((s, i) => s + tray[i], 0)).toBe(target);
    }
    // 2 + 8 + 4 and 3 + 5 + 6 make 14; the hint starts from the 2 and the 8.
    const tray = [3, 2, 5, 8, 6, 4];
    expect(hintTriple(tray, 14, [])).toEqual([1, 3, 5]);
    expect(hintTriple(tray, 14, ['+2,4,8'])).toEqual([0, 2, 4]);
  });

  it('following the glow from any boxes, with or without one way found, builds an unfound three and lights the check', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const { tray, target } = makeRound(6, new Rng(seed));
      const first = hintTriple(tray, target, [])!;
      const firstKey = tripleKey(first.map((i) => tray[i]));
      const n = tray.length;
      for (const found of [[], [firstKey]])
        for (let a = -1; a < n; a++)
          for (let b = -1; b < n; b++)
            for (let c = -1; c < n; c++) {
              const start = [a, b, c].filter((i) => i >= 0);
              if (new Set(start).size !== start.length) continue;
              const boxes: (number | null)[] = [a, b, c].map((i) => (i < 0 ? null : i));
              let done = false;
              for (let step = 0; step < 8 && !done; step++) {
                const glow = hintGlow3(tray, target, found, boxes)!;
                expect(glow).not.toBeNull();
                if ('check' in glow) done = true;
                else if ('tile' in glow) tap3(boxes, glow.tile);
              }
              expect(done).toBe(true);
              expect(
                judge3(
                  boxes.map((i) => tray[i!]),
                  target,
                  found,
                ).kind,
              ).toBe('right');
            }
    }
  });

  it('a boxed fruit that is in no unfound three glows, so a tap sends it home', () => {
    const tray = [3, 2, 5, 8, 6, 4];
    expect(hintGlow3(tray, 14, [], [1, 3, null])).toEqual({ tile: 5 });
    expect(hintGlow3(tray, 14, ['+2,4,8'], [1, null, null])).toEqual({ tile: 1 });
    expect(hintGlow3(tray, 14, [], [1, 3, 5])).toEqual({ check: true });
  });
});

describe('Fruit Sums level 7, A times leaf', () => {
  const plan = planFor(7);

  it('has plus, take away and times leaves, and the sign is a choice', () => {
    expect(plan.ops).toEqual(['plus', 'minus', 'times']);
    expect(choosesSign(7)).toBe(true);
    for (const level of [1, 2, 3, 4, 5, 6]) expect(planFor(level).ops).not.toContain('times');
  });

  it('every target comes from the composite list, and every tray has a times way and at least two ways in all', () => {
    for (const n of plan.targets!) {
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(24);
      let f = 2;
      while (f * f <= n && !(n % f === 0 && n / f <= plan.maxTile)) f++;
      expect(f * f <= n).toBe(true);
    }
    const signs = new Set<string>();
    for (const seed of SEEDS) {
      const { target, tray } = makeRound(7, new Rng(seed));
      expect(plan.targets).toContain(target);
      const ways = solutions(tray, plan.ops, target);
      expect(ways.length).toBeGreaterThanOrEqual(WAYS_PER_ROUND);
      const times = ways.filter((w) => w.op === 'times');
      expect(times.some((w) => tray[w.a] >= 2 && tray[w.b] >= 2)).toBe(true);
      // Two different signs always work, so a second way never needs times again.
      expect(new Set(ways.map((w) => w.op)).size).toBeGreaterThanOrEqual(2);
      for (const w of ways) signs.add(w.op);
    }
    expect(signs).toEqual(new Set(['plus', 'minus', 'times']));
  });

  it('times is the same either way round, and never the same way as a plus', () => {
    expect(made(3, 'times', 4)).toBe(12);
    expect(wayKey(3, 'times', 4)).toBe(wayKey(4, 'times', 3));
    expect(wayKey(2, 'times', 2)).not.toBe(wayKey(2, 'plus', 2));
    expect(keyOp(wayKey(3, 'times', 4))).toBe('times');
    expect(judge(4, 'times', 3, 12, [wayKey(3, 'times', 4)])).toMatchObject({ kind: 'same' });
    expect(judge(4, 'times', 3, 12, [wayKey(4, 'plus', 8)])).toMatchObject({ kind: 'right' });
    expect(judge(4, 'times', 5, 12, [])).toMatchObject({ kind: 'wrong', made: 20 });
    // A times way is listed once, from its earlier fruit.
    expect(solutions([4, 3, 9], ['times'], 12)).toEqual([{ a: 0, op: 'times', b: 1 }]);
  });

  it('the hint prefers a sign she has not used yet, and follows through from a fruit in the first box', () => {
    const tray = [3, 4, 8, 5, 1, 11],
      ops = plan.ops;
    // 3 × 4, 4 + 8, 1 + 11 and 4 × 3 all make 12.
    expect(hintWay(tray, ops, 12, [wayKey(3, 'times', 4)])!.op).not.toBe('times');
    expect(hintWay(tray, ops, 12, [wayKey(4, 'plus', 8)])!.op).toBe('times');
    // With 4 in the first box and plus used, the hint turns 3 × 4 round to start from it.
    expect(hintWay(tray, ops, 12, [wayKey(4, 'plus', 8)], 1)).toEqual({ a: 1, op: 'times', b: 0 });
    expect(hintGlow(tray, ops, 12, [wayKey(4, 'plus', 8)], 1, 0, 'plus')).toEqual({ leaf: 'times' });
    // The partner sitting in the second box with the first empty: a times only needs its partner, as a sum does.
    expect(hintGlow(tray, ops, 12, [wayKey(4, 'plus', 8)], null, 0, null)).toEqual({ tile: 1 });
    // Playing the hint step by step always ends at the check, and the way it builds is new and right.
    for (const seed of SEEDS.slice(0, 60)) {
      const { target, tray: t } = makeRound(7, new Rng(seed));
      const found: string[] = [];
      for (let round = 0; round < WAYS_PER_ROUND; round++) {
        let a: number | null = null,
          b: number | null = null,
          op: Op | null = null;
        for (let step = 0; step < 8; step++) {
          const g = hintGlow(t, ops, target, found, a, b, op);
          expect(g).not.toBeNull();
          if ('check' in g!) break;
          if ('leaf' in g!) op = g.leaf;
          else if (a === g!.tile) a = null;
          else if (b === g!.tile) b = null;
          else if (a === null) a = g!.tile;
          else b = g!.tile;
        }
        const v = judge(t[a!], op!, t[b!], target, found);
        expect(v.kind).toBe('right');
        if (v.kind === 'right') found.push(v.key);
      }
      expect(new Set(found.map(keyOp)).size).toBe(2);
    }
  });
});

describe('Fruit Sums level 8, Join the fruit', () => {
  const plan = planFor(8);
  const ops = plan.ops;

  it('has four leaves, four fruit and two trees, and grown-ups play levels 7 and 8', () => {
    expect(ops).toEqual(['plus', 'minus', 'times', 'divide']);
    expect(choosesSign(8)).toBe(true);
    expect(plan.tiles).toBe(4);
    expect(CHAIN_TREES).toBe(2);
    expect(levelsInOrder(LEVELS.grownup!)).toEqual([7, 8]);
    for (let level = 1; level <= 7; level++) expect(planFor(level).ops).not.toContain('divide');
  });

  it('a divide must come out whole and a take-away may not go below nothing; neither is a join', () => {
    expect(joinOf(12, 'divide', 4)).toEqual({ ok: true, made: 3 });
    expect(joinOf(12, 'divide', 5)).toEqual({ ok: false, why: 'uneven' });
    expect(joinOf(3, 'minus', 5)).toEqual({ ok: false, why: 'below' });
    expect(joinOf(5, 'minus', 5)).toEqual({ ok: true, made: 0 });
    expect(joinOf(4, 'divide', 0)).toEqual({ ok: false, why: 'uneven' });
    expect(wayKey(12, 'divide', 4)).not.toBe(wayKey(4, 'divide', 12));
    expect(keyOp(wayKey(12, 'divide', 4))).toBe('divide');
    expect(joined([8, 3, null, 2], { a: 0, op: 'times', b: 1 })).toEqual([24, null, null, 2]);
    // A sum or product is listed once per pair; a take-away or divide each way it works.
    expect(joins([6, 2], ops)).toEqual([
      { a: 0, op: 'plus', b: 1 },
      { a: 0, op: 'minus', b: 1 },
      { a: 0, op: 'times', b: 1 },
      { a: 0, op: 'divide', b: 1 },
    ]);
  });

  it('knows when the fruit left can still make the number', () => {
    expect(canMake([8, 3], ops, 24)).toBe(true);
    expect(canMake([8, 4], ops, 24)).toBe(false);
    expect(canMake([4, 7, 8, 8], ops, 24)).toBe(true); // (7 − 8 ÷ 8) × 4
    expect(canMake([1, 1, 1, 1], ops, 24)).toBe(false);
    // 3 + 3 + 9 + 9 = 24 by adding, so it is not a grown-up tree.
    expect(fairTree([3, 3, 9, 9], 24, ops)).toBe(false);
    expect(fairTree([8, 3, 1, 1], 24, ops)).toBe(true);
  });

  it('every round is two different fair trees of four fruit up to 12, in the plan’s numbers', () => {
    const targets = new Set<number>();
    for (const seed of SEEDS) {
      const round = makeRound(8, new Rng(seed));
      expect(round.trees).toHaveLength(CHAIN_TREES);
      expect(round.target).toBe(round.trees![0].target);
      expect(round.tray).toEqual(round.trees![0].tray);
      const [one, two] = round.trees!;
      expect([...one.tray].sort().join()).not.toBe([...two.tray].sort().join());
      for (const t of round.trees!) {
        expect(plan.targets).toContain(t.target);
        targets.add(t.target);
        expect(t.tray).toHaveLength(4);
        for (const v of t.tray) {
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(12);
        }
        expect(new Set(t.tray).size).toBeGreaterThanOrEqual(3);
        expect(fairTree(t.tray, t.target, ops)).toBe(true);
      }
    }
    expect(targets).toEqual(new Set(plan.targets));
  });

  it('following the glow step by step joins every tree into its number, from a fresh tree or a stuck one', () => {
    for (const seed of SEEDS) {
      for (const tree of makeRound(8, new Rng(seed)).trees!) {
        let vals: (number | null)[] = [...tree.tray];
        // A stuck start for half the trees: one join that leaves the number out of reach, if there is one.
        if (seed % 2) {
          const dead = joins(vals, ops).find((s) => !canMake(joined(vals, s), ops, tree.target));
          if (dead) {
            vals = joined(vals, dead);
            expect(chainGlow(vals, ops, tree.target, null, null, null)).toEqual({ regrow: true });
            expect(chainStep(vals, ops, tree.target)).toBeNull();
            vals = [...tree.tray];
          }
        }
        let a: number | null = null,
          b: number | null = null,
          op: Op | null = null;
        for (let guard = 0; guard < 40 && vals.filter((v) => v !== null).length > 1; guard++) {
          const g = chainGlow(vals, ops, tree.target, a, b, op);
          expect(g).not.toBeNull();
          if ('regrow' in g!) throw new Error('a fresh tree is never stuck');
          if ('check' in g!) {
            const r = joinOf(vals[a!]!, op!, vals[b!]!);
            expect(r.ok).toBe(true);
            vals = joined(vals, { a: a!, op: op!, b: b! });
            a = b = op = null;
          } else if ('leaf' in g!) op = g.leaf;
          else if (a === g!.tile) a = null;
          else if (b === g!.tile) b = null;
          else if (a === null) a = g!.tile;
          else b = g!.tile;
        }
        expect(vals.filter((v) => v !== null)).toEqual([tree.target]);
      }
    }
  });

  it('the glow starts from the fruit in the first box when a join from it still works', () => {
    // 8, 3, 1, 1 make 24 as 8 × 3 × 1 × 1: with 3 in the first box the hint joins from 3.
    expect(chainStep([8, 3, 1, 1], ops, 24, 1)!.a).toBe(1);
    // Times and divide lead.
    expect(['times', 'divide']).toContain(chainStep([8, 3, 1, 1], ops, 24)!.op);
  });
});

describe("level 1's lesson (docs/definitions/pet-lessons.md)", () => {
  it('has two different adding ways on every tree, one for the pet to show and one to start for her', async () => {
    const { fruitSums } = await import('./index');
    const { hintWay, makeRound, wayKey } = await import('./logic');
    expect(fruitSums.lessons).toEqual([1, 4, 6]);
    for (let seed = 1; seed <= 40; seed++) {
      const round = makeRound(1, new Rng(seed));
      const first = hintWay(round.tray, ['plus'], round.target, []);
      expect(first).not.toBeNull();
      const key = wayKey(round.tray[first!.a], 'plus', round.tray[first!.b]);
      const second = hintWay(round.tray, ['plus'], round.target, [key]);
      expect(second).not.toBeNull();
    }
  });
});

describe("level 4's and level 6's lessons (docs/definitions/pet-lessons.md)", () => {
  it('level 4: two adding ways besides the sign, so the pet shows one and starts the other', async () => {
    const { hintWay, makeRound, takenWays, wayKey } = await import('./logic');
    for (let seed = 1; seed <= 40; seed++) {
      const round = makeRound(4, new Rng(seed));
      const taken = takenWays(round, []);
      const first = hintWay(round.tray, ['plus'], round.target, taken);
      expect(first).not.toBeNull();
      const [p, q] = round.sign!;
      // Never the sign's own sum: the lesson is the same amount with different fruit.
      expect(wayKey(round.tray[first!.a], 'plus', round.tray[first!.b])).not.toBe(wayKey(p, 'plus', q));
      const key = wayKey(round.tray[first!.a], 'plus', round.tray[first!.b]);
      expect(hintWay(round.tray, ['plus'], round.target, [...taken, key])).not.toBeNull();
    }
  });

  it('level 6: the pet shows a pair that makes ten and a third fruit, then starts a different way', async () => {
    const { hintTriple, makeRound, tripleKey } = await import('./logic');
    for (let seed = 1; seed <= 40; seed++) {
      const round = makeRound(6, new Rng(seed));
      const watch = hintTriple(round.tray, round.target, [], [])!;
      const [a, b, c] = watch.map((i) => round.tray[i]);
      expect(a + b).toBe(10);
      expect(a + b + c).toBe(round.target);
      const fade = hintTriple(round.tray, round.target, [tripleKey([a, b, c])], []);
      expect(fade).not.toBeNull();
      expect(tripleKey(fade!.map((i) => round.tray[i]))).not.toBe(tripleKey([a, b, c]));
    }
  });
});
