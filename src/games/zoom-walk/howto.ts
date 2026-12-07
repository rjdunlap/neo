import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'See how much sizes change, from a tiny living thing to all the galaxies we can see.',
  steps: [
    { from: 1, to: 1, text: 'Slide to the right to see bigger things, and tap what you find.' },
    {
      from: 2,
      to: 2,
      text: 'Guess how many of the small thing fit along the big one, then watch them line up.',
    },
    { from: 3, to: 3, text: 'Pick how many fit, then press the tick.' },
    { from: 4, to: 4, text: 'Slide past the Sun to see the biggest things we know, and tap them.' },
    { from: 5, to: 5, text: 'Pick how many fit, from a few to millions, then press the tick.' },
    { from: 6, to: 6, text: 'Slide the other way to see smaller things, and tap what you find.' },
    { from: 7, to: 7, text: 'Pick how many of the smaller thing fit, then press the tick.' },
  ],
  finish: [
    { from: 1, to: 1, text: 'Tap the Sun.' },
    { from: 2, to: 3, text: 'Three pairs.' },
    { from: 4, to: 4, text: 'Tap the last stop.' },
    { from: 5, to: 5, text: 'Three pairs.' },
    { from: 6, to: 6, text: 'Tap the smallest thing.' },
    { from: 7, to: 7, text: 'Three pairs.' },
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
    {
      from: 4,
      to: 4,
      text: 'Nothing here is ever wrong. Past the Sun the stars and planets are drawn far too big so you can see them; the sizes of the rings, the galaxy and the sky are still to scale. Sizes are rounded and checked against NASA and Britannica figures.',
    },
    {
      from: 5,
      to: 5,
      text: 'Only the tick counts; a wrong one shows the answer, and the right card glows after two. Show a hint counts once per pair. Past the Sun the stars and planets are drawn far too big so you can see them; the sizes of the rings, the galaxy and the sky are still to scale. Sizes are rounded and checked against NASA, NOAA, CDC and Britannica figures.',
    },
    {
      from: 6,
      to: 6,
      text: 'Nothing here is ever wrong; this round is for looking. The small things are drawn to the same scale as the rest of the walk, side by side to compare, not where they live. Sizes are rounded from encyclopedia figures.',
    },
    {
      from: 7,
      to: 7,
      text: 'Only the tick counts; a wrong one shows the answer, and the right card glows after two. Show a hint counts once per pair. Sizes are rounded from encyclopedia, NASA, NOAA and CDC figures.',
    },
  ],
};
