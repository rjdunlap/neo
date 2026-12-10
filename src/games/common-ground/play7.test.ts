import { Container } from 'pixi.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Lifetime } from '../../engine/lifetime';
import { Rng } from '../../engine/random';
import type { Game, GameContext } from '../types';
import { create } from './game';

const { taps, drags } = vi.hoisted(() => ({
  taps: new WeakMap<object, () => void>(),
  drags: new WeakMap<object, { onPick?: () => void; onDrop: (x: number, y: number) => boolean }>(),
}));

vi.mock('../../engine/input', () => ({
  onTap: (node: object, fn: () => void) => taps.set(node, fn),
  palmOnGlass: () => false,
  watchTaps: vi.fn(),
  gaze: { x: 0, y: 0, at: 0 },
}));

vi.mock('../../engine/drag', () => ({
  draggable: (
    node: object,
    _tw: unknown,
    options: { onPick?: () => void; onDrop: (x: number, y: number) => boolean },
  ) => {
    drags.set(node, options);
    return { enabled: true, dragging: false, held: false, home: { x: 0, y: 0 }, destroy: vi.fn() };
  },
}));

vi.mock('../../audio/sfx', () => ({ sfx: { tick: vi.fn(), bell: vi.fn(), boing: vi.fn() } }));
vi.mock('../../ui/text', async () => {
  const { Container } = await import('pixi.js');
  return {
    label: (text: string) => Object.assign(new Container(), { text }),
    namePill: () => new Container(),
  };
});

const lifetimes: Lifetime[] = [];

afterEach(() => {
  while (lifetimes.length) lifetimes.pop()!.destroy();
  vi.unstubAllGlobals();
});

function makeRound(seed: number) {
  vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
  const lifetime = new Lifetime();
  lifetimes.push(lifetime);
  const tweenImmediate = {
    to: (obj: Record<string, number>, props: Record<string, number>) => {
      Object.assign(obj, props);
      return Promise.resolve();
    },
    wait: () => Promise.resolve(),
    kill: vi.fn(),
  };
  const ctx = {
    get alive() {
      return lifetime.alive;
    },
    own: lifetime.own.bind(lifetime),
    listen: lifetime.listen.bind(lifetime),
    level: 7,
    childName: 'Mia',
    demo: true,
    stage: new Container(),
    view: { w: 768, h: 1024, scale: 1, upright: true },
    rng: new Rng(seed),
    tw: tweenImmediate,
    track: <T>(x: T) => x,
    untrack: vi.fn(),
    say: vi.fn(() => Promise.resolve()),
    instruct: vi.fn(() => Promise.resolve()),
    finish: vi.fn(),
  } as unknown as GameContext;
  const g = create(ctx) as Game;
  g.start();
  return { g, ctx };
}

describe('Common Ground level 7 autotouch', () => {
  it('finishes 50 seeded rounds with 0 misses and 0 hints', async () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { g, ctx } = makeRound(seed);
      for (let step = 0; step < 30; step++) {
        await Promise.resolve();
        await Promise.resolve();
        if ((ctx.finish as ReturnType<typeof vi.fn>).mock.calls.length > 0) break;
        const intent = g.autotouch!(0);
        if (!intent) break;
        if ('tap' in intent) {
          const fn = taps.get(intent.tap.on);
          if (fn) fn();
          else (intent.tap.on as Container).emit('pointerdown', {} as never);
        } else if ('drag' in intent) {
          const d = drags.get(intent.drag.on);
          d?.onPick?.();
          d?.onDrop(intent.to.x ?? 0, intent.to.y ?? 0);
        }
      }
      for (let i = 0; i < 10; i++) await Promise.resolve();
      expect(ctx.finish).toHaveBeenCalledTimes(1);
      expect(ctx.finish).toHaveBeenCalledWith({ misses: 0, hints: 0 });
      // The change is to the other wall, and the ghost finger moves only the cushion, so the basket stayed.
      const lines = (fn: unknown) => (fn as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0] as string);
      expect(lines(ctx.instruct).filter((k) => k.endsWith('.change'))).toHaveLength(1);
      expect(lines(ctx.instruct)).toContain(
        (g as unknown as { visit: { fixture: string } }).visit.fixture === 'window'
          ? 'common-ground.door.change'
          : 'common-ground.window.change',
      );
      expect(lines(ctx.say)).toContain('common-ground.door.kept');
      g.destroy();
    }
  });

  it('finishes a round through three hints with the pet carrying out the steps', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { g, ctx } = makeRound(seed);
      for (let step = 0; step < 30; step++) {
        await Promise.resolve();
        if ((ctx.finish as ReturnType<typeof vi.fn>).mock.calls.length > 0) break;
        const round = g as unknown as { giveHint(): void; nextMove(): unknown; go: object };
        round.giveHint();
        // Once no step is left, Visit is the only move (the ghost finger's optional plant is left out): tap it.
        if (!round.nextMove()) taps.get(round.go)?.();
      }
      for (let i = 0; i < 10; i++) await Promise.resolve();
      expect(ctx.finish).toHaveBeenCalledTimes(1);
      const [{ misses, hints }] = (ctx.finish as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(misses).toBe(0);
      expect(hints).toBeGreaterThan(0);
      g.destroy();
    }
  });
});
