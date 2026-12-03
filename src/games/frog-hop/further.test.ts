import { Container, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadGame } from '../lazy';
import { GUIDE_CORNER } from '../../creatures/home-layout';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { levelsInOrder } from '../../progress/difficulty';
import type { GameContext, RoundResult } from '../types';
import { frogHop } from './index';
import {
  answerSlot,
  FURTHER_APART,
  FURTHER_FIRST,
  FURTHER_HIT,
  FURTHER_LEVEL,
  furtherQuestions,
  hopLayout,
  PLANS,
  planFor,
} from './logic';

beforeAll(() => loadGame(frogHop));

const { press } = vi.hoisted(() => ({ press: new Map<object, (e: FederatedPointerEvent) => void>() }));
vi.mock('../../engine/input', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../engine/input')>()),
  onTap: (node: object, fn: (e: FederatedPointerEvent) => void) => press.set(node, fn),
}));
vi.mock('../../audio/sfx', () => ({
  sfx: {
    pop: vi.fn(),
    splash: vi.fn(),
    croak: vi.fn(),
    sparkle: vi.fn(),
    boing: vi.fn(),
    whoosh: vi.fn(),
    squeak: vi.fn(),
    tada: vi.fn(),
  },
}));
vi.mock('../../art/scenery', async () => {
  const { Container } = await import('pixi.js');
  return {
    Backdrop: class extends Container {
      resize() {}
    },
  };
});
vi.mock('../../ui/text', async () => {
  const { Container } = await import('pixi.js');
  return { label: (text: string) => Object.assign(new Container(), { text }) };
});

const VIEWS = [
  ...[
    [1024, 768],
    [768, 1024],
    [390, 844],
    [844, 390],
  ].map(([w, h]) => computeView(w, h)),
  ...[
    [390, 844],
    [360, 780],
  ].map(([w, h]) => computeView(w, h, undefined, true)),
];

const plan = planFor(FURTHER_LEVEL);

describe('Who is further along? (level 19): bands and numbering', () => {
  it("is level 19, pre-K's entry after 18, and not in school", () => {
    expect(PLANS[FURTHER_LEVEL - 1].mode).toBe('further');
    expect(levelsInOrder(frogHop.levels('prek'))).toEqual([1, 2, 18, 19, 3, 4]);
    expect(frogHop.levels('school')).toEqual({
      min: 3,
      max: 21,
      order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21],
    });
    expect(frogHop.entryLevels).toEqual([16, 17, 18, 19]);
    expect(frogHop.describeLevel(19)).toMatch(/^Who is further along/);
  });

  it('has its voice lines with the slots it fills', () => {
    expect(SCRIPT['hop.further'][0]).toContain('from 0');
    // Slots keep the ask on device speech, and name both frogs in an order that never gives the answer away.
    for (const slot of ['{a}', '{b}']) expect(SCRIPT['hop.further'][0]).toContain(slot);
    expect(SCRIPT['hop.wrong.further'][0]).toContain('{m}');
    for (const slot of ['{n}', '{m}']) expect(SCRIPT['hop.further.yay'][0]).toContain(slot);
  });
});

describe('Who is further along?: the questions', () => {
  const rounds = Array.from({ length: 400 }, (_, seed) => furtherQuestions(plan, new Rng(seed)));

  it('puts two frogs on different pads 1 to 8, 1 to 6 apart, the answer the further one', () => {
    for (const qs of rounds) {
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        const apart = q.target - q.start;
        expect(apart).toBeGreaterThanOrEqual(FURTHER_APART.min);
        expect(apart).toBeLessThanOrEqual(FURTHER_APART.max);
        expect(q.start).toBeGreaterThanOrEqual(1);
        expect(q.target).toBeLessThanOrEqual(8);
        expect(q.lo).toBe(0);
        expect(answerSlot('further', q, q.lo)).toBe(Math.max(q.start, q.target));
      }
    }
  });

  it('opens on 3 and 7, has one question a pad apart, and never repeats the answer pad two running', () => {
    for (const qs of rounds) {
      expect([qs[0].start, qs[0].target]).toEqual([FURTHER_FIRST.start, FURTHER_FIRST.target]);
      expect(qs.some((q) => q.target - q.start === 1)).toBe(true);
      for (let i = 1; i < qs.length; i++) expect(qs[i].target).not.toBe(qs[i - 1].target);
    }
  });

  it('seeds which frog is ahead, so both colours lead', () => {
    expect(new Set(rounds.flatMap((qs) => qs.map((q) => q.ahead)))).toEqual(new Set([0, 1]));
  });
});

describe('Who is further along?: layout', () => {
  type Box = { x: number; y: number; w: number; h: number };
  const overlap = (A: Box, B: Box) =>
    A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h;

  it("gives every frog's column a box of 100 or more that overlaps no other and stays on screen", () => {
    for (const v of VIEWS) {
      const L = hopLayout(v, 'further', GUIDE_CORNER.w);
      const where = `${v.w}×${v.h}`;
      const boxes = L.pads.map((p) => ({
        x: p.x - FURTHER_HIT.w / 2,
        y: p.y - FURTHER_HIT.up,
        w: FURTHER_HIT.w,
        h: FURTHER_HIT.h,
      }));
      const guide = { x: 0, y: v.h - GUIDE_CORNER.h, w: GUIDE_CORNER.w, h: GUIDE_CORNER.h };
      for (const b of boxes) {
        expect(Math.min(b.w, b.h), where).toBeGreaterThanOrEqual(100);
        expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= v.w && b.y + b.h <= v.h, where).toBe(true);
        expect(overlap(b, guide), `${where} guide`).toBe(false);
      }
      for (let a = 0; a < boxes.length; a++)
        for (let b = a + 1; b < boxes.length; b++)
          expect(overlap(boxes[a], boxes[b]), `${where} ${a} and ${b}`).toBe(false);
    }
  });
});

