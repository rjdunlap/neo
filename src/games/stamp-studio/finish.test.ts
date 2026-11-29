import { Container, Point, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadGame } from '../lazy';
import type { GameContext, RoundResult } from '../types';
import { stampStudio } from './index';
import { Rng } from '../../engine/random';
import { LIMIT, STAMP_NAMES, type StampPlan, type Stamp } from './logic';
import * as artwork from './art';

beforeAll(() => loadGame(stampStudio));

const { press, pick } = vi.hoisted(() => ({
  press: new WeakMap<object, (event?: FederatedPointerEvent) => void>(),
  pick: new WeakMap<object, () => void>(),
}));
vi.mock('../../engine/input', () => ({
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
vi.mock('../../engine/drag', () => ({
  draggable: (node: object, _tw: unknown, opts: { onPick: () => void }) => {
    pick.set(node, opts.onPick);
    return { enabled: true, home: { x: 0, y: 0 }, destroy: vi.fn() };
  },
}));
vi.mock('../../audio/sfx', () => ({
  sfx: {
    sparkle: vi.fn(),
    boing: vi.fn(),
    pop: vi.fn(),
    tick: vi.fn(),
    marimba: vi.fn(),
    bell: vi.fn(),
    splash: vi.fn(),
    squish: vi.fn(),
    animal: vi.fn(),
  },
}));

/** Exercise the game's real editing/finish callbacks, holding its scene-owned celebration wait open. */
function round(level: number) {
  const finish = vi.fn<(result: RoundResult) => void>();
  const stage = new Container();
  const say = vi.fn();
  const instruct = vi.fn();
  const ctx = {
    level,
    stage,
    say,
    instruct,
    rng: new Rng(42),
    tw: {
      wait: () => new Promise<void>(() => {}),
      kill: vi.fn(),
      to: vi.fn(() => Promise.resolve()),
    },
    finish,
  } as unknown as GameContext;
  const game = stampStudio.create(ctx) as ReturnType<typeof stampStudio.create> & {
    paper: Container;
    selection: Container;
    finish: Container;
    undo: Container;
    turn: Container;
    grow: Container;
    bin: Container;
    play: Container;
    setsButton: Container;
    setButtons: Container[];
    setsOpen: boolean;
    activeKinds: Stamp['kind'][];
    scene?: Stamp['kind'] extends never ? never : string;
    played: Stamp[];
    woken: Stamp[];
    stamps: { data: Stamp; node: Container; drag?: { enabled: boolean; destroy: () => void } }[];
    done: boolean;
    plan: StampPlan;
    color: Stamp['color'];
    choices: Container[];
    colors: Container[];
    asks: Stamp['kind'][];
    choiceGlow: Container;
    hintKind: Stamp['kind'] | null;
    misses: number;
    hints: number;
  };
  game.resize({ w: 1024, h: 768 } as Parameters<typeof game.resize>[0]);
  const stamp = (x = 400, y = 300) =>
    press.get(game.paper.children[0])!({ global: new Point(x, y) } as FederatedPointerEvent);
  const cleanup = () => {
    game.destroy();
    stage.destroy({ children: true });
  };
  // The wake-up after the arrow runs on the scene's frames, at most 2.5 s; `wake` plays it through.
  // At the tell-back levels the round also waits for the pet's sentence, whose promise settles between frames.
  const wakeUp = async () => {
    for (let i = 0; i < 30; i++) game.update(0.1);
    for (let i = 0; i < 3; i++) await Promise.resolve();
    game.update(0.1);
  };
  return { game, finish, say, instruct, kill: ctx.tw.kill, stamp, wake: wakeUp, cleanup };
}

describe('Stamp Studio play the picture', () => {
  it('plays stamps left to right, skips one removed mid-play, and stops when the picture is finished', async () => {
    const { sfx } = await import('../../audio/sfx');
    const r = round(4);
    r.stamp(700, 300);
    r.stamp(300, 500);
    r.stamp(500, 200);
    r.stamp(900, 400);
    expect(r.game.play.visible).toBe(true);
    press.get(r.game.play)!();
    r.game.update(0.05);
    expect(r.game.played.map((s) => s.x)).toEqual([r.game.stamps[1].data.x]);
    // The bin takes away the latest-picked stamp (the rightmost), which then never sounds.
    press.get(r.game.bin)!();
    for (let i = 0; i < 10; i++) r.game.update(0.1);
    expect(r.game.played.map((s) => s.x)).toEqual([1, 2, 0].map((i) => r.game.stamps[i].data.x));
    // Playing again starts over; finishing stops it, and play does nothing after the arrow.
    press.get(r.game.play)!();
    r.game.update(0.05);
    press.get(r.game.finish)!();
    const sounded = vi.mocked(sfx.marimba).mock.calls.length;
    for (let i = 0; i < 10; i++) r.game.update(0.1);
    press.get(r.game.play)!();
    for (let i = 0; i < 10; i++) r.game.update(0.1);
    expect(vi.mocked(sfx.marimba).mock.calls.length).toBe(sounded);
    expect(r.game.play.visible).toBe(false);
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledWith(expect.objectContaining({ misses: 0, hints: 0 }));
    r.cleanup();
  });
  it('has no play button at levels 1, 2 and 7', () => {
    for (const level of [1, 2, 7]) {
      const r = round(level);
      r.stamp();
      expect(r.game.play.visible).toBe(false);
      r.cleanup();
    }
  });
});

describe('Stamp Studio finished picture', () => {
  it.each([1, 2, 3, 4, 5, 6])(
    'ignores late Undo/Turn/Big and finishes exactly once at level %i',
    async (level) => {
      const r = round(level);
      r.stamp();
      r.stamp();
      // Undo and transforms remain real editing actions before finishing.
      if (level >= 4) {
        press.get(r.game.turn)!();
        press.get(r.game.grow)!();
      }
      press.get(r.game.undo)!();
      expect(r.game.stamps).toHaveLength(1);
      r.stamp();
      const before = r.game.stamps.map((s) => ({ ...s.data }));
      press.get(r.game.finish)!();
      expect(r.game.done).toBe(true);
      expect(r.finish).not.toHaveBeenCalled();
      press.get(r.game.undo)!();
      press.get(r.game.turn)!();
      press.get(r.game.grow)!();
      press.get(r.game.finish)!();
      expect(r.game.stamps.map((s) => s.data)).toEqual(before);
      expect(r.game.stamps.every((s) => !s.drag || !s.drag.enabled)).toBe(true);
      await r.wake();
      await Promise.resolve();
      expect(r.finish).toHaveBeenCalledExactlyOnceWith({
        misses: 0,
        hints: 0,
        creation: {
          kind: 'picture',
          ...(r.game.scene ? { scene: r.game.scene } : {}),
          stamps: before,
        },
      });
      r.cleanup();
    },
  );

  it('at level 5 the pet tells the picture back, and the round waits until it has said it', async () => {
    const r = round(5);
    let said = () => {};
    r.say.mockImplementation((line: string) =>
      line.startsWith('stamp.tell') ? new Promise<void>((resolve) => (said = resolve)) : undefined,
    );
    r.stamp();
    r.stamp(600, 300);
    press.get(r.game.finish)!();
    const tells = r.say.mock.calls.filter(([line]) => String(line).startsWith('stamp.tell'));
    expect(tells).toHaveLength(1);
    expect(r.say.mock.calls.some(([line]) => line === 'stamp.done')).toBe(false);
    expect(tells[0][1]).toEqual(expect.objectContaining({ things: expect.stringMatching(/^two /) }));
    await r.wake();
    expect(r.finish).not.toHaveBeenCalled();
    said();
    await r.wake();
    expect(r.finish).toHaveBeenCalledTimes(1);
    r.cleanup();
  });

  it('level 4 has no tell-back: the pet says its usual line', async () => {
    const r = round(4);
    r.stamp();
    press.get(r.game.finish)!();
    expect(r.say.mock.calls.some(([line]) => line === 'stamp.done')).toBe(true);
    await r.wake();
    expect(r.finish).toHaveBeenCalledTimes(1);
    r.cleanup();
  });

  it('copies the completed picture before the delayed handoff, independently of live marks', async () => {
    const r = round(4);
    r.stamp();
    const before = r.game.stamps.map((s) => ({ ...s.data }));
    press.get(r.game.finish)!();
    // A callback retaining a mark must not change the already finished creation.
    Object.assign(r.game.stamps[0].data, { turns: 3, size: 1.3, x: 0.9 });
    await r.wake();
    await Promise.resolve();
    expect(r.finish.mock.calls[0][0].creation).toEqual({ kind: 'picture', stamps: before });
    r.cleanup();
  });
});

describe('Stamp Studio choices and speech', () => {
  it('draws the choice in the color it places, and redraws choices when the color changes', () => {
    const draw = vi.spyOn(artwork, 'stampArt');
    const r = round(3);
    expect(draw.mock.calls.filter(([, , radius]) => radius === 33).map(([, color]) => color)).toEqual(
      Array(3).fill(r.game.color),
    );
    draw.mockClear();
    press.get(r.game.colors[r.game.color === 'orange' ? 2 : 1])!();
    expect(draw.mock.calls.filter(([, , radius]) => radius === 33).map(([, color]) => color)).toEqual(
      Array(3).fill(r.game.color),
    );
    r.stamp();
    expect(r.game.stamps[0].data.color).toBe(r.game.color);
    r.cleanup();
    draw.mockRestore();
  });

  it('says each chosen kind once per round, using its spoken name', () => {
    const r = round(2);
    press.get(r.game.choices[0])!();
    press.get(r.game.choices[0])!();
    press.get(r.game.choices[1])!();
    press.get(r.game.choices[0])!();
    expect(r.say.mock.calls.filter(([line]) => line === 'stamp.kind')).toEqual(
      r.game.plan.kinds.map((kind) => ['stamp.kind', { kind: STAMP_NAMES[kind] }]),
    );
    r.cleanup();
  });

  it('says paper full once, keeps choices free, and lets Undo make room', () => {
    const r = round(3);
    for (let i = 0; i < LIMIT + 4; i++) r.stamp();
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.say.mock.calls.filter(([line]) => line === 'stamp.full')).toHaveLength(1);
    press.get(r.game.undo)!();
    r.stamp();
    r.stamp();
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.say.mock.calls.filter(([line]) => line === 'stamp.full')).toHaveLength(1);
    r.cleanup();
  });
});

describe('Stamp Studio bin and early stopping', () => {
  it.each([3, 4, 6])(
    'removes the picked stamp, frees its drag/tweens and selects a survivor at level %i',
    (level) => {
      const r = round(level);
      r.stamp();
      r.stamp();
      r.stamp();
      const [first, middle, last] = r.game.stamps;
      const removedScale = middle.node.scale;
      pick.get(middle.node)!();
      press.get(r.game.bin)!();
      expect(r.game.stamps).toEqual([first, last]);
      expect(middle.node.destroyed).toBe(true);
      expect(middle.drag!.destroy).toHaveBeenCalledOnce();
      expect(r.kill).toHaveBeenCalledWith(middle.node);
      expect(r.kill).toHaveBeenCalledWith(removedScale);
      expect(r.game.bin.visible).toBe(true);
      press.get(r.game.bin)!();
      expect(r.game.stamps).toEqual([first]);
      press.get(r.game.undo)!();
      expect(r.game.stamps).toHaveLength(0);
      expect(r.game.bin.visible).toBe(false);
      expect(r.game.finish.visible).toBe(false);
      expect(r.game.selection.getLocalBounds().width).toBe(0);
      r.stamp();
      expect(r.game.bin.visible).toBe(true);
      press.get(r.game.finish)!();
      const frozen = r.game.stamps.map((s) => ({ ...s.data }));
      press.get(r.game.bin)!();
      expect(r.game.stamps.map((s) => s.data)).toEqual(frozen);
      r.cleanup();
    },
  );
  it.each([1, 2])(
    'nudges after five and auto-finishes exactly once at the limit at level %i',
    async (level) => {
      const r = round(level);
      expect(r.game.bin.visible).toBe(false);
      for (let i = 0; i < 4; i++) r.stamp();
      r.game.update(0.2);
      expect(r.game.finish.rotation).toBe(0);
      r.stamp();
      r.game.update(0.2);
      expect(r.game.finish.rotation).not.toBe(0);
      press.get(r.game.undo)!();
      expect(r.game.finish.rotation).toBe(0);
      for (let i = 4; i < LIMIT - 1; i++) r.stamp();
      expect(r.game.done).toBe(false);
      r.stamp();
      expect(r.game.done).toBe(true);
      expect(r.game.finish.rotation).toBe(0);
      const frozen = r.game.stamps.map((s) => ({ ...s.data }));
      r.stamp();
      press.get(r.game.undo)!();
      press.get(r.game.finish)!();
      expect(r.game.stamps.map((s) => s.data)).toEqual(frozen);
      await r.wake();
      await Promise.resolve();
      expect(r.finish).toHaveBeenCalledExactlyOnceWith({
        misses: 0,
        hints: 0,
        creation: {
          kind: 'picture',
          ...(r.game.scene ? { scene: r.game.scene } : {}),
          stamps: frozen,
        },
      });
      r.cleanup();
    },
  );
  it('keeps the bin and side controls apart and large in four views', () => {
    const r = round(4);
    r.stamp();
    for (const [w, h] of [
      [1024, 768],
      [1024, 1365],
      [1365, 768],
      [1664, 768],
    ]) {
      r.game.resize({ w, h } as Parameters<typeof r.game.resize>[0]);
      const buttons = [r.game.finish, r.game.bin, r.game.turn, r.game.grow, r.game.undo];
      for (const b of buttons) {
        expect(b.x - 62).toBeGreaterThanOrEqual(0);
        expect(b.x + 62).toBeLessThanOrEqual(w);
        expect(b.y - 62).toBeGreaterThanOrEqual(0);
        expect(b.y + 62).toBeLessThanOrEqual(h);
        expect(b.scale.x).toBe(1);
      }
      for (let i = 1; i < buttons.length; i++)
        expect(buttons[i].y - buttons[i - 1].y).toBeGreaterThanOrEqual(124);
    }
    r.cleanup();
  });
  it('keeps a full level 3 picture editable without nudging or auto-finishing', () => {
    const r = round(3);
    for (let i = 0; i < LIMIT; i++) r.stamp();
    r.game.update(0.2);
    expect(r.game.finish.rotation).toBe(0);
    expect(r.game.done).toBe(false);
    press.get(r.game.bin)!();
    r.stamp();
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.game.done).toBe(false);
    r.cleanup();
  });

  it('level 7 pats: every pat is kept, big, and the eighth finishes once', async () => {
    const r = round(7);
    for (let i = 0; i < 12; i++) r.stamp();
    expect(r.game.stamps).toHaveLength(8);
    expect(r.game.stamps.every((s) => s.data.size * 48 * 2 >= 170)).toBe(true);
    expect(r.game.done).toBe(true);
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledTimes(1);
    expect(r.finish.mock.calls[0][0]).toMatchObject({ misses: 0, hints: 0 });
    r.cleanup();
  });
});

