import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: "Zoom into Earth's whole line, twice, to the piece where a card's animal lived, then hang the card there.",
  steps: [
    "Tap the piece of the line that holds the card's dates, then tap Zoom in.",
    'Do it again in the opened piece.',
    { from: 1, to: 3, text: 'Now the card has room: drag it onto the line where it lived and tap Hang it.' },
    {
      from: 4,
      to: 4,
      text: 'Then look closer: open any 40-million-year piece (never a miss; the pet says which way to look), drag the card onto that deep line within 2 million years of its dates, and tap Hang it.',
    },
    { from: 2, to: 2, text: "Then the line zooms back out to Earth's story and a second card comes." },
    {
      from: 3,
      to: 3,
      text: 'Three cards, one at a time, all in the last billion years: the second zoom tells them apart. At the end the three dots stand together in that billion.',
    },
  ],
  finish: "The line zooms back out and the card shrinks to a dot on Earth's story.",
  note: 'About 10 and up. Dates from the Natural History Museum, NASA, UC Berkeley and the Royal Ontario Museum. Lighting a piece, dragging and Back out are free. Zoom in on a wrong piece, or Hang it outside the dates, is a miss; after two on a step its answer glows (a hint).',
};
