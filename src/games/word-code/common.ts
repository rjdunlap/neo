import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { markArt } from '../secret-code/marks';
import type { Mark } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const FILL: Record<Mark, number> = {
  green: swatch.green.fill,
  yellow: swatch.yellow.fill,
  gray: 0xc9ccd6,
};
export const LINE: Record<Mark, number> = {
  green: swatch.green.line,
  yellow: swatch.yellow.line,
  gray: 0x9ea2b3,
};

/** A letter tile, blank, faint (a hint) or marked, with Secret Code's mark badge in the corner so a mark never rests on hue alone. */
export function tileArt(size: number, letter: string, mark: Mark | null, faint = false): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-size / 2, -size / 2, size, size, size * 0.18)
    .fill(mark ? FILL[mark] : 0xffffff)
    .stroke({ width: 5, color: mark ? LINE[mark] : faint ? swatch.teal.line : 0xc9ccd6 });
  c.addChild(g);
  if (letter) {
    const t = label(letter, size * 0.58, mark === 'gray' ? 0x555b70 : ink);
    t.anchor.set(0.5);
    t.alpha = faint ? 0.4 : 1;
    c.addChild(t);
  }
  if (mark) {
    const m = markArt(mark, size * 0.17);
    m.position.set(size * 0.31, size * 0.31);
    c.addChild(m);
  }
  return c;
}
