import { Container, Graphics, Text } from 'pixi.js';
import { dinoCutout, DINO_PAINT, STAND } from './dinosaurs';
import { cream, ink, swatch, wood, type Swatch } from './palette';
import type { DeepCard } from '../learning/deep-time/cards';

// The dated cards shared by Timeline Trail's long lines (levels 8–9) and Time Zoom: painted animal cards with their
// // dates, the *now* post's bird and the line's numbers. The dinosaur cutouts are shared with Size Parade
// (src/art/dinosaurs.ts); Timeline Trail 9's Basilosaurus and woolly mammoth and Time Zoom's Anomalocaris,
// Arthropleura and Stromatolites are drawn here, as flat cutouts on the same little stand.

/**
 * The cards that are not dinosaurs: Basilosaurus (an early whale), the woolly mammoth, Anomalocaris, Arthropleura (a
 * giant millipede) and Stromatolites.
 */
type OtherId = 'basilosaurus' | 'mammoth' | 'anomalocaris' | 'arthropleura' | 'stromatolites';
const OTHER_PAINT: Record<OtherId, Swatch> = {
  basilosaurus: swatch.teal,
  mammoth: swatch.brown,
  anomalocaris: swatch.pink,
  arthropleura: swatch.orange,
  stromatolites: swatch.teal,
};
const isOther = (id: DeepCard['id']): id is OtherId => id in OTHER_PAINT;

