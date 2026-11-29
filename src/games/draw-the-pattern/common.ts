import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const CRAYONS: ColorName[] = ['purple', 'red', 'blue', 'orange', 'green', 'red', 'blue'];

/** The fat crayon: its tip at (0, 0), its body trailing back along −x, about 120 long. */
export class Crayon extends Container {
  constructor(color: ColorName) {
    super();
    const c = swatch[color];
    const g = new Graphics()
      .poly([0, 0, -26, -14, -26, 14])
      .fill(c.fill)
      .stroke({ width: 3, color: c.line, join: 'round' })
      .roundRect(-118, -15, 94, 30, 8)
      .fill(c.fill)
      .stroke({ width: 3, color: c.line })
      .rect(-96, -15, 46, 30)
      .fill({ color: 0xffffff, alpha: 0.75 })
      .moveTo(-90, -6)
      .lineTo(-56, -6)
      .moveTo(-90, 6)
      .lineTo(-56, 6)
      .stroke({ width: 3, color: c.line });
    this.addChild(g);
    this.eventMode = 'none';
  }
}
