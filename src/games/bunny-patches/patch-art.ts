import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import type { Board } from './logic';

/** The meadow patch looks: a colour and a pattern together, so no patch rests on hue alone. */
export const LOOKS: {
  color: ColorName;
  pattern: 'dots' | 'stripes' | 'checks' | 'clover' | 'slants' | 'rings' | 'posts' | 'diamonds';
}[] = [
  { color: 'green', pattern: 'dots' },
  { color: 'yellow', pattern: 'stripes' },
  { color: 'pink', pattern: 'checks' },
  { color: 'blue', pattern: 'clover' },
  { color: 'orange', pattern: 'slants' },
  { color: 'purple', pattern: 'rings' },
  // Level 4's seventh patch.
  { color: 'teal', pattern: 'posts' },
  { color: 'red', pattern: 'diamonds' },
];

export function pattern(g: Graphics, kind: (typeof LOOKS)[number]['pattern'], size: number, color: number) {
  const a = 0.5;
  const lo = -size / 2 + 12;
  const hi = size / 2 - 12;
  const step = (hi - lo) / 3;
  if (kind === 'dots') {
    for (let i = 0; i <= 3; i++)
      for (let j = 0; j <= 3; j++)
        if ((i + j) % 2 === 0) g.circle(lo + i * step, lo + j * step, 5).fill({ color, alpha: a });
  } else if (kind === 'stripes') {
    for (let i = 0; i <= 3; i++) g.rect(lo, lo + i * step - 3, hi - lo, 6).fill({ color, alpha: a });
  } else if (kind === 'checks') {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        if ((i + j) % 2 === 0) g.rect(lo + i * step, lo + j * step, step, step).fill({ color, alpha: a });
  } else if (kind === 'clover') {
    for (const [x, y] of [
      [-14, 0],
      [14, 0],
      [0, -14],
      [0, 14],
    ])
      g.circle(x, y, 10).fill({ color, alpha: a });
  } else if (kind === 'slants') {
    for (let i = 0; i <= 3; i++)
      g.moveTo(lo + i * step, hi)
        .lineTo(Math.min(hi, lo + i * step + 24), hi - 24)
        .stroke({ width: 6, color, alpha: a });
  } else if (kind === 'posts') {
    for (let i = 0; i <= 3; i++) g.rect(lo + i * step - 3, lo, 6, hi - lo).fill({ color, alpha: a });
  } else if (kind === 'diamonds') {
    const d = size * 0.22;
    g.poly([0, -d, d, 0, 0, d, -d, 0]).stroke({ width: 5, color, alpha: a });
  } else {
    g.circle(0, 0, size / 3).stroke({ width: 6, color, alpha: a });
    g.circle(0, 0, size / 6).stroke({ width: 6, color, alpha: a });
  }
}

export function meadowPreview(board: Board) {
  const preview = new Container();
  preview.eventMode = 'none';
  const size = 64;
  for (const [at, patch] of board.patch.entries()) {
    const look = LOOKS[patch];
    const color = swatch[look.color];
    const cell = new Graphics().rect(-size / 2, -size / 2, size, size).fill(color.light);
    pattern(cell, look.pattern, size, color.line);
    cell.position.set(((at % board.n) - 3.5) * size, (Math.floor(at / board.n) - 3.5) * size);
    preview.addChild(cell);
  }
  preview.scale.set(110 / (size * board.n));
  return preview;
}