/** A card's paint: its outline, range bracket and rope. */
export function cardPaint(card: DeepCard): Swatch {
  return isOther(card.id) ? OTHER_PAINT[card.id] : DINO_PAINT[card.id];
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

/**
 * Anomalocaris on its stand, `len` long and up to `h` tall: a flat swimmer seen from the side, its body a row of soft
 * flaps, a fan tail and two curled front limbs under the head at the left, with a stalked eye.
 */
function anomalocaris(len: number, h: number): Container {
  const p = OTHER_PAINT.anomalocaris;
  const node = new Container(),
    g = new Graphics();
  const body = Math.min(h - STAND - 6, len * 0.3),
    y0 = -STAND - 6 - body / 2;
  const at = (x: number, y: number): [number, number] => [x * len, y0 + y * body];
  stand(g, len);
  // The two curled front limbs, hanging under the head.
  for (const dx of [0, 0.07]) {
    g.moveTo(...at(0.12 + dx, 0.2))
      .bezierCurveTo(...at(0.02 + dx, 0.5), ...at(0.0 + dx, 0.95), ...at(0.12 + dx, 0.85))
      .stroke({ width: Math.max(4, len * 0.04), color: p.line, cap: 'round' });
  }
  // The body: a long oval edged with flaps along each side.
  for (let i = 0; i < 6; i++) {
    const x = 0.24 + i * 0.1;
    g.ellipse(...at(x, -0.42), len * 0.06, body * 0.16).fill(p.light);
    g.ellipse(...at(x, 0.42), len * 0.06, body * 0.16).fill(p.light);
  }
  g.ellipse(...at(0.48, 0), len * 0.36, body * 0.42)
    .fill(p.fill)
    .stroke({ width: 4, color: p.line });
  // The fan tail, three blades.
  g.poly([...at(0.82, 0), ...at(1, -0.55), ...at(0.95, 0), ...at(1, 0.55)])
    .fill(p.line)
    .stroke({ width: 3, color: p.line, join: 'round' });
  // The head and its stalked eye.
  g.circle(...at(0.14, -0.05), body * 0.32)
    .fill(p.fill)
    .stroke({ width: 4, color: p.line });
  const [ex, ey] = at(0.16, -0.62),
    er = Math.max(3, body * 0.11);
  g.moveTo(...at(0.15, -0.3))
    .lineTo(ex, ey)
    .stroke({ width: 3, color: p.line });
  g.circle(ex, ey, er).fill(cream).stroke({ width: 2, color: p.line });
  g.circle(ex - er * 0.2, ey, er * 0.55).fill(ink);
  node.addChild(g);
  return node;
}

/**
 * Arthropleura on its stand, `len` long and up to `h` tall: a giant millipede seen from above, a gently curved row of
 * flat segments with short legs along both sides and two short antennae at the head on the left. A creature, not a
 * monster: no teeth, a small round head.
 */
function arthropleura(len: number, h: number): Container {
  const p = OTHER_PAINT.arthropleura;
  const node = new Container(),
    g = new Graphics();
  // The body's width, legs included, sits just above the stand like Anomalocaris's.
  const wide = Math.min((h - STAND - 8) / 2.4, len * 0.13),
    mid = -STAND - 6 - wide * 1.2;
  const segs = 11;
  // The body's middle line: a gentle wave, head at the left.
  const at = (f: number): [number, number] => [
    len * (0.1 + f * 0.86),
    mid + Math.sin(f * Math.PI * 1.4) * wide * 0.2,
  ];
  stand(g, len);
  // Legs first, so the segments sit over their roots: one short pair per segment.
  for (let i = 0; i < segs; i++) {
    const [x, y] = at((i + 0.5) / segs);
    for (const s of [-1, 1])
      g.moveTo(x, y + s * wide * 0.4)
        .lineTo(x - len * 0.015, y + s * wide * 0.95)
        .stroke({ width: Math.max(2, len * 0.012), color: p.line, cap: 'round' });
  }
  // The segments, tail first so each overlaps the one behind it, narrowing to the tail.
  for (let i = segs - 1; i >= 0; i--) {
    const [x, y] = at((i + 0.5) / segs);
    const k = 1 - (i / segs) * 0.35;
    g.ellipse(x, y, (len * 0.86) / segs / 1.6, wide * 0.55 * k)
      .fill(i % 2 ? p.fill : p.light)
      .stroke({ width: 3, color: p.line });
  }
  // The head and its two short antennae.
  const [hx, hy] = at(0);
  for (const s of [-1, 1])
    g.moveTo(hx - wide * 0.2, hy + s * wide * 0.2)
      .quadraticCurveTo(hx - wide * 0.7, hy + s * wide * 0.4, hx - wide * 0.85, hy + s * wide * 0.85)
      .stroke({ width: 3, color: p.line, cap: 'round' });
  g.circle(hx, hy, wide * 0.42)
    .fill(p.fill)
    .stroke({ width: 3, color: p.line });
  node.addChild(g);
  return node;
}

/**
 * Stromatolites on a stand, `len` wide and up to `h` tall: three layered rock mounds in a strip of shallow water, built
 * by tiny living things. Drawn as rock, never as a creature: no eye, no face.
 */
function stromatolites(len: number, h: number): Container {
  const p = OTHER_PAINT.stromatolites;
  const node = new Container(),
    g = new Graphics();
  const top = Math.min(h - STAND - 4, len * 0.55);
  stand(g, len);
  const base = -STAND - 2;
  // Shallow water behind the mounds.
  g.rect(0, base - top * 0.45, len, top * 0.45).fill({ color: p.light, alpha: 0.8 });
  // Three mounds, the middle one tallest, each with curved layer lines.
  const mounds: [number, number, number][] = [
    [0.22, 0.2, 0.62],
    [0.52, 0.24, 1],
    [0.8, 0.18, 0.74],
  ];
  for (const [cx, rw, rh] of mounds) {
    const x = cx * len,
      w = rw * len,
      ht = rh * top;
    g.moveTo(x - w, base)
      .bezierCurveTo(x - w, base - ht * 1.3, x + w, base - ht * 1.3, x + w, base)
      .closePath()
      .fill(swatch.yellow.light)
      .stroke({ width: 3, color: wood.line });
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      g.moveTo(x - w * (1 - f * 0.5), base - ht * f * 0.9)
        .quadraticCurveTo(x, base - ht * (f * 0.9 + 0.22), x + w * (1 - f * 0.5), base - ht * f * 0.9)
        .stroke({ width: 2, color: wood.line });
    }
  }
  // The water's edge.
  g.moveTo(0, base - top * 0.45)
    .lineTo(len, base - top * 0.45)
    .stroke({ width: 3, color: p.line });
  node.addChild(g);
  return node;
}

/** A card's cutout, `len` long and at most `maxH` tall, origin at the nose on the ground. */
function cutout(card: DeepCard, len: number, perM: number, maxH: number): Container {
  if (card.id === 'basilosaurus') return basilosaurus(len, maxH);
  if (card.id === 'mammoth') return mammoth(len, maxH);
  if (card.id === 'anomalocaris') return anomalocaris(len, maxH);
  if (card.id === 'arthropleura') return arthropleura(len, maxH);
  if (card.id === 'stromatolites') return stromatolites(len, maxH);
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
export function fitted(card: DeepCard, w: number, h: number): Container {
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
  // Added to `fitted`'s own offset, which stands the cutout on its box's bottom (setting it lifted every card's picture
  // half a box too high, past the card's top edge).
  art.y += -size * 0.19;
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
