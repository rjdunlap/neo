import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CompareTally,
  compareHelp,
  flowerEnd,
  passages,
  REVOLUTION,
  runAt,
  runEnd,
  travelLine,
} from './big-small';
import {
  compareFor,
  contacts,
  DRIVERS,
  inputOf,
  LEVELS,
  lineBoard,
  mod,
  outputOf,
  pairBoard,
  phases,
  pitchOf,
  planFor,
  propagate,
  radiusOf,
  validate,
  type Board,
} from './logic';

const all = (b: Board) => b.sockets.map(() => true);

describe('Big and small: the pairs', () => {
  it.each([false, true])(
    'both pairs mesh at centre distance 3 with radii 1 and 2 (mirrored %s)',
    (mirror) => {
      for (const d of DRIVERS) {
        const b = pairBoard(d, mirror);
        expect(validate(b)).toBe(true);
        const [a, o] = b.sockets;
        expect(Math.hypot(a.x - o.x, a.y - o.y)).toBeCloseTo(3, 9);
        expect(radiusOf(a) + radiusOf(o)).toBe(3);
        expect([radiusOf(a), radiusOf(o)].sort()).toEqual([1, 2]);
        expect(contacts(b, all(b))).toEqual([[0, 1]]);
        // Same circular pitch: pitch-circle circumference per tooth is equal on both wheels.
        expect((2 * Math.PI * radiusOf(a)) / a.teeth!).toBeCloseTo(
          (2 * Math.PI * radiusOf(o)) / o.teeth!,
          12,
        );
      }
    },
  );

  it('rejects an overlapping or clashing mixed pair, and unintended contacts', () => {
    const b = pairBoard('small');
    expect(validate({ ...b, sockets: [b.sockets[0], { ...b.sockets[1], x: 2.5 }] })).toBe(false);
    expect(validate({ ...b, sockets: [b.sockets[0], { ...b.sockets[1], x: 3.2 }] })).toBe(false);
    // Well clear is no contact, so the flower stays still.
    const far = { ...b, sockets: [b.sockets[0], { ...b.sockets[1], x: 4 }] };
    expect(validate(far)).toBe(true);
    expect(propagate(far, all(far), REVOLUTION)).toEqual([4, 0]);
  });

  it('older boards keep radius 1 and centre distance 2', () => {
    const b = lineBoard(['input', 'idler', 'output']);
    expect(b.sockets.map(radiusOf)).toEqual([1, 1, 1]);
    expect(propagate(b, all(b), 1)).toEqual([1, -1, 1]);
  });

  it('one revolution gives exactly -2 (half a turn) and -8 (two turns), with equal input motion', () => {
    expect(runEnd(pairBoard('small'))).toEqual([4, -2]);
    expect(runEnd(pairBoard('big'))).toEqual([4, -8]);
    expect(flowerEnd(pairBoard('small', true))).toBe(-2);
    expect(flowerEnd(pairBoard('big', true))).toBe(-8);
    for (const f of [0, 0.25, 0.5, 0.75, 1])
      expect(runAt(pairBoard('small'), f)[0]).toBe(runAt(pairBoard('big'), f)[0]);
  });

  it('counts complete passages so two turns read as two, and names the travel', () => {
    expect(passages(-2)).toBe(0);
    expect(passages(4)).toBe(1);
    expect(passages(-8)).toBe(2);
    expect(passages(-7.99)).toBe(1);
    expect(travelLine(-2)).toBe('gearsize.half');
    expect(travelLine(-8)).toBe('gearsize.two');
  });

  /** Offset of gear i's contact ray (towards j) from its nearest tooth centre, in its own pitches. */
  const offset = (b: Board, i: number, j: number, angle: number) => {
    const s = b.sockets;
    const ray = Math.atan2(s[j].y - s[i].y, s[j].x - s[i].x);
    return mod((ray - angle) / pitchOf(s[i]), 1);
  };

  it.each([false, true])(
    'teeth stay in mesh at the start, between and at the end of a run (mirrored %s)',
    (mirror) => {
      for (const d of DRIVERS) {
        const b = pairBoard(d, mirror);
        const ph = phases(b);
        const [i, o] = [inputOf(b), outputOf(b)];
        for (const f of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
          const q = runAt(b, f);
          const ai = ph[i] + (q[i] * Math.PI) / 2;
          const ao = ph[o] + (q[o] * Math.PI) / 2;
          const sum = mod(offset(b, i, o, ai) + offset(b, o, i, ao), 1);
          expect(sum, `${d} at ${f}`).toBeCloseTo(0.5, 9);
        }
      }
    },
  );

  it('the general phase rule matches the equal-gear one', () => {
    const b = lineBoard(['input', 'idler', 'idler', 'output'], 15, true);
    const ph = phases(b);
    const s = b.sockets;
    for (let j = 1; j < s.length; j++) {
      const alpha = Math.atan2(s[j].y - s[j - 1].y, s[j].x - s[j - 1].x);
      const p = pitchOf(s[j]);
      const m = mod(ph[j] - (-ph[j - 1] + 2 * alpha + Math.PI + p / 2), p);
      expect(Math.min(m, p - m)).toBeCloseTo(0, 9);
    }
  });

  it('every round is horizontal, unmirrored, small driver first, with two different flowers', () => {
    for (let seed = 1; seed < 30; seed++) {
      const c = compareFor(new Rng(seed));
      expect(c.swap).toBe(false);
      expect(c.small.board).toEqual(pairBoard('small'));
      expect(c.big.board).toEqual(pairBoard('big'));
      expect(c.small.flower).not.toBe(c.big.flower);
    }
  });

  it('school reaches level 5 and pre-K stops at 4', () => {
    expect(LEVELS.school).toEqual({ min: 3, max: 5 });
    expect(LEVELS.prek!.max).toBe(4);
    expect(planFor(5).level).toBe(5);
  });
});

