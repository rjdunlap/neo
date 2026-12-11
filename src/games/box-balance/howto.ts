import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Find what each lettered box weighs.',
  steps: [
    'Tap a pile that is on both trays to take the same off both.',
    'Tap Share when every pile on a seesaw splits evenly.',
    { from: 2, text: 'Tap a tray’s edge, then a lit tray on another seesaw, to swap in what balances.' },
    { from: 5, to: 5, text: 'Tap Double to put the same again on both trays, so a group fits inside.' },
    {
      from: 7,
      text: 'Tap Same on both, then a number: that many blocks go on both trays, so a group fits inside.',
    },
  ],
  finish: 'A box alone across from blocks shows its weight. Find every letter.',
  note: [
    {
      to: 1,
      text: 'Same off both sides keeps it balanced. Back and Start over are free; Help shows a move.',
    },
    {
      from: 2,
      to: 2,
      text: 'A found tag can be swapped in for its blocks. Back and Start over are free; Help shows a move.',
    },
    {
      from: 3,
      to: 3,
      text: 'A tray with boxes can swap into another seesaw even before any letter is found.',
    },
    {
      from: 4,
      to: 4,
      text: 'Three seesaws, three tags: solve the one seesaw you can first, then pass its tag and swap groups.',
    },
    {
      from: 5,
      to: 5,
      text: 'Twice as much on both sides keeps the seesaw balanced.',
    },
    {
      from: 6,
      to: 6,
      text: 'Each tag you find can be swapped into more than one seesaw.',
    },
    {
      from: 7,
      text: 'Adding the same to both sides keeps the seesaw balanced.',
    },
  ],
};