describe('Trace Prints play', () => {
  type Trace = {
    sheet: Container;
    finish: Container;
    undo: Container;
    makers: Container[];
    prints: unknown[];
    done: boolean;
    chosen: string;
    autotouch(): unknown;
    resize(v: unknown): void;
    destroy(): void;
  };
  function trace(level: number) {
    let wake!: () => void;
    const finish = vi.fn<(result: RoundResult) => void>(),
      say = vi.fn(),
      stage = new Container();
    const ctx = {
      level,
      stage,
      say,
      instruct: vi.fn(),
      rng: new Rng(3),
      finish,
      tw: {
        wait: () =>
          new Promise<void>((resolve) => {
            wake = resolve;
          }),
        kill: vi.fn(),
        to: vi.fn(() => new Promise<void>(() => {})),
      },
    } as unknown as GameContext;
    const game = stampStudio.create(ctx) as unknown as Trace;
    game.resize({ w: 1024, h: 768 });
    const tap = (x = 400, y = 300) =>
      press.get(game.sheet)!({ global: new Point(x, y) } as FederatedPointerEvent);
    return {
      game,
      finish,
      say,
      tap,
      wake: () => wake(),
      cleanup: () => {
        game.destroy();
        stage.destroy({ children: true });
      },
    };
  }
  it('level 9: chooses a foot, says the pair once, undoes, and finishes on the arrow with nothing kept', async () => {
    const { sfx } = await import('../../audio/sfx');
    const r = trace(9);
    expect(r.game.makers).toHaveLength(2);
    expect(r.game.chosen).toBe('duck');
    expect(r.game.finish.visible).toBe(false);
    r.tap();
    expect(r.game.prints).toHaveLength(1);
    expect(r.game.finish.visible).toBe(true);
    expect(sfx.squish).toHaveBeenCalled();
    press.get(r.game.makers[1])!();
    expect(r.game.chosen).toBe('paw');
    expect(sfx.animal).toHaveBeenCalledWith('meow');
    r.tap(500, 300);
    expect(r.say.mock.calls.filter((c) => c[0] === 'stamp.pair')).toHaveLength(1);
    press.get(r.game.undo)!();
    expect(r.game.prints).toHaveLength(1);
    r.tap(500, 300);
    r.tap(600, 300);
    expect(r.say.mock.calls.filter((c) => c[0] === 'stamp.pair')).toHaveLength(1);
    press.get(r.game.finish)!();
    expect(r.game.done).toBe(true);
    expect(r.game.autotouch()).toBeNull();
    // Nothing changes after the finish.
    r.tap();
    press.get(r.game.undo)!();
    press.get(r.game.makers[0])!();
    press.get(r.game.finish)!();
    expect(r.game.prints).toHaveLength(3);
    expect(r.game.chosen).toBe('paw');
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledTimes(1);
    expect(r.finish.mock.calls[0][0]).toEqual({ misses: 0, hints: 0 });
    r.cleanup();
  });
  it('level 8: one leaf, no buttons to choose, and the eighth pat finishes by itself', async () => {
    const r = trace(8);
    expect(r.game.makers).toHaveLength(0);
    for (let i = 0; i < 7; i++) r.tap(300 + i * 40, 300);
    expect(r.game.done).toBe(false);
    expect(r.say.mock.calls.filter((c) => c[0] === 'stamp.leafmark')).toHaveLength(1);
    r.tap();
    expect(r.game.done).toBe(true);
    r.tap();
    expect(r.game.prints).toHaveLength(8);
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledWith({ misses: 0, hints: 0 });
    r.cleanup();
  });
});

