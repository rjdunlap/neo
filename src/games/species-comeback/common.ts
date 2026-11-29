import { swatch, type Swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SHELLS: readonly Swatch[] = [
  swatch.teal,
  swatch.green,
  swatch.brown,
  swatch.yellow,
  swatch.orange,
  swatch.blue,
];
