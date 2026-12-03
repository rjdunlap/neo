import { LAKE_CLUES, LAKE_ISLANDS, type LakeClue, type LakeIsland } from './lake';
import { CHECK, UPRIGHT_FLOOR, type Box } from './logic';

export const LAKE_FLAP = 110;
export const LAKE_CARD_W = 110;
export const LAKE_CARD_H = 120;
const GAP = 16;
const CARD_GAP = 14;
const DAY_MARKER = 70;
const ROW_W = DAY_MARKER + 4 * LAKE_CARD_W + 3 * CARD_GAP;

export interface LakeLayout {
  scene: Box;
  flaps: Record<LakeClue, Box>;
  rule: Box;
  cards: Box[];
  check: Box;
  markers: Box[];
  islands: Record<LakeIsland, { x: number; y: number }>;
  town: { x: number; y: number };
}

export function lakeLayout({ w, h }: { w: number; h: number }): LakeLayout {
  const upright = w < h;
  const span = ROW_W + (upright ? 0 : GAP + CHECK);
  const left = (185 + w - 20 - span) / 2;
  const checkY = h - UPRIGHT_FLOOR - CHECK / 2;
  const lastY = upright ? checkY - CHECK / 2 - 12 - LAKE_CARD_H / 2 : h - 20 - LAKE_CARD_H / 2;
  const firstY = lastY - LAKE_CARD_H - 12;
  const cardTop = firstY - LAKE_CARD_H / 2;
  const cards = [firstY, lastY].flatMap((y) =>
    Array.from({ length: 4 }, (_, i) => ({
      x: left + DAY_MARKER + LAKE_CARD_W / 2 + i * (LAKE_CARD_W + CARD_GAP),
      y,
      w: LAKE_CARD_W,
      h: LAKE_CARD_H,
    })),
  );
  const markers = [firstY, lastY].map((y) => ({
    x: left + DAY_MARKER / 2,
    y,
    w: DAY_MARKER,
    h: LAKE_CARD_H,
  }));
  const check = {
    x: upright ? w / 2 : left + span - CHECK / 2,
    y: upright ? checkY : (firstY + lastY) / 2,
    w: CHECK,
    h: CHECK,
  };
  const flap = (x: number, y: number): Box => ({ x, y, w: LAKE_FLAP, h: LAKE_FLAP });
  const flaps = {} as Record<LakeClue, Box>;
  let rule: Box;
  const sceneBottom = cardTop - 12;
  let sceneTop: number;
  if (upright) {
    sceneTop = sceneBottom - 240;
    const secondY = sceneTop - 12 - LAKE_FLAP / 2;
    const topY = secondY - GAP - LAKE_FLAP;
    LAKE_ISLANDS.forEach((island, i) => {
      flaps[island] = flap(w / 2 + (i - 1.5) * (LAKE_FLAP + GAP), topY);
    });
    flaps.wind = flap(w / 2 - LAKE_FLAP - GAP, secondY);
    rule = flap(w / 2, secondY);
    flaps.temp = flap(w / 2 + LAKE_FLAP + GAP, secondY);
  } else {
    const x0 = (135 + w - 20 - 6 * LAKE_FLAP - 5 * GAP) / 2 + LAKE_FLAP / 2;
    LAKE_CLUES.forEach((clue, i) => {
      flaps[clue] = flap(x0 + i * (LAKE_FLAP + GAP), 72);
    });
    rule = flap(x0, 72 + LAKE_FLAP + GAP);
    sceneTop = 142;
  }
  const scene = { x: w / 2, y: (sceneTop + sceneBottom) / 2, w, h: sceneBottom - sceneTop };
  const islandY = scene.y + scene.h * 0.05;
  return {
    scene,
    flaps,
    rule,
    cards,
    check,
    markers,
    islands: {
      farWest: { x: w * 0.115, y: islandY - 20 },
      nearWest: { x: w * 0.31, y: islandY + 18 },
      nearEast: { x: w * 0.69, y: islandY + 18 },
      farEast: { x: w * 0.885, y: islandY - 20 },
    },
    town: { x: w / 2, y: islandY + 30 },
  };
}
