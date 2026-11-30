import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Make a picture of who ate what, from the cards, and use it to plan.',
  steps: [
    { from: 1, to: 4, text: 'Tap a card to watch what we saw.' },
    {
      from: 1,
      to: 4,
      text: "Drag the food's badge onto the one who ate it. The arrow points to the eater.",
    },
    {
      from: 2,
      to: 2,
      text: "One arrow points the wrong way: drag the food's badge onto the eater to turn it.",
    },
    { from: 3, to: 3, text: 'One food can have two arrows.' },
    { from: 4, to: 4, text: 'One eater can have two foods: two arrows come in.' },
    { from: 6, to: 6, text: 'Drag patch cards onto the meadow; a card dropped on another swaps the two.' },
    { from: 6, to: 6, text: 'Try both weeks: the bird needs food in each.' },
  ],
  finish: [
    {
      from: 6,
      to: 6,
      text: 'Tap the plan button when the bird finds food in both weeks; any plan that works earns a sticker. The round arrow takes back the last swap.',
    },
    {
      from: 1,
      to: 4,
      text: 'Tap the web button when it matches the cards; a matching web earns a sticker. The round arrow takes back the last change.',
    },
  ],
  note: [
    {
      from: 6,
      to: 6,
      text: 'There are many good plans. It is a puzzle about these cards, not a forecast for a real meadow. Trying a week is free; only the plan button can count a miss, and Show a hint makes one swap.',
    },
    {
      from: 1,
      to: 4,
      text: "This is a small model of what the cards show. A pair with no card isn't wrong in nature, it just isn't on our cards. Only the web button can count a miss; after two, the cards and creatures to fix glow. Show a hint mends one arrow and counts as help.",
    },
  ],
};
