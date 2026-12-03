// Seesaw Balance's drawing: the trays, the things set on them and the number pads. Imported only by `game.ts`, so it
// stays in the game's lazy chunk; what the listing (`index.ts`) also draws lives in `common.ts`.

import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { jarGlassArt, jarIceArt, jarLidArt } from '../../art/jar';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';
import { FRIEND_FOR, friendScale, JAR_SCALE, type FriendWeight, type Thing } from './logic';
import { drawBoxLook, line } from './common';

/** How far a tray stands above the plank. (The arm and the tray's width come from `seesawGeo`.) */
export const POST = 64;
const WEIGHT_COLORS: ColorName[] = ['teal', 'yellow', 'orange', 'purple'];
const PRESENT_COLORS: ColorName[] = ['pink', 'blue', 'green', 'purple'];

export function drawTray(g: Graphics, color: ColorName, trayW: number) {
  const sw = swatch[color];
  return g
    .roundRect(-12, 0, 24, POST, 8)
    .fill(wood.line)
    .roundRect(-trayW / 2, -10, trayW, 22, 11)
    .fill(sw.fill)
    .stroke(line(sw.line, 5));
}

export function thingNode(
  thing: Thing,
  index: number,
): {
  node: Container;
  width: number;
  height: number;
  critter?: Critter;
  sign?: ReturnType<typeof label>;
  ice?: Container;
} {
  const node = new Container();
  switch (thing.kind) {
    case 'jar': {
      // Level 18: the shut jar, its ice cubes between the glass and the lid.
      const jar = new Container();
      const ice = new Container();
      ice.addChild(jarIceArt(thing.cubes ?? 1, false));
      jar.addChild(jarGlassArt(), ice, jarLidArt());
      jar.scale.set(JAR_SCALE);
      node.addChild(jar);
      node.hitArea = new Rectangle(-60, -135, 120, 145);
      return { node, width: 100, height: 150 * JAR_SCALE, ice };
    }
    case 'friend': {
      const s = friendScale(thing.weight);
      const critter = new Critter(CRITTERS[thing.face ?? FRIEND_FOR[thing.weight as FriendWeight]]);
      critter.scale.set(s);
      node.addChild(critter);
      const h = Math.max(100, 240 * s);
      node.hitArea = new Rectangle(-70, -h - 10, 140, h + 25);
      return { node, width: 70 + 120 * s, height: 240 * s, critter };
    }
    case 'block': {
      node.addChild(
        new Graphics()
          .roundRect(-30, -60, 60, 60, 9)
          .fill(wood.fill)
          .stroke(line(wood.line, 5))
          .circle(0, -30, 9)
          .fill(wood.line),
      );
      node.hitArea = new Rectangle(-50, -80, 100, 100);
      return { node, width: 66, height: 60 };
    }
    case 'weight': {
      const w = thing.weight;
      const sw = swatch[WEIGHT_COLORS[(w - 1) % WEIGHT_COLORS.length]];
      const bw = 46 + 14 * w;
      const bh = 40 + 9 * w;
      const g = new Graphics()
        .moveTo(-10, -bh - 2)
        .arc(0, -bh - 2, 12, Math.PI, 0)
        .stroke(line(ink, 6))
        .moveTo(-bw / 2 + 8, -bh)
        .lineTo(bw / 2 - 8, -bh)
        .lineTo(bw / 2, 0)
        .lineTo(-bw / 2, 0)
        .closePath()
        .fill(sw.fill)
        .stroke(line(sw.line, 5));
      const n = label(String(w), 30 + 3 * w, 0xffffff);
      n.style.stroke = { color: sw.line, width: 7, join: 'round' };
      n.y = -bh / 2;
      node.addChild(g, n);
      node.hitArea = new Rectangle(
        -Math.max(50, bw / 2 + 8),
        -Math.max(100, bh + 30),
        Math.max(100, bw + 16),
        Math.max(100, bh + 30) + 10,
      );
      return { node, width: bw + 8, height: bh };
    }
    case 'present': {
      const sw = swatch[PRESENT_COLORS[index % PRESENT_COLORS.length]];
      const g = new Graphics()
        .roundRect(-44, -76, 88, 76, 10)
        .fill(sw.fill)
        .stroke(line(sw.line, 5))
        .rect(-8, -76, 16, 76)
        .fill(swatch.yellow.fill)
        .ellipse(-16, -84, 16, 10)
        .ellipse(16, -84, 16, 10)
        .fill(swatch.yellow.fill)
        .stroke(line(swatch.yellow.line, 4));
      const wrap = new Graphics();
      if (thing.wrap === 'dots')
        for (const [x, y] of [
          [-28, -58],
          [-22, -32],
          [-30, -12],
          [24, -58],
          [30, -34],
          [22, -12],
        ])
          wrap.circle(x, y, 6).fill({ color: 0xffffff, alpha: 0.85 });
      if (thing.wrap === 'stripes')
        for (const x of [-34, -20, 20, 34])
          wrap.moveTo(x, -72).lineTo(x, -4).stroke({ width: 7, color: 0xffffff, alpha: 0.8, cap: 'round' });
      node.addChild(g, wrap);
      node.hitArea = new Rectangle(-55, -100, 110, 110);
      return { node, width: 96, height: 76 };
    }
    case 'box': {
      if (thing.look === 'pumpkin') {
        const g = new Graphics();
        for (const x of [-26, 26, 0])
          g.ellipse(x, -44, 30, 42).fill(swatch.orange.fill).stroke(line(swatch.orange.line, 4));
        g.moveTo(0, -84).quadraticCurveTo(-6, -106, 12, -104).stroke(line(swatch.green.line, 9));
        const sign = label('?', 40, swatch.orange.line);
        sign.y = -42;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-60, -110, 120, 120);
        return { node, width: 116, height: 110, sign };
      }
      if (thing.shape === 'round') {
        // Level 11's round box: an orange hatbox with a lid, the same footprint as the square box.
        const g = drawBoxLook(new Graphics(), 'hatbox');
        const sign = label('?', 56, swatch.orange.line);
        sign.y = -34;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-55, -105, 110, 115);
        return { node, width: 104, height: 96, sign };
      }
      if (thing.look === 'parcel' || thing.look === 'crate') {
        // Levels 6-7: a paper parcel tied with string, or a slatted crate; the same footprint as the plain box.
        const g = drawBoxLook(new Graphics(), thing.look);
        const sign = label('?', 60, swatch.purple.line);
        sign.style.stroke = { color: 0xffffff, width: 8, join: 'round' };
        sign.y = -48;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-55, -105, 110, 115);
        return { node, width: 104, height: 92, sign };
      }
      const g = new Graphics()
        .roundRect(-50, -92, 100, 92, 10)
        .fill(wood.light)
        .stroke(line(wood.line, 6))
        .moveTo(-50, -46)
        .lineTo(50, -46)
        .stroke(line(wood.line, 4));
      const sign = label('?', 60, swatch.purple.line);
      sign.y = -48;
      node.addChild(g, sign);
      node.hitArea = new Rectangle(-55, -105, 110, 115);
      return { node, width: 104, height: 92, sign };
    }
  }
}

/** A round answer button with a number. */
export class Pad extends Container {
  readonly glowRing = new Graphics();
  glowing = false;
  private clock = 0;

  constructor(readonly value: number) {
    super();
    const n = label(String(value), 56, 0xffffff);
    n.style.stroke = { color: swatch.blue.line, width: 8, join: 'round' };
    this.addChild(
      this.glowRing,
      new Graphics().circle(0, 0, 58).fill(swatch.blue.fill).stroke(line(swatch.blue.line)),
      n,
    );
    this.hitArea = new Circle(0, 0, 70);
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.glowing)
      this.glowRing.circle(0, 0, 74 + 4 * Math.sin(this.clock * 8)).fill({ color: 0xfff3a0, alpha: 0.8 });
  }
}
