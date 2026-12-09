import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import type { BurstOptions } from '../../art/particles';
import { CARD_H, CARD_W, HEIGHT_PX, TILE_H, TILE_W, type LaneSpot } from './layout';
import { MAX_DISTANCE, type Claim, type FairQuestion, type Setup, type TrialRecord } from './logic';
import { carArt, carGraphic } from './common';

/**
 * Ramp Race's drawing: the lanes' ramps and floors, the star, the question sign, the Trial Shelf's flags, paw, badge
 * and record cards, the claim tiles and the glows. Each helper draws into a `Graphics` it is given or returns the
 * parts to add; the game class decides what is drawn and where. Imported only by `game.ts`, so it stays in the lazy chunk.
 */

/** Trial Shelf card art: a mark on a card's ruler, and where the ruler and the mini ramp's foot sit. */
export const CARD_MARK = 29;
export const CARD_RULER = 150;
export const CARD_FLOOR = 84;
export const CARD_STEP = 18;

/** The burst over a right answer. */
export const STAR_BURST: BurstOptions = {
  kind: 'star',
  colors: [0xffffff, 0xfff3a0],
  count: 16,
  speed: [100, 260],
  gravity: 0,
  life: [0.5, 0.9],
};

/** A glow's pulse at clock time `t`, added to its base alpha. */
export const pulseAt = (t: number) => 0.35 + 0.25 * Math.sin(t * 5);

/** Repaint a car (decorative: colors only match the card it will fill, and never change a result). */
export function paintCar(c: Container, color: number) {
  c.removeChildren().forEach((ch) => ch.destroy());
  c.addChild(carGraphic(color));
}

/** A record's pennant flag: a pole standing on `y` with a triangle at its top. */
export function flag(g: Graphics, x: number, y: number, tall: number, color: number) {
  g.moveTo(x, y)
    .lineTo(x, y - tall)
    .stroke({ width: 4, color: ink, alpha: 0.7 });
  g.poly([x, y - tall, x + tall * 0.5, y - tall * 0.8, x, y - tall * 0.6])
    .fill(color)
    .stroke({ width: 3, color: ink, alpha: 0.5, join: 'round' });
}

/** A guess's paw print: a pad and four toes, a different shape from any flag. */
export function paw(g: Graphics, x: number, y: number, r: number) {
  g.ellipse(x, y + r * 0.35, r, r * 0.8).fill(swatch.purple.fill);
  for (const [dx, dy] of [
    [-1.05, -0.55],
    [-0.38, -1.05],
    [0.38, -1.05],
    [1.05, -0.55],
  ])
    g.circle(x + dx * r, y + dy * r, r * 0.36).fill(swatch.purple.fill);
}

/** Each floor's color; its texture is drawn with it, so surfaces never depend on color alone. */
const floorColor = (f: Setup['floor']) =>
  f === 'carpet' ? swatch.red.fill : f === 'wood' ? wood.fill : 0xbfe6fb;

/** A lane's ramp at its height, with a rung at each step. */
export function drawLaneRamp(g: Graphics, at: LaneSpot, height: number) {
  const h = height * HEIGHT_PX;
  g.poly([at.x0, at.floorY, at.rampEnd, at.floorY, at.x0, at.floorY - h])
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line, join: 'round' });
  for (let k = 1; k < height; k++)
    g.moveTo(at.x0, at.floorY - k * HEIGHT_PX)
      .lineTo(at.x0 + 18, at.floorY - k * HEIGHT_PX)
      .stroke({ width: 4, color: wood.line });
}

/** A lane's floor strip, `w` long, with its texture and a mark under each unit. */
export function drawLaneFloor(g: Graphics, at: LaneSpot, w: number, floor: Setup['floor']) {
  const { rampEnd, floorY } = at;
  g.roundRect(rampEnd - 4, floorY, w + 8, 34, 8)
    .fill(floorColor(floor))
    .stroke({ width: 4, color: ink, alpha: 0.25 });
  if (floor === 'carpet')
    for (let x = rampEnd + 10; x < rampEnd + w; x += 22) g.circle(x, floorY + 17, 3).fill(swatch.red.light);
  else if (floor === 'wood')
    for (let x = rampEnd + 60; x < rampEnd + w; x += 80)
      g.moveTo(x, floorY)
        .lineTo(x, floorY + 34)
        .stroke({ width: 3, color: wood.line });
  else
    for (let x = rampEnd + 30; x < rampEnd + w; x += 90)
      g.moveTo(x, floorY + 26)
        .lineTo(x + 26, floorY + 8)
        .stroke({ width: 4, color: 0xffffff });
  // Floor marks, one per unit.
  for (let k = 0; k <= MAX_DISTANCE; k++)
    g.moveTo(rampEnd + k * at.unit, floorY + 34)
      .lineTo(rampEnd + k * at.unit, floorY + 44)
      .stroke({ width: 3, color: ink, alpha: 0.4 });
}

