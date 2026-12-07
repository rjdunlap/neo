import { Container, Graphics, Text } from 'pixi.js';
import { dinoCutout, DINO_PAINT, STAND } from '../../art/dinosaurs';
import { cream, ink, swatch, wood, type Swatch } from '../../art/palette';
import { picture } from './art';
import type { DeepCard } from './logic';

// Levels 8 and 9, the long lines: painted animal cards with their dates, the question's chips, the *now* post's bird,
// and the line's numbers. The dinosaur cutouts are shared with Size Parade (src/art/dinosaurs.ts); level 9's
// Basilosaurus and woolly mammoth are drawn here, as flat cutouts on the same little stand.

/** Level 9's two animals that are not dinosaurs: Basilosaurus (an early whale) and the woolly mammoth. */
const OTHER_PAINT: Record<'basilosaurus' | 'mammoth', Swatch> = {
  basilosaurus: swatch.teal,
  mammoth: swatch.brown,
};

/** A card's paint: its outline, range bracket and rope. */
export function cardPaint(card: DeepCard): Swatch {
  return card.id === 'basilosaurus' || card.id === 'mammoth' ? OTHER_PAINT[card.id] : DINO_PAINT[card.id];
}

/** The stand under a cutout `len` long: a plank and two wheels, like the dinosaurs' (`STAND` tall, origin at the nose). */
function stand(g: Graphics, len: number) {
  const a = Math.max(8, len * 0.18),
    b = Math.min(len - 8, len * 0.82),
    r = Math.max(5, Math.min(9, len * 0.06));
  g.roundRect(a - 6, -STAND + 2, b - a + 12, 7, 3)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  for (const x of [a, b]) g.circle(x, -r, r).fill(wood.light).stroke({ width: 3, color: wood.line });
}

/**
 * Basilosaurus on its stand, `len` nose to fluke and up to `h` tall (stand included): a long slender early whale with
 * a tail fluke, small front flippers and tiny hind flippers, nose at the left like the dinosaurs.
 */
function basilosaurus(len: number, h: number): Container {
  const p = OTHER_PAINT.basilosaurus;
  const node = new Container(),
    g = new Graphics();
  const body = Math.min(h - STAND - 6, len * 0.16),
    y0 = -STAND - 4 - body / 2;
  const at = (x: number, y: number): [number, number] => [x * len, y0 + y * body];
  stand(g, len);
  // Front and hind flippers under the body, in the darker shade.
  g.poly([...at(0.24, 0.3), ...at(0.34, 0.95), ...at(0.38, 0.3)])
    .fill(p.line)
    .stroke({ width: 3, color: p.line, join: 'round' });
  g.poly([...at(0.66, 0.25), ...at(0.7, 0.6), ...at(0.73, 0.2)])
    .fill(p.line)
    .stroke({ width: 3, color: p.line, join: 'round' });
  // The long body: a pointed snout, a slow taper to the tail, a two-lobed fluke.
  g.poly([
    ...at(0, 0.05),
    ...at(0.08, -0.35),
    ...at(0.3, -0.55),
    ...at(0.6, -0.45),
    ...at(0.84, -0.18),
    ...at(0.94, -0.7),
    ...at(1, -0.6),
    ...at(0.95, 0),
    ...at(1, 0.6),
    ...at(0.94, 0.7),
    ...at(0.84, 0.18),
    ...at(0.6, 0.42),
    ...at(0.3, 0.5),
    ...at(0.08, 0.3),
  ])
    .fill(p.fill)
    .stroke({ width: 4, color: p.line, join: 'round' });
  // Mouth line and eye.
  g.moveTo(...at(0.01, 0.08))
    .lineTo(...at(0.12, 0.12))
    .stroke({ width: 2, color: p.line });
  const [ex, ey] = at(0.11, -0.12),
    er = Math.max(2.5, Math.min(4, body * 0.12));
  g.circle(ex, ey, er)
    .fill(cream)
    .circle(ex - er * 0.2, ey, er * 0.55)
    .fill(ink);
  node.addChild(g);
  return node;
}

/**
 * The woolly mammoth on its stand, `len` trunk to tail and up to `h` tall (stand included): a shaggy brown body with a
 * high domed head, a curled trunk and cream tusks, facing left like the dinosaurs.
 */
