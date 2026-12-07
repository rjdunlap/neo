import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Hang pictures on the clothesline in time order, from long ago to now.',
  steps: [
    { from: 1, to: 1, text: 'Tap the picture from long ago, or drag it to the left post.' },
    { from: 2, to: 2, text: 'Drag the loose picture into the gap where it belongs.' },
    { from: 3, to: 3, text: 'Add the pictures one at a time; each fits against the ones already hung.' },
    {
      from: 4,
      to: 4,
      text: 'Two places share the line: look at the little picture in a card’s corner, the other place at the same time, to see where it goes.',
    },
    {
      from: 5,
      to: 5,
      text: 'Hang the pictures, then find what is still here in every picture and pin it to the ribbon.',
    },
    {
      from: 6,
      to: 6,
      text: 'Some pictures hide what would tell; when two places fit, either is right.',
    },
    { from: 7, to: 7, text: 'Tap the part of the big picture that shows when it is from.' },
    {
      from: 8,
      to: 8,
      text: 'Drag each dinosaur card to where its dates fall on the long line, by the numbered marks.',
    },
    { from: 8, to: 9, text: 'Tap the line for a closer look; tap a chip to guess the question.' },
    {
      from: 9,
      to: 9,
      text: 'Drag Triceratops, Basilosaurus and the woolly mammoth to where their dates fall on the long line.',
    },
    {
      from: 9,
      to: 9,
      text: 'Read the mammoth’s card closely: its dates are in thousands of years, not millions.',
    },
  ],
  finish: [
    {
      from: 9,
      to: 9,
      text: 'Two ropes show the woolly mammoth lived far nearer today than Triceratops.',
    },
    {
      from: 8,
      to: 8,
      text: 'Two ropes measured off the line show Tyrannosaurus lived nearer today than Stegosaurus.',
    },
    { from: 1, to: 7, text: 'The pictures play like a flipbook and the place grows.' },
  ],
  note: [
    {
      from: 9,
      to: 9,
      text: 'About 10 and up. Dates from the Natural History Museum, Britannica, AMNH and the Smithsonian. A card off its dates slides back with a reason (a miss); after two its place glows. The guess and the closer look are never counted.',
    },
    {
      from: 8,
      to: 8,
      text: 'About 10 and up. Dates from the Natural History Museum. A card off its dates slides back with a reason (a miss); after two its place glows. The guess and the closer look are never counted.',
    },
    {
      from: 1,
      to: 7,
      text: 'A picture put in the wrong place slides back with a reason; after two tries on one picture its gap glows, which counts as a hint. Looking and listening are never counted. In the big picture, only something that grows shows when; a thing in every picture, or one that could be built any day, does not. The newest picture is not always the fanciest. The place is made up for the island; no real dates are taught.',
    },
  ],
};
