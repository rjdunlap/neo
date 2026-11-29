import { Container, Graphics } from 'pixi.js';
import { cream, ink, shadow, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export type Tone = { fill: number; line: number; light: number };
/** Three seeded looks, all from the palette. A tile in its goal place is green in every look, and yellow stays for the hint. */
export const LOOKS = [
  {
    name: 'lantern paper',
    tiles: [swatch.purple],
    tray: swatch.purple.light,
    edge: swatch.purple.line,
    gap: cream,
    number: ink,
  },
  {
    name: 'driftwood',
    tiles: [wood],
    tray: swatch.brown.fill,
    edge: swatch.brown.line,
    gap: swatch.brown.light,
    number: ink,
  },
  {
    name: 'sea glass',
    tiles: [swatch.blue, swatch.teal],
    tray: swatch.white.fill,
    edge: swatch.white.line,
    gap: swatch.blue.light,
    number: ink,
  },
] as const;
export type Look = (typeof LOOKS)[number];
/** A wooden block: a 2-unit shadow under it and a 4-unit lighter top edge, so a gliding tile reads as sliding in a groove. */
export function block(size: number, tone: Tone): Graphics {
  const s = size - 8,
    h = s / 2;
  return new Graphics()
    .roundRect(-h, -h + 2, s, s, 18)
    .fill(shadow)
    .roundRect(-h, -h, s, s, 18)
    .fill(tone.fill)
    .stroke({ width: 4, color: tone.line })
    .roundRect(-h + 12, -h + 5, s - 24, 4, 2)
    .fill(tone.light);
}
export function numberArt(value: number, size: number, correct = false, look: Look = LOOKS[0]): Container {
  const c = new Container();
  c.addChild(
    block(size, correct ? swatch.green : look.tiles[value % look.tiles.length]),
    label(String(value), size * 0.4, look.number),
  );
  c.eventMode = 'none';
  return c;
}
