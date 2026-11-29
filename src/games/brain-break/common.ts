import { Container, type Text } from 'pixi.js';
import { ink, type ColorName } from '../../art/palette';
import { label } from '../../ui/text';
import { tile } from '../shared';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Sets a stone's label, shrinking a sum to stay inside the stone. */
export function setLabel(t: Text, text: string) {
  t.text = text;
  t.style.fontSize = text.length > 2 ? 34 : 42;
  t.scale.set(1);
  if (t.width > 88) t.scale.set(88 / t.width);
}

export function stoneArt(text: string, color: ColorName = 'teal'): Container {
  const c = new Container(),
    t = label('', 42, ink);
  setLabel(t, text);
  c.addChild(tile(100, 100, color), t);
  return c;
}
