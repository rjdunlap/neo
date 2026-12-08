import { Container, Graphics } from 'pixi.js';
import { bird, cardPaint, dinoCard, fitted, label } from '../../art/deep-cards';
import { cream, swatch, wood } from '../../art/palette';
import { picture } from './art';
import type { DeepCard } from './logic';

// Levels 8 and 9, the long lines: the question's chips, the *now* post's picture and the measured ropes. The cards, the
// bird and the line's numbers are shared with Time Zoom (src/art/deep-cards.ts).
export { bird, cardPaint, dinoCard, label };

/** The *now* post's picture: the island shore today, `size` square. */
export function nowPicture(size: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.12)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: swatch.white.line }),
  );
  const inner = size - 10;
  const pic = picture('shore', 3, inner);
  const mask = new Graphics().roundRect(-inner / 2, -inner / 2, inner, inner, size * 0.08).fill(0xffffff);
  pic.mask = mask;
  c.addChild(pic, mask);
  c.eventMode = 'none';
  return c;
}

/** A question chip, `w` × `h`: the far card's cutout or the *now* picture, lit when chosen and faded when not. */
export function guessChip(
  which: 'far' | 'today',
  w: number,
  h: number,
  lit: boolean,
  faded: boolean,
  far: DeepCard,
): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 18)
      .fill(lit ? swatch.yellow.light : cream)
      .stroke({ width: lit ? 7 : 4, color: lit ? swatch.yellow.fill : wood.line }),
  );
  if (which === 'far') {
    const art = fitted(far, w * 0.8, h * 0.7);
    c.addChild(art);
  } else {
    const pic = nowPicture(h * 0.8);
    pic.x = -w * 0.12;
    const b = bird(h * 0.1);
    b.position.set(w * 0.28, h * 0.25);
    c.addChild(pic, b);
  }
  c.alpha = faded ? 0.45 : 1;
  return c;
}

/** One of the two measured ropes, `len` long along +x (or +y when `down`), in a card's paint. */
export function measuredRope(len: number, down: boolean, color: number, line: number): Graphics {
  const g = new Graphics();
  const [w, h] = down ? [14, len] : [len, 14];
  g.roundRect(down ? -7 : 0, down ? 0 : -7, w, h, 7)
    .fill(color)
    .stroke({ width: 3, color: line });
  for (const t of [0, len]) {
    const [x, y] = down ? [0, t] : [t, 0];
    g.circle(x, y, 10).fill(cream).stroke({ width: 3, color: line });
  }
  g.eventMode = 'none';
  return g;
}
