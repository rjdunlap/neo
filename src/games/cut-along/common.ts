import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, type ColorName } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const PAPERS: ColorName[] = ['yellow', 'pink', 'blue', 'orange', 'green', 'purple', 'teal'];

/** The big round-tipped scissors, blades along +x from the pivot at (0, 0), about 120 long. */
export class Scissors extends Container {
  private readonly top = new Graphics();
  private readonly bottom = new Graphics();
  open = 0;
  constructor() {
    super();
    const blade = (g: Graphics, sign: number, color: number) => {
      g.moveTo(-6, 0)
        .lineTo(58, sign * 4)
        .arc(58, 0, 7, sign > 0 ? Math.PI / 2 : -Math.PI / 2, sign > 0 ? -Math.PI / 2 : Math.PI / 2, sign > 0)
        .lineTo(-6, -sign * 2)
        .closePath()
        .fill(0xe8edf5)
        .stroke({ width: 3, color: swatch.white.line, join: 'round' });
      g.ellipse(-34, sign * 16, 22, 14)
        .fill(color)
        .stroke({ width: 4, color: ink, alpha: 0.35 })
        .ellipse(-34, sign * 16, 11, 6)
        .fill(cream);
    };
    blade(this.top, -1, swatch.red.fill);
    blade(this.bottom, 1, swatch.red.fill);
    this.addChild(this.bottom, this.top, new Graphics().circle(0, 0, 6).fill(swatch.white.line));
    this.eventMode = 'none';
  }
  set opening(k: number) {
    this.open = k;
    this.top.rotation = -0.38 * k;
    this.bottom.rotation = 0.38 * k;
  }
}
