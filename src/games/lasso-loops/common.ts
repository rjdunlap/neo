import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { paperRect, U } from '../../art/paper';
import { label } from '../../ui/text';
import { JAR_H, JAR_W, type Point } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 5) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/** A glowing little bug: a yellow tail light, a dark head and see-through wings. */
export class Firefly extends Container {
  readonly halo = new Graphics().circle(0, 0, 30).fill({ color: swatch.yellow.light, alpha: 0.45 });
  readonly ring = new Graphics().circle(0, 0, 32).stroke({ width: 5, color: 0xffffff });
  /** Where it hovers, in play-area fractions; null once caught. */
  spot: Point | null;
  /** Where it started, so a firefly let go at level 8 can fly back. */
  readonly home: Point;
  caught = false;
  private clock = Math.random() * 6;
  private readonly body = new Container();

  constructor(spot: Point) {
    super();
    this.spot = spot;
    this.home = spot;
    const g = new Graphics()
      .ellipse(-9, -10, 9, 6)
      .ellipse(9, -10, 9, 6)
      .fill({ color: 0xffffff, alpha: 0.7 })
      .ellipse(0, 4, 9, 12)
      .fill(swatch.yellow.fill)
      .stroke(line(swatch.yellow.line, 3))
      .circle(0, -8, 7)
      .fill(ink);
    this.body.addChild(g);
    this.ring.visible = false;
    this.addChild(this.halo, this.ring, this.body);
  }

  update(dt: number) {
    this.clock += dt;
    this.halo.alpha = 0.6 + 0.35 * Math.sin(this.clock * 3);
    this.body.y = this.caught ? 0 : 5 * Math.sin(this.clock * 1.7);
    this.body.x = this.caught ? 0 : 3 * Math.sin(this.clock * 1.1);
    if (this.ring.visible) this.ring.alpha = 0.5 + 0.5 * Math.sin(this.clock * 7);
  }
}

export const JAR_GLASS = 0xe4f0f4;
export const JAR_EDGE = 0x8fb0c0;

export class Jar extends Container {
  readonly glow = new Graphics()
    .roundRect(-JAR_W / 2 - 14, -JAR_H - 34, JAR_W + 28, JAR_H + 48, 26)
    .fill({ color: 0xfff3a0, alpha: 0.85 });
  readonly flies: Firefly[] = [];
  private readonly tag = new Container();

  constructor(readonly want: number) {
    super();
    this.glow.visible = false;
    // A paper jar: a pale sheet with a soft blue crayon edge and a flat paper strip for the shine (not glossy glass),
    // so it sits with the paper hills; the fireflies fly in front of it.
    const g = new Graphics();
    paperRect(g, -JAR_W / 2, -JAR_H, JAR_W, JAR_H, 22, JAR_GLASS, { line: JAR_EDGE, amp: 0.8 * U });
    paperRect(g, -JAR_W / 2 + 12, -JAR_H + 18, 10, JAR_H - 46, 5, 0xffffff, { flat: true, alpha: 0.7 });
    paperRect(g, -JAR_W / 2 + 8, -JAR_H - 22, JAR_W - 16, 24, 8, wood.fill);
    this.addChild(this.glow, g, this.tag);
    this.setTag(want ? String(want) : '');
  }

  /** The jar's number: how many it wants, then how many it holds. */
  setTag(text: string) {
    this.tag.removeChildren().forEach((c) => c.destroy());
    if (!text) return;
    const badge = new Graphics()
      .circle(0, -JAR_H - 46, 26)
      .fill(0xffffff)
      .stroke(line(wood.line, 4));
    const t = label(text, 30, ink);
    t.position.set(0, -JAR_H - 46);
    this.tag.addChild(badge, t);
  }

  /** Where the k-th firefly sits inside, two to a row from the bottom. */
  slot(k: number, of: number) {
    const cols = of > 2 ? 2 : 1;
    const rows = Math.ceil(of / cols);
    const r = Math.floor(k / cols);
    const c = k % cols;
    return { x: (c - (cols - 1) / 2) * 42, y: -20 - (r * (JAR_H - 40)) / Math.max(1, rows - 1) };
  }
}
