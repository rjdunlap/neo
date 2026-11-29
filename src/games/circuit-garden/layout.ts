import type { View } from '../../engine/view';

/**
 * Where Circuit Garden's pieces stand, as pure functions of the view so a test can check every level on every upright
 * phone view (chunk 31, docs/definitions/phone-portrait.md). Sideways (1,024 wide) the numbers are the ones the scene always
 * used; held upright (768 wide) the board runs down the screen and, on a tall phone, stretches to meet the tray.
 */
export interface Pt {
  x: number;
  y: number;
}

/** Half a bridge's length along its route, in logical units. */
export const HALF = 55;

/** Held upright the board's lamp end: 545 on a 768 × 1,024 view, lower on a taller one so the board fills the space above the tray. */
export function boardBottom(v: Pick<View, 'h'>): number {
  return Math.max(545, Math.min(v.h - 530, 1000));
}

export interface Layout {
  landscape: boolean;
  /** A point on the board: `u` runs battery (0) to lamp (1), `v` across from the supply side (-1) to the return side (+1). */
  map(u: number, v: number): Pt;
  /** Bridge half-length in `u`, and the battery/lamp terminal offset in `v`. */
  du: number;
  dv: number;
  tray: Pt[];
  undo: Pt;
  back: Pt;
  help: Pt;
  check: Pt;
  done: Pt;
}

/** `pieces` loose connectors (one at level 1, two at 3); `checking` puts a Check button between Help and Done. */
export function layoutFor(v: View, mirror: boolean, pieces: number, checking: boolean): Layout {
  const landscape = v.w >= v.h;
  const flip = (u: number) => (mirror ? 1 - u : u);
  if (landscape) {
    const sx = v.w / 1024;
    const x0 = 260 * sx,
      x1 = 850 * sx,
      cy = Math.max(325, (v.h - 768) / 2 + 325);
    const bottom = v.h;
    return {
      landscape,
      map: (u, w) => ({ x: x0 + (x1 - x0) * flip(u), y: cy + w * 85 }),
      du: HALF / (x1 - x0),
      dv: 64 / 85,
      tray: (pieces > 1 ? [345, 540] : [380]).map((x) => ({ x: x * sx, y: bottom - 198 })),
      undo: { x: 720 * sx, y: bottom - 198 },
      back: { x: 860 * sx, y: bottom - 198 },
      ...(checking
        ? {
            help: { x: 420 * sx, y: bottom - 68 },
            check: { x: 620 * sx, y: bottom - 68 },
            done: { x: 820 * sx, y: bottom - 68 },
          }
        : {
            help: { x: 520 * sx, y: bottom - 68 },
            check: { x: 640 * sx, y: bottom - 68 },
            done: { x: 760 * sx, y: bottom - 68 },
          }),
    };
  }
  const sx = v.w / 768;
  const y0 = 235,
    y1 = boardBottom(v),
    cx = 445 * sx;
  return {
    landscape,
    map: (u, w) => ({ x: cx + w * 160 * sx, y: y0 + (y1 - y0) * flip(u) }),
    du: HALF / (y1 - y0),
    dv: 64 / (160 * sx),
    tray: (pieces > 1 ? [300, 470] : [300]).map((x) => ({ x: x * sx, y: v.h - 364 })),
    undo: { x: 300 * sx, y: v.h - 224 },
    back: { x: 470 * sx, y: v.h - 224 },
    ...(checking
      ? {
          help: { x: Math.max(250 * sx, 220), y: v.h - 84 },
          check: { x: 420 * sx, y: v.h - 84 },
          done: { x: 600 * sx, y: v.h - 84 },
        }
      : {
          help: { x: 300 * sx, y: v.h - 84 },
          check: { x: 430 * sx, y: v.h - 84 },
          done: { x: 560 * sx, y: v.h - 84 },
        }),
  };
}

/**
 * The lantern workshop's board at level 5 (docs/definitions/circuit-garden-lantern-workshop.md): the battery on the left
 * (`P` above, `N` below), the lamp on the right (`L` above, `R` below), two supply branches between them (top through `T`,
 * bottom through `B`) with two sockets each, and the return wire along the bottom. The four tests sit in a row above the
 * board when held upright, in a column at the right when sideways. Pure, so `upright.test.ts` checks every view.
 */
export interface WorkshopLayout {
  landscape: boolean;
  /** Socket centres, in `WS_SLOTS` order: top left, top right, bottom left, bottom right. */
  slots: Pt[];
  /** Socket size: a piece lies along its branch. */
  slotW: number;
  slotH: number;
  battery: Pt;
  lamp: Pt;
  /** The split at `P` and the join at `L`, as x; the branches' and the return wire's y. */
  splitX: number;
  joinX: number;
  topY: number;
  botY: number;
  returnY: number;
  /** The four tests (`STATES` order). */
  rows: Pt[];
  rowW: number;
  rowH: number;
  /** The tray's four places: switch A, switch B, wire 1, wire 2. */
  tray: Pt[];
  undo: Pt;
  back: Pt;
  help: Pt;
  check: Pt;
  done: Pt;
}

