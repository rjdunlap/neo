import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { stepLevel } from '../../progress/difficulty';
import {
  CELLS,
  FIXTURES,
  LEVELS,
  beside,
  check,
  describeLevel,
  emptyRoom,
  fixtureRow,
  hintAction7,
  otherFixture,
  place,
  pushUndo,
  rowOf,
  undo,
  type Fixture,
  type Piece,
  type Room,
} from './logic';

/** Every arrangement: cushion and basket on distinct cells, the plant omitted or on one of the four others. */
function arrangements(): Room[] {
  const out: Room[] = [];
  for (let c = 0; c < CELLS; c++)
    for (let b = 0; b < CELLS; b++) {
      if (b === c) continue;
      const base = emptyRoom().map((_, i) => (i === c ? 'cushion' : i === b ? 'basket' : null)) as Room;
      out.push(base);
      for (let p = 0; p < CELLS; p++)
        if (p !== c && p !== b) out.push(base.map((x, i) => (i === p ? 'plant' : x)));
    }
  return out;
}
const at = (room: Room, piece: Piece) => room.indexOf(piece);
const cells = Array.from({ length: CELLS }, (_, i) => i);
/** The rooms that keep level 1's requests for `first`: what she previews before the change. */
const previews = (first: Fixture) => arrangements().filter((r) => check(r, first) === 'ok');

describe('Common Ground level 7: now by the door', () => {
  it('swaps the fixtures, and the swap is its own inverse', () => {
    expect(otherFixture('window')).toBe('door');
    expect(otherFixture('door')).toBe('window');
    for (const f of FIXTURES) expect(otherFixture(otherFixture(f))).toBe(f);
  });

  it('accepts exactly 35 of the 150 arrangements after the change, and never the preview itself', () => {
    const all = arrangements();
    expect(all).toHaveLength(150);
    for (const first of FIXTURES) {
      const moved = otherFixture(first);
      expect(all.filter((r) => check(r, moved) === 'ok')).toHaveLength(35);
      const shown = previews(first);
      expect(shown).toHaveLength(35);
      for (const room of shown) expect(check(room, moved)).not.toBe('ok');
    }
  });

  it('repairs every preview with one cushion move (1, 2 or 3 cells), and with one basket or plant move exactly when the swap allows', () => {
    const seen = new Set<number>();
    for (const first of FIXTURES) {
      const moved = otherFixture(first);
      const row = fixtureRow(moved);
      for (const room of previews(first)) {
        const c = at(room, 'cushion'),
          b = at(room, 'basket'),
          p = at(room, 'plant');
        const across = rowOf(b) !== rowOf(c);
        // The cushion lands beside the basket in the new row, or (across) on the basket, which swaps into its old cell.
        const repairs = cells.filter((i) => (rowOf(i) === row && beside(i, b)) || (across && i === b));
        const byCushion = cells.filter((i) => check(place(room, 'cushion', i), moved) === 'ok');
        expect(byCushion).toEqual(repairs);
        expect(byCushion.length).toBe(!across ? 1 : b % 3 === 1 ? 3 : 2);
        seen.add(byCushion.length);
        const byBasket = cells.filter((i) => check(place(room, 'basket', i), moved) === 'ok');
        expect(byBasket).toEqual(across ? [c] : []);
        const byPlant = cells.filter((i) => check(place(room, 'plant', i), moved) === 'ok');
        expect(byPlant).toEqual(p >= 0 && repairs.includes(p) ? [c] : []);
      }
    }
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it('hints one cushion move from every preview, and reaches ok in at most three moves from any state', () => {
    for (const first of FIXTURES) {
      const moved = otherFixture(first);
      for (const room of previews(first)) {
        const move = hintAction7(room, moved)!;
        expect(move.piece).toBe('cushion');
        expect(check(place(room, move.piece, move.cell), moved)).toBe('ok');
      }
    }
    const starts: Room[] = [emptyRoom(), ...arrangements()];
    for (const piece of ['cushion', 'basket'] as Piece[])
      for (const room of arrangements()) starts.push(room.map((p) => (p === piece ? null : p)) as Room);
    for (const moved of FIXTURES)
      for (const start of starts) {
        let room = start;
        let moves = 0;
        for (;;) {
          const move = hintAction7(room, moved);
          if (!move) break;
          expect(move.cell).toBeGreaterThanOrEqual(0);
          expect(move.cell).toBeLessThan(CELLS);
          room = place(room, move.piece, move.cell);
          expect(++moves).toBeLessThanOrEqual(3);
        }
        expect(check(room, moved)).toBe('ok');
      }
  });

  it('undo restores the preview when the stack empties', () => {
    const rng = new Rng(11);
    for (const start of previews('door')) {
      let room: Room = start;
      let stack: readonly Room[] = [];
      const pieces: Piece[] = ['cushion', 'basket', 'plant'];
      const n = rng.int(0, 6);
      for (let i = 0; i < n; i++) {
        stack = pushUndo(stack, room);
        room = place(room, pieces[rng.int(0, 2)], rng.int(0, CELLS - 1));
      }
      for (let i = 0; i < n; i++) ({ room, stack } = undo(room, stack));
      expect(room).toEqual(start);
      expect(stack).toHaveLength(0);
    }
  });

  it('sits straight after level 2 in school and stays out of the grown-up band', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] });
    expect(LEVELS.grownup).toEqual({ min: 3, max: 6 });
    expect(stepLevel(2, 1, LEVELS.school!)).toBe(7);
    expect(stepLevel(7, 1, LEVELS.school!)).toBe(3);
    expect(stepLevel(7, -1, LEVELS.school!)).toBe(2);
    expect(describeLevel(7)).toMatch(/^Now by the door/);
    expect(describeLevel(6)).toMatch(/^Will it all fit/);
  });
});
