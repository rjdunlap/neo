import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import {
  BOARD_H,
  BOARD_W,
  boardLayout,
  CANNON,
  CANNON_SIZE,
  cellX,
  cellY,
  POOL,
  ROWS,
  rowLength,
  WAITING,
} from './logic';

/**
 * Bubble Cannon layout (docs/definitions/bubble-cannon.md, "Screen and controls"): the 700 x 720 board is never scaled, so
 * every bubble stays 100 across. At the upright views, the captioned view and a sideways 1024 x 768, every cell, the cannon,
 * the waiting bubble and the tide pool stay inside the view and clear of Home and help (top-left) and the guide's corner
 * (bottom-left).
 */
const views = { ...UPRIGHT_VIEWS, sideways: computeView(1024, 768, NO_INSETS, false) };

const CELL = 100;

describe.each(Object.entries(views))('Bubble Cannon layout on %s', (name, v) => {
  const o = boardLayout(v);
  const screen = (x: number, y: number) => ({ x: o.x + x, y: o.y + y });
  const sideways = name === 'sideways';
  // Sideways, the shared keep-outs are portrait ones; use the spec's: a 115-wide Home column and a 160 x 170 pet corner.
  const sidewaysProblems = (t: Target) => {
    const out: string[] = [];
    const x0 = t.x - t.w / 2,
      x1 = t.x + t.w / 2,
      y0 = t.y - t.h / 2,
      y1 = t.y + t.h / 2;
    if (x0 < 0 || y0 < 0 || x1 > v.w || y1 > v.h) out.push(`${t.what} leaves the view`);
    if (x0 < 115) out.push(`${t.what} is under the Home column`);
    if (x0 < 160 && y1 > v.h - 170) out.push(`${t.what} is under the pet corner`);
    return out;
  };
  const problems = (t: Target, min = CELL) => (sideways ? sidewaysProblems(t) : uprightProblems(v, [t], min));

  const cells: Target[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < rowLength(r); c++)
      cells.push({ what: `cell ${r},${c}`, ...screen(cellX(r, c), cellY(r)), w: CELL, h: CELL });
  const pool: Target = {
    what: 'the tide pool',
    ...screen((POOL.x0 + POOL.x1) / 2, (POOL.y0 + POOL.y1) / 2),
    w: POOL.x1 - POOL.x0,
    h: POOL.y1 - POOL.y0,
  };

  it('never scales the board and keeps its edges inside the view', () => {
    expect(Object.keys(o).sort()).toEqual(['x', 'y']);
    expect(o.x).toBeGreaterThanOrEqual(0);
    expect(o.x + BOARD_W).toBeLessThanOrEqual(v.w);
    expect(o.y).toBeGreaterThanOrEqual(0);
    expect(o.y + BOARD_H).toBeLessThanOrEqual(v.h);
    expect(boardLayout(v)).toEqual(o);
  });

  it('keeps all 39 cells (100 x 100) inside the view and clear of Home, help and the guide corner', () => {
    expect(cells).toHaveLength(39);
    for (const cell of cells) expect(problems(cell), cell.what).toEqual([]);
  });

  it('keeps the cannon and the waiting bubble inside the view and clear of the chrome', () => {
    const cannon: Target = {
      what: 'the cannon',
      ...screen(CANNON.x, CANNON.y),
      w: CANNON_SIZE,
      h: CANNON_SIZE,
    };
    const waiting: Target = { what: 'the waiting bubble', ...screen(WAITING.x, WAITING.y), w: 100, h: 100 };
    expect(problems(cannon)).toEqual([]);
    expect(problems(waiting)).toEqual([]);
    expect(CANNON_SIZE).toBeGreaterThanOrEqual(100);
    // The waiting bubble sits beside the cannon, not on it.
    expect(Math.abs(waiting.x - cannon.x)).toBeGreaterThanOrEqual((CANNON_SIZE + 100) / 2);
  });

  it('keeps the tide pool inside the view, clear of the chrome and left of the cannon', () => {
    // The pool is wider than tall (a landing place, not a target), so no 100-unit minimum applies.
    expect(problems(pool, 0)).toEqual([]);
    expect(pool.x + pool.w / 2).toBeLessThanOrEqual(o.x + CANNON.x - CANNON_SIZE / 2);
  });
});
