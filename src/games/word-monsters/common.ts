import { Circle, Container, Ellipse, Graphics } from 'pixi.js';
import { cream, ink, swatch, type ColorName } from '../../art/palette';
import { puffs } from '../../art/shapes';
import type { DragHandle } from '../../engine/drag';
import { label } from '../../ui/text';
import { BODY_R, HIT_R, TEAM_HIT_RX, TEAM_STRETCH } from './layout';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const FURS: ColorName[] = ['purple', 'teal', 'orange', 'pink', 'blue', 'green', 'red', 'yellow'];

/** A round furry monster wearing its letter on its tummy; a two-letter team (sh) is one wide monster with both. */
export class Monster extends Container {
  readonly body = new Container();
  readonly glow = new Graphics();
  private readonly mouth = new Graphics();
  private clock = Math.random() * 6;
  private talk = 0;
  drag: DragHandle | null = null;
  placed = false;
  slot = -1;

  constructor(
    readonly letter: string,
    both: boolean,
    color: ColorName = FURS[letter.charCodeAt(0) % FURS.length],
  ) {
    super();
    const fur = swatch[color];
    // A team stretches sideways: two body puffs, a ring of tufts around both, a wide tummy.
    const w = letter.length > 1 ? TEAM_STRETCH : 0;
    const tufts: [number, number, number][] = w
      ? [
          [-w, 0, BODY_R],
          [w, 0, BODY_R],
        ]
      : [[0, 0, BODY_R]];
    const ring = w ? 14 : 10;
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2;
      tufts.push([Math.cos(a) * (BODY_R * 0.82 + w), Math.sin(a) * BODY_R * 0.82, BODY_R * 0.3]);
    }
    const g = puffs(new Graphics(), tufts, fur.fill, fur.line, 6);
    for (const side of [-1, 1]) g.ellipse(side * (26 + w), BODY_R + 4, 16, 9).fill(fur.line);
    if (w) g.ellipse(0, 12, 40 + w, 40).fill(cream);
    else g.circle(0, 12, 40).fill(cream);
    for (const side of [-1, 1]) {
      g.circle(side * (22 + w / 2), -42, 15)
        .fill(0xffffff)
        .stroke({ width: 3, color: fur.line });
      g.circle(side * (22 + w / 2) + 3, -40, 7).fill(ink);
    }
    const text = label(both ? letter.toUpperCase() + letter : letter, both ? 46 : 62, ink);
    text.position.set(0, 10);
    this.glow.ellipse(0, 0, BODY_R + 26 + w, BODY_R + 26).fill({ color: 0xfff3a0, alpha: 0.85 });
    this.glow.visible = false;
    this.body.addChild(g, this.mouth, text);
    this.addChild(this.glow, this.body);
    // A team's touch area hugs its wide body (about 200 across), so it never reaches over a narrow-row neighbor's.
    this.hitArea = w ? new Ellipse(0, 0, TEAM_HIT_RX, HIT_R) : new Circle(0, 0, HIT_R);
    this.drawMouth();
  }

  speak() {
    this.talk = 0.6;
    this.body.scale.set(1.12, 0.9);
  }

  update(dt: number) {
    this.clock += dt;
    this.talk = Math.max(0, this.talk - dt);
    const k = Math.min(1, dt * 10);
    this.body.scale.x += (1 - this.body.scale.x) * k;
    this.body.scale.y += (1 - this.body.scale.y) * k;
    this.body.rotation =
      0.05 * Math.sin(this.clock * 2) + (this.talk > 0 ? 0.12 * Math.sin(this.clock * 30) : 0);
    if (this.glow.visible) this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 7);
    this.drawMouth();
  }

  private drawMouth() {
    const m = this.mouth.clear();
    if (this.talk > 0) m.ellipse(0, -18, 12, 8 + 5 * Math.abs(Math.sin(this.clock * 18))).fill(0x7a2e3e);
    else m.moveTo(-10, -20).quadraticCurveTo(0, -12, 10, -20).stroke({ width: 4, color: ink, cap: 'round' });
  }
}
