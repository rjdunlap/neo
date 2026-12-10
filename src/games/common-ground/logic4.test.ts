import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ACCEPTED4,
  DOOR4,
  LEVELS,
  PIECES4,
  WISH4,
  check4,
  describeLevel,
  emptyRoom4,
  hintAction4,
  lift4,
  needsKept4,
  pickDemoPlan4,
  pickVisit4,
  place4,
  served4,
  walkway,
  type Piece4,
  type Room4,
  type Verdict4,
} from './logic';

const roomOf = (a: number, d: number, r: number): Room4 =>
  place4(place4(place4(emptyRoom4(), 'drawing', a), 'drums', d), 'reading', r);
const adjacent = (x: number, y: number) =>
  Math.abs(Math.floor(x / 3) - Math.floor(y / 3)) + Math.abs((x % 3) - (y % 3)) === 1;

/** All 504 ordered placements of the three pieces on nine cells. */
const ALL: [number, number, number][] = [];
for (let a = 0; a < 9; a++)
  for (let d = 0; d < 9; d++)
    for (let r = 0; r < 9; r++) if (a !== d && a !== r && d !== r) ALL.push([a, d, r]);

/** Every room reachable while placing: each piece on a cell or in the tray, no two on one cell (748 states). */
const STATES: Room4[] = (() => {
  const out: Room4[] = [];
  const cells = [-1, ...Array.from({ length: 9 }, (_, i) => i)];
  for (const a of cells)
    for (const d of cells)
      for (const r of cells) {
        const used = [a, d, r].filter((c) => c >= 0);
        if (new Set(used).size !== used.length) continue;
        let room = emptyRoom4();
        if (a >= 0) room = place4(room, 'drawing', a);
        if (d >= 0) room = place4(room, 'drums', d);
        if (r >= 0) room = place4(room, 'reading', r);
        out.push(room);
      }
  return out;
})();

describe('Common Ground level 4, three residents', () => {
  it('keeps level 4 as grown-up only, with its own description', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] });
    expect(LEVELS.grownup).toEqual({ min: 3, max: 6 });
    expect(describeLevel(4)).toMatch(/three residents/i);
    expect(describeLevel(3)).not.toBe(describeLevel(4));
  });

  it('judges all 504 placements: 33 accepted, one clash, each verdict against a plain rule', () => {
    const counts: Record<string, number> = {};
    for (const [a, d, r] of ALL) {
      const room = roomOf(a, d, r);
      const v = check4(room);
      counts[v] = (counts[v] ?? 0) + 1;
      const window = a < 3,
        apart = !adjacent(a, d),
        quiet = !adjacent(r, d);
      const expected: Verdict4 = !window
        ? 'window'
        : !apart
          ? 'beside'
          : !quiet
            ? 'quiet'
            : walkway(room)
              ? 'ok'
              : a === 1 && d === 3 && r === 5
                ? 'clash'
                : 'path';
      expect(v).toBe(expected);
    }
    expect(counts).toEqual({ window: 336, beside: 49, quiet: 45, path: 40, ok: 33, clash: 1 });
    expect(ACCEPTED4).toHaveLength(33);
  });

  it('finds a clear way only through empty cells, from the empty door to the window row', () => {
    expect(walkway(emptyRoom4())).toEqual([DOOR4, 3, 0]);
    const blocked = roomOf(1, 3, 5);
    expect(walkway(blocked)).toBeNull();
    expect(walkway(roomOf(0, 6, 8))).toBeNull();
    for (const [a, d, r] of ALL) {
      const room = roomOf(a, d, r);
      const path = walkway(room);
      if (!path) continue;
      expect(path[0]).toBe(DOOR4);
      expect(path.at(-1)!).toBeLessThan(3);
      for (let i = 1; i < path.length; i++) expect(adjacent(path[i - 1], path[i])).toBe(true);
      for (const c of path) expect(room[c]).toBeNull();
    }
  });

  it('lets any two wishes be kept together, each in exactly one plan, but never all three', () => {
    const kinds: Record<string, number> = {};
    for (const [a, d, r] of ACCEPTED4) {
      const s = served4(roomOf(a, d, r));
      const key = PIECES4.filter((p) => s[p]).join('+') || 'none';
      kinds[key] = (kinds[key] ?? 0) + 1;
    }
    expect(kinds).toEqual({
      none: 19,
      drawing: 7,
      drums: 1,
      reading: 3,
      'drawing+drums': 1,
      'drawing+reading': 1,
      'drums+reading': 1,
    });
    expect(check4(roomOf(WISH4.drawing, WISH4.drums, WISH4.reading))).toBe('clash');
  });

  it('never lets a wish change a verdict, and shows each friend need on its own', () => {
    for (const [a, d, r] of ALL) {
      const room = roomOf(a, d, r);
      const k = needsKept4(room);
      expect(k.drawing).toBe(a < 3);
      expect(k.drums).toBe(!adjacent(a, d));
      expect(k.reading).toBe(!adjacent(r, d));
      if (check4(room) === 'ok') expect(k).toEqual({ drawing: true, drums: true, reading: true });
    }
  });

  it('swaps on an occupied cell and lifts back to the tray', () => {
    const room = roomOf(0, 4, 8);
    expect(place4(room, 'drums', 0)).toEqual(roomOf(4, 0, 8));
    expect(lift4(room, 'reading').includes('reading')).toBe(false);
    const fromTray = place4(lift4(room, 'reading'), 'reading', 4);
    expect(fromTray.indexOf('drums')).toBe(-1);
  });

  it('hints reach an accepted plan from every one of the 748 states in at most three moves', () => {
    expect(STATES).toHaveLength(748);
    for (const start of STATES) {
      let room = start;
      let moves = 0;
      while (check4(room) !== 'ok') {
        const m = hintAction4(room)!;
        room = place4(room, m.piece, m.cell);
        moves++;
        expect(moves).toBeLessThanOrEqual(3);
      }
      expect(hintAction4(room)).toBeNull();
    }
  });

  it('seeds three different friends and every speaking order, and the demo plan is always accepted', () => {
    const firsts = new Set<Piece4>();
    for (let seed = 1; seed <= 60; seed++) {
      const v = pickVisit4(new Rng(seed));
      expect(new Set(Object.values(v.friends)).size).toBe(3);
      expect([...v.order].sort()).toEqual([...PIECES4].sort());
      firsts.add(v.order[0]);
      const [a, d, r] = pickDemoPlan4(new Rng(seed));
      expect(check4(roomOf(a, d, r))).toBe('ok');
    }
    expect(firsts.size).toBe(3);
  });
});
