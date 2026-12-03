import { Container, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GUIDE_CORNER } from '../../creatures/home-layout';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { levelsInOrder } from '../../progress/difficulty';
import { loadGame } from '../lazy';
import type { GameContext, RoundResult } from '../types';
import { frogHop } from './index';
import {
  firstMeet,
  landings,
  LEVELS,
  makeQuestions,
  meetings,
  ownScene,
  planFor,
  PLANS,
  TWO_LEVEL,
  TWO_PAIRS,
  TWO_TOP,
  twoLayout,
  twoMiss,
  twoQuestions,
} from './logic';
import type { TwoFrogs } from './two-scene';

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

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

const VIEWS = [
  computeView(1024, 768),
  computeView(768, 1024),
  computeView(390, 844, undefined, true),
  computeView(844, 390),
];

describe('Two frogs (level 21, NS3): bands, plan and voice', () => {
  it('is level 21 at the top of school and grownup, leaving 16–20 out of school', () => {
    expect(TWO_LEVEL).toBe(21);
    expect(PLANS[TWO_LEVEL - 1].mode).toBe('two');
    expect(planFor(21)).toBe(PLANS[20]);
    expect(ownScene('two')).toBe(true);
    expect(LEVELS.school).toEqual({
      min: 3,
      max: 21,
      order: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21],
    });
    expect(LEVELS.grownup).toEqual({
      min: 13,
      max: 21,
      order: [13, 14, 15, 20, 21],
    });
    expect(levelsInOrder(frogHop.levels('school'))).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 21,
    ]);
    expect(levelsInOrder(frogHop.levels('grownup'))).toEqual([13, 14, 15, 20, 21]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(frogHop.levels(band))).not.toContain(21);
    expect(frogHop.describeLevel(21)).toBe(PLANS[20].name);
  });

  it('has all nine voice lines under 180 chars with the expected slots', () => {
    const ids = [
      'hop.two',
      'hop.two.watch',
      'hop.two.zero',
      'hop.two.yay',
      'hop.two.again',
      'hop.two.one',
      'hop.two.none',
      'hop.two.later',
      'hop.two.hint',
    ] as const;
    for (const id of ids) {
      expect(SCRIPT[id]?.length, id).toBeGreaterThan(0);
      for (const text of SCRIPT[id]) expect(text.length, id).toBeLessThanOrEqual(180);
    }
    for (const slot of ['{a}', '{n}', '{b}', '{k}']) {
      expect(SCRIPT['hop.two'][0]).toContain(slot);
      expect(SCRIPT['hop.two.watch'][0]).toContain(slot);
    }
    expect(SCRIPT['hop.two.yay'][0]).toContain('{n}');
    expect(SCRIPT['hop.two.again'][0]).toContain('{n}');
    for (const slot of ['{a}', '{b}', '{n}']) expect(SCRIPT['hop.two.one'][0]).toContain(slot);
    expect(SCRIPT['hop.two.none'][0]).toContain('{n}');
    expect(SCRIPT['hop.two.later'][0]).toContain('{n}');
  });

  it('leaves levels 1 to 20 planning identically for the same seeds', () => {
    for (let level = 1; level <= 20; level++) {
      const a = makeQuestions(planFor(level), new Rng(17));
      const b = makeQuestions(planFor(level), new Rng(17));
      expect(b).toEqual(a);
    }
  });
});

