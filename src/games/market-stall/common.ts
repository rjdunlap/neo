import { Container, Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import type { PropKind } from '../../art/props';
import { label } from '../../ui/text';
import { COIN_R } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const GOODS: { kind: PropKind; color: ColorName; name: string }[] = [
  { kind: 'apple', color: 'red', name: 'apple' },
  { kind: 'orange', color: 'orange', name: 'orange' },
  { kind: 'lemon', color: 'yellow', name: 'lemon' },
  { kind: 'pear', color: 'green', name: 'pear' },
  { kind: 'grapes', color: 'purple', name: 'bunch of grapes' },
  { kind: 'blueberries', color: 'blue', name: 'box of blueberries' },
];

export const COIN_COLOR: Record<number, ColorName> = {
  1: 'yellow',
  2: 'teal',
  3: 'green',
  4: 'orange',
  5: 'pink',
  10: 'purple',
};
export const COIN_LOOK = (value: number) => ({ color: COIN_COLOR[value], r: COIN_R[value] });

/** A shell coin: bigger coins are worth more, and each shows its number. */
export function coinArt(value: number): Container {
  const { color, r } = COIN_LOOK(value);
  const sw = swatch[color];
  const c = new Container();
  const g = new Graphics()
    .circle(0, 3, r)
    .fill(sw.line)
    .circle(0, 0, r)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.circle(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.08).fill({ color: 0xffffff, alpha: 0.6 });
  }
  c.addChild(g, label(String(value), r * 0.95, ink));
  return c;
}
