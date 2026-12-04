import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Make café orders for a hungry friend by spelling their foods from one shared rack of letters.',
  steps: [
    'Tap an order card, then tap letters: they go in the tray in any order, and the right letters in the right order make the food.',
    {
      from: 2,
      to: 3,
      text: 'Only one order can be made from these letters: count what the second food needs.',
    },
    {
      from: 4,
      text: 'Make both orders. Each second food has a swap, and only one choice of swaps leaves the letters for both.',
    },
    'Right letters in the wrong order? Tap two letters in the tray to swap them (MILE becomes LIME).',
    {
      to: 3,
      text: 'The back arrow takes the last letter off, then a made food apart; tapping the other order starts it fresh.',
    },
    {
      from: 4,
      text: 'The back arrow takes the last letter off, then the last food made apart; switching orders keeps the foods made.',
    },
  ],
  finish: [
    { to: 3, text: 'The round ends when both foods of one order are made and the friend eats.' },
    { from: 4, text: 'The round ends when both orders are made and the friend eats them all.' },
  ],
  note: [
    {
      to: 3,
      text: 'A letter that neither food still needs is a miss; every second miss lights the next step. Choosing the order that cannot be made, swapping, finding another word and any undo are free.',
    },
    {
      from: 4,
      text: 'A letter the chosen order cannot use is a miss. A food that leaves too few letters for the rest is free: the friend says what ran out.',
    },
  ],
};
