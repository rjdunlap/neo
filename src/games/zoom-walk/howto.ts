import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'See how much bigger things get, from an ant to the Sun.',
  steps: [
    { from: 1, to: 1, text: 'Slide to the right to see bigger things, and tap what you find.' },
    {
      from: 2,
      to: 2,
      text: 'Guess how many of the small thing fit along the big one, then watch them line up.',
    },
    { from: 3, to: 3, text: 'Pick how many fit, then press the tick.' },
  ],
  finish: [
    { from: 1, to: 1, text: 'Tap the Sun.' },
    { from: 2, to: 3, text: 'Three pairs.' },
  ],
  note: [
    {
      from: 1,
      to: 2,
      text: 'Nothing here is ever wrong; this round is for looking, not a sign of what she knows. Sizes are rounded and checked against NASA, NOAA and CDC figures; the Moon, Earth and Sun stand side by side to compare size, not where they are.',
    },
    {
      from: 3,
      to: 3,
      text: 'Only the tick counts; a wrong one shows the answer, and the right card glows after two. Show a hint counts once per pair. Sizes are rounded from NASA, NOAA and CDC figures; the Moon, Earth and Sun stand side by side, not where they are.',
    },
  ],
};
