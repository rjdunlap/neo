import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, type Swatch } from '../../art/palette';
import type { View } from '../../engine/view';
import { friend } from './common';
import {
  BOOT_COLORS,
  CRITTER_H,
  type Friend,
  FRIEND_SCALE,
  type RibbonFriend,
  type RibbonPair,
  stepScale,
} from './logic';

// Size Parade's drawing: the friends' boots and measured heights, the scenery, the fence and stream, and the cues above the row.
// Imported only by the gameplay (`game.ts`), so it stays in the lazy chunk.

export const bodyOf = (node: Container): Container => node.children[0] as Container;
/** Level 13: a friend behind the fence shows only its boots, one size for everyone; its shadow and body wait for the gate. */
export function booted(node: Container, color: (typeof BOOT_COLORS)[number]) {
  const body = bodyOf(node),
    c = swatch[color];
  for (const child of body.children) child.visible = false;
  const boots = new Graphics();
  for (const side of [-1, 1]) {
    const x = side * 22;
    boots
      .roundRect(x - 11, -40, 22, 32, 6)
      .fill(c.fill)
      .stroke({ width: 3, color: c.line });
    boots
      .roundRect(x - 11 + side * 3 - (side < 0 ? 8 : 0), -16, 30, 16, 8)
      .fill(c.fill)
      .stroke({ width: 3, color: c.line });
  }
  body.addChild(boots);
}
/** Level 13: the fence comes down and the friends stand revealed, still in their boots. */
export const unbooted = (node: Container) => {
  for (const child of bodyOf(node).children) child.visible = true;
};
export const friendHeight = (step: number, extra = 1): number =>
  stepScale(step) * FRIEND_SCALE * extra * CRITTER_H;
/** How tall a critter shows at scale 1, feet to the top of its head (ears and horns included): what the ribbon measures. */
const tops = new Map<Friend, number>();
function unitTop(animal: Friend): number {
  let t = tops.get(animal);
  if (t === undefined) {
    const c = new Critter(CRITTERS[animal]);
    c.alive = false;
    t = -c.getLocalBounds().minY;
    c.destroy({ children: true });
    tops.set(animal, t);
  }
  return t;
}
const STEPS_TOP = 4;
/** Level 14: a friend drawn exactly `height` tall to the top of its head. */
export const ribbonFriend = (animal: RibbonFriend, height: number): Container =>
  friend(STEPS_TOP, animal, height / unitTop(animal) / (stepScale(STEPS_TOP) * FRIEND_SCALE));