describe('Stamp Studio sounds, counting aloud and the wake-up (dive slice 3)', () => {
  it('sounds each stamp as it lands and counts aloud once each at level 3', async () => {
    const { sfx } = await import('../../audio/sfx');
    vi.mocked(sfx.bell).mockClear();
    const r = round(3);
    const kind = r.game.plan.kinds.indexOf('star');
    if (kind >= 0) press.get(r.game.choices[kind])!();
    r.stamp(300, 300);
    r.stamp(500, 300);
    const counts = () => r.say.mock.calls.filter(([line]) => line === 'stamp.count').map(([, v]) => v.n);
    expect(counts()).toEqual(['One', 'Two']);
    press.get(r.game.undo)!();
    r.stamp(500, 300);
    r.stamp(700, 300);
    expect(counts()).toEqual(['One', 'Two', 'Three']);
    if (kind >= 0) expect(vi.mocked(sfx.bell).mock.calls.map(([step]) => step)).toEqual([7, 8, 9, 10]);
    r.cleanup();
  });
  it('does not count aloud at level 4', () => {
    const r = round(4);
    r.stamp();
    r.stamp(600, 300);
    expect(r.say.mock.calls.some(([line]) => line === 'stamp.count')).toBe(false);
    r.cleanup();
  });
  it('wakes every stamp once in placement order, then finishes once within 2.5 s', () => {
    const r = round(4);
    for (let i = 0; i < 6; i++) r.stamp(200 + i * 100, 200 + (i % 3) * 120);
    const placed = r.game.stamps.map((s) => ({ ...s.data }));
    press.get(r.game.finish)!();
    r.game.update(0.05);
    expect(r.game.woken).toHaveLength(1);
    // Six stamps wake 0.3 s apart and the last bounce ends at 1.85 s.
    for (let i = 0; i < 17; i++) r.game.update(0.1);
    expect(r.game.woken).toEqual(placed);
    expect(r.finish).not.toHaveBeenCalled();
    r.game.update(0.2);
    expect(r.finish).toHaveBeenCalledExactlyOnceWith({
      misses: 0,
      hints: 0,
      creation: { kind: 'picture', stamps: placed },
    });
    r.game.update(1);
    expect(r.finish).toHaveBeenCalledTimes(1);
    r.cleanup();
  });
});

