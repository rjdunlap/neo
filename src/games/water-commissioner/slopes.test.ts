import { describe, expect, it } from 'vitest';
import {
  BANK,
  QUARTERS,
  TOP,
  bankCase,
  caseFor,
  channelHint,
  describeLevel,
  dryDay,
  fault,
  isEnd,
  nextSlope,
  proveSlope,
  slope,
  slotName,
  type Case,
  type Plan,
  type Shape,
} from './logic';

/** The definition's bank rows: points, slots, working, least, stuck, same-size traps, wall wx, least plan (water order). */
type Row = [number, number, number, number, number, number, number | null, string];
const ROWS: Record<Shape, Record<number, Row>> = {
  one: {
    379: [8, 15, 156, 5, 0, 1, null, 'S–A, A–F1, F1–F2, F2–B, F2–H'],
    569: [10, 16, 42, 6, 0, 19, null, 'S–F1, F1–F2, F2–F3, F3–D, D–H, D–B'],
    605: [9, 16, 374, 5, 2, 2, null, 'S–F1, F1–F2, F2–D, D–H, D–B'],
    829: [9, 15, 28, 7, 0, 3, null, 'S–A, A–F1, F1–F2, F2–F3, F3–H1, F3–H2, F3–B'],
    832: [9, 12, 12, 6, 0, 3, null, 'S–F1, F1–F2, F2–F3, F3–C, F3–B, C–H'],
    922: [9, 13, 80, 6, 1, 1, null, 'S–F1, F1–F2, F2–F3, F3–B, F3–D, D–H'],
    1002: [9, 12, 16, 6, 0, 3, null, 'S–F1, F1–F2, F2–B, F2–H1, F2–D, D–H2'],
    1157: [8, 13, 25, 5, 0, 3, null, 'S–C, C–F1, F1–F2, F2–B, F2–H'],
    1172: [9, 15, 364, 5, 1, 1, null, 'S–F1, F1–F2, F2–C, C–H, C–B'],
    1182: [8, 12, 9, 6, 1, 3, null, 'S–F1, F1–F2, F2–F3, F3–C, F3–H, C–B'],
    1223: [8, 13, 72, 5, 1, 1, null, 'S–F1, F1–F2, F2–C, C–B, C–H'],
    1299: [9, 13, 8, 7, 0, 7, null, 'S–A, A–D, D–F1, F1–F2, F2–F3, F3–B, F3–H'],
    1303: [9, 14, 20, 6, 0, 7, null, 'S–F1, F1–F2, F2–C, C–F3, F3–B, F3–H'],
    1417: [9, 13, 48, 6, 0, 1, null, 'S–F1, F1–F2, F2–B, F2–H1, F2–C, C–H2'],
    1436: [8, 12, 20, 5, 0, 3, null, 'S–F1, F1–F2, F2–C, C–H, C–B'],
    1499: [11, 16, 176, 7, 1, 1, null, 'S–F1, F1–F2, F2–F3, F3–H1, F3–E, E–H2, E–B'],
  },
  two: {
    321: [10, 13, 100, 6, 3, 1, 4.25, 'S1–F1, F1–B, F1–H1, S2–F2, F2–D, D–H2'],
    848: [10, 14, 8, 8, 0, 5, 3.75, 'S1–F1, F1–F2, F2–B, F2–H1, S2–A, A–F3, F3–C, C–H2'],
    910: [10, 16, 60, 7, 2, 5, 3.75, 'S1–F1, F1–A, A–H1, A–B, S2–C, C–F2, F2–H2'],
    1737: [10, 13, 4, 7, 0, 11, 3.25, 'S1–C, C–F2, F2–F3, F3–H1, F3–B, S2–F1, F1–H2'],
    1959: [10, 13, 80, 6, 1, 10, 3.75, 'S1–F1, F1–B, F1–C, C–H1, S2–F2, F2–H2'],
    2068: [11, 16, 440, 7, 3, 1, 3.25, 'S1–F1, F1–F2, F2–H1, F2–B, S2–C, C–F3, F3–H2'],
    2246: [9, 13, 16, 6, 0, 5, 3.75, 'S1–F1, F1–A, A–H1, A–B, S2–F2, F2–H2'],
    2942: [10, 12, 32, 6, 0, 1, 4.25, 'S1–C, C–F2, F2–H1, F2–B, S2–F1, F1–H2'],
  },
};
const BANKED = (['one', 'two'] as const).flatMap((shape) =>
  BANK[shape].map((seed) => [`${shape} ${seed}`, shape, seed] as const),
);
const names = (c: Case, slots: Iterable<number>) => [...slots].map((s) => slotName(c, s).replace('-', '–'));
const pointRows = (c: Case) => c.points.map((p) => [p.id, p.kind, p.h, p.x, p.y, p.quarter ?? null]);

