import { Container, Graphics } from 'pixi.js';
import { prop, FRUIT_FOR } from '../../art/props';
import { swatch, type ColorName } from '../../art/palette';
import { bothOf, toneLook, type SortKey } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Level 8's kind baskets: a plain cloth, with the thing itself on the band. */
export const KIND_CLOTH = { fill: 0xfff3d6, line: 0xc9a86a };
export const kindOf = (key: SortKey) =>
  key === 'kind-fruit' ? 'fruit' : key === 'kind-balloon' ? 'balloon' : undefined;
export const kindIcon = (key: SortKey) => prop(key === 'kind-fruit' ? FRUIT_FOR.red! : 'balloon', 'red');
export const clothOf = (key: SortKey) =>
  kindOf(key) ? KIND_CLOTH : (toneLook(key)?.cloth ?? swatch[bothOf(key)?.color ?? (key as ColorName)]);
/** Level 12's basket picture: that basket's own fruit or a balloon of its color. */
export const bothIcon = (key: SortKey) => {
  const { color, kind } = bothOf(key)!;
  return prop(kind === 'fruit' ? FRUIT_FOR[color]! : 'balloon', color);
};
export const BASKET = { fill: 0xd9a066, line: 0x9c6b3c, weave: 0xb9844f };

/** A woven basket lined with cloth of its color. Things dropped in stay in. */
export class Basket extends Container {
  readonly key: SortKey;
  readonly inside = new Container();
  private readonly glow = new Graphics();
  private readonly body = new Container();
  private bounce = 0;
  private shake = 0;
  private clock = 0;
  glowing = false;

  constructor(
    key: SortKey,
    readonly w: number,
  ) {
    super();
    this.key = key;
    const sw = clothOf(key);
    const h = 96;
    const top = -h;
    const back = new Graphics()
      .ellipse(0, top, w / 2, 20)
      .fill(sw.fill)
      .stroke({ width: 5, color: sw.line });
    const front = new Graphics()
      .moveTo(-w / 2, top)
      .lineTo(w / 2, top)
      .lineTo(w / 2 - 16, 0)
      .lineTo(-w / 2 + 16, 0)
      .closePath()
      .fill(BASKET.fill)
      .stroke({ width: 6, color: BASKET.line, join: 'round' });
    for (let y = top + 22; y < -8; y += 22)
      front
        .moveTo(-w / 2 + 8, y)
        .lineTo(w / 2 - 8, y)
        .stroke({ width: 3, color: BASKET.weave });
    for (let x = -w / 2 + 24; x < w / 2 - 10; x += 26)
      front
        .moveTo(x, top + 4)
        .lineTo(x * 0.9, -4)
        .stroke({ width: 3, color: BASKET.weave });
    // The color band is the big, unmissable cue.
    front
      .roundRect(-w / 2 + 6, top + 26, w - 12, 28, 10)
      .fill(sw.fill)
      .stroke({ width: 4, color: sw.line });
    if (kindOf(key)) {
      const icon = kindIcon(key);
      icon.scale.set(0.3);
      icon.position.set(0, top + 52);
      front.addChild(icon);
    } else if (bothOf(key)) {
      // Level 12: the color band carries a picture of what goes in, on a cream disc so a red apple still shows on red cloth.
      front
        .circle(0, top + 40, 34)
        .fill(0xfffbe8)
        .stroke({ width: 4, color: sw.line });
      const icon = bothIcon(key);
      icon.scale.set(0.4);
      icon.position.set(0, top + 50);
      front.addChild(icon);
    }
    this.inside.y = top + 6;
    this.body.addChild(back, this.inside, front);
    this.addChild(this.glow, this.body);
  }

  happy() {
    this.bounce = 1;
  }

  nope() {
    this.shake = 1;
  }

  update(dt: number) {
    this.clock += dt;
    this.bounce = Math.max(0, this.bounce - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const b = Math.sin(this.bounce * Math.PI) * 0.12;
    this.body.scale.set(1 + b, 1 - b);
    this.body.x = 8 * Math.sin(this.shake * 22) * this.shake;
    this.glow.clear();
    if (this.glowing)
      this.glow
        .ellipse(0, -48, this.w / 2 + 26, 76 + 4 * Math.sin(this.clock * 8))
        .fill({ color: 0xfff3a0, alpha: 0.7 });
  }
}
