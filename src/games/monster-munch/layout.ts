import type { View } from '../../engine/view';
import { spread } from '../../engine/view';
import type { MunchMode } from './logic';

/** Roughly how wide and tall a monster is at scale 1 (feet on 0, 0). */
export const MONSTER_W = 300;
export const MONSTER_H = 320;

export interface Pt {
  x: number;
  y: number;
}

export interface MunchLayout {
  /** The wooden tray the foods rest on. */
  tray: { x: number; y: number; w: number; h: number };
  /** The monsters' scale, their feet's y, and the x of each seat (four for friends, whatever is called). */
  scale: number;
  baseline: number;
  monsterX: number[];
  /** Where each food rests. */
  snacks: Pt[];
  /** The ask's sign (a post under a board), the bell, the cave door and the answer pads' row. */
  sign: Pt;
  bell: Pt;
  cave: Pt;
  pads: Pt[];
  upright: boolean;
  /** Lunch boxes (level 14): the box stack, the packed row's five slots and each cookie's spot in the basket (the tray). */
  boxes?: { stack: Pt; row: Pt[]; cookies: Pt[] };
}

export interface MunchSeating {
  mode: MunchMode;
  /** Monsters at the table now. */
  monsters: number;
  snacks: number;
  pads: number;
  /** Big bites: one cookie at a time, in the middle of the tray. */
  lapFeed: boolean;
}

/** A food's tap area is a circle this wide in radius (big bites 80). */
export const FOOD_HIT = 55;
/** Foods per tray row held upright (the tray is 578 wide beside the guide). */
export const UPRIGHT_PER_ROW = 5;
const UPRIGHT_ROW = 112;

/** How many foods rest in a row, and in how many rows. */
export function trayRows(count: number, upright: boolean) {
  const rows = upright ? Math.max(1, Math.ceil(count / UPRIGHT_PER_ROW)) : count > 7 ? 2 : 1;
  return { rows, perRow: Math.max(1, Math.ceil(count / rows)) };
}

/**
 * The table. Sideways: the tray along the bottom, the monsters on it, the sign, bell and pads across the top. Held upright
 * (768 wide): the tray hangs up from the bottom edge beside the guide's corner in rows of five, the monsters stand on it
 * across the full width, and the sign, pads, bell and cave hang just above the monsters, so a tall phone's spare height is
 * sky at the top rather than a gap above her thumb. Clear of Home and `?` (top-left) and the guide (bottom-left).
 */
export function munchLayout(v: View, s: MunchSeating): MunchLayout {
  if (s.mode === 'boxes') return lunchLayout(v, s);
  const friends = s.mode === 'friends';
  const n = s.monsters;
  const scale = friends ? 0.52 : n === 1 ? 0.95 : n === 2 ? 0.75 : 0.66;
  const upright = !!v.upright && v.h > v.w * 1.1;
  const { rows, perRow } = trayRows(s.snacks, upright);

  if (!upright) {
    const trayTop = v.h - (rows === 2 ? 235 : 165);
    const monsterX = friends
      ? spread(4, 245, v.w - 30, 200)
      : n === 1
        ? [v.w * 0.62]
        : spread(n, 230, v.w - 50, n === 2 ? 340 : 290);
    const snacks: Pt[] = [];
    for (let i = 0; i < s.snacks; i++) {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, s.snacks - row * perRow);
      snacks.push({
        x: s.lapFeed ? (160 + v.w - 30) / 2 : spread(inRow, 180, v.w - 50, 125)[i % perRow],
        y: rows === 2 ? trayTop + 62 + row * 100 : v.h - 90,
      });
    }
    const px = spread(s.pads, v.w / 2 - 230, v.w / 2 + 230, 160);
    return {
      tray: { x: 160, y: trayTop, w: v.w - 190, h: v.h - trayTop - 15 },
      scale,
      baseline: trayTop - 25,
      monsterX,
      snacks,
      sign: { x: Math.max(230, v.w * 0.26), y: Math.min(240, trayTop - 220) },
      bell: { x: v.w - 85, y: 110 },
      cave: { x: 155, y: trayTop - 170 },
      pads: px.map((x) => ({ x, y: 170 })),
      upright,
    };
  }

  const trayH = rows * UPRIGHT_ROW + 20;
  const trayTop = v.h - 15 - trayH;
  const baseline = trayTop - 25;
  const monsterX = friends
    ? spread(4, 20, v.w - 20, 200)
    : n === 1
      ? [v.w / 2]
      : spread(n, 20, v.w - 20, n === 2 ? 340 : 290);
  const snacks: Pt[] = [];
  for (let i = 0; i < s.snacks; i++) {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, s.snacks - row * perRow);
    snacks.push({
      x: s.lapFeed ? (160 + v.w - 30) / 2 : spread(inRow, 175, v.w - 35, 115)[i % perRow],
      y: trayTop + 10 + UPRIGHT_ROW / 2 + row * UPRIGHT_ROW,
    });
  }
  // The ask hangs just over the monsters (its post reaches 150 below its centre).
  const top = baseline - MONSTER_H * scale;
  const signY = top - 170;
  return {
    tray: { x: 160, y: trayTop, w: v.w - 190, h: trayH },
    scale,
    baseline,
    monsterX,
    snacks,
    sign: { x: v.w / 2, y: signY },
    bell: { x: v.w - 85, y: signY - 40 },
    cave: { x: v.w - 85, y: signY + 90 },
    pads: spread(s.pads, v.w / 2 - 225, v.w / 2 + 225, 150).map((x) => ({ x, y: signY })),
    upright,
  };
}