/** A hint's ghost ramp at `height` over a lane. */
export function ghostRamp(g: Graphics, at: LaneSpot, height: number, pulse: number) {
  g.poly([at.x0, at.floorY, at.rampEnd, at.floorY, at.x0, at.floorY - height * HEIGHT_PX]).stroke({
    width: 7,
    color: swatch.yellow.fill,
    alpha: 0.5 + pulse,
  });
}

/** A hint's ring around a lane's floor strip. */
export function floorGlow(g: Graphics, at: LaneSpot, pulse: number) {
  g.roundRect(at.rampEnd, at.floorY - 6, MAX_DISTANCE * at.unit, 46, 10).stroke({
    width: 6,
    color: swatch.yellow.fill,
    alpha: 0.4 + pulse,
  });
}

/** The target star on its post, standing on the floor at `x`. */
export function drawStarMarker(g: Graphics, x: number, floorY: number) {
  g.poly(starPoints(26, 11).map((n, i) => n + (i % 2 ? floorY - 60 : x)))
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line });
  g.moveTo(x, floorY - 30)
    .lineTo(x, floorY)
    .stroke({ width: 4, color: swatch.yellow.line });
}

/** The question's sign: three floor swatches when the floor is compared, three ramps when the height is. */
export function signArt(compare: FairQuestion['compare']): Graphics {
  const g = new Graphics()
    .roundRect(-170, -50, 340, 100, 26)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line });
  if (compare === 'floor') {
    for (const [x, color] of [
      [-90, swatch.red.fill],
      [0, wood.fill],
      [90, 0xbfe6fb],
    ] as const)
      g.roundRect(x - 34, -22, 68, 44, 10)
        .fill(color)
        .stroke({ width: 3, color: ink, alpha: 0.3 });
  } else {
    for (const [x, h] of [
      [-80, 20],
      [10, 34],
      [100, 48],
    ])
      g.poly([x - 30, 26, x + 30, 26, x - 30, 26 - h])
        .fill(wood.light)
        .stroke({ width: 3, color: wood.line, join: 'round' });
  }
  return g;
}

/** The shelf's badge between the cards: a white card with a yellow arrow. */
export function drawBadge(g: Graphics, box: { x: number; y: number; w: number; h: number }) {
  const { x, y, w, h } = box;
  g.roundRect(x, y, w, h, 24).fill({ color: 0xffffff, alpha: 0.85 }).stroke({ width: 4, color: wood.line });
  g.poly([
    x + 16,
    y + 40,
    x + 56,
    y + 40,
    x + 56,
    y + 22,
    x + 86,
    y + 50,
    x + 56,
    y + 78,
    x + 56,
    y + 60,
    x + 16,
    y + 60,
  ])
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
}

/**
 * One record card: a color stripe with its car, the ramp at its height, the floor, and a ruler with the flag at the stop.
 * `firstStop` is card A's stop, which places a guess's paw before or past it. The mini car is labelled `mini` for replays.
 */
export function recordCardArt(color: number, r: TrialRecord, firstStop: number | undefined): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(0, 0, CARD_W, CARD_H, 18).fill(0xffffff).stroke({ width: 5, color: wood.line });
  g.roundRect(0, 0, 46, CARD_H, 18).fill(color);
  const h = r.setup.height * CARD_STEP;
  g.poly([56, CARD_FLOOR, 126, CARD_FLOOR, 56, CARD_FLOOR - h])
    .fill(wood.light)
    .stroke({ width: 3, color: wood.line, join: 'round' });
  for (let s = 1; s < r.setup.height; s++)
    g.moveTo(56, CARD_FLOOR - s * CARD_STEP)
      .lineTo(66, CARD_FLOOR - s * CARD_STEP)
      .stroke({ width: 3, color: wood.line });
  g.roundRect(126, CARD_FLOOR, CARD_W - 140, 12, 4).fill(floorColor(r.setup.floor));
  if (r.setup.floor === 'carpet')
    for (let x = 134; x < CARD_W - 16; x += 14) g.circle(x, CARD_FLOOR + 6, 2).fill(swatch.red.light);
  else if (r.setup.floor === 'wood')
    for (let x = 160; x < CARD_W - 16; x += 40)
      g.moveTo(x, CARD_FLOOR)
        .lineTo(x, CARD_FLOOR + 12)
        .stroke({ width: 2, color: wood.line });
  else
    for (let x = 140; x < CARD_W - 16; x += 46)
      g.moveTo(x, CARD_FLOOR + 10)
        .lineTo(x + 12, CARD_FLOOR + 2)
        .stroke({ width: 3, color: 0xffffff });
  for (let m = 0; m <= 10; m++)
    g.moveTo(CARD_RULER + m * CARD_MARK, CARD_FLOOR)
      .lineTo(CARD_RULER + m * CARD_MARK, CARD_FLOOR - (m % 5 ? 6 : 12))
      .stroke({ width: 2, color: ink, alpha: 0.45 });
  flag(g, CARD_RULER + r.stop * CARD_MARK, CARD_FLOOR, 52, color);
  if (r.guess && firstStop !== undefined) {
    const x =
      r.guess === 'before'
        ? CARD_RULER + (firstStop * CARD_MARK) / 2
        : CARD_RULER + ((firstStop + 10) * CARD_MARK) / 2;
    // Above the flags' pennants (they reach up to y 32), so a guess never touches or looks like a record.
    paw(g, x, 16, 9);
  }
  const icon = carArt(color);
  icon.scale.set(0.5);
  icon.position.set(23, 28);
  const mini = carArt(color);
  mini.scale.set(0.38);
  mini.label = 'mini';
  mini.position.set(60, CARD_FLOOR - h);
  c.addChild(g, icon, mini);
  return c;
}

