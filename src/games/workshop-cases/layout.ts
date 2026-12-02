import type { View } from '../../engine/view';
import { SOCKETS, type Socket } from './logic';

export type Box = { x: number; y: number; w: number; h: number };
const box = (x: number, y: number, w: number, h = w): Box => ({ x, y, w, h });

/** The bench board's size and the socket size: Gadget Bench's three-socket cart. */
export const SOCKET = 110;
const BOARD = { w: 400, h: 300 };

/** Socket centres on a board of (w, h), relative to its centre (as Gadget Bench draws them). */
export function socketOffset(s: Socket, w = BOARD.w, h = BOARD.h) {
  if (s === 'top') return { x: -w * 0.08, y: -h / 2 + SOCKET / 2 + 4 };
  if (s === 'under') return { x: -w * 0.08, y: h / 2 - SOCKET / 2 - 4 };
  return { x: w / 2 - SOCKET / 2 - 4, y: 0 };
}

/**
 * Where everything sits (docs/definitions/workshop-cases.md#screen-controls-and-upright-phone-layout). Upright: the results
 * table across the top (condition pictures over their columns), the bench cart below it, the four-condition track, the
 * six-part tray, then Try, Hint and Give. Sideways: the table with the tray under it on the left; the bench, track and
 * buttons on the right. Every target is at least 100 units, so school and grown-ups share one layout.
 */
export function casesLayout({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>) {
  if (upright) {
    const cx = w / 2;
    const top = Math.min(130, Math.max(0, (h - 1206) / 2));
    const rowX = 126;
    const rowW = Math.min(622, w - rowX - 20);
    const cells = [0, 1, 2, 3].map((k) => rowX + 200 + 52 + k * 104);
    const board = box(cx, top + 566, BOARD.w, BOARD.h);
    return {
      upright: true,
      headerY: top + 36,
      cells,
      cellW: 96,
      rows: [0, 1, 2].map((i) => box(rowX + rowW / 2, top + 118 + i * 108, rowW, 100)),
      badgeX: rowX + 100,
      board,
      sockets: socketsOf(board),
      track: [0, 1, 2, 3].map((k) => box(cx + (k - 1.5) * 100, top + 772, 88)),
      tray: [0, 1, 2, 3, 4, 5].map((k) => box(cx + (k - 2.5) * 120, top + 896, 108)),
      try: box(260, top + 1046, 160, 100),
      hint: box(440, top + 1046, 160, 100),
      give: box(630, top + 1046, 180, 100),
    };
  }
  const base = (w - 1024) / 2;
  const rowX = base + 130;
  const cells = [0, 1, 2, 3].map((k) => rowX + 150 + 35 + k * 70);
  const board = box(base + 790, 240, BOARD.w, BOARD.h);
  return {
    upright: false,
    headerY: 66,
    cells,
    cellW: 64,
    rows: [0, 1, 2].map((i) => box(rowX + 215, 150 + i * 106, 430, 100)),
    badgeX: rowX + 75,
    board,
    sockets: socketsOf(board),
    track: [0, 1, 2, 3].map((k) => box(base + 790 + (k - 1.5) * 100, 470, 88)),
    tray: [0, 1, 2, 3, 4, 5].map((k) => box(base + 230 + (k % 3) * 115, 540 + Math.floor(k / 3) * 112, 104)),
    try: box(base + 640, 640, 140, 100),
    hint: box(base + 790, 640, 140, 100),
    give: box(base + 940, 640, 140, 100),
  };
}
export type CasesLayout = ReturnType<typeof casesLayout>;

function socketsOf(board: Box): Record<Socket, Box> {
  const out = {} as Record<Socket, Box>;
  for (const s of SOCKETS) {
    const o = socketOffset(s, board.w, board.h);
    out[s] = box(board.x + o.x, board.y + o.y, SOCKET);
  }
  return out;
}

/** Every target of a layout, named, for the fit tests. */
export function targetsOf(L: CasesLayout) {
  return [
    ...L.rows.map((b, i) => ({ what: `prototype ${i + 1}`, ...b })),
    ...SOCKETS.map((s) => ({ what: `${s} socket`, ...L.sockets[s] })),
    ...L.tray.map((b, i) => ({ what: `tray part ${i + 1}`, ...b })),
    { what: 'Try', ...L.try },
    { what: 'Hint', ...L.hint },
    { what: 'Give', ...L.give },
  ];
}