describe('Stamp a duck! (level 11)', () => {
  it('asks for three animals in turn, allows free play after, and finishes with 0 misses and 0 hints', async () => {
    const { sfx } = await import('../../audio/sfx');
    vi.mocked(sfx.animal).mockClear();
    const r = round(11);
    r.game.start();
    expect(r.game.asks).toHaveLength(3);
    expect(r.game.asks[0]).not.toBe(r.game.plan.kinds[0]);
    expect(r.instruct).toHaveBeenLastCalledWith('stamp.ask', { animal: r.game.asks[0] });
    expect(r.game.finish.visible).toBe(false);
    for (const [i, ask] of r.game.asks.entries()) {
      const idx = r.game.plan.kinds.indexOf(ask);
      press.get(r.game.choices[idx])!();
      r.stamp(250 + i * 160, 250);
      if (i < 2) expect(r.game.finish.visible).toBe(false);
    }
    expect(r.instruct).toHaveBeenLastCalledWith('stamp.free');
    expect(r.game.finish.visible).toBe(true);
    expect(sfx.animal).toHaveBeenCalledWith('quack');
    // Free play after the three asks never records a miss.
    press.get(r.game.choices[0])!();
    r.stamp(550, 380);
    expect(r.game.misses).toBe(0);
    expect(r.game.hints).toBe(0);
    press.get(r.game.finish)!();
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledExactlyOnceWith({
      misses: 0,
      hints: 0,
      creation: { kind: 'picture', stamps: r.game.stamps.map((s) => ({ ...s.data })) },
    });
    r.cleanup();
  });

  it('prints and names wrong stamps, plays boing, glows the asked button after two misses, and clears on match', async () => {
    const { sfx } = await import('../../audio/sfx');
    vi.mocked(sfx.boing).mockClear();
    const r = round(11);
    r.game.start();
    const ask0 = r.game.asks[0]!;
    const askIdx = r.game.plan.kinds.indexOf(ask0);
    const wrongKind = r.game.plan.kinds[0]!;
    expect(wrongKind).not.toBe(ask0);
    // First wrong press: prints, boings, names it, no glow yet.
    r.stamp(250, 250);
    expect(r.game.stamps).toHaveLength(1);
    expect(r.game.stamps[0].data.kind).toBe(wrongKind);
    expect(sfx.boing).toHaveBeenCalledTimes(1);
    expect(r.say).toHaveBeenLastCalledWith('stamp.wrong', { got: `a ${wrongKind}`, want: ask0 });
    expect(r.game.misses).toBe(1);
    expect(r.game.hints).toBe(0);
    expect(r.game.choiceGlow.visible).toBe(false);
    // Second wrong press: glows the asked button and counts one hint.
    r.stamp(380, 250);
    expect(r.game.stamps).toHaveLength(2);
    expect(sfx.boing).toHaveBeenCalledTimes(2);
    expect(r.game.misses).toBe(2);
    expect(r.game.hints).toBe(1);
    expect(r.game.hintKind).toBe(ask0);
    expect(r.game.choiceGlow.visible).toBe(true);
    expect(r.game.choiceGlow.position.x).toBe(r.game.choices[askIdx].position.x);
    expect(r.game.choiceGlow.position.y).toBe(r.game.choices[askIdx].position.y);
    // Matching stamp clears the glow and advances to the second ask.
    press.get(r.game.choices[askIdx])!();
    r.stamp(500, 250);
    expect(r.game.hintKind).toBeNull();
    expect(r.game.choiceGlow.visible).toBe(false);
    expect(r.instruct).toHaveBeenLastCalledWith('stamp.ask', { animal: r.game.asks[1] });
    // Complete remaining two asks cleanly, then finish and verify reported misses and hints.
    for (const ask of r.game.asks.slice(1)) {
      press.get(r.game.choices[r.game.plan.kinds.indexOf(ask)])!();
      r.stamp(600, 320);
    }
    press.get(r.game.finish)!();
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledWith(expect.objectContaining({ misses: 2, hints: 1 }));
    r.cleanup();
  });

  it('never soft-locks if 24 wrong stamps fill the paper before the three asks finish', () => {
    const r = round(11);
    r.game.start();
    for (let i = 0; i < LIMIT; i++) r.stamp(250 + (i % 4) * 80, 250);
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.game.finish.visible).toBe(false);
    for (const ask of r.game.asks) {
      press.get(r.game.choices[r.game.plan.kinds.indexOf(ask)])!();
      r.stamp(400, 320);
    }
    expect(r.game.stamps).toHaveLength(LIMIT);
    expect(r.game.finish.visible).toBe(true);
    r.cleanup();
  });
});

