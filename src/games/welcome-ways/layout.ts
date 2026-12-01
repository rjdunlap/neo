import type { View } from '../../engine/view';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** No board scaling: input boxes stay large inside the safe view. Levels 5–7 pass `level` for their own boards. */
export function layout(view: View, rises: number, choices: number, visitors: number, level = 1) {
  if (level >= 8) return plazaLayout(view, choices, visitors, level);
  return { ...classicLayout(view, rises, choices, visitors, level), plaza: null as PlazaFrame | null };
}
function classicLayout(view: View, rises: number, choices: number, visitors: number, level: number) {
  if (view.upright) return uprightLayout(view, rises, choices, visitors, level);
  const x = (view.w - 1024) / 2;
  const tall = view.h > view.w;
  const box = (cx: number, cy: number, w = 144, h = w): Box => ({ x: x + cx, y: cy, w, h });
  const buttons = {
    undo: box(tall ? 330 : 95, tall ? 1090 : 410, 120),
    remove: box(tall ? 510 : 235, tall ? 1090 : 410, 120),
    help: box(tall ? 690 : 100, tall ? 1090 : 280, 120),
  };
  if (level >= 5) {
    // Smaller cards and tray (120) make room for the corner or the two side strips.
    const down = tall ? 180 : 0;
    const visitorBoxes = Array.from({ length: visitors }, (_, i) =>
      box(330 + i * 140, tall ? 240 : 205, 120),
    );
    const tray = Array.from({ length: choices }, (_, i) => box(330 + i * 140, tall ? 900 : 705, 120));
    const tryBox = box(860, tall ? 1090 : 212);
    if (level === 5) {
      // A switchback seen from the side: the lower ramp climbs left to the landing, the upper ramp climbs right to the door.
      const ground = 640 + down;
      return {
        sockets: [
          box(690, ground - 50, 160, 100),
          box(450, ground - 100, 160),
          box(690, ground - 150, 160, 100),
          box(850, ground - 278, 144, 156),
        ],
        tray,
        visitors: visitorBoxes,
        try: tryBox,
        ...buttons,
        boardY: ground - 70,
        ground,
        doorBase: ground - 200,
        left: x,
        tall,
      };
    }
    const boardY = tall ? 600 : 450,
      ground = boardY + 70;
    return {
      sockets: [
        box(450, boardY),
        box(610, boardY),
        box(790, boardY - 40, 144, 200),
        box(530, boardY + 130, 320, 100),
        box(530, boardY - 130, 320, 100),
      ],
      tray,
      visitors: visitorBoxes,
      try: tryBox,
      ...buttons,
      boardY,
      ground,
      doorBase: ground - 88,
      left: x,
      tall,
    };
  }
  const boardY = tall ? 600 : 430;
  return {
    sockets: [
      ...(rises === 2 ? [450, 610] : [530]).map((cx) => box(cx, boardY, 160)),
      box(790, boardY - 40, 144, 200),
    ],
    tray: Array.from({ length: choices }, (_, i) => box(320 + i * 180, tall ? 880 : 640)),
    visitors: Array.from({ length: visitors }, (_, i) => box(330 + i * 180, tall ? 240 : 215)),
    try: box(860, tall ? 1090 : 215),
    ...buttons,
    boardY,
    ground: boardY + 70,
    doorBase: boardY + 70 - 44 * rises,
    left: x,
    tall,
  };
}

/**
 * Held upright (chunk 31, docs/definitions/phone-portrait.md): the 768-wide area. The board (ramps, door, house) spans
 * 650 units, so it shifts left to sit inside the view; the friends walk in from its left edge. The visitor cards sit in a
 * centred row at the top, and the tray and the four buttons stand up from the bottom edge (the buttons start right of
 * the guide corner). A taller phone moves the board down a little rather than leaving a gap under the cards.
 */
function uprightLayout(view: View, rises: number, choices: number, visitors: number, level: number) {
  const left = view.w / 2 - 667,
    bottom = view.h,
    slack = Math.max(0, bottom - 1206),
    box = (cx: number, cy: number, w = 144, h = w): Box => ({ x: left + cx, y: cy, w, h });
  const centred = (n: number, i: number, gap: number) => view.w / 2 + (i - (n - 1) / 2) * gap;
  const small = level >= 5;
  const size = small ? 120 : 144,
    gap = small ? 140 : 180;
  const row = (n: number, y: number) =>
    Array.from({ length: n }, (_, i): Box => ({ x: centred(n, i, gap), y, w: size, h: size }));
  const button = (cx: number, w = 120): Box => ({ x: cx, y: bottom - 90, w, h: w });
  const common = {
    tray: row(choices, bottom - 250),
    visitors: row(visitors, 240 + Math.round(slack * 0.15)),
    undo: button(230),
    remove: button(370),
    help: button(510),
    try: button(650, 144),
    left,
    tall: true,
  };
  if (level === 5) {
    const ground = 820 + Math.round(slack * 0.4);
    return {
      ...common,
      sockets: [
        box(690, ground - 50, 160, 100),
        box(450, ground - 100, 160),
        box(690, ground - 150, 160, 100),
        box(850, ground - 278, 144, 156),
      ],
      boardY: ground - 70,
      ground,
      doorBase: ground - 200,
    };
  }
  const boardY = 620 + Math.round(slack * 0.4);
  if (level >= 6) {
    const ground = boardY + 70;
    return {
      ...common,
      sockets: [
        box(450, boardY),
        box(610, boardY),
        box(790, boardY - 40, 144, 200),
        box(530, boardY + 130, 320, 100),
        box(530, boardY - 130, 320, 100),
      ],
      boardY,
      ground,
      doorBase: ground - 88,
    };
  }
  return {
    ...common,
    sockets: [
      ...(rises === 2 ? [450, 610] : [530]).map((cx) => box(cx, boardY, 160)),
      box(790, boardY - 40, 144, 200),
    ],
    boardY,
    ground: boardY + 70,
    doorBase: boardY + 70 - 44 * rises,
  };
}

