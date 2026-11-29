import { pitchColor } from '../../audio/notes';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Row 0 is the top, highest row; the bottom, lowest row is red, as the big low jelly is in Jelly Drums. */
export const rowColor = (row: number, rows: number) => pitchColor(rows - 1 - row, rows);