/** Lunch boxes: a packed box, the gap between boxes in the row, and the row's slots (19 cookies make at most five boxes). */
export const BOX_W = 120;
export const BOX_H = 100;
export const BOX_PITCH = 140;
export const BOX_SLOTS = 5;
/** The stack of empty boxes, a target (the basket is the other). */
export const STACK_W = 150;
export const STACK_H = 130;
/** Basket cookies are drawn small (they are not targets), in rows of five. */
export const BASKET_COOKIE = 0.55;
const BASKET_PER_ROW = 5;
const COOKIE_DX = 80;
const COOKIE_DY = 58;
const BASKET_W = BASKET_PER_ROW * COOKIE_DX + 50;
/** Friends at the `full` answer stand at level 11's scale. */
const FRIEND_SCALE = 0.52;

/**
 * Lunch boxes (docs/definitions/monster-munch-lunch-boxes.md). From the bottom: the basket (the tray, tappable, rows of five
 * small cookies), the packed row of up to five boxes, the friends' seats above their boxes, then the sign or the pads. Held
 * upright the box stack sits at the right of the pads' row, where level 11's cave is; sideways it sits left of the basket,
 * under her thumb. Clear of Home and `?` (top-left) and the guide (bottom-left).
 */
function lunchLayout(v: View, s: MunchSeating): MunchLayout {
  const upright = !!v.upright && v.h > v.w * 1.1;
  const rows = Math.max(1, Math.ceil(s.snacks / BASKET_PER_ROW));
  const h = Math.max(STACK_H, rows * COOKIE_DY + 34);
  const cx = upright ? (160 + v.w - 20) / 2 : v.w / 2 + 60;
  const tray = { x: cx - BASKET_W / 2, y: v.h - 15 - h, w: BASKET_W, h };
  const cookies: Pt[] = Array.from({ length: s.snacks }, (_, i) => ({
    x: tray.x + 25 + COOKIE_DX / 2 + (i % BASKET_PER_ROW) * COOKIE_DX,
    y: tray.y + 17 + COOKIE_DY / 2 + Math.floor(i / BASKET_PER_ROW) * COOKIE_DY,
  }));
  const rowY = tray.y - 25 - BOX_H / 2;
  const rowX = upright
    ? spread(BOX_SLOTS, 20, v.w - 20, BOX_PITCH)
    : spread(BOX_SLOTS, cx - 350, cx + 350, BOX_PITCH);
  const row = rowX.map((x) => ({ x, y: rowY }));
  const baseline = rowY - BOX_H / 2 - 10;
  const actionY = baseline - MONSTER_H * FRIEND_SCALE - (upright ? 95 : 85);
  const padX = upright ? v.w / 2 - 80 : cx;
  const sign = { x: upright ? padX : Math.max(300, cx - 260), y: actionY };
  const stack = upright
    ? { x: v.w - 90, y: actionY }
    : { x: tray.x - 30 - STACK_W / 2, y: tray.y + h - STACK_H / 2 };
  return {
    tray,
    scale: FRIEND_SCALE,
    baseline,
    monsterX: rowX.slice(0, 4),
    snacks: [],
    sign,
    bell: stack,
    cave: stack,
    pads: spread(s.pads, padX - 225, padX + 225, 150).map((x) => ({ x, y: actionY })),
    upright,
    boxes: { stack, row, cookies },
  };
}
