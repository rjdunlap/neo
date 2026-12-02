import { Container, Graphics, Text } from 'pixi.js';
import { dinoCutout, DINO_PAINT } from '../../art/dinosaurs';
import { cream, ink, swatch, wood } from '../../art/palette';
import { picture } from './art';
import type { DeepCard } from './logic';

// Level 8, The long line: painted dinosaur cards with their dates, the question's chips, the *now* post's bird, and
// the line's numbers. The cutouts are shared with Size Parade (src/art/dinosaurs.ts).

/** Big, bold numerals and words in ink. */
export function label(text: string, size: number, color: number = ink): Text {
  const t = new Text({
    text,
    style: { fontFamily: 'Nunito, sans-serif', fontSize: size, fontWeight: '800', fill: color },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}

/** The cutout scaled to fit a `w` × `h` box, its stand on the box's bottom edge, centred. */
function fitted(card: DeepCard, w: number, h: number): Container {
  const c = dinoCutout(card.id, w, h / 4.5, h);
  const b = c.getLocalBounds();
  c.position.set(-w / 2, h / 2 - (b.y + b.height));
  return c;
}

/** A painted dinosaur card, `size` square: the cutout above its dates ("152–145" big, "million years ago" smaller, on two lines). */
export function dinoCard(card: DeepCard, size: number): Container {
  const c = new Container();
  const paint = DINO_PAINT[card.id];
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.1)
      .fill(swatch.white.fill)
      .stroke({ width: 4, color: paint.line }),
  );
  const art = fitted(card, size * 0.84, size * 0.42);
  art.y = -size * 0.19;
  c.addChild(art);
  const dates = label(`${card.from}–${card.to}`, size * 0.18);
  dates.y = size * 0.12;
  // Two lines, so the words stay readable on a phone (one line at 0.085 of the card was about 6 px there).
  const words = label('million\nyears ago', size * 0.11);
  words.style.align = 'center';
  words.style.lineHeight = size * 0.12;
  words.y = size * 0.345;
  c.addChild(dates, words);
  // The peg hole.
  c.addChild(
    new Graphics()
      .circle(0, -size / 2 + 9, 4)
      .fill(swatch.white.light)
      .stroke({ width: 2, color: swatch.white.line }),
  );
  c.eventMode = 'none';
  return c;
}

/** A small bird perched with its feet at (0, 0), `r` the body's radius. */
export function bird(r: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, -r, r * 1.2, r)
    .fill(swatch.red.fill)
    .stroke({ width: 2, color: swatch.red.line });
  g.circle(r * 0.9, -r * 1.8, r * 0.65)
    .fill(swatch.red.fill)
    .stroke({ width: 2, color: swatch.red.line });
  g.poly([r * 1.45, -r * 1.9, r * 2.1, -r * 1.7, r * 1.45, -r * 1.55]).fill(swatch.yellow.fill);
  g.circle(r * 1.05, -r * 1.95, r * 0.15).fill(ink);
  g.poly([-r * 1.1, -r * 1.2, -r * 2, -r * 1.6, -r * 1.8, -r * 0.8]).fill(swatch.red.line);
  g.moveTo(-r * 0.3, 0)
    .lineTo(-r * 0.3, -r * 0.2)
    .moveTo(r * 0.3, 0)
    .lineTo(r * 0.3, -r * 0.2)
    .stroke({ width: 2, color: ink });
  g.eventMode = 'none';
  return g;
}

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

/** A question chip, `w` × `h`: Stegosaurus's card face or the *now* picture, lit when chosen and faded when not. */
export function guessChip(
  which: 'stegosaurus' | 'today',
  w: number,
  h: number,
  lit: boolean,
  faded: boolean,
  steg: DeepCard,
): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 18)
      .fill(lit ? swatch.yellow.light : cream)
      .stroke({ width: lit ? 7 : 4, color: lit ? swatch.yellow.fill : wood.line }),
  );
  if (which === 'stegosaurus') {
    const art = fitted(steg, w * 0.8, h * 0.7);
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
