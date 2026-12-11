import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Guess how many pebbles are in the jar, cross off what each clue rules out, then choose between the last few by eye.',
  steps: [
    'Tap a number to plant your first guess, then press First clue.',
    {
      from: 1,
      to: 1,
      text: 'Tap a number to cross it off, or drag along a row: "fewer than 35" sweeps off 35 to 60. Tap again to bring one back.',
    },
    {
      from: 2,
      to: 2,
      text: '"The digits add to 7" leaves 7, 16, 25, 34, 43 and 52.',
    },
    { from: 1, to: 2, text: 'The line etched on the jar shows where ten pebbles reach.' },
    {
      from: 3,
      to: 3,
      text: 'The jar has no ten line now. "A multiple of 7" leaves 7, 14, 21, 28, 35, 42, 49 and 56: one in most rows.',
    },
    {
      from: 4,
      to: 4,
      text: '"Exactly one of these is true: more than 20, a multiple of 3": cross off 24 (both true) and 14 (neither); keep 22 and 9 (just one).',
    },
    {
      from: 5,
      to: 5,
      text: 'The board runs 1 to 30 in rows of five. "Fewer than 25" sweeps off 25 to 30; "it ends in 2" then leaves 2, 12 and 22.',
    },
    {
      from: 5,
      to: 5,
      text: 'The line etched on the jar shows where ten pebbles reach: a third of the way up.',
    },
    { from: 1, to: 4, text: 'A one-digit number has tens digit 0: 7 is "0 and 7".' },
    {
      from: 6,
      to: 6,
      text: 'The jar holds 60 to the brim, so the half mark stands for 30: pebbles above it mean more than 30, below it fewer.',
    },
    {
      from: 7,
      to: 7,
      text: 'The board runs to 100 and so does the jar. 100\'s digits are 1, 0 and 0. "Fewer than 85" sweeps off 85 to 90 and the whole last row.',
    },
    {
      from: 7,
      to: 7,
      text: 'On a short screen the board shows one half: tap 1–50 or 51–100 to see each half.',
    },
  ],
  finish:
    'When the clues run out, choose one of the cards by the jar; it pours out in rows of ten. One sticker.',
  note: 'The guess and the last choice are never wrong. Next clue checks the board: a wrong board is one miss, and the note names a wrong number and why. The second brings a row hint; Help gives one any time.',
};