interface FurtherGame {
  q: ReturnType<typeof furtherQuestions>[number];
  index: number;
  misses: number;
  hints: number;
  at: number;
  at2: number;
  pads: (Container & { n: number })[];
  glowing: Container | null;
  autotouch(): { tap: { on: Container } } | null;
  resize(v: unknown): void;
  start(): void;
}

function round(seed = 7, view = computeView(390, 844, undefined, true)) {
  const finish = vi.fn<(result: RoundResult) => void>();
  const say = vi.fn((_id: string, _vars?: Record<string, number>) => Promise.resolve());
  const instruct = vi.fn((_id: string, _vars?: Record<string, number | string>) => Promise.resolve());
  const ctx = {
    level: FURTHER_LEVEL,
    view,
    rng: new Rng(seed),
    stage: new Container(),
    say,
    instruct,
    finish,
    pet: { cheer: vi.fn() },
    particles: { burst: vi.fn() },
    tw: {
      to: (target: Record<string, number>, props: Record<string, number>) => {
        Object.assign(target, props);
        return Promise.resolve();
      },
      wait: () => Promise.resolve(),
      busy: () => false,
    },
  } as unknown as GameContext;
  const game = frogHop.create(ctx) as unknown as FurtherGame;
  game.resize(view);
  game.start();
  const flush = async () => {
    for (let i = 0; i < 300; i++) await Promise.resolve();
  };
  const tapPad = async (n: number) => {
    press.get(game.pads.find((p) => p.n === n)!)!({} as FederatedPointerEvent);
    await flush();
  };
  return { game, finish, say, instruct, tapPad, flush };
}

describe('Who is further along?: a round', () => {
  it('seats the frogs, replays both trips counting to the further pad on a right tap, and finishes after five', async () => {
    const { game, finish, say, instruct, tapPad, flush } = round();
    await flush();
    for (let i = 0; i < 5; i++) {
      const q = game.q;
      const [id, names] = instruct.mock.lastCall!;
      expect(id).toBe('hop.further');
      expect(new Set(Object.values(names!))).toEqual(new Set(['green', 'orange']));
      expect([game.at, game.at2].sort((a, b) => a - b)).toEqual([q.start, q.target]);
      expect(q.ahead === 0 ? game.at : game.at2).toBe(q.target);
      say.mockClear();
      await tapPad(q.target);
      const counts = say.mock.calls.filter(([id]) => id === 'count').map(([, v]) => v?.n);
      expect(counts).toEqual(Array.from({ length: q.target }, (_, k) => k + 1));
      expect(say).toHaveBeenCalledWith('hop.further.yay', { n: q.target, m: q.start });
    }
    expect(finish).toHaveBeenCalledWith({ misses: 0, hints: 0 });
  });

  it("names the nearer frog's pad, replays its shorter trip, and after two misses glows the further pad with one hint", async () => {
    const { game, finish, say, tapPad, flush } = round(3);
    await flush();
    const q = game.q;
    await tapPad(q.start);
    expect(say).toHaveBeenCalledWith('hop.wrong.further', { m: q.start });
    expect(say.mock.calls.filter(([id]) => id === 'count').map(([, v]) => v?.n)).toEqual(
      Array.from({ length: q.start }, (_, k) => k + 1),
    );
    expect(game.glowing).toBeNull();
    await tapPad(q.start);
    expect(game.hints).toBe(1);
    expect(game.glowing).toBe(game.pads.find((p) => p.n === q.target));
    await tapPad(q.target);
    expect(game.index).toBe(1);
    for (let i = 1; i < 5; i++) await tapPad(game.q.target);
    expect(finish).toHaveBeenCalledWith({ misses: 2, hints: 1 });
  });

  it('treats a pad with no frog as free, and has a bot that taps the further frog', async () => {
    const { game, finish, instruct, flush } = round(11);
    await flush();
    const empty = game.pads.find((p) => p.n !== game.q.start && p.n !== game.q.target)!;
    instruct.mockClear();
    for (let i = 0; i < 2; i++) press.get(empty)!({} as FederatedPointerEvent);
    await flush();
    expect(game.misses).toBe(0);
    expect(instruct.mock.calls.map(([id]) => id)).toContain('hop.further');
    expect((empty.hitArea as Rectangle).height).toBe(FURTHER_HIT.h);
    for (let i = 0; i < 5; i++) {
      const move = game.autotouch()!;
      expect((move.tap.on as Container & { n: number }).n).toBe(game.q.target);
      press.get(move.tap.on)!({} as FederatedPointerEvent);
      await flush();
    }
    expect(finish).toHaveBeenCalledTimes(1);
  });
});
