import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Choose one of two café orders and spell its two foods from one shared rack of letters.',
  steps: [
    'Tap an order card, then tap letters: they go in the tray in any order, and the right letters in the right order make the food.',
    {
      from: 2,
      to: 3,
      text: 'Only one order can be made from these letters: count what the second food needs.',
    },
    'Right letters in the wrong order? Tap two letters in the tray to swap them (MILE becomes LIME).',
    'The back arrow takes the last letter off, then a made food apart; tapping the other order starts it fresh.',
  ],
  finish: 'The round ends when both foods of one order are made and the friend eats.',
  note: 'A letter that neither food still needs is a miss; every second miss lights the next step. Choosing the order that cannot be made, swapping, finding another word and any undo are free.',
};