/** A wrong claim's named part (the ramp or the floor) pulsing on a card at `c`. */
export function cardPartGlow(
  g: Graphics,
  c: { x: number; y: number },
  part: 'ramp' | 'floor',
  pulse: number,
) {
  if (part === 'ramp')
    g.roundRect(c.x + 48, c.y + CARD_FLOOR - 4 * CARD_STEP - 8, 88, 4 * CARD_STEP + 16, 10).stroke({
      width: 6,
      color: swatch.yellow.fill,
      alpha: 0.5 + pulse,
    });
  else
    g.roundRect(c.x + 120, c.y + CARD_FLOOR - 5, CARD_W - 130, 22, 8).stroke({
      width: 6,
      color: swatch.yellow.fill,
      alpha: 0.5 + pulse,
    });
}

/** A small ramp at its height on its floor swatch, with the swatch's texture (the cards' visual language, for the claim tiles). */
function miniSetup(g: Graphics, x: number, floorY: number, s: Setup) {
  const h = s.height * 11;
  g.poly([x, floorY, x + 48, floorY, x, floorY - h])
    .fill(wood.light)
    .stroke({ width: 3, color: wood.line, join: 'round' });
  const w = TILE_W - 32 - 48;
  g.roundRect(x + 48, floorY, w, 12, 4).fill(floorColor(s.floor));
  if (s.floor === 'carpet')
    for (let k = x + 56; k < x + 48 + w - 4; k += 14) g.circle(k, floorY + 6, 2).fill(swatch.red.light);
  else if (s.floor === 'wood')
    for (let k = x + 78; k < x + 48 + w; k += 34)
      g.moveTo(k, floorY)
        .lineTo(k, floorY + 12)
        .stroke({ width: 2, color: wood.line });
  else
    for (let k = x + 58; k < x + 48 + w - 10; k += 36)
      g.moveTo(k, floorY + 10)
        .lineTo(k + 12, floorY + 2)
        .stroke({ width: 3, color: 0xffffff });
}

/** The three claim tiles' pictures: same ramps on different floors, different ramps on the same floor, and both different. */
const TILE_SETUPS: Record<Claim, [Setup, Setup]> = {
  floor: [
    { height: 3, floor: 'carpet' },
    { height: 3, floor: 'ice' },
  ],
  height: [
    { height: 2, floor: 'wood' },
    { height: 4, floor: 'wood' },
  ],
  both: [
    { height: 2, floor: 'carpet' },
    { height: 4, floor: 'ice' },
  ],
};

/** A claim tile: its two-row picture, outlined when selected; the Both tile carries a question-mark bubble. */
export function tileArt(claim: Claim, on: boolean): Graphics {
  const g = new Graphics();
  g.roundRect(0, 0, TILE_W, TILE_H, 22)
    .fill(on ? 0xfffbe6 : 0xffffff)
    .stroke({ width: on ? 8 : 5, color: on ? swatch.green.line : wood.line });
  const [top, bottom] = TILE_SETUPS[claim];
  miniSetup(g, 16, 64, top);
  miniSetup(g, 16, 128, bottom);
  if (claim === 'both') {
    const [x, y] = [TILE_W - 30, 28];
    g.circle(x, y, 19).fill(0xffffff).stroke({ width: 4, color: ink, alpha: 0.6 });
    g.moveTo(x + 6 * Math.cos(Math.PI * 1.05), y - 5 + 6 * Math.sin(Math.PI * 1.05))
      .arc(x, y - 5, 6, Math.PI * 1.05, Math.PI * 2.45)
      .lineTo(x, y + 5)
      .stroke({ width: 4, color: ink, cap: 'round' });
    g.circle(x, y + 11, 2.6).fill(ink);
  }
  return g;
}