/**
 * The plaza's board (level 8), in a 768-wide frame with heights measured up from the ground. Each rise climbs `R`. The
 * trunk climbs right to the plaza landing; the house branch climbs on right to the house; a fixed bridge runs back left
 * over the second trunk rise to the bandstand branch, which climbs left above the first trunk rise to the bandstand on
 * its deck. The plank pile stands on the grass under that deck. Sockets: trunk 1, trunk 2, landing, house rise,
 * bandstand rise, house door, bandstand door.
 */
export const PLAZA_FRAME = {
  R: 70,
  sockets: [
    { x: 204, h: 35, w: 120, hh: 100 },
    { x: 324, h: 105, w: 120, hh: 100 },
    { x: 444, h: 130, w: 120, hh: 100 },
    { x: 564, h: 175, w: 120, hh: 100 },
    { x: 204, h: 175, w: 120, hh: 100 },
    { x: 684, h: 280, w: 120, hh: 140 },
    { x: 84, h: 280, w: 120, hh: 140 },
    // Level 9: the near and far sides, two strips stacked over the bridge (near the lower), clear of every roof.
    { x: 384, h: 240, w: 220, hh: 100 },
    { x: 384, h: 350, w: 220, hh: 100 },
  ],
} as const;
/** Level 9's tray cells: 100 units (the floor every target keeps), so six parts fit one column sideways and one row upright. */
export const CASE_TRAY = 100;
export interface PlazaFrame {
  /** The frame's left edge and ground line in view units. */
  ox: number;
  ground: number;
}
/**
 * Level 9 adds the two side strips, up to four visitor cards and up to six tray parts. Sideways, the tray fills the right
 * column (so Try joins the end of the card row); upright, it stays one centred row above the buttons.
 */
function plazaLayout(view: View, choices: number, visitors: number, level: number) {
  const cases = level >= 9;
  const sideways = !view.upright && view.w >= view.h;
  const slack = Math.max(0, view.h - 1206);
  const x0 = (view.w - 1024) / 2;
  const ox = sideways ? x0 + 140 : (view.w - 768) / 2;
  const ground = sideways ? 690 : Math.min(780 + Math.round(slack * 0.75), view.h - 340);
  const sockets = PLAZA_FRAME.sockets
    .slice(0, cases ? 9 : 7)
    .map((s): Box => ({ x: ox + s.x, y: ground - s.h, w: s.w, h: s.hh }));
  const sq = (x: number, y: number, w = 120): Box => ({ x, y, w, h: w });
  const centred = (n: number, i: number, gap: number, mid: number) => mid + (i - (n - 1) / 2) * gap;
  const frame: PlazaFrame | null = { ox, ground };
  const common = {
    sockets,
    boardY: ground - 70,
    ground,
    doorBase: ground - 3 * PLAZA_FRAME.R,
    left: ox,
    tall: !sideways,
    plaza: frame,
  };
  if (sideways && cases) {
    const step = (768 - 190 - 18 - CASE_TRAY / 2) / Math.max(1, choices - 1);
    return {
      ...common,
      visitors: Array.from({ length: visitors }, (_, i) => sq(x0 + 200 + i * 140, 205)),
      tray: Array.from({ length: choices }, (_, i) => sq(x0 + 962, 190 + i * Math.min(140, step), CASE_TRAY)),
      try: sq(x0 + 200 + visitors * 140 + 12, 212, 144),
      help: sq(x0 + 75, 275),
      undo: sq(x0 + 75, 405),
      remove: sq(x0 + 75, 535),
    };
  }
  if (sideways)
    return {
      ...common,
      visitors: Array.from({ length: visitors }, (_, i) => sq(centred(visitors, i, 140, ox + 384), 205)),
      tray: Array.from({ length: choices }, (_, i) => sq(x0 + 962, 270 + i * 140)),
      try: sq(x0 + 950, 125, 144),
      help: sq(x0 + 75, 275),
      undo: sq(x0 + 75, 405),
      remove: sq(x0 + 75, 535),
    };
  const bottom = view.h;
  return {
    ...common,
    // Four cards (level 9's rainy day) sit 130 apart, clear of the Home and help corner.
    visitors: Array.from({ length: visitors }, (_, i) =>
      sq(centred(visitors, i, visitors > 3 ? 130 : 140, view.w / 2), 240 + Math.round(slack * 0.15)),
    ),
    tray: Array.from({ length: choices }, (_, i) =>
      cases
        ? sq(centred(choices, i, 122, view.w / 2), bottom - 250, CASE_TRAY)
        : sq(centred(choices, i, 140, view.w / 2), bottom - 250),
    ),
    undo: sq(230, bottom - 90),
    remove: sq(370, bottom - 90),
    help: sq(510, bottom - 90),
    try: sq(650, bottom - 90, 144),
  };
}