function mammoth(len: number, h: number): Container {
  const p = OTHER_PAINT.mammoth;
  const node = new Container(),
    g = new Graphics();
  const tall = Math.min(h - STAND, len * 0.78);
  const at = (x: number, y: number): [number, number] => [x * len, -STAND - y * tall];
  stand(g, len);
  // Four thick legs, the far ones in the darker shade.
  for (const [x, dark] of [
    [0.3, true],
    [0.7, true],
    [0.22, false],
    [0.62, false],
  ] as const)
    g.roundRect(...at(x, 0.42), len * 0.12, tall * 0.42, 5)
      .fill(dark ? p.line : p.fill)
      .stroke({ width: 3, color: p.line });
  // The shaggy body with a sloping back, a high domed head, the trunk curling down at the front.
  g.poly([
    ...at(0.12, 0.98),
    ...at(0.26, 1),
    ...at(0.36, 0.86),
    ...at(0.7, 0.8),
    ...at(0.88, 0.7),
    ...at(0.96, 0.52),
    ...at(0.9, 0.42),
    ...at(0.8, 0.36),
    ...at(0.7, 0.4),
    ...at(0.6, 0.34),
    ...at(0.5, 0.4),
    ...at(0.4, 0.34),
    ...at(0.3, 0.4),
    ...at(0.2, 0.36),
    ...at(0.14, 0.44),
    ...at(0.08, 0.3),
    ...at(0.04, 0.12),
    ...at(0.0, 0.14),
    ...at(0.02, 0.36),
    ...at(0.06, 0.62),
    ...at(0.07, 0.84),
  ])
    .fill(p.fill)
    .stroke({ width: 4, color: p.line, join: 'round' });
  // Shaggy fringe under the belly.
  for (let x = 0.2; x <= 0.84; x += 0.08)
    g.moveTo(...at(x, 0.42))
      .lineTo(...at(x + 0.03, 0.34))
      .stroke({ width: 2, color: p.line });
  // The tusk, a cream curve forward and up, and the small ear and eye.
  g.moveTo(...at(0.14, 0.5))
    .quadraticCurveTo(...at(-0.02, 0.36), ...at(0.06, 0.62))
    .stroke({ width: Math.max(4, len * 0.04), color: cream, cap: 'round' })
    .moveTo(...at(0.14, 0.5))
    .quadraticCurveTo(...at(-0.02, 0.36), ...at(0.06, 0.62))
    .stroke({ width: 2, color: swatch.white.line, cap: 'round' });
  g.ellipse(...at(0.26, 0.74), len * 0.05, tall * 0.11)
    .fill(p.line)
    .stroke({ width: 2, color: p.line });
  const [ex, ey] = at(0.14, 0.78),
    er = Math.max(2.5, Math.min(4, tall * 0.05));
  g.circle(ex, ey, er)
    .fill(cream)
    .circle(ex - er * 0.2, ey, er * 0.55)
    .fill(ink);
  node.addChild(g);
  return node;
}

/** A card's cutout, `len` long and at most `maxH` tall, origin at the nose on the ground. */
function cutout(card: DeepCard, len: number, perM: number, maxH: number): Container {
  if (card.id === 'basilosaurus') return basilosaurus(len, maxH);
  if (card.id === 'mammoth') return mammoth(len, maxH);
  return dinoCutout(card.id, len, perM, maxH);
}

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
  const c = cutout(card, w, h / 4.5, h);
  const b = c.getLocalBounds();
  c.position.set(-w / 2, h / 2 - (b.y + b.height));
  return c;
}

/**
 * A painted animal card, `size` square: the cutout above its dates ("152–145" big, "million years ago" smaller, on two
 * lines; the woolly mammoth's "400–4" over "thousand years ago").
 */
export function dinoCard(card: DeepCard, size: number): Container {
  const c = new Container();
  const paint = cardPaint(card);
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.1)
      .fill(swatch.white.fill)
      .stroke({ width: 4, color: paint.line }),
  );
  const art = fitted(card, size * 0.84, size * 0.42);
  art.y = -size * 0.19;
  c.addChild(art);
  const dates = label(card.face, size * 0.18);
  dates.y = size * 0.12;
  // Two lines, so the words stay readable on a phone (one line at 0.085 of the card was about 6 px there).
  const words = label(`${card.unit}\nyears ago`, size * 0.11);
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
