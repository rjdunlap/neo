import type { ColorName } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** One soft color for each number, so a bed can be read at a glance as well as by its digits. */
export const DIGIT_COLORS: ColorName[] = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
  'pink',
  'white',
];
