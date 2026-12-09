import { Container } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';
import { tile } from '../shared';
import { rankName } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function cardArt(rank: number, color: ColorName = 'teal'): Container {
  const c = new Container();
  c.addChild(tile(100, 100, 'white'));
  const face = label(rankName(rank), 42, swatch[color].line);
  face.y = -10;
  const value = label(rank >= 11 || rank === 1 ? `= ${rank}` : '', 21, ink);
  value.y = 29;
  // The corner index keeps the rank and its value readable however much of the card the next row covers.
  const corner = label(rankName(rank), 18, swatch[color].line);
  corner.position.set(-33, -34);
  c.addChild(face, value, corner);
  if (rank >= 11 || rank === 1) {
    const cornerValue = label(String(rank), 16, ink, '500');
    cornerValue.position.set(-33, -17);
    c.addChild(cornerValue);
  }
  c.eventMode = 'none';
  return c;
}
