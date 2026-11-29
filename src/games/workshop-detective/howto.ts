import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'A made-up bench lamp follows one of its notes. Decide what the records can show, then find tests that tell the notes apart.',
  steps: [
    {
      to: 1,
      text: 'Two records start the bench: both levers down, dim; both up, bright. Tap a card to hear it.',
    },
    {
      from: 2,
      text: 'Three levers and three notes. Two records start the bench: all down, dim; all up, bright. Tap a card to hear it.',
    },
    {
      to: 1,
      text: 'Mark each note fits or ruled out and tap Check. Both notes fit those two records, so they cannot tell.',
    },
    { from: 2, text: 'Mark every note fits and tap Check: all three fit those two records.' },
    {
      to: 1,
      text: 'Then the levers unlock. Set one lever up and the other down, and tap Try it. The lamp lights and a new record joins the bench.',
    },
    {
      from: 2,
      text: 'Set the levers and tap Try it. A test can rule out one note and leave two that fit: mark what it shows, then test those two apart.',
    },
    { text: 'Mark the note that fits every record, rule out the others, and tap Check.' },
  ],
  finish: 'The case closes when the note that fits every record is marked fits and the others are ruled out.',
  note: 'Tries, repeats and marks are free. A wrong Check shows the record that decides it; Help shows the next step.',
};
