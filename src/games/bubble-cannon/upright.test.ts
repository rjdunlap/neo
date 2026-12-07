import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import {
  BOARD_H,
  BOARD_W,
  boardLayout,
  parControls,
  RESTART,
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

/**
 * Level 6's tally and restart button (docs/definitions/bubble-cannon-fewest-shots.md, "Layout"): inside the view, clear
 * of Home and "?", the pet's corner and the board, the button at least 64 across (the grown-up size).
 */
describe.each(Object.entries(views))('Bubble Cannon level 6 controls on %s', (name, v) => {
  const o = boardLayout(v);
  const c = parControls(v);
  const button: Target = { what: 'the restart button', ...c.button, w: RESTART.w, h: RESTART.h };
  // The tally's text box: one line upright, two lines in the left column sideways.
  const tally: Target = { what: 'the tally', ...c.tally, w: c.stacked ? 140 : 220, h: c.stacked ? 70 : 40 };
  const board: Target = {
    what: 'the board',
    x: o.x + BOARD_W / 2,
    y: o.y + BOARD_H / 2,
    w: BOARD_W,
    h: BOARD_H,
  };
  const hit = (a: Target, b: Target) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

  it('keeps the button at least 64 across and both inside the view, clear of the chrome', () => {
    expect(Math.min(RESTART.w, RESTART.h)).toBeGreaterThanOrEqual(64);
    if (name === 'sideways') {
      for (const t of [button, tally]) {
        expect(t.x - t.w / 2, t.what).toBeGreaterThanOrEqual(0);
        // Below the Home and "?" buttons, above the pet's 170-tall corner.
        expect(t.y - t.h / 2, t.what).toBeGreaterThanOrEqual(210);
        expect(t.y + t.h / 2, t.what).toBeLessThanOrEqual(v.h - 170);
      }
    } else expect(uprightProblems(v, [button, tally], 0)).toEqual([]);
  });

  it('keeps them off the board and apart', () => {
    expect(hit(button, board)).toBe(false);
    expect(hit(tally, board)).toBe(false);
    expect(hit(button, tally)).toBe(false);
  });
});
