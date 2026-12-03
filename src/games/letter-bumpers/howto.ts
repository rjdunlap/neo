import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Shoot the marble off letter bumpers to catch the letters a word needs, then the sign lights up.',
  steps: [
    'Tap one of the three pads at the bottom to move the marble there.',
    'Tap the arrows to tilt the aim; the dotted line shows where the marble will roll.',
    { from: 1, to: 1, text: 'The dotted line shows the whole path, and which letters it will bump.' },
    { from: 2, to: 2, text: 'The dotted line shows only the first bump: plan the bank off it.' },
    {
      from: 3,
      to: 3,
      text: 'The dotted line shows the first bump. Catch a first letter that makes a word with the ending, like H for HUG.',
    },
    {
      from: 4,
      to: 4,
      text: 'Two signs, and either one finishes the round. Their letters lie on different shots, so pick a sign and plan for it.',
    },
    {
      from: 5,
      to: 5,
      text: 'Two signs, and either one finishes the round. Each needs a bank: one of its letters is only reached off another bumper.',
    },
    'Tap Shoot. Letters the word needs drop into the tray at the top.',
  ],
  finish: [
    { from: 1, to: 2, text: 'The round ends when the tray spells the word and the sign lights up.' },
    { from: 3, to: 3, text: 'The round ends when two words with the ending light up the sign.' },
    { from: 4, to: 5, text: 'The round ends when either sign is spelled and lights up.' },
  ],
  note: 'A shot that brings nothing new is a miss; every second miss lights the next helpful touch. Shots are free to try again.',
};
