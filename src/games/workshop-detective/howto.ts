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
      to: 2,
      text: 'Three levers and three notes. Two records start the bench: all down, dim; all up, bright. Tap a card to hear it.',
    },
    {
      from: 3,
      text: 'Three levers and three notes — and on some lamps, a wooden peg joins two levers so they move together.',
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
      to: 2,
      text: 'Set the levers and tap Try it. A test can rule out one note and leave two that fit: mark what it shows, then test those two apart.',
    },
    {
      from: 3,
      text: 'Set the levers and tap Try it. A pegged pair moves together, so one test rules out the free note and leaves those two.',
    },
    { to: 2, text: 'Mark the note that fits every record, rule out the others, and tap Check.' },
    {
      from: 3,
      text: 'Mark what the records show. Tap Check if one note fits, or We cannot tell if only the joined pair fits and no test can separate them.',
    },
  ],
  finish: [
    {
      to: 2,
      text: 'The case closes when the note that fits every record is marked fits and the others are ruled out.',
    },
    {
      from: 3,
      text: 'The case closes on Check when one fitting note is marked fits, or on We cannot tell when no setting can separate the joined pair.',
    },
  ],
  note: 'Tries, repeats and marks are free. A wrong Check shows the record that decides it; Help shows the next step.',
};