/** Level 13's gate: a picture of a little gate on a card, tapped when she thinks the line is in order. */
export function gateCard(): Graphics {
  const card = new Graphics()
    .roundRect(-75, -60, 150, 120, 24)
    .fill(swatch.white.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  card.rect(-46, -34, 10, 70).rect(36, -34, 10, 70).fill(swatch.brown.fill);
  for (const x of [-26, -10, 6, 22])
    card
      .roundRect(x - 1, -24, 12, 54, 4)
      .fill(swatch.orange.light)
      .stroke({ width: 2, color: swatch.brown.line });
  card
    .rect(-36, -12, 72, 8)
    .rect(-36, 14, 72, 8)
    .fill(swatch.brown.fill)
    .circle(0, 1, 6)
    .fill(swatch.yellow.fill)
    .stroke({ width: 2, color: swatch.yellow.line });
  return card;
}
/** A place in the line: a white oval on the shelf. */
export const lineSlot = (): Graphics =>
  new Graphics().ellipse(0, 0, 66, 24).fill(swatch.white.fill).stroke({ width: 4, color: swatch.teal.line });
/** Level 14: the ribbon's knob, an up arrow on a card, held just above the finger. */
export function ribbonKnob(): Graphics {
  const knob = new Graphics()
    .roundRect(-34, -78, 68, 52, 18)
    .fill(swatch.white.fill)
    .stroke({ width: 5, color: swatch.red.line });
  knob
    .moveTo(0, -40)
    .lineTo(0, -66)
    .moveTo(-11, -55)
    .lineTo(0, -66)
    .lineTo(11, -55)
    .stroke({ width: 5, color: swatch.red.line, cap: 'round', join: 'round' });
  return knob;
}
/** Level 14: the mark on the ribbon once it is marked. */
export function drawRibbonMark(mark: Graphics, marked: boolean) {
  mark.clear();
  if (marked) mark.moveTo(-30, 0).lineTo(30, 0).stroke({ width: 7, color: swatch.red.line, cap: 'round' });
}
/** The sky over the grass. */
export const drawBackground = (g: Graphics, v: View) =>
  g
    .clear()
    .rect(0, 0, v.w, v.h)
    .fill(swatch.blue.light)
    .rect(0, v.h * 0.5, v.w, v.h * 0.5)
    .fill(swatch.green.light);
/** A flag on a pole where the parade heads, and bunting along the back of the ground (none at level 14: it would cross the ribbon at head height). */
export function drawScenery(
  sc: Graphics,
  v: View,
  top: number,
  direction: 1 | -1,
  flag: Swatch,
  bunting: Swatch,
  withBunting: boolean,
) {
  const pole = direction > 0 ? v.w - 100 : 225;
  sc.clear();
  sc.moveTo(pole, top + 12)
    .lineTo(pole, top - 180)
    .stroke({ width: 8, color: swatch.brown.line, cap: 'round' });
  sc.moveTo(pole, top - 180)
    .lineTo(pole + direction * 92, top - 152)
    .lineTo(pole, top - 124)
    .closePath()
    .fill(flag.fill)
    .stroke({ width: 4, color: flag.line, join: 'round' });
  sc.circle(pole, top - 186, 9)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line });
  const left = 205,
    right = v.w - 80,
    sag = 22;
  if (withBunting)
    sc.moveTo(left, top - 60)
      .quadraticCurveTo((left + right) / 2, top - 60 + sag * 2, right, top - 60)
      .stroke({ width: 4, color: swatch.brown.line });
  for (let x = left + 35, i = 0; withBunting && x < right - 20; x += 70, i++) {
    const t = (x - left) / (right - left),
      y = top - 60 + 2 * sag * 2 * t * (1 - t) + 2,
      c = i % 2 ? bunting : flag;
    sc.moveTo(x - 20, y)
      .lineTo(x + 20, y)
      .lineTo(x, y + 34)
      .closePath()
      .fill(c.fill)
      .stroke({ width: 3, color: c.line, join: 'round' });
  }
}
/** Level 13: a picket fence as tall as the biggest friend hides them all; only the boots show under its bottom rail. */
export function drawFence(fence: Graphics, xs: readonly number[], v: View) {
  const x0 = xs[0] - 95,
    x1 = xs[xs.length - 1] + 95,
    y1 = v.h - 128,
    y0 = y1 - 200;
  for (let x = x0; x < x1 - 10; x += 34)
    fence
      .moveTo(x, y1)
      .lineTo(x, y0 + 14)
      .lineTo(x + 14, y0)
      .lineTo(x + 28, y0 + 14)
      .lineTo(x + 28, y1)
      .closePath();
  fence.fill(swatch.orange.light).stroke({ width: 3, color: swatch.brown.line, join: 'round' });
  fence
    .rect(x0 - 6, y0 + 40, x1 - x0 + 12, 16)
    .rect(x0 - 6, y1 - 46, x1 - x0 + 12, 16)
    .fill(swatch.brown.fill)
    .stroke({ width: 3, color: swatch.brown.line });
}
/** Level 14: the stream, and (with a pair) the bank rising under the first friend and the stump across the stream under the second. */
export function drawBanks(
  b: Graphics,
  v: View,
  xs: readonly number[],
  lanes: readonly number[],
  base: number,
  p: RibbonPair | undefined,
) {
  const bankR = lanes[0] + 62,
    stumpL = xs[1] - 95,
    stumpR = lanes[1] + 62;
  b.clear();
  b.rect(bankR - 10, base - 22, stumpL - bankR + 20, v.h - base + 22).fill(swatch.blue.fill);
  for (let y = base; y < v.h - 10; y += 34)
    b.moveTo(bankR + 6, y)
      .quadraticCurveTo((bankR + stumpL) / 2, y - 10, stumpL - 6, y)
      .stroke({ width: 4, color: swatch.blue.light });
  if (!p) return;
  const [a, s] = p.friends;
  // The bank: a grassy rise from the left under the first friend and its ribbon.
  b.roundRect(xs[0] - 125, base - a.foot, bankR - xs[0] + 125, v.h - base + a.foot + 30, 26)
    .fill(swatch.green.fill)
    .stroke({ width: 5, color: swatch.green.line });
  // The stump across the stream: cut rings on top.
  const sy = base - s.foot,
    cx = (stumpL + stumpR) / 2,
    rx = (stumpR - stumpL) / 2;
  b.rect(stumpL, sy, stumpR - stumpL, v.h - sy)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line });
  b.ellipse(cx, sy, rx, 16).fill(swatch.orange.light).stroke({ width: 4, color: swatch.brown.line });
  for (const k of [0.65, 0.35])
    b.ellipse(cx, sy, rx * k, 16 * k).stroke({ width: 3, color: swatch.brown.line });
}
/** The progress row: `n` circles centred on `cx`, the first `filled` in teal. */
export function progressDots(g: Graphics, cx: number, n: number, filled: number) {
  for (let i = 0; i < n; i++)
    g.circle(cx + (i - (n - 1) / 2) * 40, 125, 11).fill(i < filled ? swatch.teal.fill : swatch.white.fill);
}
/** Level 13: a little circle then a big one with an arrow: littlest first. */
export function littleFirstCue(g: Graphics, cx: number) {
  g.circle(cx - 60, 205, 18)
    .circle(cx + 60, 205, 36)
    .fill(swatch.teal.fill)
    .stroke({ width: 4, color: swatch.teal.line });
  g.moveTo(cx - 22, 205)
    .lineTo(cx + 6, 205)
    .lineTo(cx - 6, 193)
    .moveTo(cx + 6, 205)
    .lineTo(cx - 6, 217)
    .stroke({ width: 6, color: swatch.teal.line });
}
/** A row of teal circles of radii `radii`, `gap` apart, the one at `ringed` ringed in yellow: the size asked for. */
export function askedCue(g: Graphics, cx: number, radii: readonly number[], gap: number, ringed: number) {
  const mid = (radii.length - 1) / 2;
  radii.forEach((r, i) =>
    g
      .circle(cx + (i - mid) * gap, 290, r)
      .fill(swatch.teal.fill)
      .stroke({ width: 4, color: swatch.teal.line }),
  );
  g.circle(cx + (ringed - mid) * gap, 290, radii[ringed] + 12).stroke({
    width: 7,
    color: swatch.yellow.line,
  });
}
/** Which end the line starts from: a little and a big circle (in that order, or big first) and an arrow between them. */
export function orderCue(g: Graphics, cx: number, big: boolean) {
  g.circle(cx - 65, 290, big ? 24 : 50)
    .circle(cx + 65, 290, big ? 50 : 24)
    .fill(swatch.teal.fill)
    .stroke({ width: 4, color: swatch.teal.line });
  g.moveTo(cx - 10, 290)
    .lineTo(cx + 15, 290)
    .lineTo(cx + 4, 278)
    .moveTo(cx + 15, 290)
    .lineTo(cx + 4, 302)
    .stroke({ width: 6, color: swatch.teal.line });
}
/** Level 15: the shade strip, five swatches from the first in the line to the last, an arrow after them. */
export function shadeStrip(g: Graphics, cx: number, strip: readonly Swatch[]) {
  strip.forEach((c, i) =>
    g
      .roundRect(cx + (i - 2.5) * 52, 128, 44, 44, 10)
      .fill(c.fill)
      .stroke({ width: 3, color: c.line }),
  );
  const ax = cx + 2.5 * 52 + 6;
  g.moveTo(ax, 150)
    .lineTo(ax + 30, 150)
    .lineTo(ax + 18, 138)
    .moveTo(ax + 30, 150)
    .lineTo(ax + 18, 162)
    .stroke({ width: 6, color: swatch.teal.line });
}
/** Little arrows between the first `n` places in the line, at height `y`. */
export function slotArrows(g: Graphics, spots: readonly number[], n: number, y: number) {
  for (let i = 0; i < n - 1; i++) {
    const x = (spots[i] + spots[i + 1]) / 2;
    g.moveTo(x - 8, y - 10)
      .lineTo(x + 4, y)
      .lineTo(x - 8, y + 10)
      .stroke({ width: 4, color: swatch.teal.line });
  }
}
