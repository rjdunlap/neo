import { Container, Point, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { levelsInOrder } from '../../progress/difficulty';
import { SCRIPT } from '../../content/voice-script';
import { howToFor } from '../../content/howto';
import { loadGame } from '../lazy';
import type { GameContext, RoundResult } from '../types';
import { stampStudio } from './index';
import {
  nearestSlot,
  PATTERN_SLOTS,
  PATTERN_STARTS,
  patternLine,
  patternNext,
  patternRound,
  patternWords,
  pixel,
  place,
  planFor,
  PLAIN_KINDS,
  roundPlan,
  SLOT_SIZE,
  slotGap,
  slotPixel,
  type SlotItem,
  type Stamp,
  stampDemo,
  stampLayout,
  unitOf,
} from './logic';

beforeAll(() => loadGame(stampStudio));

const { press } = vi.hoisted(() => ({
  press: new WeakMap<object, (event?: FederatedPointerEvent) => void>(),
}));
vi.mock('../../engine/input', async (original) => ({
  ...(await original<typeof import('../../engine/input')>()),
  onTap: (node: object, callback: (event: FederatedPointerEvent) => void) =>
    press.set(node, (event) => {
      if (event) callback(event);
    }),
}));
vi.mock('../../ui/buttons', async () => {
  const { Container } = await import('pixi.js');
  return {
    RoundButton: class extends Container {
      readonly radius: number;
      constructor(_icon: Container, _swatch: unknown, radius: number, callback: () => void) {
        super();
        this.radius = radius;
        this.addChild(new Container(), _icon);
        press.set(this, callback);
      }
    },
  };
});
vi.mock('../../audio/sfx', () => ({
  sfx: new Proxy({}, { get: () => vi.fn() }),
}));

const item = (kind: SlotItem['kind'], color: SlotItem['color'] = 'purple'): SlotItem => ({ kind, color });
const row = (s: string, color: SlotItem['color'] = 'purple') =>
  [...s].map((c) => item(({ a: 'star', b: 'flower', c: 'fish' } as const)[c as 'a'], color));

/** Make a pattern (level 14, dive slice 12): a row of six slots across the top; any stamp fits any slot. */
describe('Make a pattern (level 14)', () => {
  const plan = planFor(14);
  /** Every paper a round can be played on: the design views and phones, sideways and upright. */
  const papers = [
    { w: 1024, h: 768 },
    { w: 1400, h: 768 },
    { w: 768, h: 1024, upright: true as const },
    computeView(844, 390),
    computeView(667, 375),
    computeView(390, 844, NO_INSETS, true),
    computeView(375, 667, NO_INSETS, true),
  ].map((v) => stampLayout(v, 3, false).paper);

  it('is level 14, after 13 from pre-K up; lap, toddler and preschool are unchanged', () => {
    expect(plan.name).toMatch(/^Make a pattern/);
    expect(plan.pattern).toEqual({ slots: 6 });
    expect(levelsInOrder(stampStudio.levels('prek'))).toEqual([4, 5, 6, 12, 13, 14]);
    expect(levelsInOrder(stampStudio.levels('school'))).toEqual([5, 6, 12, 13, 14, 15, 16]);
    expect(levelsInOrder(stampStudio.levels('preschool'))).toEqual([3, 17, 4, 5, 6, 12]);
    expect(levelsInOrder(stampStudio.levels('toddler'))).toEqual([9, 10, 2, 11, 3]);
    expect(stampStudio.describeLevel!(14)).toBe(plan.name);
  });

  it('fits all six slots inside the reachable paper at every view, 100 apart sideways and never touching', () => {
    for (const p of papers) {
      const gap = slotGap(p.w);
      // A slot stamp (96 units across at size 1) never touches its neighbour.
      expect(96 * SLOT_SIZE).toBeLessThan(gap);
      if (p.w >= 640) expect(gap).toBe(100);
      for (let i = 0; i < PATTERN_SLOTS; i++) {
        const s = slotPixel(i, p.w);
        expect(s.x).toBeGreaterThanOrEqual(70);
        expect(s.x).toBeLessThanOrEqual(p.w - 70);
        expect(s.y).toBeGreaterThanOrEqual(70);
        // `place` never moves a slot, so a saved stamp sits exactly in it again.
        const back = pixel(place(s.x, s.y, p.w, p.h), p.w, p.h);
        expect(back.x).toBeCloseTo(s.x, 6);
        expect(back.y).toBeCloseTo(s.y, 6);
      }
    }
  });

  it('fills the empty slot nearest a press, and none once the row is full', () => {
    const w = 674;
    expect(nearestSlot({ x: 0, y: 400 }, [0, 1, 2, 3, 4, 5], w)).toBe(0);
    expect(nearestSlot({ x: w, y: 400 }, [0, 1, 2, 3, 4, 5], w)).toBe(5);
    expect(nearestSlot(slotPixel(1, w), [2, 3, 4, 5], w)).toBe(2);
    expect(nearestSlot({ x: 300, y: 300 }, [], w)).toBeNull();
  });

  it('finds AB, ABB and ABC repeated across six slots, and nothing else', () => {
    expect(unitOf(row('ababab'))).toEqual(row('ab'));
    expect(unitOf(row('abbabb'))).toEqual(row('abb'));
    expect(unitOf(row('abcabc'))).toEqual(row('abc'));
    // AABB is a unit of four, ending mid-unit in six slots; one stamp over and over is no unit of two different items.
    expect(unitOf(row('aabbaa'))).toBeNull();
    expect(unitOf(row('aaaaaa'))).toBeNull();
    expect(unitOf(row('abbaab'))).toBeNull();
    // A slot still empty is no pattern yet.
    expect(unitOf([...row('ababa'), null])).toBeNull();
    // The same kind in another color is another item: red, blue stars make a pattern; a stray color breaks one.
    const stars = ['red', 'blue', 'red', 'blue', 'red', 'blue'].map((c) => item('star', c as 'red'));
    expect(unitOf(stars)).toEqual([item('star', 'red'), item('star', 'blue')]);
    expect(unitOf([...row('ababa'), item('flower', 'green')])).toBeNull();
  });

  it('reads the row out truly: a pattern is noticed, anything else is hers, colors named when they differ', () => {
    expect(patternLine(row('ababab'))).toEqual({
      line: 'stamp.patternmade',
      vars: { items: 'star, flower, star, flower, star, flower' },
    });
    expect(patternLine(row('abbaab')).line).toBe('stamp.patternyours');
    const stars = ['red', 'blue', 'red', 'blue', 'red', 'blue'].map((c) => item('star', c as 'red'));
    expect(patternWords(stars)).toBe('red star, blue star, red star, blue star, red star, blue star');
    // Every sentence names each slot in order, and says "a pattern" only of a row `unitOf` finds.
    const rng = new Rng(5);
    for (let n = 0; n < 200; n++) {
      const strip = Array.from({ length: 6 }, () =>
        item(rng.pick(PLAIN_KINDS.slice(0, 3)), rng.pick(['red', 'blue'])),
      );
      const { line, vars } = patternLine(strip);
      expect(vars.items.split(', ')).toHaveLength(6);
      expect(line === 'stamp.patternmade').toBe(unitOf(strip) !== null);
    }
    for (const id of [
      'stamp.pattern',
      'stamp.patternown',
      'stamp.patternmade',
      'stamp.patternyours',
    ] as const)
      expect(SCRIPT[id]?.length).toBeGreaterThan(0);
  });

  it('starts the row in the round’s own color with stamps on offer, star and flower on a first look', () => {
    const first = roundPlan(14, new Rng(1), true);
    expect(first.plan.kinds).toEqual(['star', 'flower', 'fish']);
    expect(first.pattern!.start).toBe('ab');
    expect(first.pattern!.printed).toEqual([
      item('star', first.color),
      item('flower', first.color),
      null,
      null,
      null,
      null,
    ]);
    const starts = new Set<string>();
    for (let seed = 0; seed < 80; seed++) {
      const r = roundPlan(14, new Rng(seed));
      starts.add(r.pattern!.start);
      expect(r.scene).toBeUndefined();
      expect(new Set(r.plan.kinds).size).toBe(3);
      for (const s of r.pattern!.printed)
        if (s) {
          expect(r.plan.kinds).toContain(s.kind);
          expect(s.color).toBe(r.color);
        }
      // Going on in the starting color reaches a pattern.
      const strip = [...r.pattern!.printed];
      for (let next; (next = patternNext(strip, r.pattern!.start, r.plan.kinds, r.color));)
        strip[next.slot] = next.item;
      expect(unitOf(strip)).not.toBeNull();
    }
    expect([...starts].sort()).toEqual([...PATTERN_STARTS].sort());
  });

  it('the ghost finger fills any row, even one she changed, and then finishes', () => {
    const rng = new Rng(9);
    for (let n = 0; n < 100; n++) {
      const kinds = rng.shuffle([...PLAIN_KINDS]).slice(0, 3);
      const strip: (SlotItem | null)[] = Array.from({ length: 6 }, () =>
        rng.next() < 0.4 ? item(rng.pick([...PLAIN_KINDS]), rng.pick(['red', 'pink'])) : null,
      );
      const start = rng.pick(PATTERN_STARTS);
      for (let steps = 0; steps < 7; steps++) {
        const next = patternNext(strip, start, kinds, 'green');
        if (!next) break;
        strip[next.slot] = next.item;
      }
      expect(strip.every(Boolean)).toBe(true);
    }
    const p = { ...plan, kinds: ['star', 'flower', 'fish'] as Stamp['kind'][] };
    const base = { stamps: [], kind: 'star' as const, color: 'purple' as const };
    expect(stampDemo(p, base)).toEqual({ do: 'finish' });
    const slot = { kind: 'flower' as const, color: 'red' as const, at: { x: 0.3, y: 0.05 } };
    expect(stampDemo(p, { ...base, slot })).toEqual({ do: 'kind', kind: 'flower' });
    expect(stampDemo(p, { ...base, kind: 'flower', slot })).toEqual({ do: 'color', color: 'red' });
    expect(stampDemo(p, { ...base, kind: 'flower', color: 'red', slot })).toEqual({
      do: 'stamp',
      x: 0.3,
      y: 0.05,
    });
  });

  it('has a short how-to line for its level', () => {
    const card = howToFor(stampStudio, 14)!;
    expect(card.steps.join(' ')).toMatch(/row/);
  });
});

/** The round itself: presses fill slots, the row is read out, and only an unfinished row counts (one hint). */
describe('Make a pattern round', () => {
  function round(seed: number, lesson = false) {
    const finish = vi.fn<(result: RoundResult) => void>();
    const stage = new Container();
    const say = vi.fn();
    const instruct = vi.fn();
    const ctx = {
      level: 14,
      stage,
      say,
      instruct,
      lesson: lesson || undefined,
      rng: new Rng(seed),
      tw: { wait: () => new Promise<void>(() => {}), kill: vi.fn(), to: vi.fn(() => Promise.resolve()) },
      finish,
    } as unknown as GameContext;
    const game = stampStudio.create(ctx) as ReturnType<typeof stampStudio.create> & {
      paper: Container;
      finish: Container;
      undo: Container;
      placeGlow: Container;
      pattern: { start: string; printed: (SlotItem | null)[] };
      anchorMarks: { data: Stamp }[];
      stamps: { data: Stamp }[];
      strip(): (SlotItem | null)[];
      update(dt: number): void;
      hints: number;
      misses: number;
    };
    game.resize({ w: 390 * 2, h: 844 * 2, scale: 0.5, upright: true } as Parameters<typeof game.resize>[0]);
    game.start();
    const stamp = (x = 400, y = 900) =>
      press.get(game.paper.children[0])!({ global: new Point(x, y) } as FederatedPointerEvent);
    return { game, finish, instruct, stamp };
  }

  it('says the printed start, fills the nearest slot per press, and notices the pattern when the row is full', async () => {
    const r = round(3, true);
    expect(r.instruct).toHaveBeenCalledWith('stamp.pattern', { items: 'star, flower' });
    expect(r.game.anchorMarks).toHaveLength(2);
    // Four presses anywhere, alternating star and flower as the ghost finger would.
    for (let i = 0; i < 4; i++) {
      let move;
      while ((move = r.game.autotouch!(0)) && 'tap' in move && move.tap.on !== r.game.paper.children[0]) {
        press.get(move.tap.on as object)!();
      }
      r.stamp(100 + i * 50, 1000);
    }
    expect(r.game.strip().every(Boolean)).toBe(true);
    // A press on the bottom of the paper still landed in the top row, at the slot size.
    expect(r.game.stamps.every((s) => s.data.size === SLOT_SIZE)).toBe(true);
    expect(r.instruct).toHaveBeenLastCalledWith('stamp.patternmade', {
      items: 'star, flower, star, flower, star, flower',
    });
    // A full row frees the paper: the next press is an ordinary stamp where she pressed.
    r.stamp(400, 1000);
    expect(r.game.stamps.at(-1)!.data.size).toBe(1);
    press.get(r.game.finish)!();
    for (let i = 0; i < 40; i++) r.game.update(0.1);
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledTimes(1);
    const result = r.finish.mock.calls[0][0];
    expect([result.misses, result.hints]).toEqual([0, 0]);
    // The kept picture has the printed start first, then her five stamps.
    expect((result.creation as { stamps: Stamp[] }).stamps).toHaveLength(7);
  });

  it('reads any other full row as hers with no hint; undo frees its slot; a row left unfinished is one hint', () => {
    const a = round(11);
    const open = () => a.game.strip().filter((s) => !s).length;
    const before = open();
    a.stamp();
    expect(open()).toBe(before - 1);
    press.get(a.game.undo)!();
    expect(open()).toBe(before);
    // The printed start is never undone.
    press.get(a.game.undo)!();
    expect(open()).toBe(before);
    // The next empty slot glows after a quiet spell, and that is not a hint.
    a.game.update(12.5);
    expect(a.game.placeGlow.visible).toBe(true);
    a.stamp();
    expect(a.game.placeGlow.visible).toBe(false);
    press.get(a.game.finish)!();
    for (let i = 0; i < 40; i++) a.game.update(0.1);
    expect([a.game.misses, a.game.hints]).toEqual([0, 1]);

    // Filling the row with one stamp only (no pattern of two different items) is her own pattern, no hint.
    const b = round(11);
    while (b.game.strip().some((s) => !s)) b.stamp();
    const last = b.instruct.mock.calls.at(-1)!;
    expect(last[0]).toBe(unitOf(b.game.strip()) ? 'stamp.patternmade' : 'stamp.patternyours');
    press.get(b.game.finish)!();
    expect([b.game.misses, b.game.hints]).toEqual([0, 0]);
  });

  it('rounds start every way across seeds, the own-pattern round with an empty row', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 40; seed++) {
      const r = round(seed);
      seen.add(r.game.pattern.start);
      if (r.game.pattern.start === 'own') {
        expect(r.game.anchorMarks).toHaveLength(0);
        expect(r.instruct).toHaveBeenCalledWith('stamp.patternown', { count: 'six' });
      }
    }
    expect(seen.size).toBe(4);
    expect(patternRound(['star', 'flower', 'fish'], 'red', new Rng(0), true).start).toBe('ab');
  });
});
