import { Container, Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const HELPER_COLORS: ColorName[] = ['pink', 'blue', 'yellow', 'purple', 'teal', 'orange', 'green'];

/** A little leaf-topped helper. */
export class Helper extends Container {
  home = { x: 0, y: 0 };
  /** Which fruit slot it holds, or -1 when waiting in the crowd. */
  slot = -1;
  /** Which fruit's team it holds on for (a bunch or a pair); 0 everywhere else. */
  team = 0;
  /** A big helper, who counts two at level 8. */
  readonly big: boolean;
  moving = false;
  private clock = Math.random() * 6;
  private readonly body = new Container();
  private readonly arm = new Graphics();
  /** A little answer to a touch: a hop, a wave or a shrug, with the time it has left. */
  private cue: { kind: 'hop' | 'wave' | 'shrug'; left: number; length: number } | null = null;

  constructor(color: ColorName, big = false) {
    super();
    this.big = big;
    const sw = swatch[color];
    const g = new Graphics();
    g.moveTo(0, -46).lineTo(0, -62).stroke({ width: 4, color: 0x4a9a35, cap: 'round' });
    g.ellipse(10, -66, 12, 6).fill(swatch.green.fill).stroke({ width: 3, color: swatch.green.line });
    g.ellipse(0, -22, 26, 26).fill(sw.fill).stroke({ width: 5, color: sw.line });
    g.circle(-9, -26, 6).circle(9, -26, 6).fill(0xffffff).circle(-8, -25, 3).circle(10, -25, 3).fill(ink);
    for (const s of [-1, 1]) g.ellipse(s * 12, 2, 9, 5).fill(sw.line);
    // A waving arm, shown only while it waves.
    this.arm
      .moveTo(0, 0)
      .lineTo(12, -22)
      .stroke({ width: 7, color: sw.line, cap: 'round' })
      .circle(12, -22, 6)
      .fill(sw.fill)
      .stroke({ width: 3, color: sw.line });
    this.arm.position.set(22, -26);
    this.arm.visible = false;
    this.body.addChild(g, this.arm);
    if (big) {
      // Bigger, with a "2" on its tummy: it counts for two.
      g.scale.set(1.3);
      const two = label('2', 26, ink);
      two.position.set(0, -20);
      this.body.addChild(two);
    }
    this.addChild(this.body);
  }

  /** Answer a touch without going anywhere. */
  react(kind: 'hop' | 'wave' | 'shrug') {
    const length = kind === 'wave' ? 0.9 : kind === 'shrug' ? 0.7 : 0.4;
    this.cue = { kind, left: length, length };
  }

  update(dt: number) {
    this.clock += dt;
    this.body.y = this.moving ? -Math.abs(Math.sin(this.clock * 14)) * 8 : 0;
    this.body.rotation = this.moving ? 0.12 * Math.sin(this.clock * 14) : 0.04 * Math.sin(this.clock * 2);
    this.body.scale.set(1);
    this.arm.visible = false;
    if (!this.cue) return;
    const c = this.cue;
    c.left -= dt;
    if (c.left <= 0) return void (this.cue = null);
    const k = 1 - c.left / c.length;
    const up = Math.sin(k * Math.PI);
    if (c.kind === 'hop') this.body.y -= up * 24;
    else if (c.kind === 'shrug') {
      // Up go the shoulders, down they come: "everyone's busy".
      this.body.scale.set(1 + 0.12 * up, 1 - 0.1 * up);
      this.body.rotation = 0.1 * Math.sin(k * Math.PI * 2);
    } else {
      this.arm.visible = true;
      this.arm.rotation = 0.5 * Math.sin(k * Math.PI * 5);
      this.body.rotation = 0.06 * Math.sin(k * Math.PI * 5);
    }
  }
}
