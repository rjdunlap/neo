import { Container, Point, type FederatedPointerEvent } from 'pixi.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanPicture } from '../../content/creations';
import { howToFor } from '../../content/howto';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { levelsInOrder } from '../../progress/difficulty';
import { loadGame } from '../lazy';
import type { GameContext, RoundResult } from '../types';
import { stampStudio } from './index';
import {
  LIMIT,
  pixel,
  place,
  planFor,
  roundPlan,
  type Stamp,
  stampDemo,
  stampLayout,
  TILE_CELLS,
  TILE_COLS,
  TILE_ROWS,
  TILE_SIZE,
  TILE_SPOTS,
  tileCellPixel,
  tileCopies,
  tileGap,
  tileHit,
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

/** Wrapping paper (level 16, dive slice 14): a 2 by 2 tile in the top-left corner, repeated 3 by 2 across the sheet. */
describe('Wrapping paper rules', () => {
  const plan = planFor(16);
  const papers = [
    { w: 1024, h: 768 },
    { w: 1400, h: 768 },
    { w: 768, h: 1024, upright: true as const },
    computeView(844, 390),
    computeView(667, 375),
    computeView(390, 844, NO_INSETS, true),
    computeView(375, 667, NO_INSETS, true),
  ].map((v) => stampLayout(v, 4, false).paper);

  it('is level 16, school only, after Butterfly paper', () => {
    expect(plan.tile).toEqual({ cols: 2, rows: 2 });
    expect([plan.move, plan.transform, plan.color]).toEqual([false, false, true]);
    expect(levelsInOrder(stampStudio.levels('school'))).toEqual([5, 6, 12, 13, 14, 15, 16]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(stampStudio.levels(band))).not.toContain(16);
    expect(stampStudio.describeLevel!(16)).toBe(plan.name);
    expect(roundPlan(16, new Rng(1)).plan.kinds).toEqual(plan.kinds);
    expect(howToFor(stampStudio, 16)!.steps.join(' ')).toMatch(/2 by 2/);
    expect(SCRIPT['stamp.wrapping']).toBeTruthy();
    expect(SCRIPT['stamp.repeats']).toBeTruthy();
  });

  it('keeps all 24 cells inside the paper at every view, one tile apart, with no cell touching its neighbour', () => {
    for (const p of papers) {
      const gap = tileGap(p.w, p.h);
      expect(96 * TILE_SIZE).toBeLessThan(gap);
      if (p.w >= 640) expect(gap).toBe(100);
      const tileW = TILE_CELLS * gap;
      for (let row = 0; row < TILE_ROWS * TILE_CELLS; row++) {
        for (let col = 0; col < TILE_COLS * TILE_CELLS; col++) {
          const c = tileCellPixel(col, row, p.w, p.h);
          expect(c.x).toBeGreaterThanOrEqual(70);
          expect(c.x).toBeLessThanOrEqual(p.w - 70);
          expect(c.y).toBeGreaterThanOrEqual(70);
          expect(c.y).toBeLessThanOrEqual(p.h - 70);
          const back = pixel(place(c.x, c.y, p.w, p.h), p.w, p.h);
          expect(back.x).toBeCloseTo(c.x, 6);
          expect(back.y).toBeCloseTo(c.y, 6);
        }
      }
      // Repeated copies of each tile cell sit exactly one tile (2 * gap) apart.
      for (const cell of TILE_SPOTS) {
        const copies = tileCopies(cell, { kind: 'star', color: 'red' }, p.w, p.h);
        expect(copies).toHaveLength(TILE_COLS * TILE_ROWS);
        const base = pixel(copies[0].stamp, p.w, p.h);
        for (const copy of copies) {
          const at = pixel(copy.stamp, p.w, p.h);
          const tx = Math.floor(copy.col / TILE_CELLS);
          const ty = Math.floor(copy.row / TILE_CELLS);
          expect(at.x - base.x).toBeCloseTo(tx * tileW, 6);
          expect(at.y - base.y).toBeCloseTo(ty * tileW, 6);
        }
      }
    }
  });

  it('takes touches only inside the 2 by 2 tile; repeated copies take no touch', () => {
    for (const p of papers) {
      for (const cell of TILE_SPOTS)
        expect(tileHit(tileCellPixel(cell.col, cell.row, p.w, p.h), p.w, p.h)).toEqual(cell);
      for (let row = 0; row < TILE_ROWS * TILE_CELLS; row++) {
        for (let col = 0; col < TILE_COLS * TILE_CELLS; col++) {
          if (col < TILE_CELLS && row < TILE_CELLS) continue;
          expect(tileHit(tileCellPixel(col, row, p.w, p.h), p.w, p.h)).toBeNull();
        }
      }
    }
  });

  it('the demonstration fills all four cells of the tile and finishes at LIMIT', () => {
    const [w, h] = [674, 478];
    let st = { stamps: [] as Stamp[], kind: plan.kinds[0], color: 'purple' as Stamp['color'] };
    const filled = new Set<number>();
    const moves: string[] = [];
    for (let i = 0; i < 30; i++) {
      const next = TILE_SPOTS.find((c) => !filled.has(c.row * TILE_CELLS + c.col));
      const nextAt = next && tileCellPixel(next.col, next.row, w, h);
      const move = stampDemo(plan, {
        ...st,
        tile: next && nextAt ? { ...next, at: place(nextAt.x, nextAt.y, w, h) } : undefined,
      });
      moves.push(move.do);
      if (move.do === 'finish') break;
      if (move.do === 'kind') st = { ...st, kind: move.kind };
      else if (move.do === 'color') st = { ...st, color: move.color };
      else if (move.do === 'stamp') {
        const hit = tileHit(pixel(move, w, h), w, h)!;
        expect(hit).not.toBeNull();
        filled.add(hit.row * TILE_CELLS + hit.col);
        const copies = tileCopies(hit, { kind: st.kind, color: st.color }, w, h).map((c) => c.stamp);
        st = { ...st, stamps: [...st.stamps, ...copies] };
      } else throw new Error(`unexpected ${move.do}`);
    }
    expect(moves.at(-1)).toBe('finish');
    expect(st.stamps).toHaveLength(LIMIT);
  });
});

/** The round itself: stamping in the tile, copies ignoring touch, replace/undo, resize, and saving all shown stamps. */
describe('Wrapping paper round', () => {
  function round(seed: number) {
    const finish = vi.fn<(result: RoundResult) => void>();
    const say = vi.fn();
    const instruct = vi.fn();
    const ctx = {
      level: 16,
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
      choices: Container[];
      colors: Container[];
      placeGlow: Container;
      stamps: { data: Stamp; node: Container }[];
      width: number;
      height: number;
      resize(v: { w: number; h: number; scale: number; upright?: true }): void;
      update(dt: number): void;
    };
    game.resize({ w: 780, h: 1688, scale: 0.5, upright: true });
    game.start();
    const tapPaper = (x: number, y: number) =>
      press.get(game.paper.children[0])!({
        global: new Point(game.paper.x + x, game.paper.y + y),
      } as FederatedPointerEvent);
    return { game, finish, say, instruct, tapPaper };
  }

  it('ignores taps outside the tile, repeats 6 copies per cell, replaces a cell cleanly, and undoes all 6 together', () => {
    const r = round(1);
    expect(r.instruct).toHaveBeenCalledWith('stamp.wrapping', { present: 'present' });
    // Tapping a repeated copy outside the 2 by 2 tile prints nothing and lights the tile glow as a guide.
    const outside = tileCellPixel(2, 0, r.game.width, r.game.height);
    r.tapPaper(outside.x, outside.y);
    expect(r.game.stamps).toHaveLength(0);
    expect(r.game.placeGlow.visible).toBe(true);

    const c0 = tileCellPixel(0, 0, r.game.width, r.game.height);
    r.tapPaper(c0.x, c0.y);
    expect(r.game.stamps).toHaveLength(6);
    expect(r.game.placeGlow.visible).toBe(false);

    // Replacing cell (0, 0) with another stamp swaps its 6 copies without exceeding 6 stamps.
    press.get(r.game.choices[1])!();
    r.tapPaper(c0.x, c0.y);
    expect(r.game.stamps).toHaveLength(6);
    expect(r.game.stamps.every((s) => s.data.kind === 'flower')).toBe(true);

    // Undo removes all 6 copies of the cell together.
    press.get(r.game.undo)!();
    expect(r.game.stamps).toHaveLength(0);
  });

  it('names the repeat once all 4 cells are filled, keeps grid alignment across resize, and saves all 24 stamps', async () => {
    const r = round(2);
    for (let i = 0; i < 30 && !r.finish.mock.calls.length; i++) {
      const move = r.game.autotouch!(0);
      if (!move || !('tap' in move)) break;
      const on = move.tap.on as Container;
      if (on === r.game.paper.children[0]) {
        const { x, y } = move.tap as unknown as { x: number; y: number };
        r.tapPaper(x, y);
      } else press.get(on)!();
      if (on === r.game.finish) {
        // Resize mid-wake from upright phone to landscape to verify every copy stays aligned to its cell.
        r.game.resize({ w: 1024, h: 768, scale: 1 });
        for (let k = 0; k < 40; k++) r.game.update(0.1);
        await Promise.resolve();
      }
    }
    expect(r.say.mock.calls.filter((c) => c[0] === 'stamp.repeats')).toHaveLength(1);
    expect(r.finish).toHaveBeenCalledTimes(1);
    const result = r.finish.mock.calls[0][0];
    expect([result.misses, result.hints]).toEqual([0, 0]);
    const stamps = (result.creation as { stamps: Stamp[] }).stamps;
    expect(stamps).toHaveLength(LIMIT);
    expect(cleanPicture(JSON.parse(JSON.stringify(result.creation)))).toEqual(result.creation);
  });
});
