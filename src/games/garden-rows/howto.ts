import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Plant a flower bed that follows the rule for its rows and columns.',
  steps: [
    'Tap a flower packet to choose it, then tap an empty spot to plant it.',
    'Tap a flower you planted to take it out again.',
    { to: 1, text: 'Each row needs one of every flower.' },
    { from: 11, to: 11, text: 'Plant one of each height in every row and column.' },
    { from: 12, to: 12, text: 'Each row and each column needs two of each flower.' },
    { from: 13, text: 'Plant one of each of the four heights in every row and column.' },
    { from: 13, text: 'Tap a gate to see its line from that end.' },
    {
      from: 11,
      to: 11,
      text: 'Tap a gate to see down its line. The gate number tells you how many flower tops should show.',
    },
    { from: 2, to: 9, text: 'Each row and each column needs one of every flower.' },
    {
      from: 10,
      to: 10,
      text: 'The bed is one row of three spots, with one spot empty. Plant the flower the row is missing; then the next bed has a different spot empty.',
    },
    {
      from: 8,
      to: 9,
      text: 'Hedges split the bed into four boxes of four spots, and each hedge box needs one of every flower too.',
    },
    {
      from: 7,
      to: 7,
      text: 'The bed starts full, but two flowers in one row have swapped places, so two columns each have a repeat. Tap them to lift them out, then plant them back where they belong.',
    },
  ],
  finish: [
    { to: 10, text: 'The round ends when every bed is full and right.' },
    { from: 12, to: 12, text: 'The round ends when every bed is full and right.' },
    {
      from: 11,
      to: 11,
      text: 'Fill the bed and tap Ask the bee. Lift and replant flowers until every gate has the right view.',
    },
    {
      from: 13,
      text: 'Fill the bed and tap Ask the bee. Lift and replant flowers until every gate has the right view.',
    },
  ],
  note: [
    {
      from: 13,
      text: 'A gate that says 4 needs the heights to go up in order. A gate that says 1 needs the giant flower right in front of it.',
    },
    {
      from: 12,
      to: 12,
      text: 'When a line already has two of one flower, the empty spots left in it take the other. A third of the same flower will not stay; the glowing spot is a hint.',
    },
    {
      from: 11,
      to: 11,
      text: 'A flower shows only if it is taller than every flower ahead of it. Try the same line from the other end.',
    },
    {
      to: 6,
      text: 'A flower that repeats in a row or column will not stay. Every bed has exactly one way to finish it, and the glowing spot is a hint.',
    },
    {
      from: 7,
      to: 7,
      text: 'Lifting a flower is free; a replanted flower that repeats in a row or column will not stay. Any bed with no repeat counts, and the glowing flower is a hint.',
    },
    {
      from: 8,
      to: 9,
      text: 'A flower that repeats in a row, a column or a hedge box will not stay. Every bed has exactly one way to finish it, and the glowing spot is a hint.',
    },
    {
      from: 10,
      to: 10,
      text: 'A flower already in the row will not stay. Only one flower fits, and after two tries the glowing spot and packet show it.',
    },
  ],
};
