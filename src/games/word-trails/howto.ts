import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Spell words that cross the trail on the map, so the stepping stones reach the friend.',
  steps: [
    'Tap two letters at the bottom and one letter on the map, in word order, to spell a word like PAN through the N of SAND.',
    'The word is laid across that letter: down through a word that goes across, across through a word that goes down.',
    { from: 2, to: 2, text: 'The same letter can be in two places on the map; pick the one that reaches.' },
    { from: 3, to: 3, text: 'The friend is far: cross the trail, then cross your new word.' },
    {
      from: 4,
      to: 6,
      text: 'Two friends: the stones must reach both. Plan every word first, and keep the letters the far one needs.',
    },
    'The back arrow takes the last word off. Tap a letter in the word line to take it back.',
  ],
  finish: 'Tap Go. The round ends when the frog hops along the stones to every friend on the map.',
  note: 'Spelling, laying a word that does not reach and walking a short trail are free while another word could still be laid. A walk that stops short with no word left to lay is a miss; two in a row light the next step.',
};
