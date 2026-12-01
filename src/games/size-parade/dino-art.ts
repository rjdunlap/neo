import { Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';

// Level 18's own pieces; the cutouts themselves are shared in src/art/dinosaurs.ts.
export { dinoCutout } from '../../art/dinosaurs';

/** The start post: a short striped pole, `h` tall, standing on the ground at (x, y). */
export function startPost(g: Graphics, x: number, y: number, h: number) {
  g.roundRect(x - 7, y - h, 14, h, 6)
    .fill(cream)
    .stroke({ width: 3, color: swatch.red.line });
  for (let k = 1; k < 4; k++)
    g.rect(x - 6, y - h + (k * h) / 4 - 5, 12, 9).fill({ color: swatch.red.fill, alpha: 0.6 });
}
/** The header's cue: a short and a long bar with an arrow from the first to the second (long first on line two). */
export function lengthCue(g: Graphics, cx: number, cy: number, longFirst: boolean) {
  const bar = (x: number, w: number) =>
    g
      .roundRect(x, cy - 12, w, 24, 10)
      .fill(swatch.teal.fill)
      .stroke({ width: 4, color: swatch.teal.line });
  if (longFirst) {
    bar(cx - 190, 130);
    bar(cx + 60, 50);
  } else {
    bar(cx - 110, 50);
    bar(cx + 40, 130);
  }
  g.moveTo(cx - 40, cy)
    .lineTo(cx + 22, cy)
    .moveTo(cx + 8, cy - 12)
    .lineTo(cx + 22, cy)
    .lineTo(cx + 8, cy + 12)
    .stroke({ width: 6, color: swatch.teal.line, cap: 'round' });
}