export function workshopLayout(v: View): WorkshopLayout {
  const landscape = v.w >= v.h;
  const slotW = 130,
    slotH = 110;
  if (landscape) {
    const sx = v.w / 1024,
      oy = Math.max(0, (v.h - 768) / 2);
    const X = (x: number) => x * sx;
    const topY = oy + 230,
      botY = oy + 370,
      returnY = oy + 470;
    return {
      landscape,
      slots: [
        { x: X(340), y: topY },
        { x: X(510), y: topY },
        { x: X(340), y: botY },
        { x: X(510), y: botY },
      ],
      slotW,
      slotH,
      battery: { x: X(165), y: (topY + returnY) / 2 },
      lamp: { x: X(720), y: (topY + returnY) / 2 },
      splitX: X(235),
      joinX: X(620),
      topY,
      botY,
      returnY,
      rows: [0, 1, 2, 3].map((i) => ({ x: X(950), y: oy + 220 + i * 116 })),
      rowW: 120,
      rowH: 100,
      tray: [230, 380, 530, 680].map((x) => ({ x: X(x), y: oy + 568 })),
      undo: { x: X(380), y: v.h - 68 },
      back: { x: X(510), y: v.h - 68 },
      help: { x: X(640), y: v.h - 68 },
      check: { x: X(770), y: v.h - 68 },
      done: { x: X(900), y: v.h - 68 },
    };
  }
  // Upright: the tests and the board as one block, centred in the space between the shell's top and the tray.
  // On a tall phone the spare height opens the gaps a little (tests to board, branch to branch), then the rest is shared.
  const spare = Math.max(0, v.h - 414 - 215 - (110 + 50 + 380));
  const gap = 50 + Math.min(70, spare * 0.15),
    rungs = 140 + Math.min(80, spare * 0.2),
    back = 115 + Math.min(40, spare * 0.1);
  const block = 110 + gap + 70 + rungs + back + 55;
  const top = Math.max(215, 215 + (v.h - 414 - 215 - block) / 2);
  const rowY = top + 55,
    topY = rowY + 55 + gap + 70,
    botY = topY + rungs,
    returnY = botY + back;
  return {
    landscape,
    slots: [
      { x: 300, y: topY },
      { x: 470, y: topY },
      { x: 300, y: botY },
      { x: 470, y: botY },
    ],
    slotW,
    slotH,
    battery: { x: 112, y: (topY + returnY) / 2 },
    lamp: { x: 672, y: (topY + returnY) / 2 },
    splitX: 185,
    joinX: 590,
    topY,
    botY,
    returnY,
    rows: [0, 1, 2, 3].map((i) => ({ x: 384 + (i - 1.5) * 176, y: rowY })),
    rowW: 160,
    rowH: 110,
    tray: [200, 340, 480, 620].map((x) => ({ x, y: v.h - 364 })),
    undo: { x: 300, y: v.h - 224 },
    back: { x: 470, y: v.h - 224 },
    help: { x: 250, y: v.h - 84 },
    check: { x: 420, y: v.h - 84 },
    done: { x: 600, y: v.h - 84 },
  };
}

/** Keep the comparison above the short phone's caption bubble, with both circuits in view together. */
export function contrastLayout(v: View) {
  const upright = v.w < v.h;
  const center = v.w / 2;
  const boardW = Math.min(440, v.w / 2 - 32);
  const boardY = upright ? 439 : 364;
  const controlsY = upright ? 717 : 649;
  return {
    boardW,
    boardH: 180,
    boards: [-1, 1].map((side) => ({ x: center + side * (boardW / 2 + 10), y: boardY })),
    brief: { x: center, y: upright ? 218 : 134 },
    toggles: [-84, 84].map((x) => ({ x: center + x, y: upright ? 283 : 204 })),
    rows: (upright ? [-213, -71, 71, 213] : [-312, -196, -80, 36]).map((x) => ({
      x: center + x,
      y: upright ? 597 : controlsY,
    })),
    rowW: upright ? 124 : 100,
    help: { x: center + (upright ? -144 : 160), y: controlsY },
    check: { x: center + (upright ? 0 : 296), y: controlsY },
    done: { x: center + (upright ? 144 : 432), y: controlsY },
  };
}

/**
 * Level 6: level 4's two diagrams and four rows (here the evidence log, display only), with the switches, Test and the
 * covered box in one row above the diagrams.
 */
export function mysteryLayout(v: View) {
  const base = contrastLayout(v);
  const center = v.w / 2;
  const y = base.toggles[0].y;
  return {
    ...base,
    toggles: [-250, -90].map((x) => ({ x: center + x, y })),
    test: { x: center + 50, y },
    box: { x: center + 200, y },
  };
}
