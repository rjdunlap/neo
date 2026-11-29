import { Container, Graphics } from 'pixi.js';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const drawMitten = (g: Graphics, sw: { fill: number; line: number }) =>
  g
    .circle(0, 0, 27)
    .fill(sw.fill)
    .stroke({ width: 6, color: sw.line })
    .circle(-9, -10, 7)
    .fill({ color: 0xffffff, alpha: 0.35 });
export const mitten = (sw: { fill: number; line: number }) => drawMitten(new Graphics(), sw);

/** The big pet with two mitten hands riding on its body, so they hop and squash with it. */
export class Mover<P extends Container & { attach(child: Container): void }> extends Container {
  readonly left: Graphics;
  readonly right: Graphics;

  constructor(
    readonly pet: P,
    sw: { fill: number; line: number },
    rest: { left: { x: number; y: number }; right: { x: number; y: number } },
  ) {
    super();
    this.left = mitten(sw);
    this.right = mitten(sw);
    this.left.position.copyFrom(rest.left);
    this.right.position.copyFrom(rest.right);
    this.pet.attach(this.left);
    this.pet.attach(this.right);
    this.addChild(this.pet);
  }
}
