import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Color squares to make a picture.',
  steps: [
    { to: 1, text: 'Tap squares to fill them and copy the little picture.' },
    { from: 2, to: 2, text: 'Pick a color first, then tap squares to fill them.' },
    {
      from: 9,
      to: 9,
      text: 'Pick a color first, then tap squares to fill them and copy the little picture.',
    },
    { from: 3, to: 3, text: 'Tap squares to fill the other half, so both sides match like a mirror.' },
    {
      from: 4,
      to: 6,
      text: 'The numbers say how many squares in a row or column are filled; tap squares to fill them.',
    },
    {
      from: 6,
      to: 6,
      text: 'Each number is colored to show the color of that run. Choose that color, then fill its squares.',
    },
    {
      from: 7,
      to: 7,
      text: 'One corner is drawn. Tap squares to copy it across both dashed lines, so all four corners match.',
    },
    {
      from: 8,
      to: 8,
      text: 'Copy the little picture twice as big: each little square becomes a block of four squares.',
    },
    {
      from: 10,
      to: 10,
      text: 'Make any picture: pick one of four colors and tap squares; tap a colored square again to clear it. Nothing is wrong here. The green check appears after four squares.',
    },
    {
      from: 11,
      to: 12,
      text: 'Each card says 1 or 0. A 1 fills a square and a 0 leaves it empty, reading left to right.',
    },
    {
      from: 11,
      to: 12,
      text: 'Tap a card to flip it. The arrow shows the row the cards make; looking is never counted.',
    },
    { from: 11, to: 12, text: 'Tap the green check when the row matches.' },
    { from: 12, to: 12, text: 'Write the picture one row at a time, from the top.' },
    { from: 14, to: 14, text: 'Two keys, the same cards. The lit key says what a 1 and a 0 make.' },
    {
      from: 14,
      to: 14,
      text: 'Flip the cards to make the row with the lit key; the arrow shows it, and looking is never counted.',
    },
    {
      from: 14,
      to: 14,
      text: 'Tap the green check when the row matches. Then watch the same cards make a different row with the other key.',
    },
    { from: 15, to: 15, text: 'Three cards now, each with a cup of beads above it.' },
    {
      from: 15,
      to: 15,
      text: 'Flip the cards to make the row, press the arrow to see it, then tap the green check. Looking is never counted.',
    },
    {
      from: 15,
      to: 15,
      text: 'Then watch the same cards read with the bead key: each card that says 1 tips its cup into the jar.',
    },
    {
      from: 13,
      to: 13,
      text: 'A window hangs with half of its panes colored. Tap the panes of the empty window until the same amount is colored, in a shape that looks different, then tap the green check.',
    },
    {
      from: 13,
      to: 13,
      text: 'Then tap the window that has the same amount colored; the colored panes slide across one for one.',
    },
  ],
  finish: [
    {
      from: 13,
      to: 13,
      text: 'One round is two questions about one window. It ends after the colored panes have slid across.',
    },
    {
      from: 14,
      to: 14,
      text: 'Each row is finished by a right check; the round ends after three rows, the first and last with the two-color key.',
    },
    { from: 11, to: 11, text: 'Each row is finished by a right check; the round ends after three rows.' },
    {
      from: 15,
      to: 15,
      text: 'Each row is finished by a right check; after three rows a table shows all eight ways to set the cards, each with its jar.',
    },
    {
      from: 12,
      to: 12,
      text: 'Each row is finished by a right check; the round ends after two pictures of four rows.',
    },
    {
      to: 10,
      text: 'The round ends when the picture matches, or on My own picture when she taps the green check.',
    },
  ],
};