describe('Two frogs: hop pairs, questions and miss classification', () => {
  it('computes TWO_PAIRS as every pair from 2 to 6 with lcm <= 12 and neither dividing the other', () => {
    const expected: [number, number][] = [];
    for (let a = 2; a <= 6; a++)
      for (let b = a + 1; b <= 6; b++) if (lcm(a, b) <= 12 && b % a !== 0) expected.push([a, b]);
    expect(TWO_PAIRS).toEqual(expected);
    for (const [a, b] of TWO_PAIRS) {
      expect(firstMeet(a, b)).toBe(lcm(a, b));
      const m = meetings(a, b, TWO_TOP);
      expect(m.length).toBeGreaterThanOrEqual(2);
      expect(m[0]).toBe(firstMeet(a, b));
      expect(m[1]).toBeLessThanOrEqual(TWO_TOP);
      expect(landings(a, TWO_TOP).every((n) => n % a === 0)).toBe(true);
    }
  });

  it('builds 5 questions: watch [2,3], predict [2,3], then [2,5], [3,4], [4,6] with [3,4] before [4,6]', () => {
    const swaps = new Set<boolean>();
    for (let seed = 0; seed < 200; seed++) {
      const qs = twoQuestions(new Rng(seed));
      expect(qs).toHaveLength(5);
      expect(qs[0].watch).toBe(true);
      expect(qs[1].watch).toBeUndefined();
      const pairKey = (q: (typeof qs)[number]) => [q.hopA!, q.hopB!].sort((a, b) => a - b).join(',');
      expect(pairKey(qs[0])).toBe('2,3');
      expect(pairKey(qs[1])).toBe('2,3');
      const tail = qs.slice(2).map(pairKey);
      expect([...tail].sort()).toEqual(['2,5', '3,4', '4,6']);
      expect(tail.indexOf('3,4')).toBeLessThan(tail.indexOf('4,6'));
      for (const q of qs) {
        expect(q.start).toBe(0);
        expect(q.target).toBe(lcm(q.hopA!, q.hopB!));
        swaps.add(q.hopA! < q.hopB!);
      }
    }
    expect(swaps).toEqual(new Set([true, false]));
  });

  it('classifies every pad 0 to 24 for every pair, with exactly one correct pad', () => {
    for (const [x, y] of TWO_PAIRS) {
      for (const [hopA, hopB] of [
        [x, y],
        [y, x],
      ]) {
        const q = { hopA, hopB, target: firstMeet(hopA, hopB) };
        const kinds = Array.from({ length: TWO_TOP + 1 }, (_, pad) => twoMiss(q, pad));
        expect(kinds[0]).toBe('zero');
        expect(kinds.filter((k) => k === 'correct')).toEqual(['correct']);
        expect(kinds[q.target]).toBe('correct');
        for (let pad = 1; pad <= TWO_TOP; pad++) {
          const k = kinds[pad];
          expect(['correct', 'later', 'green', 'orange', 'none']).toContain(k);
          if (pad > q.target && pad % hopA === 0 && pad % hopB === 0) expect(k).toBe('later');
          if (pad % hopA === 0 && pad % hopB !== 0) expect(k).toBe('green');
          if (pad % hopB === 0 && pad % hopA !== 0) expect(k).toBe('orange');
          if (pad % hopA !== 0 && pad % hopB !== 0) expect(k).toBe('none');
        }
      }
    }
  });
});

describe('Two frogs: layout', () => {
  type Box = { x: number; y: number; w: number; h: number };
  const overlap = (A: Box, B: Box) =>
    A.x < B.x + B.w && B.x < A.x + A.w && A.y < B.y + B.h && B.y < A.y + A.h;

  it('places 25 non-overlapping pads on screen in snake order, clear of sign and guide at four views', () => {
    for (const v of VIEWS) {
      const L = twoLayout(v, GUIDE_CORNER.w);
      const where = `${v.w}×${v.h}`;
      expect(L.pads, where).toHaveLength(25);
      expect(Math.min(L.hit.w, L.hit.h), where).toBeGreaterThanOrEqual(v.h > v.w * 1.1 ? 120 : 100);
      const boxes = L.pads.map((p) => ({
        x: p.x - L.hit.w / 2,
        y: p.y - L.hit.h / 2,
        w: L.hit.w,
        h: L.hit.h,
      }));
      const guide = { x: 0, y: v.h - GUIDE_CORNER.h, w: GUIDE_CORNER.w, h: GUIDE_CORNER.h };
      for (const b of boxes) {
        expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= v.w && b.y + b.h <= v.h, where).toBe(true);
        expect(overlap(b, guide), `${where} guide`).toBe(false);
        expect(overlap(b, L.sign), `${where} sign`).toBe(false);
      }
      for (let a = 0; a < boxes.length; a++)
        for (let b = a + 1; b < boxes.length; b++)
          expect(overlap(boxes[a], boxes[b]), `${where} ${a} and ${b}`).toBe(false);

      // Snake order: row 0 increases x, row 1 decreases x directly below row 0's end.
      const cols = v.h > v.w * 1.1 ? 5 : 9;
      expect(L.pads[cols].y).toBeGreaterThan(L.pads[0].y);
      expect(L.pads[cols].x).toBe(L.pads[cols - 1].x);
      expect(L.pads[1].x).toBeGreaterThan(L.pads[0].x);
      expect(L.pads[cols + 1].x).toBeLessThan(L.pads[cols].x);
    }
  });
});

