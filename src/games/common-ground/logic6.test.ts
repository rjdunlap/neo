import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { stepLevel } from '../../progress/difficulty';
import { LEVELS, PIECES4, describeLevel, emptyRoom4, place4, type Piece4, type Room4 } from './logic';
import {
  CASES6,
  FIT6,
  WONT6,
  accepted6,
  applyHint6,
  check6,
  chooseEnding,
  claimWontFit,
  clash6,
  createState6,
  fits6,
  hintAction6,
  needsKept6,
  pickCase6,
  sendOut,
  type Case6,
  type State6,
} from './logic6';

const ALL_CASES = Object.keys(CASES6) as Case6[];

/** Every room with each piece on a cell or off the floor (-1), pieces apart. */
function rooms(): Room4[] {
  const out: Room4[] = [];
  for (let a = -1; a < 9; a++)
    for (let d = -1; d < 9; d++)
      for (let r = -1; r < 9; r++) {
        const cells = [a, d, r].filter((x) => x >= 0);
        if (new Set(cells).size !== cells.length) continue;
        let room = emptyRoom4();
        PIECES4.forEach((p, i) => {
          if ([a, d, r][i] >= 0) room = place4(room, p, [a, d, r][i]);
        });
        out.push(room);
      }
  return out;
}

describe('Common Ground level 6, Will it all fit?', () => {
  it('counts accepted plans as the definition lists them', () => {
    const n = (c: Case6, out: Piece4 | null = null) => accepted6(c, out).length;
    expect(FIT6.map((c) => n(c))).toEqual([4, 6, 6]);
    expect(WONT6.map((c) => n(c))).toEqual([0, 0, 0]);
    expect(accepted6('F1')).toEqual([
      [1, 7, 0],
      [1, 7, 2],
      [1, 8, 0],
      [1, 8, 2],
    ]);
    expect(accepted6('F2')).toEqual([
      [0, 2, 3],
      [0, 2, 7],
      [0, 2, 8],
      [2, 0, 5],
      [2, 0, 7],
      [2, 0, 8],
    ]);
    expect(accepted6('F3')).toEqual([
      [1, 3, 8],
      [1, 7, 0],
      [1, 7, 2],
      [1, 8, 0],
      [1, 8, 2],
      [1, 8, 3],
    ]);
    expect(PIECES4.map((p) => n('W1', p))).toEqual([2, 6, 2]);
    expect(PIECES4.map((p) => n('W2', p))).toEqual([4, 0, 4]);
    expect(PIECES4.map((p) => n('W3', p))).toEqual([4, 7, 0]);
  });

  it('names the clash as exactly the friends whose leaving makes the room fit', () => {
    for (const c of ALL_CASES) {
      const helps = fits6(c) ? [] : PIECES4.filter((p) => accepted6(c, p).length > 0);
      expect(clash6(c)).toEqual(helps);
    }
  });

  it('gives every case two extras on two different friends', () => {
    for (const c of ALL_CASES) expect(new Set(CASES6[c]).size).toBe(2);
  });

  it('names the first unmet need in order and is ok exactly on the accepted plans', () => {
    const order = ['window', 'beside', 'quiet', 'extra', 'path'];
    for (const c of ALL_CASES)
      for (const out of [null, ...PIECES4]) {
        const ok = new Set(accepted6(c, out).map((p) => p.join()));
        for (const room of rooms()) {
          if (out && room.includes(out)) continue;
          const v = check6(room, c, out);
          const plan = PIECES4.map((p) => (p === out ? -1 : room.indexOf(p))).join();
          if (v === 'unplaced') {
            expect(PIECES4.some((p) => p !== out && !room.includes(p))).toBe(true);
            continue;
          }
          expect(v === 'ok').toBe(ok.has(plan));
          expect(['ok', ...order]).toContain(v);
        }
      }
    // Level 4's order holds: an easel off the window is named before an extra need.
    const room = place4(place4(place4(emptyRoom4(), 'drawing', 4), 'drums', 0), 'reading', 2);
    expect(check6(room, 'W2')).toBe('window');
  });

  it('seeds every case, both kinds about equally, never the same case twice running', () => {
    const rng = new Rng(7);
    const seen = new Map<Case6, number>();
    let prev: Case6 | undefined;
    let fit = 0;
    for (let i = 0; i < 600; i++) {
      const c = pickCase6(rng, prev);
      expect(c).not.toBe(prev);
      seen.set(c, (seen.get(c) ?? 0) + 1);
      if (fits6(c)) fit++;
      prev = c;
    }
    expect(seen.size).toBe(6);
    expect(fit).toBeGreaterThan(240);
    expect(fit).toBeLessThan(360);
  });

  it('counts Won’t fit as a miss only in a room that fits, refuses a friend outside the clash, and lets the ending change', () => {
    const f = claimWontFit(createState6('F1'));
    expect(f.miss).toBe(true);
    expect(f.state.claimed).toBe('wrong');
    expect(claimWontFit(f.state).miss).toBe(false);
    expect(chooseEnding(f.state, 'porch').ending).toBeNull();

    const w = claimWontFit(createState6('W2'));
    expect(w.miss).toBe(false);
    expect(w.state.claimed).toBe('right');
    expect(sendOut(w.state, 'reading').state.out).toBeNull();
    let s = chooseEnding(w.state, 'porch');
    s = chooseEnding(s, 'later');
    expect(s.ending).toBe('later');
    expect(sendOut(s, 'drums').ok).toBe(false);
    const out = sendOut({ ...s, room: place4(emptyRoom4(), 'reading', 2) }, 'reading');
    expect(out.ok).toBe(true);
    expect(out.state.out).toBe('reading');
    expect(out.state.room.includes('reading')).toBe(false);
    expect(chooseEnding(out.state, 'porch').ending).toBe('later');
  });

  it('reaches ok by following the hints within 3 steps (fits) or 5 (won’t fit), sending out only a clashing friend', () => {
    const orders: Piece4[][] = [
      ['drawing', 'drums', 'reading'],
      ['reading', 'drums', 'drawing'],
      ['drums', 'reading', 'drawing'],
    ];
    for (const c of ALL_CASES)
      for (const order of orders)
        for (const room of rooms()) {
          const starts: State6[] = fits6(c)
            ? [
                { ...createState6(c), room },
                { ...createState6(c), room, claimed: 'wrong' },
              ]
            : [
                { ...createState6(c), room },
                { ...createState6(c), room, claimed: 'right' },
                { ...createState6(c), room, claimed: 'right', ending: 'later' },
                ...clash6(c).map((p): State6 => ({
                  ...createState6(c),
                  room: room.map((x) => (x === p ? null : x)),
                  claimed: 'right',
                  ending: 'porch',
                  out: p,
                })),
              ];
          for (let s of starts) {
            let steps = 0;
            for (let h = hintAction6(s, order); h; h = hintAction6(s, order)) {
              if (h.kind === 'out') expect(clash6(c)).toContain(h.piece);
              if (h.kind === 'claim') expect(fits6(c)).toBe(false);
              s = applyHint6(s, h);
              steps++;
              expect(steps).toBeLessThanOrEqual(fits6(c) ? 3 : 5);
            }
            expect(check6(s.room, c, s.out)).toBe('ok');
          }
        }
  });

  it('sits at the top of school after level 5 and of grown-up', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] });
    expect(LEVELS.grownup).toEqual({ min: 3, max: 6 });
    expect(stepLevel(5, 1, LEVELS.school!)).toBe(6);
    expect(stepLevel(6, -1, LEVELS.school!)).toBe(5);
    expect(describeLevel(6)).toBe(
      'Will it all fit: arrange the room, or show it cannot hold every need and choose a porch or taking turns',
    );
  });
});

describe('Common Ground level 6 needs kept', () => {
  it('marks every friend kept exactly when the room is ok and the way is clear', () => {
    for (const c of ALL_CASES)
      for (const out of [null, ...clash6(c)])
        for (const room of rooms()) {
          if (out && room.includes(out)) continue;
          const k = needsKept6(room, c, out);
          const all = PIECES4.every((p) => k[p]);
          const v = check6(room, c, out);
          if (v === 'ok') expect(all).toBe(true);
          if (all) expect(['ok', 'path']).toContain(v);
        }
  });
});
