import { Circle, Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { prop } from '../../art/props';
import type { BackdropStyle } from '../../art/scenery';
import { label } from '../../ui/text';
import type { Sighting } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SCALE = 0.5;

/** The safari meadow's sky and hills, shared by every level's scene. */
export const MEADOW_SKY: BackdropStyle = {
  sky: [0x8fd3f7, 0xe9f7ff],
  hills: [0xc8ecb0, 0xa6de8e, 0x9edb86],
  horizon: 0.45,
  clouds: 3,
  sun: true,
  seed: 64,
};

/** One animal on the safari, doing its thing. */
export class Actor extends Container {
  readonly critter: Critter;
  readonly glow = new Graphics();
  private readonly extra = new Container();
  private readonly gesture = new Graphics();
  private clock = Math.random() * 6;
  private next = 0.4;

  constructor(readonly sighting: Sighting) {
    super();
    this.critter = new Critter(CRITTERS[sighting.animal]);
    this.critter.scale.set(SCALE);
    this.glow.ellipse(0, -60, 90, 100).fill({ color: 0xfff3a0, alpha: 0.85 });
    this.glow.visible = false;
    this.addChild(this.glow, this.critter, this.extra, this.gesture);
    this.hitArea = new Circle(0, -60, 95);
    this.drawGesture(0);
    if (sighting.action === 'sleeping') this.critter.setMood('sleepy');
    if (sighting.action === 'eating') {
      const apple = prop('apple', 'red');
      apple.scale.set(0.42);
      apple.position.set(40, -50);
      this.extra.addChild(apple);
    }
  }

  /** Scene-owned Graphics: no timers or listeners survive an actor. */
  private drawGesture(time: number) {
    const g = this.gesture.clear();
    if (this.sighting.action === 'waving') {
      const sw = this.critter.sw;
      const handX = 62 + 10 * Math.sin(time * 7);
      const handY = -104 + 7 * Math.cos(time * 7);
      g.moveTo(30, -48)
        .quadraticCurveTo(60, -62, handX, handY)
        .stroke({ width: 20, color: sw.line, cap: 'round' });
      g.moveTo(30, -48)
        .quadraticCurveTo(60, -62, handX, handY)
        .stroke({ width: 13, color: sw.fill, cap: 'round' });
      g.circle(handX, handY, 12).fill(sw.fill).stroke({ width: 3, color: sw.line });
    } else if (this.sighting.action === 'swimming') {
      const blue = swatch.blue;
      // Water covers the feet even in a journal picture or photograph.
      g.ellipse(0, -6, 65, 18).fill(blue.fill);
      for (const side of [-1, 1]) {
        const x = side * (45 + 6 * Math.sin(time * 5));
        g.moveTo(x - 15, -12)
          .quadraticCurveTo(x, -2, x + 15, -12)
          .stroke({ width: 4, color: blue.line, cap: 'round' });
      }
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.critter.update(dt);
    this.drawGesture(this.clock);
    if (this.glow.visible) this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 7);
    switch (this.sighting.action) {
      case 'jumping':
        this.next -= dt;
        if (this.next <= 0) {
          this.critter.hop(0.75);
          this.next = 0.85;
        }
        break;
      case 'swimming':
        this.critter.x = 9 * Math.sin(this.clock * 3);
        this.critter.y = 5 * Math.sin(this.clock * 5);
        this.critter.rotation = 0.1 * Math.sin(this.clock * 3);
        break;
      case 'dancing':
        this.critter.rotation = 0.22 * Math.sin(this.clock * 6);
        this.critter.x = 10 * Math.sin(this.clock * 3);
        break;
      case 'eating': {
        // Nibble, nibble: the apple bobs to the mouth.
        const a = this.extra.children[0];
        if (a) a.y = -50 - 10 * Math.max(0, Math.sin(this.clock * 5));
        break;
      }
      case 'sleeping':
        // Little z's drift up and fade.
        this.next -= dt;
        if (this.next <= 0) {
          this.next = 1.2;
          const z = label('z', 30, 0x6b6b8a);
          z.position.set(30, -130);
          this.extra.addChild(z);
        }
        for (const z of [...this.extra.children]) {
          z.y -= 36 * dt;
          z.x += 18 * dt;
          z.alpha -= dt / 1.5;
          if (z.alpha <= 0) z.destroy();
        }
        break;
    }
  }
}
