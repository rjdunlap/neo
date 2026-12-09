import {
  LAKE3_CLUES,
  LAKE3_ISLANDS,
  LAKE_CLUES,
  LAKE_ISLANDS,
  TURN3_CLUES,
  TURN_CLUES,
  type Lake3Clue,
  type Lake3Island,
} from './lake';

/** Every flap a Lantern Lake board can have: level 8 adds tomorrow night's vane, `turn`; level 9 the third night's. */
export type LakeBoardClue = Lake3Clue | 'turn' | 'third';
import { CHECK, UPRIGHT_FLOOR, type Box } from './logic';

export const LAKE_FLAP = 110;
export const LAKE_CARD_W = 110;
export const LAKE_CARD_H = 120;
/** Level 7: eight flaps of one size in both orientations, and shorter cards for the third row. */
export const LAKE3_FLAP = 92;
export const LAKE3_CARD_H = 104;
export type LakeDays = 2 | 3;
export const lakeFlap = (days: LakeDays) => (days === 3 ? LAKE3_FLAP : LAKE_FLAP);
export const lakeCardH = (days: LakeDays) => (days === 3 ? LAKE3_CARD_H : LAKE_CARD_H);
const GAP = 16;
const CARD_GAP = 14;
const DAY_MARKER = 84;
const ROW_W = DAY_MARKER + 4 * LAKE_CARD_W + 3 * CARD_GAP;

export interface LakeLayout {
  scene: Box;
  /** The level's flaps only: six at level 6, eight at level 7, seven at level 8, ten at level 9. */
  flaps: Record<LakeBoardClue, Box>;
  rule: Box;
  cards: Box[];
  check: Box;
  markers: Box[];
  islands: Record<Lake3Island, { x: number; y: number }>;
  /** How big the islands are drawn: smaller with three on each side. */
  isle: number;
  town: { x: number; y: number };
}

/**
 * `turning`: a vane for each night. Level 8 (two days) adds tomorrow night's vane; level 9 (three days) adds it and the
 * third night's, in a second row of five under the postcards in both orientations.
 */