function round(seed = 5, view = computeView(390, 844, undefined, true)) {
  const finish = vi.fn<(result: RoundResult) => void>();
  const say = vi.fn((_id: string, _vars?: Record<string, number | string>) => Promise.resolve());
  const instruct = vi.fn((_id: string, _vars?: Record<string, number | string>) => Promise.resolve());
  const ctx = {
    level: TWO_LEVEL,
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
  const game = frogHop.create(ctx) as unknown as TwoFrogs;
  game.resize(view);
  game.start();
  const flush = async () => {
    for (let i = 0; i < 400; i++) await Promise.resolve();
  };
  const tapPad = async (n: number) => {
    press.get(game.pads[n])!({} as FederatedPointerEvent);
    await flush();
  };
  return { game, finish, say, instruct, tapPad, flush };
}

describe('Two frogs: a round', () => {
  it('watches question 1 first, handles pad 0 free, names misses, glows after 2, and finishes 5', async () => {
    const { game, finish, say, instruct, tapPad, flush } = round(11);
    await flush();
    expect(instruct).toHaveBeenCalledWith(
      'hop.two.watch',
      expect.objectContaining({ a: 'green', b: 'orange' }),
    );
    expect(game.busy).toBe(false);
    expect(game.atA).toBe(0);
    expect(game.atB).toBe(0);

    // Pad 0 is never a miss.
    await tapPad(0);
    expect(say).toHaveBeenCalledWith('hop.two.zero');
    expect(game.misses).toBe(0);

    // On question 1 ([2, 3]), 5 is 'none' and 12 is 'later'.
    await tapPad(5);
    expect(say).toHaveBeenCalledWith('hop.two.none', { n: 5 });
    expect(game.glowing).toBe(0);
    await tapPad(12);
    expect(say).toHaveBeenCalledWith('hop.two.later', { n: 12 });
    expect(say).toHaveBeenCalledWith('hop.two.hint');
    expect(game.glowing).toBe(6);
    expect(game.misses).toBe(2);
    expect(game.hints).toBe(1);

    // Right tap on 6 celebrates and continues to 12.
    say.mockClear();
    await tapPad(6);
    expect(say).toHaveBeenCalledWith('hop.two.yay', { n: 6 });
    expect(say).toHaveBeenCalledWith('hop.two.again', { n: 12 });

    // Remaining 4 questions via autotouch.
    for (let i = 1; i < 5; i++) {
      const move = game.autotouch() as { tap: { on: Container } };
      expect((move.tap.on as Container & { n: number }).n).toBe(game.q.target);
      press.get(move.tap.on)!({} as FederatedPointerEvent);
      await flush();
    }
    expect(finish).toHaveBeenCalledWith({ misses: 2, hints: 1 });
  });

  it('charges askForHint once per question and names single-frog landings', async () => {
    const { game, say, tapPad, flush } = round(3);
    await flush();
    // Answer Q1 cleanly.
    await tapPad(game.q.target);
    // Q2: tap green frog's single landing (hopA).
    say.mockClear();
    const q2 = game.q;
    const single = q2.hopA!;
    await tapPad(single);
    expect(say).toHaveBeenCalledWith('hop.two.one', { a: 'green', b: 'orange', n: single });
    game.askForHint();
    game.askForHint();
    expect(game.hints).toBe(1);
    expect(game.glowing).toBe(q2.target);
  });
});
