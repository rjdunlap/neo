import { Container, Graphics, Rectangle } from 'pixi.js';
import { SHOP } from '../content/path-layout';
import { YARD_NAMES } from '../content/button-names';
import { namePill } from '../ui/text';
import { cream, swatch, toward, wood } from './palette';

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

/**
 * Cozy Village's game shop ("Next door", 2026-11-30): All games, moved from a cabinet into a little shop on the village
 * street. A cream shop with a purple roof (the arcade cabinet's colour), a red and cream striped awning over a big window
 * of game boxes in every colour, a door, and a round star sign in the gable. Its foot is at (0, 0), about `SHOP`
 * across and tall, with the All games pill under it. The whole box takes the tap.
 */
export class GameShop extends Container {
  readonly art = new Container();

  constructor() {
    super();
    const roof = 0x7a5cc9;
    const roofLine = toward(roof, 0x2b2b3a, 0.35);
    const wall = 0xfff0cf;
    const wallLine = 0xc9a46a;
    const house = new Graphics()
      // walls
      .rect(-96, -170, 192, 170)
      .fill(wall)
      .stroke(line(wallLine))
      // roof, overhanging
      .poly([-112, -164, 0, -246, 112, -164])
      .fill(roof)
      .stroke(line(roofLine))
      // the door, on the right
      .roundRect(36, -82, 44, 82, 10)
      .fill(wood.fill)
      .stroke(line(wood.line, 4))
      .circle(70, -40, 3.5)
      .fill(wood.line)
      // the shop window, on the left
      .roundRect(-82, -100, 104, 72, 6)
      .fill(swatch.blue.light)
      .stroke(line(wood.line, 4));
    // Game boxes on the window's shelf, two rows of three in rainbow colours.
    const boxes = new Graphics();
    const colours = [swatch.red, swatch.yellow, swatch.green, swatch.blue, swatch.purple, swatch.orange];
    colours.forEach((c, i) => {
      const x = -74 + (i % 3) * 32;
      const y = -94 + Math.floor(i / 3) * 33;
      boxes.roundRect(x, y, 26, 27, 4).fill(c.fill).stroke(line(c.line, 2.5));
      boxes.circle(x + 13, y + 13, 5).fill(cream);
    });
    // The awning: scalloped stripes of red and cream over the window and door.
    const awning = new Graphics();
    const stripes = 8;
    const w = 212;
    for (let i = 0; i < stripes; i++) {
      const x0 = -w / 2 + (i * w) / stripes;
      const x1 = x0 + w / stripes;
      awning
        .poly([x0 + 4, -146, x1 + 4, -146, x1, -118, x0, -118])
        .fill(i % 2 ? cream : swatch.red.fill)
        .circle((x0 + x1) / 2, -118, w / stripes / 2)
        .fill(i % 2 ? cream : swatch.red.fill);
    }
    awning
      .moveTo(-w / 2 + 4, -146)
      .lineTo(w / 2 + 4, -146)
      .stroke(line(swatch.red.line, 4));
    // A round sign with a star in the gable.
    const sign = new Graphics()
      .circle(0, -194, 24)
      .fill(swatch.yellow.light)
      .stroke(line(swatch.yellow.line, 4))
      .star(0, -194, 5, 15, 7)
      .fill(swatch.yellow.fill)
      .stroke(line(swatch.yellow.line, 2.5));
    // A step and a pot of flowers by the door.
    const step = new Graphics()
      .roundRect(28, -6, 60, 10, 4)
      .fill(0xd8d2c8)
      .stroke(line(0x9c968c, 3))
      .roundRect(86, -24, 22, 24, 4)
      .fill(swatch.orange.fill)
      .stroke(line(swatch.orange.line, 3))
      .circle(92, -32, 7)
      .circle(103, -30, 7)
      .fill(swatch.pink.fill);
    this.art.addChild(house, boxes, awning, sign, step);
    const pill = namePill(YARD_NAMES.arcade, 220);
    pill.y = 26;
    this.addChild(this.art, pill);
    this.hitArea = new Rectangle(-SHOP.w / 2, -SHOP.h, SHOP.w, SHOP.h + 50);
  }
}
