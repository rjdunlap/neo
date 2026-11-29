import { Circle, Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { cream, ink, swatch, wood, type ColorName } from '../../art/palette';
import { ease } from '../../engine/tween';
import { label } from '../../ui/text';
import type { GameContext } from '../types';
import type { House, HouseLook } from './logic';
import { drawTool } from './art';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Dots laid out like dice faces, so small numbers can be seen at a glance. */
export function dots(g: Graphics, n: number, x: number, y: number, r: number, gap: number, color: number) {
  const layouts: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [
      [-1, 0],
      [1, 0],
    ],
    3: [
      [-1, 1],
      [0, 0],
      [1, -1],
    ],
    4: [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ],
    5: [
      [-1, -1],
      [1, -1],
      [0, 0],
      [-1, 1],
      [1, 1],
    ],
    6: [
      [-1, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ],
    7: [
      [-1, -1],
      [1, -1],
      [-1, 0],
      [0, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ],
    8: [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
    ],
    9: [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [0, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
    ],
  };
  for (const [dx, dy] of layouts[n] ?? []) g.circle(x + dx * gap, y + dy * gap, r).fill(color);
}

export class HouseView extends Container {
  readonly glow = new Graphics();
  readonly flag = new Graphics();
  readonly neighbor: Critter;
  readonly box = new Container();
  delivered = 0;
  /** The scale the house rests at (the street's layout sets it). */
  rest = 1;
  private waving = false;

  constructor(
    readonly house: House,
    kind: CritterName,
    shows: { numeral: boolean; dots: boolean; tool: boolean },
    look: HouseLook,
    mailbox: ColorName,
  ) {
    super();
    const door = swatch[house.door];
    this.glow.roundRect(-92, -250, 184, 270, 30).fill({ color: 0xfff3a0, alpha: 0.85 });
    this.glow.visible = false;
    const g = new Graphics();
    if (look.chimney)
      g.rect(34, -214, 26, 64)
        .fill(swatch.brown.fill)
        .stroke({ width: 4, color: wood.line })
        .rect(30, -220, 34, 10)
        .fill(swatch.brown.line);
    g.rect(-70, -150, 140, 150).fill(cream).stroke({ width: 5, color: wood.line });
    if (look.roof === 'peak') g.poly([-86, -146, 0, -226, 86, -146]);
    else g.moveTo(-86, -146).quadraticCurveTo(0, -286, 86, -146).closePath();
    g.fill(door.line).stroke({ width: 5, color: wood.line, join: 'round' });
    g.roundRect(-24, -76, 48, 76, 8)
      .fill(door.fill)
      .stroke({ width: 4, color: door.line })
      .circle(14, -38, 4)
      .fill(swatch.yellow.fill);
    // The window, with a neighbor who pops up when mail comes.
    const win = new Graphics()
      .roundRect(-22, -134, 44, 40, 6)
      .fill(0xbfe6fb)
      .stroke({ width: 4, color: wood.line });
    this.neighbor = new Critter(CRITTERS[kind]);
    this.neighbor.scale.set(0.17);
    this.neighbor.position.set(0, -94);
    this.neighbor.visible = false;
    const mask = new Graphics().roundRect(-20, -132, 40, 36, 5).fill(0xffffff);
    this.neighbor.mask = mask;
    this.addChild(this.glow, g, win, this.neighbor, mask);
    if (look.windowBox) {
      const flowers = new Graphics()
        .roundRect(-30, -90, 60, 12, 4)
        .fill(wood.fill)
        .stroke({ width: 3, color: wood.line });
      for (const [fx, c] of [
        [-18, swatch.pink.fill],
        [0, swatch.yellow.fill],
        [18, swatch.red.fill],
      ] as const)
        flowers.circle(fx, -92, 5).fill(c);
      this.addChild(flowers);
    }

    // The mailbox out front, with its number.
    const b = new Graphics();
    b.rect(-6, -10, 12, 70).fill(wood.fill).stroke({ width: 3, color: wood.line });
    b.roundRect(-46, -66, 92, 60, 20)
      .fill(swatch[mailbox].fill)
      .stroke({ width: 5, color: swatch[mailbox].line });
    this.flag.rect(40, -66, 8, 40).fill(0x8c9aa8).rect(40, -66, 26, 16).fill(swatch.red.fill);
    this.box.addChild(this.flag, b);
    if (shows.tool && house.tool) {
      this.box.addChild(new Graphics().roundRect(-34, -58, 68, 44, 10).fill(0xffffff));
      const t = drawTool(house.tool, 0.55);
      t.position.set(0, -36);
      this.box.addChild(t);
    }
    if (shows.numeral || shows.dots) {
      const plate = new Graphics().roundRect(-34, -58, 68, 44, 10).fill(0xffffff);
      this.box.addChild(plate);
      if (shows.numeral) {
        const n = label(String(house.number), 38, ink);
        n.position.set(shows.dots ? -14 : 0, -36);
        this.box.addChild(n);
      }
      if (shows.dots) {
        const d = new Graphics();
        dots(d, house.number, 16, -36, 3.5, 8, ink);
        this.box.addChild(d);
      }
    }
    this.box.position.set(0, 74);
    this.flag.pivot.set(44, -26);
    this.flag.position.set(44, -26);
    this.addChild(this.box);
    this.hitArea = new Circle(0, -60, 110);
  }

  /** The flag waves hello, from wherever it rests: a free answer, never a delivery. */
  async wave(tw: GameContext['tw']) {
    if (this.waving) return;
    this.waving = true;
    const rest = this.delivered ? -1.4 : 0;
    for (const r of [rest - 0.5, rest + 0.15, rest - 0.35, rest]) {
      await tw.to(this.flag, { rotation: r }, { duration: 0.14, ease: ease.inOutSine });
      if (!this.waving) return;
    }
    this.waving = false;
  }

  /** A letter arrived: flag up, and the neighbor peeks out happily. */
  async welcome(tw: GameContext['tw']) {
    this.delivered++;
    this.waving = false;
    void tw.to(this.flag, { rotation: -1.4 }, { duration: 0.3, ease: ease.outBack });
    this.neighbor.visible = true;
    this.neighbor.y = -60;
    await tw.to(this.neighbor, { y: -94 }, { duration: 0.3, ease: ease.outBack });
    this.neighbor.cheer();
  }
}
