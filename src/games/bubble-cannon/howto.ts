import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pop the bubbles to bring every friend down to the water.',
  steps: [
    { from: 1, to: 7, text: 'Point where the bubble should go and let go.' },
    { from: 1, to: 7, text: 'Three of a colour pop, and anything left hanging from nothing drifts down.' },
    { from: 3, to: 6, text: 'Bounce it off a post to reach around.' },
    { from: 4, to: 4, text: 'Pop the one that holds a bunch, and the whole bunch comes down.' },
    {
      from: 5,
      to: 5,
      text: 'The path stops at the post: it leaves the post at the same slant it came in.',
    },
    { from: 6, to: 6, text: 'Bring every friend down in as few shots as you can.' },
    {
      from: 7,
      to: 7,
      text: 'Stones never pop. Pop the bubble that holds them, and they fall with everything below.',
    },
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
      to: 7,
      text: 'A bubble that lands touching none of its colour counts as a miss; building a pair never does. After two misses the path to a good shot glows, which counts as a hint.',
    },
    {
      from: 6,
      to: 6,
      text: 'Every bubble fired is a shot, even one that drifts away; letting go off the board is free. Par is a careful player’s count; now and then you can beat it. Start this board again starts the count over.',
    },
    {
      text: 'Nothing comes down from the top and nothing runs out; the cannon only loads a colour that can pop something.',
    },
    {
      text: 'If nothing can pop any more, the top lets go and everything comes down; that counts as a hint.',
    },
  ],
};