describe('The Water Commissioner level 5, A new slope', () => {
  it('is the top grown-up level with its description', () => {
    expect(TOP).toBe(5);
    expect(describeLevel(5)).toBe(
      'A new slope: a seeded town with one spring or two, fountains first with the fewest channels',
    );
    expect(caseFor(5).slope).toEqual({ seed: 379, shape: 'one' });
  });

  it('replays slope 379 point for point', () => {
    const c = slope(379, 'one')!;
    expect(pointRows(c)).toEqual([
      ['S', 'spring', 10, 3, 0, null],
      ['A', 'basin', 8, 3, 2, null],
      ['C', 'basin', 7, 5, 3, null],
      ['F1', 'fountain', 6, 0, 4, null],
      ['D', 'basin', 6, 2.5, 4, null],
      ['F2', 'fountain', 4, 3.5, 6, null],
      ['B', 'bath', 3, 5.5, 7, null],
      ['H', 'house', 2, 2, 8, null],
    ]);
    expect(names(c, c.slots.keys()).join(', ')).toBe(
      'S–A, S–C, A–C, A–F1, A–D, C–D, C–F2, C–B, F1–D, F1–F2, F1–H, D–F2, F2–B, F2–H, B–H',
    );
    expect(c.wall).toBeUndefined();
    // Its one same-size trap: F1–H in place of F2–H, failing fountains first at F2 for the house.
    const trap = proveSlope(c).firstTrap!;
    expect(names(c, trap).sort()).toEqual(['A–F1', 'F1–F2', 'F1–H', 'F2–B', 'S–A']);
    const f = fault(c, new Set(trap));
    expect(f?.kind === 'first' && [c.points[f.fountain].id, c.points[f.outlet].id]).toEqual(['F2', 'H']);
  });

  it('replays slope 1737 point for point, with basin A as scenery', () => {
    const c = slope(1737, 'two')!;
    expect(pointRows(c)).toEqual([
      ['S1', 'spring', 10, 1, 0, null],
      ['A', 'basin', 9, 5.5, 1, null],
      ['C', 'basin', 8, 0.5, 2, null],
      ['S2', 'spring', 8, 6.5, 2, null],
      ['F1', 'fountain', 6, 6.5, 4, 'east'],
      ['F2', 'fountain', 5, 1, 5, 'west'],
      ['F3', 'fountain', 4, 2.5, 6, 'west'],
      ['H1', 'house', 3, 1, 7, 'west'],
      ['H2', 'house', 3, 5.5, 7, 'east'],
      ['B', 'bath', 1, 2, 9, 'west'],
    ]);
    expect(names(c, c.slots.keys()).join(', ')).toBe(
      'S1–C, C–F2, C–F3, S2–F1, F1–F3, F1–H2, F2–F3, F2–H1, F3–H1, F3–H2, F3–B, H1–B, H2–B',
    );
    expect(c.slots.some(([a, b]) => c.points[a].id === 'A' || c.points[b].id === 'A')).toBe(false);
    expect(c.wall).toEqual([
      { x: 3.25, y: 5 },
      { x: 3.25, y: 9.8 },
    ]);
  });

  it.each(BANKED)('bank slope %s re-proves its row and passes every rejection rule', (_, shape, seed) => {
    const c = bankCase(shape, seed);
    const [pts, slots, working, leastSize, stuck, traps, wx, leastPlan] = ROWS[shape][seed];
    const proof = proveSlope(c);
    expect(proof.reject).toBeNull();
    expect([c.points.length, c.slots.length]).toEqual([pts, slots]);
    expect([proof.working, proof.least, proof.stuck, proof.traps]).toEqual([
      working,
      leastSize,
      stuck,
      traps,
    ]);
    expect(c.wall?.[0].x ?? null).toBe(wx);
    expect(names(c, c.least).join(', ')).toBe(leastPlan);
  });

  it.each(BANKED)(
    'bank slope %s: each followed hint brings the plan one channel nearer the least plan',
    (_, shape, seed) => {
      const c = bankCase(shape, seed);
      const goal = new Set(c.least);
      const distance = (p: Plan) =>
        [...p].filter((s) => !goal.has(s)).length + c.least.filter((s) => !p.has(s)).length;
      const starts = [new Set<number>(), new Set(c.slots.keys()), new Set(proveSlope(c).firstTrap!)];
      for (const start of starts) {
        const p = new Set(start);
        let d = distance(p);
        for (let h = channelHint(c, p); h; h = channelHint(c, p)) {
          expect(h.kind).toBe('slot');
          if (h.kind !== 'slot') break;
          if (h.lay) p.add(h.slot);
          else p.delete(h.slot);
          expect(distance(p)).toBe(d - 1);
          d -= 1;
        }
        expect(d).toBe(0);
      }
    },
  );

  it.each(BANKED)(
    'bank slope %s: the dry day fills only fountains on the least plan, and the trap drinks early',
    (_, shape, seed) => {
      const c = bankCase(shape, seed);
      for (const drop of dryDay(c, new Set(c.least))) {
        expect(drop.splash).toBe(false);
        expect(c.points[drop.path[drop.path.length - 1]].kind).toBe('fountain');
      }
      const trap = new Set(proveSlope(c).firstTrap!);
      const f = fault(c, trap);
      expect(f?.kind).toBe('first');
      if (f?.kind !== 'first') return;
      const first = dryDay(c, trap)[0].path;
      expect(first[0]).toBe(f.spring);
      expect(first[first.length - 1]).toBe(f.outlet);
      expect(isEnd(c.points[f.outlet].kind)).toBe(true);
      expect(first).not.toContain(f.fountain);
    },
  );

  it("keeps level 4's wall where it was, now carried by its case", () => {
    expect(QUARTERS.wall).toEqual([
      { x: 3.5, y: 8.3 },
      { x: 3.45, y: 9.1 },
      { x: 3.5, y: 9.8 },
    ]);
  });

  it('starts a visit with one spring, alternates shapes and never repeats the previous slope', () => {
    let prev: { shape: Shape; seed: number } | null = null;
    let r = 0;
    const rng = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 40; k++) {
      const next = nextSlope(prev, rng);
      expect(next.shape).toBe(prev?.shape === 'one' ? 'two' : 'one');
      expect(BANK[next.shape]).toContain(next.seed);
      expect(next).not.toEqual(prev);
      prev = next;
    }
  });
});
