import type { ColorName } from '../../art/palette';
import { LETTERS } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const colorOf = (letter: string): ColorName => LETTERS[letter] ?? 'blue';
