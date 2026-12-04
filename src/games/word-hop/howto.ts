import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Plan hops up to the friend, changing just one letter of the word each time, then jump.',
  steps: [
    'Tap a platform whose word changes one letter of the word the frog is on, like CAT to COT, then the next.',
    { from: 1, to: 1, text: 'The platforms one letter away show pale green.' },
    { from: 2, to: 3, text: 'Look ahead: one way stops short of the friend.' },
    { from: 3, to: 3, text: 'Hop to the rest ledge with the flag, then plan the next part.' },
    {
      from: 4,
      to: 6,
      text: 'Two or more ways reach the friend. Any of them finishes; at the end the frog says how many hops the shortest way takes.',
    },
    { from: 5, to: 5, text: 'A hop down to a lower platform can be the shortcut.' },
    { from: 6, to: 6, text: 'Two parts with a rest ledge between them, each with a shorter way.' },
    'Tap Jump once for each hop. The back arrow takes the last hop off the plan, or hops the frog back.',
  ],
  finish: 'The round ends when the frog hops onto the friend’s platform.',
  note: 'Tapping a word that changes two or more letters is a miss; every second miss lights the next hop. A way that stops short is free: hop back and try another.',
};
