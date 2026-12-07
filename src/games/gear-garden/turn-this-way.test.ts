import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import {
  BLOOM_TURNS,
  controlFor,
  GearTally,
  gearLayout,
  helpFor,
  lineBoard,
  Machine,
  outputOf,
  roundFor,
  SIGN_DROP,
  type Role,
} from './logic';

/** Level 4, Turn this way: the flower's arrow asks for a direction, and only turns that way bloom it. */
const BOARDS: Role[][] = [
  ['input', 'gap', 'output'],
  ['input', 'gap', 'idler', 'output'],
  ['input', 'idler', 'gap', 'output'],
];
const each = function* () {
  for (const roles of BOARDS)
    for (const mirror of [false, true])
      for (const tilt of [0, 15, -15])
        for (const want of [1, -1] as const)
          yield {
            roles,
            want,
            m: new Machine({
              board: lineBoard(roles, tilt, mirror),
              flower: 'tulip',
              color: 'pink',
              visitor: 'duck',
              want,
            }),
          };
};

describe('turn this way', () => {
  it('three gears take Turn and four take Turn-back for a clockwise request, reversed for anticlockwise, mirrored or not', () => {
    for (const { roles, want, m } of each())
      expect(controlFor(m.spec.board, want)).toBe(roles.length === 3 ? want : -want);
  });

  it('a disconnected turn is still, an opposite turn moves without progress, and a matching turn always progresses', () => {
    for (const { want, m } of each()) {
      for (const dir of [1, -1] as const) expect(m.turn(dir)).toMatchObject({ moved: false, matched: false });
      m.place(true);
      const right = controlFor(m.spec.board, want);
      const wrong = m.turn(-right as 1 | -1);
      expect(wrong).toMatchObject({ moved: true, matched: false });
      expect(m.progress).toBe(0);
      expect(m.turn(right)).toMatchObject({ moved: true, matched: true });
      expect(m.progress).toBe(1);
    }
  });

  it('following help from any state blooms the flower', () => {
    for (const { m } of each()) {
      for (let i = 0; i < 12 && !m.bloomed; i++) {
        const h = helpFor(m);
        if (h === 'place') m.place(true);
        else m.turn(h === 'back' ? -1 : 1);
      }
      expect(m.progress).toBe(BLOOM_TURNS);
    }
  });

  it('rounds: clockwise and three gears first, both directions in every round, both machines asking the same way', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const steps = roundFor(4, new Rng(seed));
      expect(steps).toHaveLength(3);
      const wants = steps.map((s) => {
        if (s.kind !== 'choice') throw new Error('level 4 is choices');
        expect(s.pair.a.want).toBe(s.pair.b.want);
        expect(s.pair.a.board.sockets).toHaveLength(3);
        expect(s.pair.b.board.sockets).toHaveLength(4);
        return s.pair.a.want;
      });
      expect(wants[0]).toBe(1);
      expect(wants).toContain(-1);
      const first = steps[0];
      if (first.kind === 'choice') expect(first.pair.swap).toBeFalsy();
    }
  });

  it('level 3 is unchanged: no request, and any connected turn counts', () => {
    const s = roundFor(3, new Rng(7))[0];
    if (s.kind !== 'choice') throw new Error('level 3 is choices');
    expect(s.pair.a.want).toBeUndefined();
    const m = new Machine(s.pair.b);
    m.place(true);
    expect(m.turn(-1).matched).toBe(true);
    expect(helpFor(m)).toBe('turn');
  });
});

describe('turn this way: help and layout', () => {
  it('a connected opposite turn is its own trial: two glow (one hint), two more turn it for her, still one hint', () => {
    const t = new GearTally();
    t.next(0);
    t.placed();
    expect(t.opposite()).toBeNull();
    expect(t.opposite()).toBe('glow');
    expect(t.glowing).toBe(true);
    expect(t.opposite()).toBeNull();
    expect(t.opposite()).toBe('install');
    expect(t.hints).toBe(1);
  });

  it('still trials before mending and opposite trials after share the one counted hint per case', () => {
    const t = new GearTally();
    t.next(0);
    t.turned(false);
    t.touched();
    expect(t.turned(false)).toBe('glow');
    t.touched();
    t.placed();
    expect(t.glowing).toBe(false);
    expect(t.opposite()).toBe('glow');
    expect(t.hints).toBe(1);
  });

  it('every level-4 machine fits with its sign on wide and upright phones, at least as large as the smallest gear', () => {
    const views = [computeView(844, 390, NO_INSETS, true), computeView(390, 844, NO_INSETS, true)];
    for (const v of views)
      for (let seed = 1; seed <= 20; seed++)
        for (const step of roundFor(4, new Rng(seed)))
          if (step.kind === 'choice')
            for (const m of [step.pair.a, step.pair.b]) {
              const l = gearLayout(v, m.board, true, true);
              expect(l, `${v.w} x ${v.h}`).not.toBeNull();
              // The sign's foot stays on the machine face.
              const out = m.board.sockets[outputOf(m.board)];
              const foot = l!.origin.y + (out.y + SIGN_DROP + 0.5) * l!.r;
              expect(foot).toBeLessThanOrEqual(l!.face.y + l!.face.h + 0.01);
            }
  });
});
