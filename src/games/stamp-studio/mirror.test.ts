import { Container, Point, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import { howToFor } from '../../content/howto';
import { cleanPicture } from '../../content/creations';
import { loadGame } from '../lazy';
import type { GameContext, RoundResult } from '../types';
import { stampStudio } from './index';
import {
  FOLD,
  LIMIT,
  MIRROR_SPOTS,
  mirror,
  mirrorPress,
  onFold,
  planFor,
  roundPlan,
  STAMP_COLORS,
  STAMP_KINDS,
  type Stamp,
  stampDemo,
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

const stamp = (x: number, turns = 0, extra: Partial<Stamp> = {}): Stamp => ({
  kind: 'cat',
  color: 'orange',
  x,
  y: 0.4,
  size: 1,
  turns,
  ...extra,
});
function randomStamp(rng: Rng): Stamp {
  return {
    kind: rng.pick(STAMP_KINDS),
    color: rng.pick(STAMP_COLORS),
    x: rng.next(),
    y: rng.next(),
    size: rng.pick([0.7, 1, 1.5]),
    turns: rng.int(0, 3),
    ...(rng.next() < 0.5 ? { flip: true as const } : {}),
  };
}

/** Butterfly paper (level 15, dive slice 13): the mirror rule, pure. */
describe('Butterfly paper rules', () => {
  it('mirror is its own inverse and keeps every stamp on the paper', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 500; i++) {
      const s = randomStamp(rng);
      const m = mirror(s);
      expect(m.x).toBeGreaterThanOrEqual(0);
      expect(m.x).toBeLessThanOrEqual(1);
      expect(m.y).toBe(s.y);
      expect([m.kind, m.color, m.size]).toEqual([s.kind, s.color, s.size]);
      const back = mirror(m);
      expect(back.x).toBeCloseTo(s.x, 12);
      expect({ ...back, x: s.x }).toEqual(s);
    }
  });

  it('reverses the quarter turn and flips, so a turned stamp mirrors as its mirror image would', () => {
    expect(mirror(stamp(0.2, 1))).toEqual(stamp(0.8, 3, { flip: true }));
    expect(mirror(stamp(0.2, 2))).toEqual(stamp(0.8, 2, { flip: true }));
    expect(mirror(stamp(0.2, 0))).toEqual(stamp(0.8, 0, { flip: true }));
    // A flipped stamp mirrors back to one printed the usual way, with no `flip` key at all.
    expect('flip' in mirror(stamp(0.8, 0, { flip: true }))).toBe(false);
  });

  it('prints a press twice, mirrored, and a press near the fold once, set on the fold', () => {
    const [a, b] = mirrorPress(stamp(0.25), LIMIT);
    expect(a).toEqual(stamp(0.25));
    expect(b).toEqual(stamp(0.75, 0, { flip: true }));
    for (const x of [0.47, 0.5, 0.53]) {
      expect(onFold(x)).toBe(true);
      expect(mirrorPress(stamp(x), LIMIT)).toEqual([stamp(FOLD.x)]);
    }
    expect(onFold(0.45)).toBe(false);
    expect(mirrorPress(stamp(0.45), LIMIT)).toHaveLength(2);
    // A right-side press mirrors to the left just the same.
    expect(mirrorPress(stamp(0.9), LIMIT)[1].x).toBeCloseTo(0.1, 12);
  });

  it('counts a press two toward the limit: twelve pairs fill the paper and the thirteenth is refused', () => {
    let on: Stamp[] = [];
    for (let i = 0; i < 13; i++) on = [...on, ...mirrorPress(stamp(0.1 + i * 0.02), LIMIT - on.length)];
    expect(on).toHaveLength(LIMIT);
    expect(mirrorPress(stamp(0.2), 1)).toEqual([]);
    // One place left still takes a stamp on the fold.
    expect(mirrorPress(stamp(0.5), 1)).toHaveLength(1);
    expect(mirrorPress(stamp(0.5), 0)).toEqual([]);
  });

  it('is level 15, school only, after Make a pattern', () => {
    const plan = planFor(15);
    expect(plan.mirror).toBe(true);
    expect([plan.move, plan.transform, plan.color]).toEqual([false, false, true]);
    expect(levelsInOrder(stampStudio.levels('school'))).toEqual([5, 6, 12, 13, 14, 15, 16]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(stampStudio.levels(band))).not.toContain(15);
    expect(stampStudio.describeLevel!(15)).toBe(plan.name);
    expect(roundPlan(15, new Rng(1)).plan.kinds).toEqual(plan.kinds);
    expect(howToFor(stampStudio, 15)!.steps.join(' ')).toMatch(/mirrored/);
  });

  it('the demonstration makes a small mirrored picture with no stamp on another, then finishes', () => {
    const plan = planFor(15);
    let st = { stamps: [] as Stamp[], kind: plan.kinds[0], color: 'purple' as Stamp['color'] };
    const moves = [];
    for (let i = 0; i < 40; i++) {
      const move = stampDemo(plan, st);
      moves.push(move.do);
      if (move.do === 'finish') break;
      if (move.do === 'kind') st = { ...st, kind: move.kind };
      else if (move.do === 'color') st = { ...st, color: move.color };
      else if (move.do === 'stamp') {
        const s = { kind: st.kind, color: st.color, x: move.x, y: move.y, size: 1, turns: 0 };
        st = { ...st, stamps: [...st.stamps, ...mirrorPress(s, LIMIT - st.stamps.length)] };
      } else throw new Error(`unexpected ${move.do}`);
    }
    expect(moves.at(-1)).toBe('finish');
    expect(moves.filter((m) => m === 'stamp')).toHaveLength(MIRROR_SPOTS.length);
    // Three pairs and one on the fold; on the smallest upright paper (450 wide inside the margin) none touch.
    expect(st.stamps).toHaveLength(7);
    for (const [i, a] of st.stamps.entries())
      for (const b of st.stamps.slice(i + 1))
        expect(Math.hypot((a.x - b.x) * 450, (a.y - b.y) * 600)).toBeGreaterThan(110);
  });
});

