import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS } from '../upright-check';
import { PHONE_CONTROL, clueBarLayout, phoneCrosswordLayout } from './upright';

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  minimum: computeView(768, 1024, NO_INSETS, true),
};

describe.each(Object.entries(views))('Grown-up Crossword upright on %s', (_, view) => {
  it.each([8, 5])('fits a %i-square board, full-width QWERTY and three clue controls', (n) => {
    const { board, clue, keys, keySize, tile } = phoneCrosswordLayout(view, n, n);
    expect(tile).toBeGreaterThanOrEqual(64);
    expect(keySize).toBeGreaterThanOrEqual(64);
    expect(board.x).toBeGreaterThanOrEqual(0);
    expect(board.x + n * tile).toBeLessThanOrEqual(view.w);
    expect(board.y).toBeGreaterThan(clue.y + clue.h);
    expect(board.y >= 224 || board.x >= 114).toBe(true);
    expect(board.y + n * tile).toBeLessThan(keys[0].y - keySize / 2);

    const rows = [...new Set(keys.map((k) => k.y))].map((y) => keys.filter((k) => k.y === y));
    expect(rows.map((row) => row.map((k) => k.key).join(''))).toEqual([
      'QWERTYUIOP',
      'ASDFGHJKL',
      'ZXCVBNM⌫?',
    ]);
    expect(rows[0][0].x - keySize / 2).toBeLessThan(20);
    rows.forEach((row, r) => {
      const first = row[0];
      const last = row[row.length - 1];
      expect(first.x + last.x).toBeCloseTo(view.w);
      expect(first.x - keySize / 2).toBeGreaterThan(0);
      expect(last.x + keySize / 2).toBeLessThan(view.w);
      expect(first.y + keySize / 2).toBeLessThan(view.h - 114); // Hear again.
      if (r > 0) expect(first.y - rows[r - 1][0].y).toBeGreaterThan(keySize);
      row.slice(1).forEach((k, i) => expect(k.x - row[i].x).toBeGreaterThan(keySize));
    });

    expect(clue.x).toBeGreaterThan(115); // Home and how-to.
    const bar = clueBarLayout(clue.w, clue.h, PHONE_CONTROL);
    expect(bar.previous - PHONE_CONTROL / 2).toBeGreaterThan(bar.textX + bar.textW);
    expect(bar.next - bar.previous).toBeGreaterThan(PHONE_CONTROL);
    expect(bar.speaker - bar.next).toBeGreaterThan(PHONE_CONTROL);
    expect(bar.speaker + PHONE_CONTROL / 2).toBeLessThan(clue.w);
    expect(bar.y - PHONE_CONTROL / 2).toBeGreaterThan(0);
    expect(bar.y + PHONE_CONTROL / 2).toBeLessThan(clue.h);
  });
});
