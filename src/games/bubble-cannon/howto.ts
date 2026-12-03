import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pop the bubbles to bring every friend down to the water.',
  steps: [
    { from: 1, to: 3, text: 'Point where the bubble should go and let go.' },
    { from: 1, to: 3, text: 'Three of a colour pop, and anything left hanging from nothing drifts down.' },
    { from: 3, to: 3, text: 'Bounce it off a post to reach around.' },
  ],
  finish: 'Every friend is in the tide pool.',
  note: [
    {
      from: 1,
      to: 1,
      text: 'Nothing here counts as a miss. After two shots that land touching none of their colour, the path to a good shot glows, which counts as a hint.',
    },
    {
      from: 2,
      to: 3,
      text: 'A bubble that lands touching none of its colour counts as a miss; building a pair never does. After two misses the path to a good shot glows, which counts as a hint.',
    },
    {
      text: 'Nothing comes down from the top and nothing runs out; the cannon only loads a colour that can pop something.',
    },
  ],
};