/** The round itself: each press prints a pair, the fold prints once, undo takes both, and the kept picture remembers the flip. */
describe('Butterfly paper round', () => {
  function round(seed: number) {
    const finish = vi.fn<(result: RoundResult) => void>();
    const say = vi.fn();
    const instruct = vi.fn();
    const ctx = {
      level: 15,
      stage: new Container(),
      say,
      instruct,
      rng: new Rng(seed),
      tw: { wait: () => new Promise<void>(() => {}), kill: vi.fn(), to: vi.fn(() => Promise.resolve()) },
      finish,
    } as unknown as GameContext;
    const game = stampStudio.create(ctx) as ReturnType<typeof stampStudio.create> & {
      paper: Container;
      finish: Container;
      undo: Container;
      stamps: { data: Stamp; node: Container }[];
      update(dt: number): void;
      hints: number;
      misses: number;
    };
    // An upright phone: the paper sits at (20, 230), 590 wide.
    game.resize({ w: 780, h: 1688, scale: 0.5, upright: true } as Parameters<typeof game.resize>[0]);
    game.start();
    const at = (fx: number, fy = 0.4) =>
      press.get(game.paper.children[0])!({
        global: new Point(20 + 70 + fx * 450, 230 + 70 + fy * (1278 - 140)),
      } as FederatedPointerEvent);
    return { game, finish, say, instruct, at };
  }
  /** The drawing's own horizontal scale inside a stamp's node (negative when mirrored). */
  const artScaleX = (node: Container) => node.children[0].children[0].scale.x;

  it('prints a mirrored pair per press and one on the fold, says both sides once, and undo takes the pair', () => {
    const r = round(1);
    expect(r.instruct).toHaveBeenCalledWith('stamp.butterfly', { side: 'other' });
    r.at(0.2, 0.3);
    expect(r.game.stamps).toHaveLength(2);
    const [left, right] = r.game.stamps;
    expect(right.data.x).toBeCloseTo(1 - left.data.x, 9);
    expect(right.data.flip).toBe(true);
    expect('flip' in left.data).toBe(false);
    expect(artScaleX(left.node)).toBeGreaterThan(0);
    expect(artScaleX(right.node)).toBeLessThan(0);
    // The two copies sit either side of the fold, the same distance away.
    expect(right.node.x - 295).toBeCloseTo(295 - left.node.x, 6);
    r.at(0.7, 0.6);
    expect(r.game.stamps).toHaveLength(4);
    expect(r.say.mock.calls.filter((c) => c[0] === 'stamp.bothsides')).toHaveLength(1);
    r.at(0.51, 0.8);
    expect(r.game.stamps).toHaveLength(5);
    expect(r.game.stamps[4].data.x).toBe(FOLD.x);
    press.get(r.game.undo)!();
    expect(r.game.stamps).toHaveLength(4);
    press.get(r.game.undo)!();
    expect(r.game.stamps).toHaveLength(2);
    expect(r.game.stamps[0]).toBe(left);
  });

  it('keeps the paper within the limit, a pair at a time, then the fold still takes one', () => {
    const r = round(2);
    for (let i = 0; i < 13; i++) r.at(0.05 + (i % 6) * 0.06, 0.1 + Math.floor(i / 6) * 0.3);
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.say).toHaveBeenCalledWith('stamp.full');
    press.get(r.game.undo)!();
    r.at(0.5, 0.9);
    expect(r.game.stamps).toHaveLength(LIMIT - 1);
  });

  it('the ghost finger finishes a round; the kept picture remembers which stamps are mirrored, and they stay so as they wake', async () => {
    const r = round(3);
    for (let i = 0; i < 40 && !r.finish.mock.calls.length; i++) {
      const move = r.game.autotouch!(0);
      if (!move || !('tap' in move)) break;
      const on = move.tap.on as Container;
      if (on === r.game.paper.children[0]) {
        const { x, y } = move.tap as unknown as { x: number; y: number };
        press.get(on)!({ global: new Point(20 + x, 230 + y) } as FederatedPointerEvent);
      } else press.get(on)!();
      if (on === r.game.finish) {
        for (let k = 0; k < 40; k++) {
          r.game.update(0.1);
          for (const s of r.game.stamps) expect(artScaleX(s.node) < 0).toBe(!!s.data.flip);
        }
        await Promise.resolve();
      }
    }
    expect(r.finish).toHaveBeenCalledTimes(1);
    const result = r.finish.mock.calls[0][0];
    expect([result.misses, result.hints]).toEqual([0, 0]);
    const stamps = (result.creation as { stamps: Stamp[] }).stamps;
    expect(stamps).toHaveLength(7);
    expect(stamps.filter((s) => s.flip)).toHaveLength(3);
    // The kept picture survives the save's repair exactly.
    expect(cleanPicture(JSON.parse(JSON.stringify(result.creation)))).toEqual(result.creation);
  });
});
