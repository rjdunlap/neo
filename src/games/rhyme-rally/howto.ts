import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Finish a two-verse song for the band with endings that rhyme.',
  steps: [
    {
      from: 3,
      to: 3,
      text: 'Tap one of the two words at the end of the first line: either one makes a verse.',
    },
    { from: 1, to: 3, text: 'Tap a picture to hear it at the end of the second line. Listening is free.' },
    {
      from: 4,
      to: 4,
      text: 'Tap a line to hear the verse with it. The dots show the beats the first line sets.',
    },
    {
      from: 4,
      to: 4,
      text: 'One line rhymes and keeps the beat. One rhymes but has too many or too few beats; one only looks like a rhyme or does not rhyme.',
    },
    {
      from: 2,
      to: 2,
      text: 'Two pictures rhyme, and one only starts the same way: listen to the ends of the words.',
    },
    'When it rhymes, tap Play: the band plays and the verse is sung.',
    'Tap the drum to play along. Try another rhyme, or tap the arrow for the next verse.',
  ],
  finish: 'The round ends when both verses rhyme and the band plays the whole song.',
  note: 'Play with an ending that does not rhyme is a miss; every second miss lights the next helpful touch. The drum is never judged.',
};
