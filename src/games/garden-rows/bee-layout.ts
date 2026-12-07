import type { View } from '../../engine/view';
import { SIDES } from './logic';

export const GATE_SIZE = 100;
export const CHECK_W = 194;
export const PREVIEW_W = 300;
export const PREVIEW_H = 126;

/** Sideways views at least this wide (the phone turned sideways, a laptop) take the wide 4 by 4 layout. */
const WIDE_4 = 1200;

function gatesAround(board: { x: number; y: number }, size: number) {
  const across = size * GATE_SIZE;
  return SIDES.flatMap((side) =>
    Array.from({ length: size }, (_, i) => {
      const offset = 50 + i * GATE_SIZE;
      switch (side) {
        case 'top':
          return { x: board.x + offset, y: board.y - 50 };
        case 'bottom':
          return { x: board.x + offset, y: board.y + across + 50 };
        case 'left':
          return { x: board.x - 50, y: board.y + offset };
        case 'right':
          return { x: board.x + across + 50, y: board.y + offset };
      }
    }),
  );
}

/**
 * The 4 by 4 bee bed (level 13, docs/definitions/garden-rows-tall-flowers-4.md): a 600-unit square with its gate lanes.
 * Upright, Ask the bee and the side view sit in a row above the top gates and the packets in a row below the bed (at
 * the foot, under the bubble band, on short phones); sideways, they sit left of the bed, above the bubble caption.
 */
function beeLayout4(view: Pick<View, 'w' | 'h' | 'upright'>) {
  const { w, h, upright } = view;
  if (upright) {
    const board = { x: (w - 400) / 2, y: 250, w: 400, h: 400 };
    // Short phones have no room for the caption strip, so the bubble may cover the space under the bed.
    const y = h < 1366 ? h - 100 : board.y + 572;
    return {
      board,
      packets: [-201, -67, 67, 201].map((dx) => ({ x: w / 2 + 34 + dx, y })),
      preview: { x: w / 2 + 112, y: 75 },
      check: { x: w / 2 - 148, y: 75 },
      gates: gatesAround(board, 4),
    };
  }
  const board = { x: w - 504, y: 134, w: 400, h: 400 };
  if (w >= WIDE_4)
    return {
      board,
      packets: [-628, -494, -360, -226].map((dx) => ({ x: board.x + dx, y: 290 })),
      preview: { x: board.x - 460, y: 120 },
      check: { x: board.x - 207, y: 120 },
      gates: gatesAround(board, 4),
    };
  // 4:3 sideways (1024 × 768): the side view and Ask the bee in a column left of the bed, the packets two by two.
  const x = (board.x - 100) / 2 + 50;
  return {
    board,
    packets: [-67, 67].flatMap((dy) => [-67, 67].map((dx) => ({ x: x + dx, y: 455 + dy }))),
    preview: { x: board.x - 254, y: 120 },
    check: { x, y: 268 },
    gates: gatesAround(board, 4),
  };
}

export function beeLayout(view: Pick<View, 'w' | 'h' | 'upright'>, size = 3) {
  if (size === 4) return beeLayout4(view);
  const { w, h, upright } = view;
  const board = {
    x: upright ? (w - 300) / 2 : w - 404,
    y: upright ? Math.max(110, (h - 1010) / 2) : 102,
    w: 300,
    h: 300,
  };
  const x = upright ? w / 2 : Math.min((board.x - 110 + 146) / 2, 380);
  return {
    board,
    packets: [-134, 0, 134].map((dx) => ({
      x: (upright ? x : Math.max(316, x)) + dx,
      y: upright ? board.y + 468 : 136,
    })),
    preview: { x: x + (upright ? 112 : 105), y: upright ? board.y + 601 : 289 },
    check: { x: x - (upright ? 148 : 152), y: upright ? board.y + 601 : 289 },
    gates: gatesAround(board, 3),
  };
}
