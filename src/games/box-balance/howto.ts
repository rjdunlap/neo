import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Find what each lettered box weighs.',
  steps: [
    'Tap a pile that is on both trays to take the same off both.',
    'Tap Share when every pile on a seesaw splits evenly.',
    { from: 2, text: 'Tap a tray’s edge, then a lit tray on the other seesaw, to swap in what balances.' },
  ],
  finish: 'A box alone across from blocks shows its weight. Find every letter.',
  note: [
    {
      to: 1,
      text: 'Same off both sides keeps it balanced. Back and Start over are free; Help shows a move.',
    },
    {
      from: 2,
      text: 'A found tag can be swapped in for its blocks. Back and Start over are free; Help shows a move.',
    },
  ],
};
