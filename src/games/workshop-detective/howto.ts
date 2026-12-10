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
      to: 3,
      text: 'Three levers and notes; on some lamps, a wooden peg joins two levers so they move together.',
    },
    {
      from: 4,
      to: 4,
      text: "Three lamps sit on the shelf. Lamp 1's finding card says which lever sets its light; tap a lamp to bring it to the bench.",
    },
    {
      from: 5,
      text: 'Two levers and four notes: each single lever, Both up, and Either up. Mark every note fits and tap Check.',
    },
    {
      to: 1,
      text: 'Mark each note fits or ruled out and tap Check. Both notes fit those two records, so they cannot tell.',
    },
    { from: 2, to: 3, text: 'Mark every note fits and tap Check: all three fit those two records.' },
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
      to: 3,
      text: 'Set the levers and tap Try it. A pegged pair moves together, so one test rules out the free note.',
    },
    {
      from: 4,
      to: 4,
      text: 'Lamps 2 and 3 start with records both notes fit. Set one lever up and the other down and tap Try it to test a lamp.',
    },
    {
      from: 5,
      text: 'Set one lever up and the other down and tap Try it. One mixed test rules out two notes and leaves two that fit.',
    },
    { to: 2, text: 'Mark the note that fits every record, rule out the others, and tap Check.' },
    {
      from: 3,
      to: 3,
      text: 'Mark what fits. Tap Check if one note fits, or We cannot tell if only the joined pair fits.',
    },
    {
      from: 4,
      to: 4,
      text: 'Tap Not every lamp once a record rules the finding out in a lamp; Every lamp needs a deciding record in lamps 2 and 3.',
    },
    {
      from: 5,
      text: 'Mark what fits, then test the other mix too: both mixed tests are needed to tell a single lever from Both up or Either up.',
    },
  ],
  finish: [
    {
      to: 2,
      text: 'The case closes when the note that fits every record is marked fits and the others are ruled out.',
    },
    {
      from: 3,
      to: 3,
      text: 'Check closes on one fitting note; We cannot tell closes when no setting separates the joined pair.',
    },
    {
      from: 4,
      to: 4,
      text: 'The case closes on the answer the records on this bench support.',
    },
    {
      from: 5,
      text: 'The case closes when the one note that fits every record is marked fits and the other three are ruled out.',
    },
  ],
  note: [
    {
      to: 3,
      text: 'Tries, repeats and marks are free. A wrong Check shows the record that decides it; Help shows the next step.',
    },
    {
      from: 4,
      to: 4,
      text: 'Tries, repeats and moving between lamps are free. A wrong answer shows the record that decides it; Help shows the next step.',
    },
    {
      from: 5,
      text: 'Tries, repeats and marks are free. A wrong Check shows the record that decides it; Help shows the next step.',
    },
  ],
};