describe('Stamp Studio sets button and Farm set (dive slice 6)', () => {
  it('shows the sets button from level 4, mixes sets freely, and saves the last-chosen backdrop', async () => {
    const r3 = round(3);
    expect(r3.game.setsButton.visible).toBe(false);
    r3.cleanup();

    const r = round(4);
    expect(r.game.setsButton.visible).toBe(true);
    expect(r.game.setsOpen).toBe(false);
    expect(r.game.setButtons.every((b) => !b.visible)).toBe(true);
    // Stamp a star on plain paper first.
    r.stamp(320, 300);
    // Open the sets row and switch to Farm (index 2: plain, sea, farm).
    press.get(r.game.setsButton)!();
    expect(r.game.setsOpen).toBe(true);
    expect(r.game.setButtons.every((b) => b.visible)).toBe(true);
    press.get(r.game.setButtons[2])!();
    expect(r.game.setsOpen).toBe(false);
    expect(r.game.activeKinds).toEqual(['cat', 'cow', 'pig', 'duck', 'hen', 'barn']);
    expect(r.game.choices).toHaveLength(6);
    // Pick cow (index 1) and stamp it alongside the existing star.
    press.get(r.game.choices[1])!();
    r.stamp(520, 340);
    expect(r.game.stamps.map((s) => s.data.kind)).toEqual(['star', 'cow']);
    // Switch to Sea (index 1) without stamping: the kept picture remembers the last set chosen ('sea').
    press.get(r.game.setsButton)!();
    press.get(r.game.setButtons[1])!();
    expect(r.game.activeKinds).toEqual(['fish', 'whale', 'crab', 'starfish', 'shell', 'boat']);
    press.get(r.game.finish)!();
    expect(r.game.setsButton.visible).toBe(false);
    expect(r.game.setButtons.every((b) => !b.visible)).toBe(true);
    await r.wake();
    await Promise.resolve();
    expect(r.finish).toHaveBeenCalledWith({
      misses: 0,
      hints: 0,
      creation: {
        kind: 'picture',
        scene: 'sea',
        stamps: r.game.stamps.map((s) => ({ ...s.data })),
      },
    });
    r.cleanup();
  });
});
