import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { stepLevel } from '../../progress/difficulty';
import {
  ACCEPTED4,
  LEVELS,
  PIECES4,
  allResolved,
  check5,
  chooseAsk,
  chooseNeed,
  createState5,
  describeLevel,
  emptyRoom4,
  hintAction5,
  needsKept5,
  pickGuesses5,
  pickVisit4,
  place4,
  type Piece4,
  type Room4,
  type Verdict5,
} from './logic';

const roomOf = (a: number, d: number, r: number): Room4 =>
  place4(place4(place4(emptyRoom4(), 'drawing', a), 'drums', d), 'reading', r);
const adjacent = (x: number, y: number) =>
  Math.abs(Math.floor(x / 3) - Math.floor(y / 3)) + Math.abs((x % 3) - (y % 3)) === 1;

const ALL: [number, number, number][] = [];
for (let a = 0; a < 9; a++)
  for (let d = 0; d < 9; d++)
    for (let r = 0; r < 9; r++) if (a !== d && a !== r && d !== r) ALL.push([a, d, r]);

describe('Common Ground level 5, Guess or ask', () => {
  it('places level 5 at the top of school (skipping 4) and grown-up, with stepLevel and description', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 7, order: [1, 2, 7, 3, 5, 6] });
    expect(LEVELS.grownup).toEqual({ min: 3, max: 6 });
    expect(stepLevel(3, 1, LEVELS.school!)).toBe(5);
    expect(stepLevel(5, -1, LEVELS.school!)).toBe(3);
    expect(describeLevel(5)).toBe('Guess or ask: check which cards are guesses before arranging the room');
  });

  it('pickGuesses5 hits all 6 non-empty proper subsets and guessers are distinct from residents', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const rng = new Rng(seed);
      const g = pickGuesses5(rng);
      const n = PIECES4.filter((p) => g[p]).length;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(2);
      seen.add(PIECES4.map((p) => (g[p] ? '1' : '0')).join(''));

      const visit = pickVisit4(new Rng(seed));
      const s = createState5(new Rng(seed + 1000), visit);
      for (const p of PIECES4) expect(s.guesser[p]).not.toBe(visit.friends[p]);
    }
    expect(seen.size).toBe(6);
  });

  it('chooseNeed and chooseAsk resolve confirmed cards and guesses, and allResolved requires all 3', () => {
    const visit = pickVisit4(new Rng(7));
    const s0 = createState5(new Rng(7), visit);
    const guessPiece = PIECES4.find((p) => s0.guesses[p])!;
    const realPiece = PIECES4.find((p) => !s0.guesses[p])!;

    // Asking a real card is free and does not resolve it yet.
    const aReal = chooseAsk(s0, realPiece);
    expect(aReal.ok).toBe(true);
    expect(aReal.outcome).toBe('already-sure');
    expect(aReal.state.resolved[realPiece]).toBe(false);

    // Calling a guess a real need fails without resolving it.
    const nGuess = chooseNeed(aReal.state, guessPiece);
    expect(nGuess.ok).toBe(false);
    expect(nGuess.outcome).toBe('was-guess');
    expect(nGuess.state.resolved[guessPiece]).toBe(false);

    // Resolving each card appropriately completes Phase 1 only when all 3 are resolved.
    let s = s0;
    for (const [idx, p] of s0.order.entries()) {
      expect(allResolved(s)).toBe(false);
      const r = s.guesses[p] ? chooseAsk(s, p) : chooseNeed(s, p);
      expect(r.ok).toBe(true);
      expect(r.outcome).toBe(s.guesses[p] ? 'revealed' : 'confirmed');
      s = r.state;
      // Calling again is a no-op.
      expect(chooseNeed(s, p).outcome).toBe('already-resolved');
      expect(chooseAsk(s, p).outcome).toBe('already-resolved');
      if (idx < 2) expect(allResolved(s)).toBe(false);
    }
    expect(allResolved(s)).toBe(true);
  });

  it('check5 judges all 504 placements: 33 ok and 471 unmet reasons including path for [1, 3, 5]', () => {
    const counts: Record<string, number> = {};
    for (const [a, d, r] of ALL) {
      const room = roomOf(a, d, r);
      const v = check5(room);
      counts[v] = (counts[v] ?? 0) + 1;
      const expected: Verdict5 =
        a >= 3
          ? 'window'
          : adjacent(a, d)
            ? 'beside'
            : adjacent(r, d)
              ? 'quiet'
              : needsKept5(room).drawing && needsKept5(room).drums && needsKept5(room).reading && v === 'ok'
                ? 'ok'
                : 'path';
      if (expected !== 'ok') expect(v).toBe(expected);
    }
    expect(counts).toEqual({ window: 336, beside: 49, quiet: 45, path: 41, ok: 33 });
    expect(check5(roomOf(1, 3, 5))).toBe('path');
    expect(ACCEPTED4).toHaveLength(33);
  });

  it('hintAction5 finishes Phase 1 in at most 3 steps from any state and Phase 2 in at most 3 moves', () => {
    const visit = pickVisit4(new Rng(11));
    const base = createState5(new Rng(11), visit);
    const masks = [0, 1, 2, 3, 4, 5, 6, 7];
    for (const mask of masks) {
      const resolved: Record<Piece4, boolean> = {
        drawing: !!(mask & 1),
        drums: !!(mask & 2),
        reading: !!(mask & 4),
      };
      for (const selected of PIECES4) {
        let s = { ...base, resolved, selected };
        let steps = 0;
        while (!allResolved(s)) {
          const h = hintAction5(s, emptyRoom4());
          expect(h).not.toBeNull();
          if (!h || h.phase !== 1) throw new Error('expected phase 1 hint');
          expect(s.resolved[h.piece]).toBe(false);
          const before = { ...s.resolved };
          s = h.action === 'ask' ? chooseAsk(s, h.piece).state : chooseNeed(s, h.piece).state;
          for (const p of PIECES4) if (before[p]) expect(s.resolved[p]).toBe(true);
          steps++;
          expect(steps).toBeLessThanOrEqual(3);
        }
        // In Phase 2, sample a few rooms including blocked ones.
        for (const [a, d, r] of [
          [-1, -1, -1],
          [1, 3, 5],
          [4, 8, 0],
          [0, 2, 6],
        ] as const) {
          let room = emptyRoom4();
          if (a >= 0) room = place4(room, 'drawing', a);
          if (d >= 0) room = place4(room, 'drums', d);
          if (r >= 0) room = place4(room, 'reading', r);
          let moves = 0;
          while (check5(room) !== 'ok') {
            const h = hintAction5(s, room);
            if (!h || h.phase !== 2) throw new Error('expected phase 2 hint');
            room = place4(room, h.piece, h.cell);
            moves++;
            expect(moves).toBeLessThanOrEqual(3);
          }
          expect(hintAction5(s, room)).toBeNull();
        }
      }
    }
  });
});