describe('Big and small: accounting and help', () => {
  it('needs two distinct observations before Finish; replays add nothing', () => {
    const t = new CompareTally();
    expect(t.ready).toBe(false);
    expect(t.ran('small')).toBe(true);
    expect(t.ran('small')).toBe(false);
    expect(t.ready).toBe(false);
    expect(t.ran('big')).toBe(true);
    expect(t.ready).toBe(true);
    expect(t.hints).toBe(0);
    expect(t.misses).toBe(0);
  });

  it('counts help once per pair and keeps it through Start again', () => {
    const t = new CompareTally();
    t.asked('small');
    t.asked('small');
    expect(t.hints).toBe(1);
    t.asked('big');
    t.ran('small');
    t.restart();
    expect(t.hints).toBe(2);
    expect(t.observed('small')).toBe(false);
  });

  it('help leads from any state to Finish', () => {
    // Follow the help from every reachable state; each step makes progress and Finish is reached within four moves.
    for (const start of [null, 'small', 'big'] as const)
      for (const seen of [[], ['small'], ['big'], ['small', 'big']] as const) {
        const t = new CompareTally();
        for (const d of seen) t.ran(d);
        let open: 'small' | 'big' | null = start;
        let moves = 0;
        for (;;) {
          const h = compareHelp(open, t);
          if (h.kind === 'finish') break;
          if (h.kind === 'run') t.ran(h.driver);
          else open = h.driver;
          expect(++moves).toBeLessThanOrEqual(4);
        }
        expect(t.ready).toBe(true);
      }
  });

  it('nothing open: help names the first unwatched card', () => {
    const t = new CompareTally();
    expect(compareHelp(null, t)).toEqual({ kind: 'open', driver: 'small' });
    t.ran('small');
    expect(compareHelp(null, t)).toEqual({ kind: 'open', driver: 'big' });
    expect(compareHelp('small', t)).toEqual({ kind: 'switch', driver: 'big' });
  });
});
