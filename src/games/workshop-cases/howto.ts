import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Combine parts from three tested prototypes into one cart that passes all four conditions.',
  steps: [
    'Read the table: each row is a prototype, each tick a condition it passed. Tap a row to hear its parts.',
    'Tap a tray part, then a socket. Tap a filled socket to take its part off.',
    { from: 1, to: 1, text: 'Two winners want the same socket: find the one part that does both jobs.' },
    { from: 2, to: 2, text: 'The low gate stops any tall part (the arrow badge): swap in its low twin.' },
    { from: 3, to: 3, text: 'Any passing cart counts; two parts is the fewest.' },
    'Try runs the cart down the track for free. Give checks it.',
  ],
  finish: 'A cart that passes all four conditions when you tap Give.',
  note: 'For about 10 and up. Try is free; only a failing Give counts, once per different cart. After two, the next socket and part glow; Hint puts in the next helpful part. Nothing here is a real invention.',
};
