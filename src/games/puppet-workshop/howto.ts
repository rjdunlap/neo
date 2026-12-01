import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Make a little show move with a crank and a cam.',
  steps: [
    'Tap the crank: the chain turns the cam and the flower, and the bump lifts the bird.',
    'Tap the cam to fit it the other way round.',
    { from: 2, to: 2, text: 'Make the bird bow or stretch when the flower looks at it.' },
    { from: 3, text: 'Flip either cam so the two birds take turns or move together.' },
    'Take a bow when the show is ready.',
  ],
  finish: 'She took a bow.',
  note: [
    {
      from: 1,
      to: 1,
      text: 'Nothing here is ever wrong and nothing is counted: a show that does the other thing tells her which way to fit the cam.',
    },
    {
      from: 2,
      to: 2,
      text: 'Nothing here is ever wrong: a show that does the other thing tells her which way to fit the cam. Show a hint, the glowing cam and the cam fitting itself each count as a hint, once per ask. Take turns: one picks bow or stretch, the other fits the cam.',
    },
    {
      from: 3,
      text: 'Nothing here is ever wrong, and flipping either cam is right. Show a hint, the glowing cams and a cam fitting itself count as one hint per ask. Take turns: one picks the ask, the other fits the cams.',
    },
  ],
};
