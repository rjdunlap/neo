import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { LAST_SIZE, SIZES } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

// ---- Art: every size is its own shape and colour, so size is never colour alone ----

export const BODY = [
  cream,
  swatch.yellow.fill,
  swatch.orange.light,
  swatch.green.fill,
  swatch.blue.light,
  0xffffff,
] as const;
export const LINE = [
  swatch.orange.line,
  swatch.yellow.line,
  swatch.orange.line,
  swatch.green.line,
  swatch.blue.line,
  swatch.pink.line,
] as const;

/** A friend of one size, centred on (0, 0), filling its collision circle. */
export function friendArt(size: number): Container {
  const r = SIZES[size].r;
  const g = new Graphics();
  const line = { width: Math.max(3, r / 12), color: LINE[size] };
  if (size === 0) {
    g.ellipse(0, 0, r * 0.88, r)
      .fill(BODY[0])
      .stroke(line);
    for (const [x, y] of [
      [-0.3, -0.35],
      [0.25, 0.1],
      [-0.1, 0.5],
    ])
      g.circle(x * r, y * r, r * 0.11).fill(swatch.orange.light);
    return new Container().addChild(g);
  }
  if (size === LAST_SIZE) {
    // The swan's neck and crest rise above the body, inside its circle.
    g.moveTo(r * 0.1, -r * 0.2)
      .bezierCurveTo(r * 0.9, -r * 0.5, r * 0.5, -r * 1.0, r * 0.15, -r * 0.8)
      .stroke({ width: r * 0.3, color: 0xffffff, cap: 'round' });
  }
  g.circle(0, 0, r * 0.94)
    .fill(BODY[size])
    .stroke(line);
  // A wing.
  g.ellipse(-r * 0.15, r * 0.2, r * 0.5, r * 0.3).fill({ color: LINE[size], alpha: 0.25 });
  // The crest grows with the size: tufts on a chick, a cap on a duck, a crown on a swan.
  if (size <= 2)
    for (let k = 0; k < size + 1; k++)
      g.circle((k - size / 2) * r * 0.2, -r * 0.92, r * 0.09).fill(LINE[size]);
  else if (size === 3)
    g.arc(0, 0, r * 0.94, Math.PI * 1.15, Math.PI * 1.85).stroke({
      width: r * 0.18,
      color: swatch.green.line,
    });
  else if (size === 4) g.ellipse(r * 0.2, -r * 0.9, r * 0.28, r * 0.12).fill(swatch.blue.line);
  else
    g.poly([
      -r * 0.2,
      -r * 0.82,
      -r * 0.1,
      -r * 1.0,
      0,
      -r * 0.85,
      r * 0.1,
      -r * 1.0,
      r * 0.2,
      -r * 0.82,
    ]).fill(swatch.yellow.fill);
  // Eye and bill.
  const bill = size >= 4 ? swatch.red.fill : swatch.orange.fill;
  g.poly([r * 0.5, -r * 0.02, r * (size >= 3 ? 0.98 : 0.8), r * 0.08, r * 0.5, r * 0.2]).fill(bill);
  g.circle(r * 0.28, -r * 0.2, Math.max(3, r * 0.1)).fill(ink);
  return new Container().addChild(g);
}
