import { Container, Graphics } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, grass, ink, shadow, swatch, wood } from '../../art/palette';
import { PAD_SIZE, SCENE_H, SCENE_W, type Side } from './logic';

export const START_Y = 600;
export const END_Y = 100;

export function riverArt() {
  const g = new Graphics()
    .roundRect(0, 0, SCENE_W, SCENE_H, 38)
    .fill(swatch.blue.fill)
    .roundRect(22, 16, SCENE_W - 44, SCENE_H - 32, 30)
    .fill({ color: swatch.teal.fill, alpha: 0.25 })
    .roundRect(0, 0, SCENE_W, 50, 26)
    .fill(grass)
    .roundRect(186, START_Y + 10, 228, 70, 28)
    .fill(swatch.orange.light);
  for (const x of [21, SCENE_W - 21]) {
    g.roundRect(x - 15, 42, 30, SCENE_H - 55, 15).fill(swatch.teal.line);
    for (let y = 89; y < SCENE_H - 15; y += 92) {
      g.ellipse(x, y + 4, 27, 17)
        .fill(grass)
        .moveTo(x - 12, y + 3)
        .quadraticCurveTo(x - 16, y - 14, x - 19, y - 25)
        .moveTo(x, y + 5)
        .quadraticCurveTo(x + 3, y - 16, x + 1, y - 33)
        .moveTo(x + 11, y + 4)
        .quadraticCurveTo(x + 17, y - 11, x + 20, y - 20)
        .stroke({ color: swatch.green.line, width: 5, cap: 'round' });
      g.ellipse(x + 1, y - 32, 4, 9).fill(swatch.brown.line);
    }
  }
  return g;
}

export function rippleArt() {
  const g = new Graphics();
  for (const [x, w, y] of [
    [-25, 52, 0],
    [19, 42, 13],
    [-41, 23, 24],
  ]) {
    g.moveTo(x, y)
      .quadraticCurveTo(x + w / 2, y - 10, x + w, y)
      .stroke({ color: swatch.blue.light, width: 3, cap: 'round' });
  }
  return g;
}

export function drawJetty(g: Graphics, wide: boolean) {
  const w = wide ? 500 : 220;
  g.clear()
    .roundRect(-w / 2, END_Y - 28, w, 45, 13)
    .fill({ color: shadow, alpha: 0.2 })
    .roundRect(-w / 2, END_Y - 39, w, 47, 11)
    .fill(wood.light)
    .stroke({ color: wood.line, width: 4 });
  for (let x = -w / 2 + 18; x < w / 2; x += 26)
    g.moveTo(x, END_Y - 34)
      .lineTo(x, END_Y + 3)
      .stroke({ color: wood.fill, width: 3 });
  for (const x of [-w / 2 + 11, w / 2 - 11])
    g.circle(x, END_Y, 10)
      .fill(wood.line)
      .circle(x, END_Y - 3, 7)
      .fill(wood.fill);
}

export function raftArt() {
  const g = new Graphics().ellipse(0, 15, 99, 48).fill({ color: shadow, alpha: 0.17 });
  for (const x of [-66, -22, 22, 66]) {
    g.roundRect(x - 22, -55, 44, 110, 21)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 4 })
      .ellipse(x, 39, 13, 8)
      .fill(wood.light)
      .moveTo(x - 13, -36)
      .quadraticCurveTo(x - 16, -8, x - 12, 16)
      .stroke({ color: wood.light, width: 4, cap: 'round' });
  }
  for (const y of [-27, 22])
    g.moveTo(-82, y).lineTo(82, y).stroke({ color: swatch.orange.light, width: 7, cap: 'round' });
  return g;
}

export function basketArt(open = false) {
  const g = new Graphics();
  if (open) {
    g.roundRect(-21, -35, 43, 25, 7)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 })
      .roundRect(-17, -24, 17, 13, 6)
      .fill(swatch.orange.light)
      .circle(12, -18, 9)
      .fill(swatch.red.fill);
  } else {
    g.moveTo(-17, -15).quadraticCurveTo(0, -48, 17, -15).stroke({ color: wood.line, width: 5, cap: 'round' });
  }
  return g
    .roundRect(-26, -17, 52, 31, 9)
    .fill(wood.light)
    .stroke({ color: wood.line, width: 3 })
    .roundRect(-25, -16, 50, 7, 3)
    .fill(swatch.red.fill)
    .circle(-9, 3, 2)
    .circle(0, 3, 2)
    .circle(9, 3, 2)
    .fill(wood.line);
}

export function oarArt(side: Side) {
  const g = new Graphics()
    .moveTo(0, 0)
    .lineTo(0, 76)
    .stroke({ color: wood.line, width: 11, cap: 'round' })
    .moveTo(-10, 59)
    .lineTo(10, 59)
    .quadraticCurveTo(22, 98, 0, 102)
    .quadraticCurveTo(-22, 98, -10, 59)
    .fill(side === 'left' ? swatch.orange.fill : swatch.teal.fill)
    .stroke({ color: wood.line, width: 4, join: 'round' })
    .moveTo(0, 68)
    .lineTo(0, 91)
    .stroke({ color: cream, width: 3, cap: 'round' });
  return g;
}

export function padArt(side: Side) {
  const c = side === 'left' ? swatch.orange : swatch.teal;
  const r = PAD_SIZE / 2;
  const rim = new Graphics()
    .circle(0, 6, r - 5)
    .fill({ color: shadow, alpha: 0.18 })
    .circle(0, 0, r - 7)
    .fill(c.light)
    .stroke({ color: c.line, width: 5 })
    .circle(0, -2, r - 17)
    .fill(c.fill);
  const oar = oarArt(side);
  oar.position.set(side === 'left' ? -30 : 30, -43);
  oar.rotation = side === 'left' ? -0.63 : 0.63;
  const base = new Container();
  base.addChild(rim, oar);
  return base;
}

export function picture(sticker = false) {
  const root = new Container();
  const art = new Container();
  const water = new Graphics()
    .ellipse(0, -6, 127, 37)
    .fill(swatch.blue.light)
    .moveTo(-94, 5)
    .quadraticCurveTo(-111, 0, -121, 8)
    .stroke({ color: swatch.blue.line, width: 5, cap: 'round' });
  const raft = raftArt();
  raft.y = -37;
  const basket = basketArt(sticker);
  basket.position.set(sticker ? 23 : 0, -45);
  const left = oarArt('left');
  left.position.set(-60, -95);
  left.rotation = 0.8;
  const right = oarArt('right');
  right.position.set(60, -95);
  right.rotation = -0.8;
  art.addChild(water, left, right, raft, basket);
  if (sticker) {
    const friend = new Critter(CRITTERS.bunny);
    friend.alive = false;
    friend.scale.set(0.39);
    friend.position.set(-38, -35);
    art.addChildAt(friend, art.children.length - 1);
  } else {
    art.addChild(new Graphics().circle(0, -35, 3).fill(ink));
  }
  art.scale.set(0.55);
  root.addChild(art);
  return root;
}
