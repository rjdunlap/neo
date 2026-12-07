import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { drawBubble, drawRainbowBubble } from '../bubble-pop/bubble';
import { R, STONE, type Colour, type FriendKind, type Load } from './logic';

/** Each colour also carries a mark, so colour is never the only cue (red a dot, blue a ring, yellow a star, green a leaf). */
function drawMark(g: Graphics, colour: Colour, r: number) {
  const ink = swatch[colour].line;
  const s = r / 50;
  if (colour === 'red') g.circle(0, 0, 11 * s).fill(ink);
  else if (colour === 'blue') g.circle(0, 0, 13 * s).stroke({ width: 6 * s, color: ink });
  else if (colour === 'yellow') {
    const pts: number[] = [];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = (k % 2 ? 7 : 17) * s;
      pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.poly(pts).fill(ink);
  } else {
    g.moveTo(-12 * s, 10 * s)
      .quadraticCurveTo(-12 * s, -12 * s, 14 * s, -14 * s)
      .quadraticCurveTo(12 * s, 10 * s, -12 * s, 10 * s)
      .fill(ink);
  }
}

/**
 * Level 7's stone: a matte grey pebble with brown speckles and two short cracks and no shine, the size of a bubble, so it
 * reads as "not a bubble" by its texture as well as its colour.
 */
export function stoneArt(r = R): Graphics {
  const g = new Graphics();
  const s = r / 50;
  const pts: number[] = [];
  // A slightly lumpy outline, the same every time.
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const rr = (k % 3 === 0 ? 46 : k % 2 ? 48 : 44) * s;
    pts.push(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.poly(pts)
    .fill(swatch.white.line)
    .stroke({ width: 5 * s, color: swatch.brown.line, join: 'round' });
  g.ellipse(4 * s, 14 * s, 30 * s, 18 * s).fill({ color: swatch.brown.line, alpha: 0.18 });
  for (const [x, y, d] of [
    [-20, -16, 4],
    [14, -24, 3],
    [24, 4, 4],
    [-8, 20, 3],
    [-28, 8, 3],
    [6, -4, 2.5],
  ])
    g.circle(x * s, y * s, d * s).fill(swatch.brown.line);
  g.moveTo(-6 * s, -36 * s)
    .lineTo(2 * s, -20 * s)
    .lineTo(-4 * s, -10 * s)
    .stroke({ width: 3 * s, color: ink, alpha: 0.55, cap: 'round', join: 'round' });
  g.moveTo(30 * s, 18 * s)
    .lineTo(18 * s, 26 * s)
    .stroke({ width: 3 * s, color: ink, alpha: 0.55, cap: 'round' });
  return g;
}

/** A bubble of a colour with its mark, a friend riding inside if there is one; a rainbow for the pet's sparkle; a stone. */
export function bubbleArt(load: Load | typeof STONE, friend?: FriendKind, r = R): Container {
  const c = new Container();
  if (load === STONE) {
    c.addChild(stoneArt(r));
    return c;
  }
  const g = new Graphics();
  if (load === 'rainbow') drawRainbowBubble(g, r);
  else drawBubble(g, r, load, 0.85);
  c.addChild(g);
  if (load !== 'rainbow') {
    const m = new Graphics();
    drawMark(m, load, r);
    // With a friend inside, the mark moves up to the top of the bubble.
    m.position.set(friend ? r * 0.42 : 0, friend ? -r * 0.5 : 0);
    if (friend) m.scale.set(0.6);
    c.addChild(m);
  }
  if (friend) {
    const k = new Critter(CRITTERS[friend]);
    k.alive = false;
    k.scale.set((r * 1.15) / 300);
    k.y = r * 0.55;
    c.addChild(k);
  }
  return c;
}

/** The conch-shell cannon, its mouth at (0, 0), 110 across. */
export function cannonArt(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 46, 66, 16).fill({ color: 0x2d1e14, alpha: 0.18 });
  g.moveTo(-55, 40)
    .bezierCurveTo(-62, 0, -40, -24, -30, -30)
    .lineTo(30, -30)
    .bezierCurveTo(40, -24, 62, 0, 55, 40)
    .closePath()
    .fill(swatch.pink.light)
    .stroke({ width: 4, color: swatch.pink.line });
  for (const x of [-28, 0, 28])
    g.moveTo(x * 0.7, -24)
      .lineTo(x, 36)
      .stroke({ width: 3, color: swatch.pink.line, alpha: 0.6 });
  g.ellipse(0, -30, 34, 12).fill(swatch.pink.fill).stroke({ width: 4, color: swatch.pink.line });
  return g;
}

/** The tide pool, inside its rectangle. */
export function poolArt(x0: number, y0: number, x1: number, y1: number): Graphics {
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  const g = new Graphics();
  g.ellipse(cx, cy, (x1 - x0) / 2, (y1 - y0) / 2)
    .fill(0xd9c9a3)
    .stroke({ width: 4, color: 0xa88f5f });
  g.ellipse(cx, cy + 4, (x1 - x0) / 2 - 12, (y1 - y0) / 2 - 12).fill(0x8fd3ec);
  for (const dx of [-40, 10, 50])
    g.moveTo(cx + dx - 14, cy + dx / 10)
      .quadraticCurveTo(cx + dx, cy - 6 + dx / 10, cx + dx + 14, cy + dx / 10)
      .stroke({ width: 3, color: 0xffffff, alpha: 0.7 });
  return g;
}

/** The driftwood beam across the top and the two striped posts. */
export function frameArt(w: number, h: number): Graphics {
  const g = new Graphics();
  // Sand under the cannon.
  g.rect(-40, h - 110, w + 80, 150).fill(0xf3dca6);
  // Posts.
  for (const x of [-14, w - 14]) {
    g.roundRect(x, 20, 28, h - 110, 10)
      .fill(0xffffff)
      .stroke({ width: 4, color: swatch.blue.line });
    for (let y = 60; y < h - 100; y += 70) g.rect(x + 2, y, 24, 26).fill(swatch.blue.light);
  }
  // Beam.
  g.roundRect(-30, 0, w + 60, 38, 16)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  for (const x of [60, 260, 470, 620])
    g.moveTo(x, 12)
      .quadraticCurveTo(x + 30, 18, x + 60, 12)
      .stroke({ width: 3, color: wood.line, alpha: 0.6 });
  return g;
}