export function lakeLayout(
  { w, h }: { w: number; h: number },
  days: LakeDays = 2,
  turning = false,
): LakeLayout {
  const upright = w < h;
  const FLAP = lakeFlap(days);
  const CARD_H = lakeCardH(days);
  const rowGap = days === 3 ? 10 : 12;
  const span = ROW_W + (upright ? 0 : GAP + CHECK);
  const left = (185 + w - 20 - span) / 2;
  const checkY = h - UPRIGHT_FLOOR - CHECK / 2;
  const lastY = upright ? checkY - CHECK / 2 - 12 - CARD_H / 2 : h - 20 - CARD_H / 2;
  const rowYs = Array.from({ length: days }, (_, i) => lastY - (days - 1 - i) * (CARD_H + rowGap));
  const cardTop = rowYs[0] - CARD_H / 2;
  const cards = rowYs.flatMap((y) =>
    Array.from({ length: 4 }, (_, i) => ({
      x: left + DAY_MARKER + LAKE_CARD_W / 2 + i * (LAKE_CARD_W + CARD_GAP),
      y,
      w: LAKE_CARD_W,
      h: CARD_H,
    })),
  );
  const markers = rowYs.map((y) => ({
    x: left + DAY_MARKER / 2,
    y,
    w: DAY_MARKER,
    h: CARD_H,
  }));
  const check = {
    x: upright ? w / 2 : left + span - CHECK / 2,
    y: upright ? checkY : (rowYs[0] + lastY) / 2,
    w: CHECK,
    h: CHECK,
  };
  const flap = (x: number, y: number): Box => ({ x, y, w: FLAP, h: FLAP });
  const flaps = {} as Record<LakeBoardClue, Box>;
  const islandIds = days === 3 ? LAKE3_ISLANDS : LAKE_ISLANDS;
  const clues: readonly LakeBoardClue[] =
    days === 3 ? (turning ? TURN3_CLUES : LAKE3_CLUES) : turning ? TURN_CLUES : LAKE_CLUES;
  const three = days === 3 && turning;
  let rule: Box;
  const sceneBottom = cardTop - 12;
  let sceneTop: number;
  if (upright) {
    // Level 7 hangs its block from the bottom; a tall phone gives the spare height to the lake, up to 300.
    const room = sceneBottom - 12 - FLAP - GAP - FLAP - 12 - 110;
    sceneTop = sceneBottom - (days === 3 ? Math.max(180, Math.min(300, room)) : 240);
    const secondY = sceneTop - 12 - FLAP / 2;
    const topY = secondY - GAP - FLAP;
    if (days === 3) {
      // Six postcards in map order, clear of the Home column on the left.
      const step = FLAP + 10;
      const x0 = (144 + w - 24 - 6 * FLAP - 50) / 2 + FLAP / 2;
      islandIds.forEach((island, i) => {
        flaps[island] = flap(x0 + i * step, topY);
      });
    } else {
      islandIds.forEach((island, i) => {
        flaps[island] = flap(w / 2 + (i - 1.5) * (FLAP + GAP), topY);
      });
    }
    if (three) {
      // Level 9: the three vanes, the rule card and the thermometer, centred under the six postcards.
      const row = (i: number) => (120 + w) / 2 + (i - 2) * (FLAP + GAP);
      flaps.wind = flap(row(0), secondY);
      flaps.turn = flap(row(1), secondY);
      flaps.third = flap(row(2), secondY);
      rule = flap(row(3), secondY);
      flaps.temp = flap(row(4), secondY);
    } else if (turning) {
      // Tonight's vane, tomorrow night's vane, the rule card and the thermometer, as wide as the postcard row.
      const row = (i: number) => w / 2 + (i - 1.5) * (FLAP + GAP);
      flaps.wind = flap(row(0), secondY);
      flaps.turn = flap(row(1), secondY);
      rule = flap(row(2), secondY);
      flaps.temp = flap(row(3), secondY);
    } else {
      flaps.wind = flap(w / 2 - FLAP - GAP, secondY);
      rule = flap(w / 2, secondY);
      flaps.temp = flap(w / 2 + FLAP + GAP, secondY);
    }
  } else if (three) {
    // Level 9: ten flaps do not fit one row beside Home, so the postcards take the top row and the vanes, rule card
    // and thermometer a second row under them; the scene starts below both.
    const gap = 14;
    const centre = (135 + w - 20) / 2;
    LAKE3_ISLANDS.forEach((island, i) => {
      flaps[island] = flap(centre + (i - 2.5) * (FLAP + gap), 72);
    });
    const secondY = 72 + FLAP + gap;
    const row = (i: number) => centre + (i - 2) * (FLAP + gap);
    flaps.wind = flap(row(0), secondY);
    flaps.turn = flap(row(1), secondY);
    flaps.third = flap(row(2), secondY);
    rule = flap(row(3), secondY);
    flaps.temp = flap(row(4), secondY);
    sceneTop = secondY + FLAP / 2 + 12;
  } else {
    const gap = days === 3 ? 14 : turning ? 12 : GAP;
    const x0 = (135 + w - 20 - clues.length * FLAP - (clues.length - 1) * gap) / 2 + FLAP / 2;
    clues.forEach((clue, i) => {
      flaps[clue] = flap(x0 + i * (FLAP + gap), 72);
    });
    rule = flap(x0, 72 + FLAP + gap);
    sceneTop = days === 3 ? 72 + FLAP / 2 + 12 : 142;
  }
  const scene = { x: w / 2, y: (sceneTop + sceneBottom) / 2, w, h: sceneBottom - sceneTop };
  const islandY = scene.y + scene.h * 0.05;
  const islands =
    days === 3
      ? {
          outerWest: { x: w * 0.075, y: islandY - 34 },
          farWest: { x: w * 0.2, y: islandY - 14 },
          nearWest: { x: w * 0.335, y: islandY + 18 },
          nearEast: { x: w * 0.665, y: islandY + 18 },
          farEast: { x: w * 0.8, y: islandY - 14 },
          outerEast: { x: w * 0.925, y: islandY - 34 },
        }
      : {
          outerWest: { x: w * 0.115, y: islandY - 20 },
          farWest: { x: w * 0.115, y: islandY - 20 },
          nearWest: { x: w * 0.31, y: islandY + 18 },
          nearEast: { x: w * 0.69, y: islandY + 18 },
          farEast: { x: w * 0.885, y: islandY - 20 },
          outerEast: { x: w * 0.885, y: islandY - 20 },
        };
  return {
    scene,
    flaps,
    rule,
    cards,
    check,
    markers,
    islands,
    isle: days === 3 ? 0.8 : 1,
    town: { x: w / 2, y: islandY + 30 },
  };
}
